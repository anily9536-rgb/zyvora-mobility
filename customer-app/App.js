
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  StyleSheet
} from "react-native";

const rideTypes = [
  { id: "Bike", icon: "🏍️", name: "Bike", detail: "Quick & affordable" },
  { id: "Auto", icon: "🛺", name: "Auto", detail: "Comfortable city ride" },
  { id: "Cab", icon: "🚕", name: "Cab", detail: "Travel with comfort" }
];

export default function App() {
  const [pickup, setPickup] = useState("");
  const [destination, setDestination] = useState("");
  const [selectedRide, setSelectedRide] = useState("Bike");

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#102C3D" barStyle="light-content" />

      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>ZYVORA</Text>
          <Text style={styles.tagline}>Every Ride. Every Journey.</Text>
        </View>
        <TouchableOpacity style={styles.profile}>
          <Text style={styles.profileText}>👤</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.welcome}>
          <Text style={styles.welcomeTitle}>Where are you going?</Text>
          <Text style={styles.welcomeSubtitle}>
            Book your ride in just a few steps.
          </Text>
        </View>

        <View style={styles.locationCard}>
          <View style={styles.locationRow}>
            <Text style={styles.locationIcon}>●</Text>
            <View style={styles.locationInput}>
              <Text style={styles.inputLabel}>PICKUP LOCATION</Text>
              <TextInput
                value={pickup}
                onChangeText={setPickup}
                placeholder="Enter pickup location"
                placeholderTextColor="#929CAA"
                style={styles.input}
              />
            </View>
          </View>

          <View style={styles.locationDivider} />

          <View style={styles.locationRow}>
            <Text style={styles.destinationIcon}>●</Text>
            <View style={styles.locationInput}>
              <Text style={styles.inputLabel}>DROP LOCATION</Text>
              <TextInput
                value={destination}
                onChangeText={setDestination}
                placeholder="Where do you want to go?"
                placeholderTextColor="#929CAA"
                style={styles.input}
              />
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Choose your ride</Text>

        {rideTypes.map((ride) => (
          <TouchableOpacity
            key={ride.id}
            style={[
              styles.rideCard,
              selectedRide === ride.id && styles.selectedRide
            ]}
            onPress={() => setSelectedRide(ride.id)}
          >
            <Text style={styles.rideIcon}>{ride.icon}</Text>
            <View style={styles.rideInfo}>
              <Text style={styles.rideName}>{ride.name}</Text>
              <Text style={styles.rideDetail}>{ride.detail}</Text>
            </View>
            <View style={[
              styles.radio,
              selectedRide === ride.id && styles.radioSelected
            ]}>
              {selectedRide === ride.id && <View style={styles.radioDot} />}
            </View>
          </TouchableOpacity>
        ))}

        <TouchableOpacity
          style={styles.bookButton}
          onPress={() => {
            if (!pickup.trim() || !destination.trim()) {
              alert("Please enter pickup and drop locations.");
              return;
            }
            alert(
              "Your " + selectedRide +
              " booking details are ready. Booking service will be connected next."
            );
          }}
        >
          <Text style={styles.bookButtonText}>Continue with {selectedRide}</Text>
        </TouchableOpacity>

        <Text style={styles.bottomNote}>
          Safe rides. Simple journeys. Powered by ZYVORA.
        </Text>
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
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 22,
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
  tagline: {
    color: "#9DDCD4",
    fontSize: 11,
    marginTop: 4
  },
  profile: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center"
  },
  profileText: {
    fontSize: 20
  },
  welcome: {
    paddingHorizontal: 20,
    paddingTop: 25,
    paddingBottom: 18
  },
  welcomeTitle: {
    fontSize: 23,
    fontWeight: "800",
    color: "#142B3A"
  },
  welcomeSubtitle: {
    color: "#788696",
    fontSize: 13,
    marginTop: 7
  },
  locationCard: {
    marginHorizontal: 16,
    backgroundColor: "#FFFFFF",
    padding: 17,
    borderRadius: 15,
    elevation: 2
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13
  },
  locationIcon: {
    color: "#16A58F",
    fontSize: 19
  },
  destinationIcon: {
    color: "#E69A39",
    fontSize: 19
  },
  locationInput: {
    flex: 1
  },
  inputLabel: {
    color: "#8491A0",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1
  },
  input: {
    color: "#172B3B",
    fontSize: 14,
    paddingVertical: 7
  },
  locationDivider: {
    height: 1,
    backgroundColor: "#E9EDF2",
    marginVertical: 13,
    marginLeft: 31
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#172B3B",
    marginHorizontal: 20,
    marginTop: 27,
    marginBottom: 13
  },
  rideCard: {
    marginHorizontal: 16,
    marginBottom: 11,
    padding: 15,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E7ECF1",
    borderRadius: 13,
    flexDirection: "row",
    alignItems: "center"
  },
  selectedRide: {
    borderColor: "#16A58F",
    backgroundColor: "#F0FBF8"
  },
  rideIcon: {
    fontSize: 30,
    marginRight: 15
  },
  rideInfo: {
    flex: 1
  },
  rideName: {
    color: "#172B3B",
    fontSize: 15,
    fontWeight: "800"
  },
  rideDetail: {
    color: "#8793A1",
    fontSize: 11,
    marginTop: 4
  },
  radio: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: "#B9C5D0",
    justifyContent: "center",
    alignItems: "center"
  },
  radioSelected: {
    borderColor: "#16A58F"
  },
  radioDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: "#16A58F"
  },
  bookButton: {
    marginHorizontal: 16,
    marginTop: 17,
    padding: 17,
    backgroundColor: "#12A58F",
    borderRadius: 12,
    alignItems: "center"
  },
  bookButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800"
  },
  bottomNote: {
    color: "#98A3AF",
    textAlign: "center",
    fontSize: 11,
    marginTop: 23,
    marginBottom: 30
  }
});
