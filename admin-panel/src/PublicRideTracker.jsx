
import React, { useEffect, useState } from "react";
import { supabase } from "./supabase";

export default function PublicRideTracker({ token }) {
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("Loading live ride location...");
  const [lastUpdated, setLastUpdated] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadLocation() {
      const { data, error } = await supabase.rpc(
        "zyvora_public_ride_location",
        { p_share_token: token }
      );

      if (!active) return;

      if (error || !data || data.length === 0) {
        setLocation(null);
        setMessage(
          "This ride link is invalid, expired, revoked, or the trip has ended."
        );
        setLoading(false);
        return;
      }

      setLocation(data[0]);
      setMessage("");
      setLastUpdated(new Date());
      setLoading(false);
    }

    loadLocation();
    const timer = setInterval(loadLocation, 5000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [token]);

  const pageStyle = {
    minHeight: "100vh",
    background: "#f1f5f9",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    fontFamily: "Arial, sans-serif"
  };

  const cardStyle = {
    width: "100%",
    maxWidth: 440,
    background: "#ffffff",
    borderRadius: 20,
    padding: 24,
    boxShadow: "0 10px 35px rgba(15,23,42,0.10)"
  };

  return (
    <div style={pageStyle}>
      <div style={cardStyle}>
        <div style={{
          background: "#101827",
          color: "#ffffff",
          padding: 18,
          borderRadius: 14,
          textAlign: "center"
        }}>
          <h1 style={{ margin: 0, letterSpacing: 2 }}>ZYVORA</h1>
          <p style={{ marginBottom: 0, color: "#cbd5e1" }}>
            LIVE RIDE SHARING
          </p>
        </div>

        <h2 style={{ color: "#0f172a", marginTop: 25 }}>
          Trip Location
        </h2>

        {loading && <p>{message}</p>}

        {!loading && !location && (
          <div style={{
            background: "#fff7ed",
            color: "#9a3412",
            padding: 15,
            borderRadius: 10,
            lineHeight: 1.5
          }}>
            {message}
          </div>
        )}

        {location && (
          <>
            <div style={{
              background: "#ecfdf5",
              color: "#166534",
              padding: 14,
              borderRadius: 10,
              marginTop: 15
            }}>
              <strong>● LIVE LOCATION</strong>
              <p style={{ marginBottom: 0 }}>
                Ride status: {location.ride_status}
              </p>
            </div>

            <p style={{ color: "#475569", marginTop: 20 }}>
              Captain's current coordinates
            </p>

            <p style={{ fontWeight: "bold", color: "#0f172a" }}>
              Latitude: {location.latitude}
            </p>

            <p style={{ fontWeight: "bold", color: "#0f172a" }}>
              Longitude: {location.longitude}
            </p>

            <a
              href={`https://www.google.com/maps?q=${location.latitude},${location.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "block",
                textAlign: "center",
                background: "#1d4ed8",
                color: "#ffffff",
                padding: 15,
                borderRadius: 10,
                textDecoration: "none",
                fontWeight: "bold",
                marginTop: 20
              }}
            >
              Open Live Location in Google Maps
            </a>

            <p style={{
              color: "#64748b",
              fontSize: 12,
              marginTop: 18,
              textAlign: "center"
            }}>
              Last updated: {lastUpdated?.toLocaleTimeString("en-IN")}
              <br />
              Location refreshes every 5 seconds.
            </p>
          </>
        )}

        <p style={{
          textAlign: "center",
          color: "#94a3b8",
          fontSize: 12,
          marginTop: 25
        }}>
          Shared securely by ZYVORA
        </p>
      </div>
    </div>
  );
}
