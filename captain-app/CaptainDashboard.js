
import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  StyleSheet,
  RefreshControl
} from "react-native";
import { supabase } from "./supabase";

export default function CaptainDashboard({ session, onLogout }) {
  const [profile, setProfile] = useState(null);
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const captainId = session?.user?.id;

  const loadDashboard = useCallback(async () => {
    if (!captainId) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("captain_profiles")
        .select("id, verification_status, is_online, vehicle_type, vehicle_number")
        .eq("id", captainId)
        .single();

      if (error) throw error;

      setProfile(data);

      if (data.verification_status === "approved" && data.is_online) {
        const { data: available, error: rideError } =
          await supabase.rpc("captain_available_rides");

        if (rideError) throw rideError;

        setRides(available || []);
      } else {
        setRides([]);
      }
    } catch (error) {
      Alert.alert("Dashboard Error", error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [captainId]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const refresh = () => {
    setRefreshing(true);
    loadDashboard();
  };

  const changeOnlineStatus = async () => {
    if (busy || !profile) return;

    const nextStatus = !profile.is_online;

    if (nextStatus && profile.verification_status !== "approved") {
      Alert.alert(
        "Verification Pending",
        "Admin approval is required before going online."
      );
      return;
    }

    try {
      setBusy(true);

      const { error } = await supabase.rpc("captain_set_online", {
        p_is_online: nextStatus
      });

      if (error) throw error;

      await loadDashboard();

      Alert.alert(
        "Status Updated",
        nextStatus ? "You are now online." : "You are now offline."
      );
    } catch (error) {
      Alert.alert("Status Error", error.message);
    } finally {
      setBusy(false);
    }
  };

  const acceptRide = async (rideId) => {
    if (busy) return;

    try {
      setBusy(true);

      const { error } = await supabase.rpc("captain_accept_ride", {
        p_ride_id: rideId
      });

      if (error) throw error;

      Alert.alert("Ride Accepted", "The ride has been assigned to you.");

      await loadDashboard();
    } catch (error) {
      Alert.alert(
        "Unable to Accept",
        error.message || "This ride may have been accepted by another captain."
      );
      await loadDashboard();
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#12A58F" />
        <Text style={styles.loadingText}>Loading Captain Dashboard...</Text>
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={styles.center}>
        <Text style={styles.heading}>Captain Profile Not Found</Text>
        <Text style={styles.muted}>
          Please complete your captain registration.
        </Text>
        <TouchableOpacity style={styles.button} onPress={onLogout}>
          <Text style={styles.buttonText}>LOGOUT</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const approved = profile.verification_status === "approved";

  const statusColor =
    profile.verification_status === "approved"
      ? "#087F73"
      : profile.verification_status === "rejected"
        ? "#C0392B"
        : "#B7791F";

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>ZYVORA</Text>
          <Text style={styles.headerSub}>CAPTAIN DASHBOARD</Text>
        </View>

        <TouchableOpacity onPress={onLogout}>
          <Text style={styles.logout}>LOGOUT</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
      >
        <Text style={styles.welcome}>Welcome, Captain!</Text>

        <View style={styles.statusCard}>
          <Text style={styles.cardLabel}>VERIFICATION STATUS</Text>
          <Text style={[styles.status, { color: statusColor }]}>
            {(profile.verification_status || "pending").toUpperCase()}
          </Text>

          {!approved && (
            <Text style={styles.muted}>
              Your documents are waiting for Admin verification.
              You cannot go online until approval.
            </Text>
          )}
        </View>

        <View style={styles.vehicleCard}>
          <Text style={styles.cardLabel}>YOUR VEHICLE</Text>
          <Text style={styles.vehicle}>
            {profile.vehicle_type || "Not available"}
          </Text>
          <Text style={styles.muted}>
            {profile.vehicle_number || ""}
          </Text>
        </View>

        <View style={styles.onlineCard}>
          <Text style={styles.cardLabel}>CAPTAIN AVAILABILITY</Text>

          <Text style={styles.onlineStatus}>
            {profile.is_online ? "YOU ARE ONLINE" : "YOU ARE OFFLINE"}
          </Text>

          <TouchableOpacity
            style={[
              styles.onlineButton,
              profile.is_online ? styles.offlineButton : styles.goOnlineButton,
              (!approved || busy) && styles.disabled
            ]}
            onPress={changeOnlineStatus}
            disabled={!approved || busy}
          >
            {busy ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>
                {profile.is_online ? "GO OFFLINE" : "GO ONLINE"}
              </Text>
            )}
          </TouchableOpacity>

          {!approved && (
            <Text style={styles.muted}>
              Online mode unlocks after Admin approval.
            </Text>
          )}
        </View>

        <View style={styles.rideHeader}>
          <Text style={styles.sectionTitle}>Available Rides</Text>
          <TouchableOpacity onPress={refresh}>
            <Text style={styles.refreshText}>REFRESH</Text>
          </TouchableOpacity>
        </View>

        {!approved ? (
          <Text style={styles.empty}>
            Complete verification to receive rides.
          </Text>
        ) : !profile.is_online ? (
          <Text style={styles.empty}>
            Go online to see available ride requests.
          </Text>
        ) : rides.length === 0 ? (
          <Text style={styles.empty}>
            No ride requests available right now.
          </Text>
        ) : (
          rides.map((ride) => (
            <View style={styles.rideCard} key={ride.id}>
              <Text style={styles.rideTitle}>New Ride Request</Text>

              <Text style={styles.rideLabel}>PICKUP</Text>
              <Text style={styles.rideAddress}>
                {ride.pickup_address || "Pickup location"}
              </Text>

              <Text style={styles.rideLabel}>DROP</Text>
              <Text style={styles.rideAddress}>
                {ride.drop_address || "Drop location"}
              </Text>

              <Text style={styles.muted}>
                Vehicle: {ride.ride_type || profile.vehicle_type}
              </Text>

              {ride.estimated_fare != null && (
                <Text style={styles.fare}>
                  Estimated Fare: ₹{Number(ride.estimated_fare).toFixed(2)}
                </Text>
              )}

              <TouchableOpacity
                style={[styles.acceptButton, busy && styles.disabled]}
                onPress={() => acceptRide(ride.id)}
                disabled={busy}
              >
                <Text style={styles.buttonText}>ACCEPT RIDE</Text>
              </TouchableOpacity>
            </View>
          ))
        )}

        <Text style={styles.footer}>
          ZYVORA Captain · Every Ride. Every Journey.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F3F6FA" },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 25
  },
  header: {
    backgroundColor: "#102C3D",
    padding: 22,
    paddingTop: 30,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  logo: {
    color: "#FFFFFF",
    fontSize: 25,
    fontWeight: "900",
    letterSpacing: 3
  },
  headerSub: { color: "#9DDCD4", fontSize: 10, marginTop: 5 },
  logout: { color: "#FFFFFF", fontWeight: "900" },
  content: { padding: 18, paddingBottom: 40 },
  welcome: {
    color: "#172B3B",
    fontSize: 23,
    fontWeight: "900",
    marginBottom: 18
  },
  statusCard: {
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 14,
    marginBottom: 14
  },
  cardLabel: { color: "#82909E", fontSize: 11, fontWeight: "900" },
  status: { fontSize: 22, fontWeight: "900", marginTop: 10 },
  muted: {
    color: "#82909E",
    fontSize: 12,
    lineHeight: 19,
    marginTop: 7
  },
  vehicleCard: {
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 14,
    marginBottom: 14
  },
  vehicle: {
    color: "#172B3B",
    fontSize: 21,
    fontWeight: "900",
    marginTop: 8
  },
  onlineCard: {
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 14,
    marginBottom: 23
  },
  onlineStatus: {
    color: "#172B3B",
    fontSize: 19,
    fontWeight: "900",
    marginTop: 10
  },
  onlineButton: {
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 15
  },
  goOnlineButton: { backgroundColor: "#12A58F" },
  offlineButton: { backgroundColor: "#C0392B" },
  disabled: { opacity: 0.5 },
  button: {
    backgroundColor: "#102C3D",
    padding: 15,
    borderRadius: 10,
    marginTop: 20
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "900",
    textAlign: "center"
  },
  rideHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  sectionTitle: {
    color: "#172B3B",
    fontSize: 20,
    fontWeight: "900"
  },
  refreshText: { color: "#087F73", fontWeight: "900" },
  empty: {
    color: "#82909E",
    backgroundColor: "#FFFFFF",
    padding: 20,
    borderRadius: 12,
    marginTop: 14,
    textAlign: "center",
    lineHeight: 21
  },
  rideCard: {
    backgroundColor: "#FFFFFF",
    padding: 17,
    borderRadius: 14,
    marginTop: 14,
    borderWidth: 1,
    borderColor: "#DCE5EA"
  },
  rideTitle: {
    color: "#087F73",
    fontSize: 17,
    fontWeight: "900",
    marginBottom: 14
  },
  rideLabel: {
    color: "#82909E",
    fontSize: 10,
    fontWeight: "900",
    marginTop: 8
  },
  rideAddress: {
    color: "#172B3B",
    fontSize: 14,
    fontWeight: "700",
    marginTop: 4
  },
  fare: {
    color: "#087F73",
    fontSize: 16,
    fontWeight: "900",
    marginTop: 10
  },
  acceptButton: {
    backgroundColor: "#12A58F",
    padding: 15,
    borderRadius: 10,
    marginTop: 17
  },
  footer: {
    color: "#9AA5AF",
    fontSize: 11,
    textAlign: "center",
    marginTop: 30
  },
  heading: { fontSize: 20, fontWeight: "900", color: "#172B3B" },
  loadingText: { marginTop: 12, color: "#526170" }
});
