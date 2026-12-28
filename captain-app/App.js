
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
  { key: "aadhaarFront", title: "Aadhaar Card - Front Photo", type: "gallery" },
  { key: "aadhaarBack", title: "Aadhaar Card - Back Photo", type: "gallery" },
  { key: "pan", title: "PAN Card Photo", type: "gallery" },
  { key: "rc", title: "Vehicle RC Photo", type: "gallery" },
  { key: "puc", title: "PUC Certificate Photo", type: "gallery" },
  { key: "dl", title: "Driving Licence Photo", type: "gallery" },
  { key: "selfie", title: "Captain Selfie", type: "camera" },
  { key: "bikeFront", title: "Bike Front Photo", type: "gallery" },
  { key: "bikeBack", title: "Bike Back Photo", type: "gallery" }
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

  const pickDocument = async (key, type) => {
    try {
      let result;

      if (type === "camera") {
        const permission =
          await ImagePicker.requestCameraPermissionsAsync();

        if (!permission.granted) {
          Alert.alert(
            "Camera Permission",
            "Please allow camera access to take your selfie."
          );
          return;
        }

        result = await ImagePicker.launchCameraAsync({
          cameraType: ImagePicker.CameraType.front,
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8
        });
      } else {
        const permission =
          await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
          Alert.alert(
            "Gallery Permission",
            "Please allow gallery access to select your photo."
          );
          return;
        }

        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsEditing: true,
          quality: 0.8
        });
      }

      if (!result.canceled && result.assets?.length) {
        setDocuments((previous) => ({
          ...previous,
          [key]: result.assets[0]
        }));
      }
    } catch (error) {
      Alert.alert("Error", "Unable to select or capture photo.");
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
      Alert.alert("Missing Details", "Please fill in all registration details.");
      return;
    }

    if (!/^[0-9]{10}$/.test(phone.trim())) {
      Alert.alert("Invalid Mobile", "Enter a valid 10-digit mobile number.");
      return;
    }

    if (password.length < 8) {
      Alert.alert("Weak Password", "Password must contain at least 8 characters.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      Alert.alert("Invalid Email", "Please enter a valid email address.");
      return;
    }

    const missing = documentList.filter(
      (item) => !documents[item.key]
    );

    if (missing.length > 0) {
      Alert.alert(
        "Documents Required",
        "Please complete all 9 photo uploads:\n\n" +
          missing.map((item) => "• " + item.title).join("\n")
      );
      return;
    }

    Alert.alert(
      "Registration Ready",
      "All details and 9 photos have been selected.\n\nSecure registration and document upload will be connected in the next step. Nothing has been submitted or uploaded yet."
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#102C3D" barStyle="light-content" />

      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>ZYVORA</Text>
          <Text style={styles.subtitle}>
            CAPTAIN PARTNER REGISTRATION
          </Text>
        </View>
        <View style={styles.headerBadge}>
          <Text style={styles.headerBadgeText}>CAPTAIN</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.heading}>Become a Captain</Text>
        <Text style={styles.description}>
          Join ZYVORA and start your journey. Complete your details
          and upload all required documents for verification.
        </Text>

        <View style={styles.progressCard}>
          <Text style={styles.progressTitle}>Registration Checklist</Text>
          <Text style={styles.progressText}>
            Personal details + Vehicle details + 9 photos
          </Text>
        </View>

        <Text style={styles.sectionTitle}>01. Personal Details</Text>

        <Text style={styles.label}>Full Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your full name"
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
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

        <Text style={styles.sectionTitle}>02. Vehicle Details</Text>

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

        <Text style={styles.sectionTitle}>03. Identity Documents</Text>
        <Text style={styles.description}>
          Upload clear and readable photos of your identity and
          vehicle documents.
        </Text>

        {documentList.slice(0, 6).map((item, index) => (
          <DocumentUpload
            key={item.key}
            item={item}
            index={index + 1}
            selected={!!documents[item.key]}
            onPress={() => pickDocument(item.key, item.type)}
          />
        ))}

        <Text style={styles.sectionTitle}>04. Selfie Verification</Text>
        <Text style={styles.description}>
          Take a clear front-facing selfie. Keep your face visible.
        </Text>

        <DocumentUpload
          item={documentList[6]}
          index={7}
          selected={!!documents.selfie}
          onPress={() => pickDocument("selfie", "camera")}
        />

        <Text style={styles.sectionTitle}>05. Vehicle Photos</Text>
        <Text style={styles.description}>
          Upload clear photos showing the front and back of your vehicle.
        </Text>

        {documentList.slice(7).map((item, index) => (
          <DocumentUpload
            key={item.key}
            item={item}
            index={index + 8}
            selected={!!documents[item.key]}
            onPress={() => pickDocument(item.key, item.type)}
          />
        ))}

        <View style={styles.privacyBox}>
          <Text style={styles.privacyTitle}>Document Security</Text>
          <Text style={styles.privacyText}>
            Your Aadhaar, PAN, licence and vehicle documents must
            be stored in private storage. Only authorised verification
            staff should be able to access them.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.submitButton}
          onPress={checkForm}
          activeOpacity={0.85}
        >
          <Text style={styles.submitText}>
            CHECK REGISTRATION DETAILS
          </Text>
        </TouchableOpacity>

        <Text style={styles.footer}>
          ZYVORA Captain · Every Ride. Every Journey.
        </Text>
      </ScrollView>
    </View>
  );
}

function DocumentUpload({ item, index, selected, onPress }) {
  return (
    <View style={styles.documentCard}>
      <View style={styles.documentTop}>
        <View style={styles.numberCircle}>
          <Text style={styles.numberText}>{index}</Text>
        </View>

        <View style={styles.documentInfo}>
          <Text style={styles.documentTitle}>{item.title}</Text>
          <Text
            style={[
              styles.documentStatus,
              selected && styles.selectedStatus
            ]}
          >
            {selected ? "Photo selected ✓" : "Photo not selected"}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={[
          styles.uploadButton,
          selected && styles.uploadedButton
        ]}
        onPress={onPress}
      >
        <Text style={styles.uploadButtonText}>
          {selected
            ? "CHANGE PHOTO"
            : item.type === "camera"
              ? "OPEN FRONT CAMERA"
              : "UPLOAD PHOTO"}
        </Text>
      </TouchableOpacity>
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
    paddingHorizontal: 21,
    paddingTop: 27,
    paddingBottom: 22,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  logo: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "900",
    letterSpacing: 3
  },
  subtitle: {
    color: "#9DDCD4",
    fontSize: 10,
    marginTop: 5,
    letterSpacing: 1.2
  },
  headerBadge: {
    backgroundColor: "#DDF6F0",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20
  },
  headerBadgeText: {
    color: "#087F73",
    fontSize: 10,
    fontWeight: "900"
  },
  content: {
    padding: 19,
    paddingBottom: 45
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
  progressCard: {
    backgroundColor: "#E4F4F0",
    borderRadius: 12,
    padding: 15,
    marginTop: 10
  },
  progressTitle: {
    color: "#087F73",
    fontSize: 14,
    fontWeight: "900"
  },
  progressText: {
    color: "#52736D",
    fontSize: 12,
    marginTop: 5
  },
  sectionTitle: {
    color: "#087F73",
    fontSize: 18,
    fontWeight: "900",
    marginTop: 25,
    marginBottom: 10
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
  documentTop: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 13
  },
  numberCircle: {
    height: 34,
    width: 34,
    borderRadius: 17,
    backgroundColor: "#E4F4F0",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 11
  },
  numberText: {
    color: "#087F73",
    fontWeight: "900"
  },
  documentInfo: {
    flex: 1
  },
  documentTitle: {
    color: "#26394A",
    fontSize: 13,
    fontWeight: "800"
  },
  documentStatus: {
    color: "#82909E",
    fontSize: 11,
    marginTop: 5
  },
  selectedStatus: {
    color: "#087F73",
    fontWeight: "800"
  },
  uploadButton: {
    backgroundColor: "#102C3D",
    borderRadius: 9,
    padding: 13,
    alignItems: "center"
  },
  uploadedButton: {
    backgroundColor: "#087F73"
  },
  uploadButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.4
  },
  privacyBox: {
    backgroundColor: "#E8F5F2",
    borderRadius: 12,
    padding: 15,
    marginTop: 23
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
