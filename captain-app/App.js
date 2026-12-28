
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  StyleSheet,
  Alert,
  ActivityIndicator
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { supabase } from "./supabase";

const documentList = [
  { key: "aadhaarFront", type: "aadhaar_front", title: "Aadhaar Front", camera: false },
  { key: "aadhaarBack", type: "aadhaar_back", title: "Aadhaar Back", camera: false },
  { key: "pan", type: "pan_card", title: "PAN Card", camera: false },
  { key: "rc", type: "vehicle_rc", title: "Vehicle RC", camera: false },
  { key: "puc", type: "puc", title: "PUC Certificate", camera: false },
  { key: "dl", type: "driving_licence", title: "Driving Licence", camera: false },
  { key: "selfie", type: "captain_selfie", title: "Captain Selfie", camera: true },
  { key: "bikeFront", type: "vehicle_front", title: "Vehicle Front Photo", camera: false },
  { key: "bikeBack", type: "vehicle_back", title: "Vehicle Back Photo", camera: false }
];

const BUCKET = "zyvora-captain-documents";

export default function App() {
  const [mode, setMode] = useState("register");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [vehicleType, setVehicleType] = useState("Bike");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [documents, setDocuments] = useState({});
  const [busy, setBusy] = useState(false);

  const pickDocument = async (item) => {
    try {
      let result;

      if (item.camera) {
        const permission =
          await ImagePicker.requestCameraPermissionsAsync();

        if (!permission.granted) {
          Alert.alert("Permission Required", "Camera permission is required.");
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
          Alert.alert("Permission Required", "Gallery permission is required.");
          return;
        }

        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsEditing: true,
          quality: 0.8
        });
      }

      if (!result.canceled && result.assets?.length) {
        setDocuments((old) => ({
          ...old,
          [item.key]: result.assets[0]
        }));
      }
    } catch (error) {
      Alert.alert("Photo Error", error.message || "Unable to select photo.");
    }
  };

  const validateForm = () => {
    if (
      !name.trim() ||
      !phone.trim() ||
      !email.trim() ||
      !password ||
      !vehicleNumber.trim() ||
      !licenseNumber.trim()
    ) {
      throw new Error("Please complete all personal and vehicle details.");
    }

    if (!/^[0-9]{10}$/.test(phone.trim())) {
      throw new Error("Enter a valid 10-digit mobile number.");
    }

    if (password.length < 8) {
      throw new Error("Password must contain at least 8 characters.");
    }

    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email.trim())) {
      throw new Error("Enter a valid email address.");
    }

    const missing = documentList.filter((item) => !documents[item.key]);

    if (missing.length) {
      throw new Error(
        "Please select all 9 photos:\\n" +
        missing.map((item) => item.title).join(", ")
      );
    }
  };

  const completeRegistration = async () => {
    const {
      data: { user },
      error: userError
    } = await supabase.auth.getUser();

    if (userError || !user) {
      throw new Error("Please sign in before continuing.");
    }

    const { error: registrationError } = await supabase.rpc(
      "register_zyvora_captain",
      {
        p_full_name: name.trim(),
        p_phone: phone.trim(),
        p_vehicle_type: vehicleType,
        p_vehicle_number: vehicleNumber.trim().toUpperCase(),
        p_license_number: licenseNumber.trim().toUpperCase()
      }
    );

    if (registrationError) {
      throw registrationError;
    }

    const uploadedDocuments = [];

    for (const item of documentList) {
      const asset = documents[item.key];

      if (!asset?.uri) {
        throw new Error("Missing photo: " + item.title);
      }

      const response = await fetch(asset.uri);
      const fileBlob = await response.blob();

      const mimeType = asset.mimeType || "image/jpeg";
      const extension =
        mimeType === "image/png" ? "png" :
        mimeType === "image/webp" ? "webp" : "jpg";

      const path =
        user.id + "/" + item.type + "-" +
        Date.now() + "-" + Math.random().toString(36).slice(2, 8) +
        "." + extension;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(path, fileBlob, {
          contentType: mimeType,
          upsert: false
        });

      if (uploadError) {
        throw new Error(item.title + " upload failed: " + uploadError.message);
      }

      uploadedDocuments.push({
        captain_id: user.id,
        document_type: item.type,
        storage_path: path,
        review_status: "pending"
      });
    }

    const { error: documentError } = await supabase
      .from("captain_documents")
      .insert(uploadedDocuments);

    if (documentError) {
      throw documentError;
    }

    Alert.alert(
      "Registration Submitted",
      "Your details and all 9 documents have been uploaded securely. Your account is pending Admin verification."
    );

    setDocuments({});
    setMode("login");
  };

  const register = async () => {
    if (busy) return;

    try {
      validateForm();
      setBusy(true);

      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            full_name: name.trim()
          }
        }
      });

      if (error) throw error;

      if (data.session) {
        await completeRegistration();
      } else {
        setMode("login");
        Alert.alert(
          "Verify Your Email",
          "Your account has been created. Confirm your email, then return here and sign in with the same details and selected documents to finish registration."
        );
      }
    } catch (error) {
      Alert.alert("Registration Error", error.message || "Registration failed.");
    } finally {
      setBusy(false);
    }
  };

  const loginAndContinue = async () => {
    if (busy) return;

    try {
      if (!email.trim() || !password) {
        throw new Error("Enter your registered email and password.");
      }

      setBusy(true);

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password
      });

      if (error) throw error;

      await completeRegistration();
    } catch (error) {
      Alert.alert("Login / Upload Error", error.message || "Unable to continue.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#102C3D" barStyle="light-content" />

      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>ZYVORA</Text>
          <Text style={styles.subtitle}>CAPTAIN PARTNER</Text>
        </View>
        <Text style={styles.badge}>CAPTAIN</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.heading}>
          {mode === "register" ? "Become a Captain" : "Complete Your Registration"}
        </Text>

        <Text style={styles.description}>
          {mode === "register"
            ? "Create your account and submit your documents for verification."
            : "Sign in with your registered email and password to continue your registration."}
        </Text>

        <Text style={styles.section}>01. Personal Details</Text>

        <Text style={styles.label}>Full Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter full name"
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
          placeholder="Enter email"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />

        <Text style={styles.label}>Password *</Text>
        <TextInput
          style={styles.input}
          placeholder="Minimum 8 characters"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <Text style={styles.section}>02. Vehicle Details</Text>

        <Text style={styles.label}>Vehicle Type *</Text>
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
              <Text style={vehicleType === type ? styles.selectedText : styles.vehicleText}>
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

        <Text style={styles.section}>03. Upload 9 Required Photos</Text>

        {documentList.map((item, index) => (
          <View style={styles.documentCard} key={item.key}>
            <Text style={styles.documentTitle}>
              {index + 1}. {item.title}
            </Text>

            <Text style={styles.status}>
              {documents[item.key] ? "Photo selected ✓" : "Photo not selected"}
            </Text>

            <TouchableOpacity
              style={styles.uploadButton}
              onPress={() => pickDocument(item)}
              disabled={busy}
            >
              <Text style={styles.uploadText}>
                {documents[item.key]
                  ? "CHANGE PHOTO"
                  : item.camera
                    ? "OPEN FRONT CAMERA"
                    : "SELECT PHOTO"}
              </Text>
            </TouchableOpacity>
          </View>
        ))}

        <View style={styles.privacyBox}>
          <Text style={styles.privacyTitle}>Private Document Security</Text>
          <Text style={styles.privacyText}>
            Your identity documents are uploaded to a private storage bucket.
            They are not intended for public access.
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.submitButton, busy && styles.disabledButton]}
          onPress={mode === "register" ? register : loginAndContinue}
          disabled={busy}
        >
          {busy ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitText}>
              {mode === "register" ? "CREATE ACCOUNT & SUBMIT" : "LOGIN & COMPLETE UPLOAD"}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.modeButton}
          disabled={busy}
          onPress={() => setMode(mode === "register" ? "login" : "register")}
        >
          <Text style={styles.modeText}>
            {mode === "register"
              ? "Already registered? Login"
              : "New Captain? Create Account"}
          </Text>
        </TouchableOpacity>

        <Text style={styles.footer}>
          ZYVORA Captain · Every Ride. Every Journey.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F3F6FA" },
  header: {
    backgroundColor: "#102C3D",
    paddingHorizontal: 21,
    paddingTop: 27,
    paddingBottom: 22,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  logo: { color: "#FFFFFF", fontSize: 27, fontWeight: "900", letterSpacing: 3 },
  subtitle: { color: "#9DDCD4", fontSize: 11, marginTop: 5 },
  badge: {
    backgroundColor: "#DDF6F0",
    color: "#087F73",
    padding: 10,
    borderRadius: 20,
    fontWeight: "900"
  },
  content: { padding: 19, paddingBottom: 45 },
  heading: { color: "#172B3B", fontSize: 25, fontWeight: "900", marginTop: 5 },
  description: { color: "#82909E", fontSize: 13, lineHeight: 20, marginTop: 8 },
  section: { color: "#087F73", fontSize: 18, fontWeight: "900", marginTop: 25 },
  label: { color: "#344454", fontSize: 13, fontWeight: "700", marginTop: 14, marginBottom: 7 },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DCE3E9",
    borderRadius: 11,
    padding: 14,
    fontSize: 14,
    color: "#172B3B"
  },
  vehicleRow: { flexDirection: "row", gap: 10, marginTop: 10 },
  vehicleButton: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DCE3E9",
    borderRadius: 10,
    padding: 14,
    alignItems: "center"
  },
  vehicleSelected: { backgroundColor: "#DDF6F0", borderColor: "#12A58F" },
  vehicleText: { color: "#526170", fontWeight: "800" },
  selectedText: { color: "#087F73", fontWeight: "900" },
  documentCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#E2E8ED"
  },
  documentTitle: { color: "#26394A", fontSize: 14, fontWeight: "800" },
  status: { color: "#82909E", fontSize: 12, marginTop: 7 },
  uploadButton: {
    backgroundColor: "#102C3D",
    borderRadius: 9,
    padding: 13,
    alignItems: "center",
    marginTop: 12
  },
  uploadText: { color: "#FFFFFF", fontSize: 12, fontWeight: "900" },
  privacyBox: { backgroundColor: "#E8F5F2", borderRadius: 12, padding: 15, marginTop: 22 },
  privacyTitle: { color: "#087F73", fontWeight: "900", fontSize: 14 },
  privacyText: { color: "#526B69", fontSize: 12, lineHeight: 19, marginTop: 6 },
  submitButton: {
    backgroundColor: "#12A58F",
    borderRadius: 11,
    padding: 17,
    alignItems: "center",
    marginTop: 22
  },
  disabledButton: { opacity: 0.6 },
  submitText: { color: "#FFFFFF", fontSize: 13, fontWeight: "900" },
  modeButton: { alignItems: "center", padding: 16 },
  modeText: { color: "#087F73", fontWeight: "800" },
  footer: { color: "#9AA5AF", fontSize: 11, textAlign: "center", marginTop: 15 }
});
