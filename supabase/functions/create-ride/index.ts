
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json"
    }
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    const authHeader = req.headers.get("Authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return json({ error: "Login required" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: {
        headers: { Authorization: authHeader }
      }
    });

    const { data: userData, error: authError } =
      await userClient.auth.getUser();

    if (authError || !userData.user) {
      return json({ error: "Invalid login session" }, 401);
    }

    const adminClient = createClient(
      supabaseUrl,
      serviceKey
    );

    const userId = userData.user.id;

    const { data: profile, error: profileError } =
      await adminClient
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .single();

    if (profileError || profile?.role !== "customer") {
      return json({ error: "Customer account required" }, 403);
    }

    const body = await req.json();


    const rideType = String(body.ride_type || "");
const bookingType = String(body.booking_type || "ride");
const paymentMethod = String(body.payment_method || "cash");
const pickupAddress = String(body.pickup_address || "").trim();
const dropAddress = String(body.drop_address || "").trim();

const promoCode = String(body.promo_code || "")
  .trim()
  .toUpperCase();

if (promoCode.length > 40) {
  return json({ error: "Invalid promo code" }, 400);
}

const parcelType = String(body.parcel_type || "").trim();
const parcelWeight = body.parcel_weight_kg == null
  ? null
  : Number(body.parcel_weight_kg);
const parcelSize = String(body.parcel_size || "").trim();
const parcelNotes = String(body.parcel_notes || "").trim();
const parcelIsFragile = body.parcel_is_fragile === true;

const rawStops = Array.isArray(body.stops) ? body.stops : [];

if (!["ride", "parcel"].includes(bookingType)) {
  return json({ error: "Invalid booking type" }, 400);
}

if (bookingType === "parcel") {
  if (rideType !== "Bike") {
    return json({ error: "Parcel delivery requires Bike service" }, 400);
  }

  if (!["document", "clothes", "food", "electronics", "other"].includes(parcelType)) {
    return json({ error: "Invalid parcel type" }, 400);
  }

  if (
    !Number.isFinite(parcelWeight) ||
    parcelWeight === null ||
    parcelWeight <= 0 ||
    Number(parcelWeight) > 20
  ) {
    return json({ error: "Parcel weight must be between 0 and 20 kg" }, 400);
  }

  if (!["small", "medium", "large"].includes(parcelSize)) {
    return json({ error: "Invalid parcel size" }, 400);
  }

  if (parcelNotes.length > 500) {
    return json({ error: "Parcel notes are too long" }, 400);
  }
}

    if (![ "cash", "wallet" ].includes(paymentMethod)) {
      return json({ error: "Invalid payment method" }, 400);
    }

    if (![ "Bike", "Auto", "Cab" ].includes(rideType)) {
      return json({ error: "Invalid ride type" }, 400);
    }

    if (
      !pickupAddress ||
      !dropAddress ||
      pickupAddress.length > 300 ||
      dropAddress.length > 300
    ) {
      return json({ error: "Invalid pickup or drop address" }, 400);
    }

    if (rawStops.length > 3) {
      return json({ error: "Maximum 3 stops allowed" }, 400);
    }

    const pickupLat = Number(body.pickup_latitude);
    const pickupLng = Number(body.pickup_longitude);
    const dropLat = Number(body.drop_latitude);
    const dropLng = Number(body.drop_longitude);

    const coordinates = [
      pickupLat,
      pickupLng,
      dropLat,
      dropLng
    ];

    if (!coordinates.every(Number.isFinite)) {
      return json({ error: "Invalid location coordinates" }, 400);
    }

    const stops = rawStops.map((stop: any) => ({
      address: String(stop?.address || "").trim(),
      latitude: Number(stop?.latitude),
      longitude: Number(stop?.longitude)
    }));

    if (
      stops.some((stop: any) =>
        !stop.address ||
        stop.address.length > 300 ||
        !Number.isFinite(stop.latitude) ||
        !Number.isFinite(stop.longitude)
      )
    ) {
      return json({ error: "Invalid stop details" }, 400);
    }

        // Dynamic service area validation from database
    const { data: serviceAreas, error: serviceAreaError } =
      await adminClient
        .from("zyvora_service_areas")
        .select(
          "name, min_latitude, max_latitude, min_longitude, max_longitude"
        )
        .eq("active", true);

    if (serviceAreaError) {
      console.error("Service area lookup error:", serviceAreaError);
      return json({
        error: "Service area information unavailable. Please try again."
      }, 500);
    }

    if (!serviceAreas || serviceAreas.length === 0) {
      return json({
        error: "Currently no active service area is available."
      }, 400);
    }

    const allPoints = [
      { latitude: pickupLat, longitude: pickupLng },
      ...stops.map((stop: any) => ({
        latitude: stop.latitude,
        longitude: stop.longitude
      })),
      { latitude: dropLat, longitude: dropLng }
    ];

    const validLocation = (point: any) =>
      serviceAreas.some((area: any) =>
        point.latitude >= area.min_latitude &&
        point.latitude <= area.max_latitude &&
        point.longitude >= area.min_longitude &&
        point.longitude <= area.max_longitude
      );

    if (allPoints.some((point) => !validLocation(point))) {
      return json({
        error: "Pickup, stops aur drop ZYVORA ke active service areas mein hone chahiye."
      }, 400);
    }
    for (let i = 1; i < allPoints.length; i++) {
      if (
        Math.abs(allPoints[i - 1].latitude - allPoints[i].latitude) < 0.000001 &&
        Math.abs(allPoints[i - 1].longitude - allPoints[i].longitude) < 0.000001
      ) {
        return json({
          error: "Pickup, stops aur drop ki locations alag honi chahiye."
        }, 400);
      }
    }

    // Road route through pickup, all stops and destination
    const routeCoordinates = allPoints
      .map((point) => `${point.longitude},${point.latitude}`)
      .join(";");

    const routeUrls = [
      "https://router.project-osrm.org/route/v1/driving/" +
      routeCoordinates + "?overview=false",

      "https://routing.openstreetmap.de/routed-car/route/v1/driving/" +
      routeCoordinates + "?overview=false"
    ];


    



    

    let distanceMeters = 0;

    for (const routeUrl of routeUrls) {
      let controller: AbortController | null = null;
      let timeout: ReturnType<typeof setTimeout> | null = null;

      try {
        controller = new AbortController();

        timeout = setTimeout(() => {
          controller?.abort();
        }, 12000);

        const response = await fetch(routeUrl, {
          signal: controller.signal
        });

        if (!response.ok) continue;

        const routeData = await response.json();
        const distance = Number(routeData.routes?.[0]?.distance);

        if (
          routeData.code === "Ok" &&
          Number.isFinite(distance) &&
          distance > 0
        ) {
          distanceMeters = distance;
          break;
        }
      } catch {
        continue;
      } finally {
        if (timeout) clearTimeout(timeout);
      }
    }

    if (!distanceMeters) {
      return json({
        error:
          "Road route nahi mila. Thodi der baad dobara try karein."
      }, 502);
    }

    const distanceKm = distanceMeters / 1000;

    // Fetch fare settings from database
    const { data: rate, error: rateError } =
      await adminClient
        .from("ride_fare_settings")
        .select("base_fare, per_km_fare, minimum_fare")
        .eq("ride_type", rideType)
        .single();

    if (rateError || !rate) {
      return json({
        error: "Fare settings unavailable"
      }, 500);
    }

    const baseFare = Number(rate.base_fare);
    const perKmFare = Number(rate.per_km_fare);
    const minimumFare = Number(rate.minimum_fare);

    if (
      !Number.isFinite(baseFare) ||
      !Number.isFinite(perKmFare) ||
      !Number.isFinite(minimumFare) ||
      baseFare < 0 ||
      perKmFare < 0 ||
      minimumFare < 0
    ) {
      return json({
        error: "Invalid fare settings"
      }, 500);
    }

        const estimatedFare = Number(
      (
        bookingType === "parcel"
          ? Math.max(
              48,
              48 + Math.max(0, distanceKm - 1) * perKmFare
            )
          : Math.max(
              minimumFare,
              baseFare + distanceKm * perKmFare
            )
      ).toFixed(2)
    );
    
    // Create ride with PIN hash
    let discountAmount = 0;

    const { data: ride, error: insertError } =
  await adminClient
    .from("rides")
    .insert({
      customer_id: userId,
      ride_type: rideType,
      booking_type: bookingType,
      parcel_type: bookingType === "parcel" ? parcelType : null,
      parcel_weight_kg: bookingType === "parcel" ? parcelWeight : null,
      parcel_size: bookingType === "parcel" ? parcelSize : null,
      parcel_notes: bookingType === "parcel" ? parcelNotes : null,
      parcel_is_fragile: bookingType === "parcel" ? parcelIsFragile : false,
      pickup_address: pickupAddress,
      drop_address: dropAddress,
      pickup_latitude: pickupLat,
      pickup_longitude: pickupLng,
      drop_latitude: dropLat,
      drop_longitude: dropLng,
      stops: stops,
      estimated_fare: estimatedFare,
      payment_method: paymentMethod,
      ride_pin_hash: ridePinHash,
      status: "requested"
    })
    .select("id, ride_type, booking_type, estimated_fare, status")
    .single();

if (insertError) {
  throw insertError;
}

    // Wallet booking: reserve the final fare atomically.
    // Promo redemption and wallet debit happen in one DB transaction.
    if (paymentMethod === "wallet") {
      const { data: walletResult, error: walletError } =
        await adminClient.rpc("zyvora_reserve_wallet_ride", {
          p_ride_id: ride.id,
          p_promo_code: promoCode || null
        });

      if (walletError || !walletResult?.success) {
        await adminClient
          .from("rides")
          .delete()
          .eq("id", ride.id)
          .eq("customer_id", userId);

        return json({
          error: walletError?.message ||
            "Insufficient wallet balance or wallet booking failed"
        }, 400);
      }

      discountAmount = Number(walletResult.discount_amount || 0);
      ride.estimated_fare = Number(walletResult.final_fare);
    }

    // Non-wallet promo redemption
    else if (promoCode) {
      const { data: promoResult, error: promoError } =
        await adminClient.rpc("zyvora_redeem_promo", {
          p_code: promoCode,
          p_customer_id: userId,
          p_ride_id: ride.id,
          p_ride_type: rideType,
          p_base_fare: estimatedFare,
          p_payment_method: paymentMethod
        });

      if (promoError || !promoResult?.success) {
        await adminClient
          .from("rides")
          .delete()
          .eq("id", ride.id)
          .eq("customer_id", userId);

        return json({
          error: promoError?.message ||
            "Promo code could not be applied"
        }, 400);
      }

      discountAmount = Number(promoResult.discount_amount);
      ride.estimated_fare = Number(promoResult.final_fare);
    }
        // Detect rapid customer bookings for fraud monitoring.
    // Fraud alert failure must never cancel a valid ride.
    try {
      const { error: fraudError } = await adminClient.rpc(
        "zyvora_detect_rapid_bookings",
        {
          p_customer_id: userId,
          p_ride_id: ride.id
        }
      );

      if (fraudError) {
        console.error("Fraud detection error:", fraudError);
      }
    } catch (fraudError) {
      console.error("Fraud monitoring failed:", fraudError);
    }
        // Automatically notify nearby eligible captains.
    // Dispatch failure must not cancel a successfully booked ride.
    try {
      const dispatchResponse = await fetch(
        `${supabaseUrl}/functions/v1/dispatch-ride`,
        {
          method: "POST",
          headers: {
            Authorization: authHeader,
            apikey: anonKey,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            ride_id: ride.id
          })
        }
      );

      if (!dispatchResponse.ok) {
        console.error(
          "Captain dispatch failed:",
          await dispatchResponse.text()
        );
      }
    } catch (dispatchError) {
      console.error("Captain dispatch error:", dispatchError);
    }
    // PIN is returned only to the authenticated booking customer
    return json({
      success: true,
      ride,
      ride_pin: ridePin,
      distance_km: Number(distanceKm.toFixed(2)),
      estimated_fare: Number(ride.estimated_fare),
      discount_amount: discountAmount,
      promo_code: promoCode || null
    });
  } catch (error) {
    return json({
      error: error instanceof Error
        ? error.message
        : "Ride booking failed"
    }, 500);
  }
});
