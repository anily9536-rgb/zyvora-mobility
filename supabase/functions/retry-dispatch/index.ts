
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

Deno.serve(async (req) => {
  try {
    if (req.method !== "POST") {
      return json({ error: "Method not allowed" }, 405);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const dispatchSecret = Deno.env.get("DISPATCH_CRON_SECRET");

    const authHeader = req.headers.get("Authorization");
    const internalSecret = req.headers.get("x-dispatch-secret");

    if (
      !supabaseUrl ||
      !serviceKey ||
      !dispatchSecret ||
      authHeader !== `Bearer ${serviceKey}` ||
      internalSecret !== dispatchSecret
    ) {
      return json({ error: "Unauthorized" }, 401);
    }

    const adminClient = createClient(supabaseUrl, serviceKey);
        const failedBefore = new Date(Date.now() - 60_000).toISOString();
    const processingBefore = new Date(Date.now() - 120_000).toISOString();

    const { data: pending, error: pendingError } = await adminClient
      .from("zyvora_ride_dispatches")
      .select("ride_id, retry_count")
      .lt("retry_count", 5)
      .or(
        `and(status.eq.failed,or(completed_at.is.null,completed_at.lt.${failedBefore})),and(status.eq.processing,claimed_at.lt.${processingBefore})`
      )
      .order("claimed_at", { ascending: true })
      .limit(20);

    if (pendingError) throw pendingError;

    if (pendingError) throw pendingError;

    const results = [];

    for (const item of pending || []) {
      try {
        const response = await fetch(
          `${supabaseUrl}/functions/v1/dispatch-ride`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${serviceKey}`,
              apikey: serviceKey,
              "x-dispatch-secret": dispatchSecret,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              ride_id: item.ride_id
            })
          }
        );

        const responseText = await response.text();

        results.push({
          ride_id: item.ride_id,
          success: response.ok,
          response: responseText
        });
      } catch (error) {
        results.push({
          ride_id: item.ride_id,
          success: false,
          error: error instanceof Error ? error.message : "Retry request failed"
        });
      }
    }

    return json({
      success: true,
      checked: pending?.length || 0,
      results
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Retry worker failed";

    console.error("Retry dispatch error:", message);

    return json({ error: message }, 500);
  }
});
