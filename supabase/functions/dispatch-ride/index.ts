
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

function distanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) {
  const rad = (value: number) => (value * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) *
      Math.cos(rad(lat2)) *
      Math.sin(dLon / 2) ** 2;

  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function normalizeVehicle(value: string) {
  const type = value.trim().toLowerCase();

  if (type.includes("bike") || type.includes("scooter")) return "bike";
  if (type.includes("auto")) return "auto";
  if (
    type.includes("cab") ||
    type.includes("car") ||
    type.includes("sedan")
  ) return "cab";

  return type;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  let claimedRideId: string | null = null;
  try {
    if (req.method !== "POST") {
      return json({ error: "Method not allowed" }, 405);
    }

        const authHeader = req.headers.get("Authorization");
    const dispatchSecret = Deno.env.get("DISPATCH_CRON_SECRET");
    const internalSecret = req.headers.get("x-dispatch-secret");

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !anonKey || !serviceKey) {
      throw new Error("Supabase environment variables are missing.");
    }

    const isInternalDispatch =
      Boolean(dispatchSecret) &&
      internalSecret === dispatchSecret &&
      authHeader === `Bearer ${serviceKey}`;

    let customerId: string | null = null;

    if (!isInternalDispatch) {
      if (!authHeader?.startsWith("Bearer ")) {
        return json({ error: "Unauthorized" }, 401);
      }

      const userClient = createClient(supabaseUrl, anonKey, {
        global: {
          headers: { Authorization: authHeader }
        }
      });

      const { data: userData, error: userError } =
        await userClient.auth.getUser();

      if (userError || !userData.user) {
        return json({ error: "Invalid session" }, 401);
      }

      customerId = userData.user.id;
    }

    const body = await req.json();
    const rideId = String(body.ride_id || "").trim();

    if (!rideId) {
      return json({ error: "ride_id is required" }, 400);
    }

    const adminClient = createClient(supabaseUrl, serviceKey);

    // Customer requests can access only their own ride.
    let rideQuery = adminClient
      .from("rides")
      .select(
        "id, customer_id, ride_type, pickup_latitude, pickup_longitude, pickup_address, status, captain_id"
      )
      .eq("id", rideId);

    if (customerId) {
      rideQuery = rideQuery.eq("customer_id", customerId);
    }

    const { data: ride, error: rideError } =
      await rideQuery.maybeSingle();

    if (rideError) throw rideError;

    if (!ride) {
      return json({ error: "Ride not found or access denied" }, 404);
    }

    if (rideError) throw rideError;

    if (!ride) {
      return json({ error: "Ride not found or access denied" }, 404);
    }

    if (ride.status !== "requested" || ride.captain_id) {
      return json({
        success: true,
        sent: 0,
        message: "Ride is not waiting for captain assignment."
      });
    }
    // Claim this ride so duplicate calls cannot notify captains again.
    const { data: dispatchClaimed, error: claimError } =
      await adminClient.rpc("zyvora_claim_ride_dispatch", {
        p_ride_id: ride.id
      });

    if (claimError) throw claimError;

    if (!dispatchClaimed) {
      return json({
        success: true,
        duplicate: true,
        sent: 0,
        message: "This ride has already been dispatched or is being processed."
      });
    }
        claimedRideId = ride.id;
    const pickupLat = Number(ride.pickup_latitude);
    const pickupLng = Number(ride.pickup_longitude);
    if (
      !Number.isFinite(pickupLat) ||
      !Number.isFinite(pickupLng) ||
      pickupLat < -90 ||
      pickupLat > 90 ||
      pickupLng < -180 ||
      pickupLng > 180
    ) {
            const { error: invalidCoordinatesUpdateError } = await adminClient
        .from("zyvora_ride_dispatches")
        .update({
          status: "failed",
          completed_at: new Date().toISOString(),
          last_error: "Invalid ride pickup coordinates."
        })
        .eq("ride_id", ride.id);

      if (invalidCoordinatesUpdateError) {
        throw invalidCoordinatesUpdateError;
      }

      return json({ error: "Invalid ride pickup coordinates" }, 400);
    }

    const rideVehicle = normalizeVehicle(String(ride.ride_type || ""));

    // Get approved and online captains with known live coordinates.
    const { data: captains, error: captainError } = await adminClient
      .from("captain_profiles")
      .select(
        "id, verification_status, is_online, vehicle_type, current_latitude, current_longitude"
      )
      .eq("verification_status", "approved")
      .eq("is_online", true)
      .not("current_latitude", "is", null)
      .not("current_longitude", "is", null);

    if (captainError) throw captainError;

    const nearestCaptains = (captains || [])
      .filter((captain) => {
        return (
          normalizeVehicle(String(captain.vehicle_type || "")) ===
          rideVehicle
        );
      })
      .map((captain) => ({
        id: captain.id,
        distance: distanceKm(
          pickupLat,
          pickupLng,
          Number(captain.current_latitude),
          Number(captain.current_longitude)
        )
      }))
      .filter((captain) =>
        Number.isFinite(captain.distance) && captain.distance <= 15
      )
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 5);

            if (nearestCaptains.length === 0) {
      const { error: noCaptainsUpdateError } = await adminClient
        .from("zyvora_ride_dispatches")
        .update({
          status: "failed",
          completed_at: new Date().toISOString(),
          last_error: "No eligible online captains found within 15 km."
        })
        .eq("ride_id", ride.id);

      if (noCaptainsUpdateError) {
        throw noCaptainsUpdateError;
      }

      return json({
        success: true,
        sent: 0,
        message: "No eligible online captains found within 15 km."
      });
    }

    const captainIds = nearestCaptains.map((captain) => captain.id);
    // Add an in-app notification for every selected captain.
    const { error: inAppNotificationError } = await adminClient
      .from("captain_notifications")
      .insert(
        captainIds.map((captainId) => ({
          captain_id: captainId,
          title: "NEW ZYVORA RIDE REQUEST",
          message: `Pickup: ${ride.pickup_address || "New pickup nearby"}`,
          notification_type: "ride_request",
          is_read: false
        }))
      );

    if (inAppNotificationError) {
      throw inAppNotificationError;
    }
    // Get active push tokens only for selected captains.
    const { data: tokenRows, error: tokenError } = await adminClient
      .from("captain_push_tokens")
      .select("captain_id, expo_push_token")
      .in("captain_id", captainIds)
      .eq("is_active", true);

    if (tokenError) throw tokenError;

    const uniqueTokens = Array.from(
      new Map(
        (tokenRows || [])
          .filter((item) =>
            String(item.expo_push_token || "").startsWith(
              "ExponentPushToken["
            )
          )
          .map((item) => [item.expo_push_token, item])
      ).values()
    );

            if (uniqueTokens.length === 0) {
      const { error: noTokensUpdateError } = await adminClient
        .from("zyvora_ride_dispatches")
        .update({
          status: "failed",
          completed_at: new Date().toISOString(),
          selected_captain_ids: captainIds,
          attempted_count: 0,
          sent_count: 0,
          last_error: "Selected captains have no active push tokens."
        })
        .eq("ride_id", ride.id);

      if (noTokensUpdateError) {
        throw noTokensUpdateError;
      }

      return json({
        success: true,
        sent: 0,
        selected_captains: captainIds.length,
        message: "Selected captains have no active push tokens."
      });
    }

        const messages = uniqueTokens.map((item) => ({
      to: item.expo_push_token,
      sound: "default",
      channelId: "zyvora-captain",
      priority: "high",
      title: "NEW ZYVORA RIDE REQUEST",
      body: `Pickup: ${ride.pickup_address || "New pickup nearby"}`,
      data: {
        type: "ride_request",
        ride_id: ride.id
      }
    }));

    const tickets: any[] = [];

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
        throw new Error(
          "Expo Push Service returned HTTP " + response.status
        );
      }

      const result = await response.json();
      tickets.push(...(result.data || []));
    }

    const sent = tickets.filter(
      (ticket) => ticket.status === "ok"
    ).length;
    // Save dispatch result for tracking and duplicate prevention.
    const { error: updateDispatchError } = await adminClient
      .from("zyvora_ride_dispatches")
      .update({
        status: sent > 0 ? "sent" : "failed",
        completed_at: new Date().toISOString(),
        selected_captain_ids: captainIds,
        attempted_count: uniqueTokens.length,
        sent_count: sent,
        last_error: sent > 0
          ? null
          : "Expo did not accept any captain notification."
      })
      .eq("ride_id", ride.id);

        if (updateDispatchError) {
      throw updateDispatchError;
    }
    return json({
      success: true,
      ride_id: ride.id,
      selected_captains: captainIds.length,
      attempted: uniqueTokens.length,
      sent,
      message: "Nearby captain notifications processed."
    });

  } catch (error) {
    const errorMessage =
      error instanceof Error
        ? error.message
        : "Automatic dispatch failed";

    if (claimedRideId) {
      const supabaseUrl = Deno.env.get("SUPABASE_URL");
      const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

            if (supabaseUrl && serviceKey) {
        try {
          const adminClient = createClient(supabaseUrl, serviceKey);

          const { error: catchUpdateError } = await adminClient
            .from("zyvora_ride_dispatches")
            .update({
              status: "failed",
              completed_at: new Date().toISOString(),
              last_error: errorMessage
            })
            .eq("ride_id", claimedRideId);

          if (catchUpdateError) {
            console.error("Failed to save dispatch error:", catchUpdateError);
          }
        } catch (saveError) {
          console.error("Failed to update dispatch failure status:", saveError);
        }
      }

    return json({ error: errorMessage }, 500);
  }
});
