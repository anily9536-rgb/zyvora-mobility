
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

  if (req.method !== "POST") {
    return json({ success: false, error: "Method not allowed" }, 405);
  }

  try {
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

    const adminClient = createClient(supabaseUrl, serviceKey);

    const { data: userData, error: userError } =
      await userClient.auth.getUser();

    if (userError || !userData.user) {
      return json({ success: false, error: "Invalid user" }, 401);
    }

    const { data: profile, error: profileError } = await adminClient
      .from("profiles")
      .select("role")
      .eq("id", userData.user.id)
      .single();

    if (profileError || profile?.role !== "admin") {
      return json({ success: false, error: "Admin access required" }, 403);
    }

    const cutoff = new Date(Date.now() - 15 * 60 * 1000).toISOString();

    const { data: receipts, error: fetchError } = await adminClient
      .from("captain_push_receipts")
      .select("ticket_id, expo_push_token")
      .eq("status", "pending")
      .lt("created_at", cutoff)
      .lt("attempt_count", 5)
      .order("created_at", { ascending: true })
      .limit(500);

    if (fetchError) {
      return json({ success: false, error: fetchError.message }, 500);
    }

    if (!receipts || receipts.length === 0) {
      return json({
        success: true,
        checked: 0,
        message: "No pending receipts ready"
      });
    }

    let checked = 0;
    let successful = 0;
    let failed = 0;
    let tokensDisabled = 0;

    for (let i = 0; i < receipts.length; i += 300) {
      const batch = receipts.slice(i, i + 300);
      const ticketIds = batch.map((item) => item.ticket_id);

      const expoResponse = await fetch(
        "https://exp.host/--/api/v2/push/getReceipts",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json"
          },
          body: JSON.stringify({ ids: ticketIds })
        }
      );

      if (!expoResponse.ok) {
        return json({
          success: false,
          error: "Expo receipt request failed",
          checked
        }, 502);
      }

      const expoResult = await expoResponse.json();
      const resultData = expoResult?.data || {};

      for (const item of batch) {
        const receipt = resultData[item.ticket_id];

        if (!receipt) continue;

        checked++;

        const isError = receipt.status === "error";
        const errorMessage =
          receipt.details?.error ||
          receipt.message ||
          null;

        const { error: updateError } = await adminClient
          .from("captain_push_receipts")
          .update({
            status: isError ? "error" : "ok",
            error_message: errorMessage,
            checked_at: new Date().toISOString(),
            attempt_count: 1
          })
          .eq("ticket_id", item.ticket_id);

        if (updateError) {
          return json({
            success: false,
            error: updateError.message,
            checked
          }, 500);
        }

        if (isError) {
          failed++;

          if (errorMessage === "DeviceNotRegistered") {
            const { error: tokenError } = await adminClient
              .from("captain_push_tokens")
              .update({ is_active: false })
              .eq("expo_push_token", item.expo_push_token);

            if (!tokenError) tokensDisabled++;
          }
        } else {
          successful++;
        }
      }
    }

    return json({
      success: true,
      checked,
      successful,
      failed,
      tokens_disabled: tokensDisabled,
      pending_not_ready: receipts.length - checked
    });
  } catch (error) {
    return json({
      success: false,
      error: error instanceof Error ? error.message : "Unknown error"
    }, 500);
  }
});
