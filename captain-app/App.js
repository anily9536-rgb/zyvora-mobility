
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  StyleSheet,
  Alert
} from "react-native";
import * as ImagePicker from "expo-image-picker";

const documentList = [
  { key: "aadhaarFront", title: "Aadhaar Card - Front Photo" },
  { key: "aadhaarBack", title: "Aadhaar Card - Back Photo" },
  { key: "pan", title: "PAN Card Photo" },
  { key: "rc", title: "Vehicle RC Photo" },
  { key: "puc", title: "PUC Certificate Photo" },
  { key: "dl", title: "Driving Licence Photo" }
];

export default function App() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [vehicleType, setVehicleType] = useState("Bike");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [documents, setDocuments] = useState({});

  const pickDocument = async (key) => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission required",
          "Please allow gallery access to select your document."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 0.8
      });

      if (!result.canceled && result.assets?.length) {
        setDocuments((previous) => ({
          ...previous,
          [key]: result.assets[0]
        }));
      }
    } catch (error) {
      Alert.alert("Error", "Could not open your gallery.");
    }
  };

  const checkForm = () => {
    if (
      !name.trim() ||
      !phone.trim() ||
      !email.trim() ||
      !password ||
      !vehicleNumber.trim() ||
      !licenseNumber.trim()
    ) {
      Alert.alert("Missing details", "Please fill in all registration details.");
      return;
    }

    if (!/^[0-9]{10}$/.test(phone.trim())) {
      Alert.alert("Invalid mobile number", "Enter a valid 10-digit mobile number.");
      return;
    }

    if (password.length < 8) {
      Alert.alert("Weak password", "Password must contain at least 8 characters.");
      return;
    }

    const missing = documentList.filter(
      (item) => !documents[item.key]
    );

    if (missing.length) {
      Alert.alert(
        "Documents required",
        "Please upload all six required documents."
      );
      return;
    }

    Alert.alert(
      "Registration form ready",
      "All details and documents have been selected. Secure registration and document upload will be enabled after backend setup. Nothing has been submitted or uploaded yet."
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#102C3D" barStyle="light-content" />

      <View style={styles.header}>
        <Text style={styles.logo}>ZYVORA</Text>
        <Text style={styles.subtitle}>CAPTAIN PARTNER REGISTRATION</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.heading}>Become a Captain</Text>
        <Text style={styles.description}>
          Register with ZYVORA and submit your details for verification.
        </Text>

        <Text style={styles.sectionTitle}>Personal Details</Text>

        <Text style={styles.label}>Full Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your full name"
          value={name}
          onChangeText={setName}
        />

        <Text style={styles.label}>Mobile Number *</Text>
        <TextInput
          style={styles.input}
          placeholder="10-digit mobile number"
          keyboardType="phone-pad"
          maxLength={10}
          value={phone}
          onChangeText={setPhone}
        />

        <Text style={styles.label}>Email Address *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your email"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />

        <Text style={styles.label}>Create Password *</Text>
        <TextInput
          style={styles.input}
          placeholder="Minimum 8 characters"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <Text style={styles.sectionTitle}>Vehicle Details</Text>

        <Text style={styles.label}>Select Vehicle Type *</Text>
        <View style={styles.vehicleRow}>
          {["Bike", "Auto", "Cab"].map((type) => (
            <TouchableOpacity
              key={type}
              style={[
                styles.vehicleButton,
                vehicleType === type && styles.vehicleSelected
              ]}
              onPress={() => setVehicleType(type)}
            >
              <Text
                style={[
                  styles.vehicleText,
                  vehicleType === type && styles.vehicleTextSelected
                ]}
              >
                {type}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Vehicle Registration Number *</Text>
        <TextInput
          style={styles.input}
          placeholder="Example: GJ01AB1234"
          autoCapitalize="characters"
          value={vehicleNumber}
          onChangeText={setVehicleNumber}
        />

        <Text style={styles.label}>Driving Licence Number *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter licence number"
          autoCapitalize="characters"
          value={licenseNumber}
          onChangeText={setLicenseNumber}
        />

        <Text style={styles.sectionTitle}>Upload Documents</Text>
        <Text style={styles.description}>
          Select clear photos of all six documents. Each document is required.
        </Text>

        {documentList.map((item, index) => (
          <View style={styles.documentCard} key={item.key}>
            <View style={styles.documentInfo}>
              <Text style={styles.documentTitle}>
                {index + 1}. {item.title}
              </Text>
              <Text style={styles.documentStatus}>
                {documents[item.key]
                  ? "Photo selected"
                  : "No photo selected"}
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.uploadButton,
                documents[item.key] && styles.uploadedButton
              ]}
              onPress={() => pickDocument(item.key)}
            >
              <Text style={styles.uploadButtonText}>
                {documents[item.key] ? "Change Photo" : "Upload Photo"}
              </Text>
            </TouchableOpacity>
          </View>
        ))}

        <View style={styles.privacyBox}>
          <Text style={styles.privacyTitle}>Document Privacy</Text>
          <Text style={styles.privacyText}>
            Your identity and vehicle documents must be stored privately
            and made available only to authorised verification staff.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.submitButton}
          onPress={checkForm}
        >
          <Text style={styles.submitText}>CHECK REGISTRATION DETAILS</Text>
        </TouchableOpacity>

        <Text style={styles.footer}>
          ZYVORA Captain · Every Ride. Every Journey.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F6FA"
  },
  header: {
    backgroundColor: "#102C3D",
    padding: 22,
    paddingTop: 27
  },
  logo: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "900",
    letterSpacing: 3
  },
  subtitle: {
    color: "#9DDCD4",
    fontSize: 11,
    marginTop: 5,
    letterSpacing: 1.2
  },
  content: {
    padding: 19,
    paddingBottom: 40
  },
  heading: {
    color: "#172B3B",
    fontSize: 25,
    fontWeight: "900",
    marginTop: 5
  },
  description: {
    color: "#82909E",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
    marginBottom: 13
  },
  sectionTitle: {
    color: "#087F73",
    fontSize: 18,
    fontWeight: "900",
    marginTop: 24,
    marginBottom: 12
  },
  label: {
    color: "#344454",
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 7,
    marginTop: 12
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DCE3E9",
    borderRadius: 11,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 14,
    color: "#172B3B"
  },
  vehicleRow: {
    flexDirection: "row",
    gap: 10
  },
  vehicleButton: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DCE3E9",
    borderRadius: 10,
    padding: 14,
    alignItems: "center"
  },
  vehicleSelected: {
    backgroundColor: "#DDF6F0",
    borderColor: "#12A58F"
  },
  vehicleText: {
    color: "#526170",
    fontWeight: "800"
  },
  vehicleTextSelected: {
    color: "#087F73"
  },
  documentCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    marginTop: 11,
    borderWidth: 1,
    borderColor: "#E2E8ED"
  },
  documentInfo: {
    marginBottom: 12
  },
  documentTitle: {
    color: "#26394A",
    fontSize: 14,
    fontWeight: "800"
  },
  documentStatus: {
    color: "#82909E",
    fontSize: 12,
    marginTop: 5
  },
  uploadButton: {
    backgroundColor: "#102C3D",
    borderRadius: 9,
    padding: 12,
    alignItems: "center"
  },
  uploadedButton: {
    backgroundColor: "#087F73"
  },
  uploadButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800"
  },
  privacyBox: {
    backgroundColor: "#E8F5F2",
    borderRadius: 12,
    padding: 15,
    marginTop: 22
  },
  privacyTitle: {
    color: "#087F73",
    fontWeight: "900",
    fontSize: 14
  },
  privacyText: {
    color: "#526B69",
    fontSize: 12,
    lineHeight: 19,
    marginTop: 6
  },
  submitButton: {
    backgroundColor: "#12A58F",
    borderRadius: 11,
    padding: 17,
    alignItems: "center",
    marginTop: 22
  },
  submitText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 0.5
  },
  footer: {
    color: "#9AA5AF",
    fontSize: 11,
    textAlign: "center",
    marginTop: 25
  }
});
