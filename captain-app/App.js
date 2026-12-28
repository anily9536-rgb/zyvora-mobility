
import React, { useEffect, useState } from "react";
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
import * as FileSystem from "expo-file-system/legacy";
import { supabase } from "./supabase";

const documentList = [
  { key: "aadhaarFront", type: "aadhaar_front", title: "Aadhaar Front" },
  { key: "aadhaarBack", type: "aadhaar_back", title: "Aadhaar Back" },
  { key: "pan", type: "pan_card", title: "PAN Card" },
  { key: "rc", type: "vehicle_rc", title: "Vehicle RC" },
  { key: "puc", type: "puc", title: "PUC Certificate" },
  { key: "dl", type: "driving_licence", title: "Driving Licence" },
  { key: "selfie", type: "captain_selfie", title: "Captain Selfie", camera: true },
  { key: "bikeFront", type: "vehicle_front", title: "Vehicle Front Photo" },
  { key: "bikeBack", type: "vehicle_back", title: "Vehicle Back Photo" }
];

const BUCKET = "zyvora-captain-documents";

const DRAFT_DIR =
  FileSystem.documentDirectory + "zyvora-captain-draft/";

const DRAFT_FILE = DRAFT_DIR + "registration.json";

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
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [draftEnabled, setDraftEnabled] = useState(true);

  // Restore saved registration draft when app opens.
  useEffect(() => {
    const restoreDraft = async () => {
      try {
        const info = await FileSystem.getInfoAsync(DRAFT_FILE);

        if (info.exists) {
          const raw = await FileSystem.readAsStringAsync(DRAFT_FILE);
          const draft = JSON.parse(raw);

          setName(draft.name || "");
          setPhone(draft.phone || "");
          setEmail(draft.email || "");
          setVehicleType(draft.vehicleType || "Bike");
          setVehicleNumber(draft.vehicleNumber || "");
          setLicenseNumber(draft.licenseNumber || "");
          setDocuments(draft.documents || {});

          setMode("login");
        }
      } catch (error) {
        console.log("Draft restore error:", error.message);
      } finally {
        setDraftLoaded(true);
      }
    };

    restoreDraft();
  }, []);

  // Save form data and local image paths.
  // Password is deliberately NOT saved.
  useEffect(() => {
    if (!draftLoaded || !draftEnabled) return;

    const timer = setTimeout(async () => {
      try {
        await FileSystem.makeDirectoryAsync(DRAFT_DIR, {
          intermediates: true
        });

        const draft = {
          name,
          phone,
          email,
          vehicleType,
          vehicleNumber,
          licenseNumber,
          documents
        };

        await FileSystem.writeAsStringAsync(
          DRAFT_FILE,
          JSON.stringify(draft)
        );
      } catch (error) {
        console.log("Draft save error:", error.message);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [
    draftLoaded,
    draftEnabled,
    name,
    phone,
    email,
    vehicleType,
    vehicleNumber,
    licenseNumber,
    documents
  ]);

  const saveDraftNow = async () => {
    await FileSystem.makeDirectoryAsync(DRAFT_DIR, {
      intermediates: true
    });

    const draft = {
      name,
      phone,
      email,
      vehicleType,
      vehicleNumber,
      licenseNumber,
      documents
    };

    await FileSystem.writeAsStringAsync(
      DRAFT_FILE,
      JSON.stringify(draft)
    );
  };

  // Copy picked image into persistent app storage.
  const persistAsset = async (asset, item) => {
    await FileSystem.makeDirectoryAsync(DRAFT_DIR, {
      intermediates: true
    });

    const mime = asset.mimeType || "image/jpeg";

    const extension =
      mime === "image/png" ? "png" :
      mime === "image/webp" ? "webp" : "jpg";

    const destination =
      DRAFT_DIR +
      item.key +
      "-" +
      Date.now() +
      "." +
      extension;

    await FileSystem.copyAsync({
      from: asset.uri,
      to: destination
    });

    return {
      uri: destination,
      mimeType: mime,
      fileName: asset.fileName || item.key + "." + extension
    };
  };

  const pickDocument = async (item) => {
    try {
      let result;

      if (item.camera) {
        const permission =
          await ImagePicker.requestCameraPermissionsAsync();

        if (!permission.granted) {
          Alert.alert(
            "Permission Required",
            "Camera permission is required."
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
            "Permission Required",
            "Gallery permission is required."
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
        const savedAsset = await persistAsset(
          result.assets[0],
          item
        );

        setDocuments((old) => ({
          ...old,
          [item.key]: savedAsset
        }));

        Alert.alert("Saved", item.title + " photo selected.");
      }
    } catch (error) {
      Alert.alert(
        "Photo Error",
        error.message || "Unable to select photo."
      );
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
      throw new Error(
        "Please complete all personal and vehicle details."
      );
    }

    if (!/^[0-9]{10}$/.test(phone.trim())) {
      throw new Error("Enter a valid 10-digit mobile number.");
    }

    if (password.length < 8) {
      throw new Error(
        "Password must contain at least 8 characters."
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      throw new Error("Enter a valid email address.");
    }

    const missing = documentList.filter(
      (item) => !documents[item.key]
    );

    if (missing.length) {
      throw new Error(
        "Please select all 9 photos:\n" +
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

    // Create or confirm captain profile.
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

    // Check which documents have already been saved.
    const { data: existingDocs, error: existingError } =
      await supabase
        .from("captain_documents")
        .select("document_type")
        .eq("captain_id", user.id);

    if (existingError) {
      throw existingError;
    }

    const existingTypes = new Set(
      (existingDocs || []).map((doc) => doc.document_type)
    );

    let uploadedCount = 0;

    for (const item of documentList) {
      // Skip documents already registered successfully.
      if (existingTypes.has(item.type)) {
        continue;
      }

      const asset = documents[item.key];

      if (!asset?.uri) {
        throw new Error("Missing photo: " + item.title);
      }

      const fileInfo = await FileSystem.getInfoAsync(asset.uri);

      if (!fileInfo.exists) {
        throw new Error(
          item.title + " photo is missing. Please select it again."
        );
      }

      const response = await fetch(asset.uri);
      const fileBlob = await response.blob();

      const mimeType = asset.mimeType || "image/jpeg";

      if (!["image/jpeg", "image/png", "image/webp"].includes(mimeType)) {
        throw new Error(
          item.title + " must be a JPG, PNG or WebP image."
        );
      }

      const extension =
        mimeType === "image/png" ? "png" :
        mimeType === "image/webp" ? "webp" : "jpg";

      const path =
        user.id +
        "/" +
        item.type +
        "-" +
        Date.now() +
        "-" +
        Math.random().toString(36).slice(2, 8) +
        "." +
        extension;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(path, fileBlob, {
          contentType: mimeType,
          upsert: false
        });

      if (uploadError) {
        throw new Error(
          item.title + " upload failed: " + uploadError.message
        );
      }

      // Save each document record immediately.
      const { error: insertError } = await supabase
        .from("captain_documents")
        .insert({
          captain_id: user.id,
          document_type: item.type,
          storage_path: path,
          review_status: "pending"
        });

      if (insertError) {
        // Remove the uploaded file if its database record failed.
        await supabase.storage
          .from(BUCKET)
          .remove([path]);

        throw new Error(
          item.title + " record failed: " + insertError.message
        );
      }

      uploadedCount++;
    }

    // All 9 documents now have database records.
    const { data: finalDocs, error: finalError } = await supabase
      .from("captain_documents")
      .select("document_type")
      .eq("captain_id", user.id);

    if (finalError) {
      throw finalError;
    }

    const finalTypes = new Set(
      (finalDocs || []).map((doc) => doc.document_type)
    );

    const missingTypes = documentList.filter(
      (item) => !finalTypes.has(item.type)
    );

    if (missingTypes.length) {
      throw new Error(
        "Some documents are still missing. Please continue again."
      );
    }

    // Stop draft saving and remove local copies.
    setDraftEnabled(false);

    try {
      await FileSystem.deleteAsync(DRAFT_DIR, {
        idempotent: true
      });
    } catch (error) {
      console.log("Local draft cleanup:", error.message);
    }

    setDocuments({});
    setPassword("");
    setMode("login");

    Alert.alert(
      "Registration Submitted",
      "Your captain profile and all 9 documents have been submitted. Your account is pending Admin verification."
    );
  };

  const register = async () => {
    if (busy) return;

    try {
      validateForm();
      setBusy(true);

      await saveDraftNow();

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
        setPassword("");
        setMode("login");

        Alert.alert(
          "Verify Your Email",
          "Your account has been created. Open your email and confirm your email address. Then return to this app, enter your password again and tap LOGIN & COMPLETE UPLOAD. Your saved form details and selected photos will remain available."
        );
      }
    } catch (error) {
      Alert.alert(
        "Registration Error",
        error.message || "Registration failed."
      );
    } finally {
      setBusy(false);
    }
  };

  const loginAndContinue = async () => {
    if (busy) return;

    try {
      if (!email.trim() || !password) {
        throw new Error(
          "Enter your registered email and password."
        );
      }

      setBusy(true);

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password
      });

      if (error) throw error;

      await completeRegistration();
    } catch (error) {
      Alert.alert(
        "Login / Upload Error",
        error.message || "Unable to continue."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar
        backgroundColor="#102C3D"
        barStyle="light-content"
      />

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
          {mode === "register"
            ? "Become a Captain"
            : "Complete Your Registration"}
        </Text>

        <Text style={styles.description}>
          {mode === "register"
            ? "Create your account and submit your documents for verification."
            : "Sign in with your registered email and password to continue your registration."}
        </Text>

        {mode === "login" && Object.keys(documents).length > 0 && (
          <View style={styles.privacyBox}>
            <Text style={styles.privacyTitle}>
              Saved Registration Draft
            </Text>
            <Text style={styles.privacyText}>
              Your selected photos and registration details are saved on this device.
              Enter your password to continue.
            </Text>
          </View>
        )}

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
          placeholder="Enter password"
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
              disabled={busy}
            >
              <Text
                style={
                  vehicleType === type
                    ? styles.selectedText
                    : styles.vehicleText
                }
              >
                {type}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>
          Vehicle Registration Number *
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Example: GJ01AB1234"
          autoCapitalize="characters"
          value={vehicleNumber}
          onChangeText={setVehicleNumber}
        />

        <Text style={styles.label}>
          Driving Licence Number *
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Enter licence number"
          autoCapitalize="characters"
          value={licenseNumber}
          onChangeText={setLicenseNumber}
        />

        <Text style={styles.section}>
          03. Upload 9 Required Photos
        </Text>

        {documentList.map((item, index) => (
          <View style={styles.documentCard} key={item.key}>
            <Text style={styles.documentTitle}>
              {index + 1}. {item.title}
            </Text>

            <Text style={styles.status}>
              {documents[item.key]
                ? "Photo saved on this device ✓"
                : "Photo not selected"}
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
          <Text style={styles.privacyTitle}>
            Private Document Security
          </Text>

          <Text style={styles.privacyText}>
            Identity documents are uploaded to a private storage bucket.
            They are not intended for public access. Only authorized
            account access should be permitted.
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.submitButton,
            busy && styles.disabledButton
          ]}
          onPress={mode === "register" ? register : loginAndContinue}
          disabled={busy || !draftLoaded}
        >
          {busy ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitText}>
              {mode === "register"
                ? "CREATE ACCOUNT & SUBMIT"
                : "LOGIN & COMPLETE UPLOAD"}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.modeButton}
          disabled={busy}
          onPress={() => {
            const nextMode = mode === "register" ? "login" : "register";
            if (nextMode === "register") {
              setDraftEnabled(true);
            }
            setMode(nextMode);
          }}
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
    fontSize: 11,
    marginTop: 5
  },
  badge: {
    backgroundColor: "#DDF6F0",
    color: "#087F73",
    padding: 10,
    borderRadius: 20,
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
    marginTop: 8
  },
  section: {
    color: "#087F73",
    fontSize: 18,
    fontWeight: "900",
    marginTop: 25
  },
  label: {
    color: "#344454",
    fontSize: 13,
    fontWeight: "700",
    marginTop: 14,
    marginBottom: 7
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DCE3E9",
    borderRadius: 11,
    padding: 14,
    fontSize: 14,
    color: "#172B3B"
  },
  vehicleRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10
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
  selectedText: {
    color: "#087F73",
    fontWeight: "900"
  },
  documentCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#E2E8ED"
  },
  documentTitle: {
    color: "#26394A",
    fontSize: 14,
    fontWeight: "800"
  },
  status: {
    color: "#82909E",
    fontSize: 12,
    marginTop: 7
  },
  uploadButton: {
    backgroundColor: "#102C3D",
    borderRadius: 9,
    padding: 13,
    alignItems: "center",
    marginTop: 12
  },
  uploadText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "900"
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
  disabledButton: {
    opacity: 0.6
  },
  submitText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900"
  },
  modeButton: {
    alignItems: "center",
    padding: 16
  },
  modeText: {
    color: "#087F73",
    fontWeight: "800"
  },
  footer: {
    color: "#9AA5AF",
    fontSize: 11,
    textAlign: "center",
    marginTop: 15
  }
});
