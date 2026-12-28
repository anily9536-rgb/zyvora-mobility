
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";


const corsHeaders = {
  "Access-Control-Allow-Origin": "https://zyvora-mobility.vercel.app",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
};


Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });

  try {
    if (req.method !== "POST") {
      return json({ error: "Method not allowed" }, 405);
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return json({ error: "Unauthorized" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: userData, error: userError } =
      await userClient.auth.getUser();

    if (userError || !userData.user) {
      return json({ error: "Invalid session" }, 401);
    }

    const adminClient = createClient(supabaseUrl, serviceKey);

    const { data: profile, error: profileError } = await adminClient
      .from("profiles")
      .select("role")
      .eq("id", userData.user.id)
      .single();

    if (profileError || profile?.role !== "admin") {
      return json({ error: "Admin access required" }, 403);
    }

    const body = await req.json();
    const captainIds = Array.isArray(body.captain_ids)
      ? [...new Set(body.captain_ids)]
      : [];

    const title = String(body.title || "").trim();
    const message = String(body.message || "").trim();
    const notificationType = String(body.notification_type || "general");

    if (
      captainIds.length === 0 ||
      captainIds.length > 500 ||
      !title ||
      title.length > 100 ||
      !message ||
      message.length > 1000
    ) {
      return json({ error: "Invalid notification details" }, 400);
    }

    
    const { data: tokens, error: tokenError } = await adminClient
      .from("captain_push_tokens")
      .select("captain_id, expo_push_token")
      .in("captain_id", captainIds)
      .eq("is_active", true);

    if (tokenError) throw tokenError;

    const uniqueTokenRows = Array.from(
      new Map(
        (tokens || [])
          .filter((item) =>
            item.expo_push_token.startsWith("ExponentPushToken[")
          )
          .map((item) => [item.expo_push_token, item])
      ).values()
    );

    if (uniqueTokenRows.length === 0) {
      return json({
        success: true,
        sent: 0,
        message: "No active Captain push tokens found."
      });
    }

    const messages = uniqueTokenRows.map((item) => ({
      to: item.expo_push_token,
      sound: "default",
      title,
      body: message,
      data: { type: notificationType }
    }));

    const tickets = [];

    for (let i = 0; i < messages.length; i += 100) {
      const batch = messages.slice(i, i + 100);

      const response = await fetch(
        "https://exp.host/--/api/v2/push/send",
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json"
          },
          body: JSON.stringify(batch)
        }
      );

      if (!response.ok) {
        throw new Error("Expo Push Service returned HTTP " + response.status);
      }

      const result = await response.json();
      tickets.push(...(result.data || []));
    }

    const receiptRows = tickets
      .map((ticket, index) => {
        if (!ticket.id || ticket.status !== "ok") return null;

        return {
          ticket_id: ticket.id,
          captain_id: uniqueTokenRows[index].captain_id,
          expo_push_token: uniqueTokenRows[index].expo_push_token,
          status: "pending"
        };
      })
      .filter((item) => item !== null);

    let receiptSaveError = null;

    if (receiptRows.length > 0) {
      const { error } = await adminClient
        .from("captain_push_receipts")
        .upsert(receiptRows, { onConflict: "ticket_id" });

      if (error) receiptSaveError = error.message;
    }

    const accepted = tickets.filter(
      (ticket) => ticket.status === "ok"
    ).length;

    return json({
      success: true,
      sent: accepted,
      attempted: uniqueTokenRows.length,
      receipts_saved: receiptRows.length,
      receipt_warning: receiptSaveError,
      tickets
    });

  } catch (error) {
    return json({
      error: error instanceof Error ? error.message : "Push delivery failed"
    }, 500);
  }
});
