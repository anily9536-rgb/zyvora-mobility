
import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  StyleSheet
} from "react-native";

export default function App() {
  const [online, setOnline] = useState(false);
  const [rideStatus, setRideStatus] = useState("No active ride");

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#102C3D" barStyle="light-content" />

      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>ZYVORA</Text>
          <Text style={styles.subtitle}>CAPTAIN PARTNER</Text>
        </View>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>C</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.greeting}>
          <Text style={styles.greetingTitle}>Welcome, Captain!</Text>
          <Text style={styles.greetingSubtitle}>
            Your next journey starts here.
          </Text>
        </View>

        <View style={styles.statusCard}>
          <View style={styles.statusTop}>
            <View>
              <Text style={styles.statusLabel}>YOUR AVAILABILITY</Text>
              <Text style={styles.statusTitle}>
                {online ? "You are Online" : "You are Offline"}
              </Text>
              <Text style={styles.statusDescription}>
                {online
                  ? "You are ready to receive ride requests."
                  : "Go online when you are ready to drive."}
              </Text>
            </View>
            <View style={[
              styles.statusIndicator,
              online && styles.onlineIndicator
            ]} />
          </View>

          <TouchableOpacity
            style={[
              styles.onlineButton,
              online && styles.offlineButton
            ]}
            onPress={() => setOnline(!online)}
          >
            <Text style={styles.onlineButtonText}>
              {online ? "GO OFFLINE" : "GO ONLINE"}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Today's Performance</Text>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statIcon}>₹</Text>
            <Text style={styles.statValue}>₹0</Text>
            <Text style={styles.statLabel}>Today's Earnings</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statIcon}>↗</Text>
            <Text style={styles.statValue}>0</Text>
            <Text style={styles.statLabel}>Completed Rides</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Ride Requests</Text>

        <View style={styles.requestCard}>
          <View style={styles.requestIcon}>
            <Text style={{ fontSize: 25 }}>🚕</Text>
          </View>
          <Text style={styles.emptyTitle}>
            {online ? "Waiting for ride requests" : "You are currently offline"}
          </Text>
          <Text style={styles.emptyDescription}>
            {online
              ? "New ride requests will appear here when dispatch is connected."
              : "Go online to become available for rides."}
          </Text>
        </View>

        <Text style={styles.sectionTitle}>Current Ride</Text>

        <View style={styles.currentRideCard}>
          <Text style={styles.rideStatusLabel}>RIDE STATUS</Text>
          <Text style={styles.rideStatus}>{rideStatus}</Text>
          <Text style={styles.rideHint}>
            Your assigned ride details will appear here.
          </Text>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            ZYVORA Captain · Every Ride. Every Journey.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F4F7FA"
  },
  header: {
    backgroundColor: "#102C3D",
    paddingHorizontal: 21,
    paddingTop: 18,
    paddingBottom: 22,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  logo: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: 3
  },
  subtitle: {
    color: "#9DDCD4",
    fontSize: 10,
    marginTop: 4,
    letterSpacing: 1.5
  },
  avatar: {
    height: 42,
    width: 42,
    borderRadius: 21,
    backgroundColor: "#D8F7F1",
    justifyContent: "center",
    alignItems: "center"
  },
  avatarText: {
    fontSize: 18,
    fontWeight: "900",
    color: "#087C70"
  },
  greeting: {
    padding: 21
  },
  greetingTitle: {
    color: "#172B3B",
    fontSize: 23,
    fontWeight: "900"
  },
  greetingSubtitle: {
    color: "#7E8B9B",
    fontSize: 13,
    marginTop: 6
  },
  statusCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    borderRadius: 15,
    padding: 19,
    elevation: 2
  },
  statusTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  statusLabel: {
    color: "#8793A1",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1
  },
  statusTitle: {
    color: "#172B3B",
    fontSize: 20,
    fontWeight: "900",
    marginTop: 9
  },
  statusDescription: {
    color: "#8491A0",
    fontSize: 11,
    marginTop: 5
  },
  statusIndicator: {
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: "#AAB3BD"
  },
  onlineIndicator: {
    backgroundColor: "#12A58F"
  },
  onlineButton: {
    backgroundColor: "#12A58F",
    borderRadius: 10,
    padding: 15,
    alignItems: "center",
    marginTop: 19
  },
  offlineButton: {
    backgroundColor: "#D85B5B"
  },
  onlineButtonText: {
    color: "#FFFFFF",
    fontWeight: "900",
    fontSize: 13,
    letterSpacing: 1
  },
  sectionTitle: {
    color: "#172B3B",
    fontSize: 17,
    fontWeight: "900",
    marginHorizontal: 19,
    marginTop: 25,
    marginBottom: 13
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginHorizontal: 16
  },
  statCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    padding: 17,
    borderRadius: 13,
    elevation: 1
  },
  statIcon: {
    color: "#12A58F",
    fontSize: 22,
    fontWeight: "900"
  },
  statValue: {
    color: "#172B3B",
    fontSize: 23,
    fontWeight: "900",
    marginTop: 8
  },
  statLabel: {
    color: "#8793A1",
    fontSize: 11,
    marginTop: 5
  },
  requestCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    borderRadius: 13,
    padding: 24,
    alignItems: "center"
  },
  requestIcon: {
    width: 55,
    height: 55,
    borderRadius: 28,
    backgroundColor: "#EAF8F5",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 13
  },
  emptyTitle: {
    color: "#172B3B",
    fontWeight: "800",
    fontSize: 14
  },
  emptyDescription: {
    color: "#8793A1",
    textAlign: "center",
    fontSize: 11,
    lineHeight: 17,
    marginTop: 7
  },
  currentRideCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    padding: 18,
    borderRadius: 13
  },
  rideStatusLabel: {
    color: "#8793A1",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1
  },
  rideStatus: {
    color: "#172B3B",
    fontSize: 18,
    fontWeight: "900",
    marginTop: 8
  },
  rideHint: {
    color: "#8793A1",
    fontSize: 11,
    marginTop: 6
  },
  footer: {
    padding: 25,
    alignItems: "center"
  },
  footerText: {
    color: "#98A3AF",
    fontSize: 10
  }
});
