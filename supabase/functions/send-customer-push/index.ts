
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://zyvora-mobility.vercel.app",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") {
      return json({ success: false, error: "Method not allowed" }, 405);
    }

    const authHeader = req.headers.get("Authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return json({ success: false, error: "Unauthorized" }, 401);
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
      return json({ success: false, error: "Invalid session" }, 401);
    }

    const adminClient = createClient(supabaseUrl, serviceKey);

    const { data: adminProfile, error: adminError } = await adminClient
      .from("profiles")
      .select("role")
      .eq("id", userData.user.id)
      .single();

    if (adminError || adminProfile?.role !== "admin") {
      return json({ success: false, error: "Admin access required" }, 403);
    }

    const body = await req.json();

    const requestedIds = Array.isArray(body.customer_ids)
      ? [...new Set(body.customer_ids)]
      : [];

    const title = String(body.title || "").trim();
    const message = String(body.message || "").trim();
    const notificationType = String(body.notification_type || "general");

    if (
      requestedIds.length === 0 ||
      requestedIds.length > 500 ||
      !title ||
      title.length > 100 ||
      !message ||
      message.length > 1000
    ) {
      return json({ success: false, error: "Invalid notification details" }, 400);
    }

    const { data: customers, error: customerError } = await adminClient
      .from("profiles")
      .select("id")
      .in("id", requestedIds)
      .eq("role", "customer");

    if (customerError) throw customerError;

    const customerIds = (customers || []).map((item) => item.id);

    if (customerIds.length === 0) {
      return json({ success: false, error: "No valid customers found" }, 404);
    }

    const notificationRows = customerIds.map((customerId) => ({
      customer_id: customerId,
      title,
      message,
      notification_type: notificationType
    }));

    const { error: insertError } = await adminClient
      .from("customer_notifications")
      .insert(notificationRows);

    if (insertError) throw insertError;

    const { data: tokens, error: tokenError } = await adminClient
      .from("customer_push_tokens")
      .select("customer_id, expo_push_token")
      .in("customer_id", customerIds)
      .eq("is_active", true);

    if (tokenError) throw tokenError;

    const uniqueTokens = Array.from(
      new Map(
        (tokens || [])
          .filter((item) =>
            item.expo_push_token.startsWith("ExponentPushToken[") ||
            item.expo_push_token.startsWith("ExpoPushToken[")
          )
          .map((item) => [item.expo_push_token, item])
      ).values()
    );

    if (uniqueTokens.length === 0) {
      return json({
        success: true,
        customers_notified: customerIds.length,
        attempted: 0,
        sent: 0,
        message: "In-app notifications saved. No active push tokens found."
      });
    }

    const messages = uniqueTokens.map((item) => ({
      to: item.expo_push_token,
      sound: "default",
      title,
      body: message,
      data: { type: notificationType }
    }));

    let accepted = 0;

    for (let i = 0; i < messages.length; i += 100) {
      const response = await fetch(
        "https://exp.host/--/api/v2/push/send",
        {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json"
          },
          body: JSON.stringify(messages.slice(i, i + 100))
        }
      );

      if (!response.ok) {
        throw new Error("Expo Push Service HTTP " + response.status);
      }

      const result = await response.json();

      accepted += (result.data || []).filter(
        (ticket: { status?: string }) => ticket.status === "ok"
      ).length;
    }

    return json({
      success: true,
      customers_notified: customerIds.length,
      attempted: uniqueTokens.length,
      sent: accepted
    });

  } catch (error) {
    return json({
      success: false,
      error: error instanceof Error
        ? error.message
        : "Customer push delivery failed"
    }, 500);
  }
});
