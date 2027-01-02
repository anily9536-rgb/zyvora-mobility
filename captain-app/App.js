

import React, { useEffect, useState } from "react";
import {
  View,
  Image,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Platform
} from "react-native";

import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";

import { supabase } from "./supabase";
import CaptainDashboard from "./CaptainDashboard";

// Show remote notifications while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true
  })
});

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
const DRAFT_DIR = FileSystem.documentDirectory + "zyvora-captain-draft/";
const DRAFT_FILE = DRAFT_DIR + "registration.json";

// Register this Captain's device for remote push notifications.
async function registerCaptainPushToken(captainId) {
  try {
    if (!captainId) return;

    // Create Android notification channel.
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("zyvora-captain", {
        name: "ZYVORA Captain Notifications",
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        sound: "default"
      });
    }

    // EAS project ID must be configured before token registration.
    const projectId =
      Constants.easConfig?.projectId ||
      Constants.expoConfig?.extra?.eas?.projectId;

    if (!projectId) {
      console.log("EAS Project ID is not configured yet.");
      return;
    }

    // Check notification permission.
    const permission = await Notifications.getPermissionsAsync();
    let status = permission.status;

    if (status !== "granted") {
      const requested = await Notifications.requestPermissionsAsync();
      status = requested.status;
    }

    if (status !== "granted") {
      console.log("Push notification permission not granted.");
      return;
    }

    // Get Expo push token.
    const tokenResult = await Notifications.getExpoPushTokenAsync({
      projectId
    });

    const expoPushToken = tokenResult.data;

    if (!expoPushToken) {
      throw new Error("Expo push token was not received.");
    }

    // Save token securely against the logged-in Captain.
    const { error } = await supabase
      .from("captain_push_tokens")
      .upsert(
        {
          captain_id: captainId,
          expo_push_token: expoPushToken,
          device_platform: Platform.OS,
          is_active: true,
          updated_at: new Date().toISOString()
        },
        {
          onConflict: "expo_push_token"
        }
      );

    if (error) throw error;

    console.log("Captain push token registered successfully.");
  } catch (error) {
    console.log("Push registration error:", error.message);
  }
}

export default function App() {
  const [mode, setMode] = useState("register");
  const [session, setSession] = useState(null);
  const [platformMaintenance, setPlatformMaintenance] = useState(null);
  const [maintenanceCheckLoading, setMaintenanceCheckLoading] = useState(true);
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
    const [notificationRideId, setNotificationRideId] = useState(null);

  // Open Captain Dashboard when a ride notification is tapped.
  useEffect(() => {
    const openRideFromNotification = (response) => {
      const data = response?.notification?.request?.content?.data;

      if (data?.type === "ride_request" && data?.ride_id) {
        setNotificationRideId(data.ride_id);
        setMode("dashboard");
      }
    };

    Notifications.getLastNotificationResponseAsync()
      .then(openRideFromNotification)
      .catch((error) =>
        console.log("Notification response error:", error.message)
      );

    const subscription =
      Notifications.addNotificationResponseReceivedListener(
        openRideFromNotification
      );

    return () => subscription.remove();
  }, []);
  // Check ZYVORA Platform Maintenance
  useEffect(() => {
    let mounted = true;

    async function checkPlatformMaintenance() {
      try {
        const { data, error } = await supabase
          .from("zyvora_platform_settings")
          .select("maintenance_mode, maintenance_message, support_phone, support_email, app_name")
          .eq("id", 1)
          .single();

        if (error) throw error;

        if (mounted) {
          setPlatformMaintenance(data);
        }
      } catch (error) {
        console.log("Maintenance check error:", error.message);
      } finally {
        if (mounted) setMaintenanceCheckLoading(false);
      }
    }

    checkPlatformMaintenance();

    return () => {
      mounted = false;
    };
  }, []);
  // Restore login session and registration draft.
  useEffect(() => {
    let active = true;

    const initialize = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const currentSession = data?.session || null;

        if (!active) return;
        setSession(currentSession);

        if (currentSession?.user?.id) {
          const { data: captain, error } = await supabase
            .from("captain_profiles")
            .select("id")
            .eq("id", currentSession.user.id)
            .maybeSingle();

          if (error) throw error;

          if (captain) {
  if (active) {
    setMode("login");
    setDraftLoaded(true);
  }
  return;
}
        }

        const info = await FileSystem.getInfoAsync(DRAFT_FILE);

        if (info.exists) {
          const raw = await FileSystem.readAsStringAsync(DRAFT_FILE);
          const draft = JSON.parse(raw);

          if (!active) return;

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
        console.log("Startup error:", error.message);
      } finally {
        if (active) setDraftLoaded(true);
      }
    };

    initialize();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (active) setSession(nextSession);
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Register device when a Captain session becomes available.
  useEffect(() => {
    const captainId = session?.user?.id;

    if (!captainId) return;

    registerCaptainPushToken(captainId);
  }, [session?.user?.id]);

  // Automatically save registration details and selected photos.
  useEffect(() => {
    if (!draftLoaded || !draftEnabled || mode === "dashboard") return;

    const timer = setTimeout(async () => {
      try {
        await FileSystem.makeDirectoryAsync(DRAFT_DIR, {
          intermediates: true
        });

        await FileSystem.writeAsStringAsync(
          DRAFT_FILE,
          JSON.stringify({
            name,
            phone,
            email,
            vehicleType,
            vehicleNumber,
            licenseNumber,
            documents
          })
        );
      } catch (error) {
        console.log("Draft save error:", error.message);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [
    draftLoaded,
    draftEnabled,
    mode,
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

    await FileSystem.writeAsStringAsync(
      DRAFT_FILE,
      JSON.stringify({
        name,
        phone,
        email,
        vehicleType,
        vehicleNumber,
        licenseNumber,
        documents
      })
    );
  };

  const persistAsset = async (asset, item) => {
    await FileSystem.makeDirectoryAsync(DRAFT_DIR, {
      intermediates: true
    });

    const mime = asset.mimeType || "image/jpeg";
    const extension =
      mime === "image/png"
        ? "png"
        : mime === "image/webp"
        ? "webp"
        : "jpg";

    const destination =
      DRAFT_DIR + item.key + "-" + Date.now() + "." + extension;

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
        const saved = await persistAsset(result.assets[0], item);

        setDocuments((old) => ({
          ...old,
          [item.key]: saved
        }));

        Alert.alert("Saved", item.title + " photo selected.");
      }
    } catch (error) {
      Alert.alert("Photo Error", error.message);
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
      throw new Error("Password must contain at least 8 characters.");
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

    if (registrationError) throw registrationError;

    const { data: existingDocs, error: existingError } =
      await supabase
        .from("captain_documents")
        .select("document_type")
        .eq("captain_id", user.id);

    if (existingError) throw existingError;

    const existingTypes = new Set(
      (existingDocs || []).map((doc) => doc.document_type)
    );

    for (const item of documentList) {
      if (existingTypes.has(item.type)) continue;

      const asset = documents[item.key];

      if (!asset?.uri) {
        throw new Error("Missing photo: " + item.title);
      }

      const fileInfo = await FileSystem.getInfoAsync(asset.uri);

      if (!fileInfo.exists) {
        throw new Error(
          item.title + " photo is missing. Select it again."
        );
      }

      const mimeType = asset.mimeType || "image/jpeg";

      if (
        !["image/jpeg", "image/png", "image/webp"].includes(mimeType)
      ) {
        throw new Error(
          item.title + " must be a JPG, PNG or WebP image."
        );
      }

      const response = await fetch(asset.uri);
      const fileBlob = await response.blob();

      const extension =
        mimeType === "image/png"
          ? "png"
          : mimeType === "image/webp"
          ? "webp"
          : "jpg";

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

      const { error: insertError } = await supabase
        .from("captain_documents")
        .insert({
          captain_id: user.id,
          document_type: item.type,
          storage_path: path,
          review_status: "pending"
        });

      if (insertError) {
        await supabase.storage.from(BUCKET).remove([path]);
        throw new Error(
          item.title + " record failed: " + insertError.message
        );
      }
    }

    const { data: finalDocs, error: finalError } = await supabase
      .from("captain_documents")
      .select("document_type")
      .eq("captain_id", user.id);

    if (finalError) throw finalError;

    const finalTypes = new Set(
      (finalDocs || []).map((doc) => doc.document_type)
    );

    const missing = documentList.filter(
      (item) => !finalTypes.has(item.type)
    );

    if (missing.length) {
      throw new Error(
        "Some documents are still missing. Please continue again."
      );
    }

    setDraftEnabled(false);

    try {
      await FileSystem.deleteAsync(DRAFT_DIR, {
        idempotent: true
      });
    } catch (error) {
      console.log("Draft cleanup:", error.message);
    }

    const { data } = await supabase.auth.getSession();
    setSession(data.session);
    setDocuments({});
    setPassword("");
    setMode("dashboard");

    Alert.alert(
      "Registration Submitted",
      "Your captain registration has been submitted. Admin verification is pending."
    );
  };
  const submitDocuments = async () => {
    if (busy) return;

    try {
      setBusy(true);

      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Please login again.");
      }

      const { data: existingDocs, error: existingError } =
        await supabase
          .from("captain_documents")
          .select("document_type")
          .eq("captain_id", user.id);

      if (existingError) throw existingError;

      const existingTypes = new Set(
        (existingDocs || []).map((doc) => doc.document_type)
      );

      const missingDocs = documentList.filter(
        (item) => !existingTypes.has(item.type)
      );

      for (const item of missingDocs) {
        const asset = documents[item.key];

        if (!asset?.uri) {
          throw new Error(
            "Please select: " + item.title
          );
        }

        const fileInfo = await FileSystem.getInfoAsync(asset.uri);

        if (!fileInfo.exists) {
          throw new Error(
            item.title + " photo is missing. Select it again."
          );
        }

        const mimeType = asset.mimeType || "image/jpeg";

        if (
          !["image/jpeg", "image/png", "image/webp"].includes(mimeType)
        ) {
          throw new Error(
            item.title + " must be JPG, PNG or WebP."
          );
        }

        const response = await fetch(asset.uri);
        const fileBlob = await response.blob();

        const extension =
          mimeType === "image/png"
            ? "png"
            : mimeType === "image/webp"
            ? "webp"
            : "jpg";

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

        const { error: insertError } = await supabase
          .from("captain_documents")
          .insert({
            captain_id: user.id,
            document_type: item.type,
            storage_path: path,
            review_status: "pending"
          });

        if (insertError) {
          await supabase.storage.from(BUCKET).remove([path]);
          throw new Error(
            item.title + " record failed: " + insertError.message
          );
        }
      }

      const { data: finalDocs, error: finalError } = await supabase
        .from("captain_documents")
        .select("document_type")
        .eq("captain_id", user.id);

      if (finalError) throw finalError;

      const finalTypes = new Set(
        (finalDocs || []).map((doc) => doc.document_type)
      );

      const stillMissing = documentList.filter(
        (item) => !finalTypes.has(item.type)
      );

      if (stillMissing.length) {
        throw new Error(
          "Documents incomplete: " +
          stillMissing.map((item) => item.title).join(", ")
        );
      }

      setDraftEnabled(false);
      setDocuments({});
      setPassword("");
      setMode("dashboard");

      Alert.alert(
        "Documents Submitted",
        "Your documents have been submitted successfully. Admin verification is pending."
      );
    } catch (error) {
      Alert.alert("Document Upload Error", error.message);
    } finally {
      setBusy(false);
    }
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
        setSession(data.session);
        await completeRegistration();
      } else {
        setPassword("");
        setMode("login");

        Alert.alert(
          "Verify Your Email",
          "Confirm your email first. Then return here and login to complete registration."
        );
      }
    } catch (error) {
      Alert.alert("Registration Error", error.message);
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

      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password
        });

      if (error) throw error;

      setSession(data.session);

      const { data: captain, error: captainError } =
        await supabase
          .from("captain_profiles")
          .select("id")
          .eq("id", data.user.id)
          .maybeSingle();

      if (captainError) throw captainError;

      if (captain) {
        setMode("documents");
      } else {
        await completeRegistration();
      }
    } catch (error) {
      Alert.alert("Login Error", error.message);
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    try {
      await supabase.auth.signOut();
      setSession(null);
      setPassword("");
      setMode("login");
    } catch (error) {
      Alert.alert("Logout Error", error.message);
    }
  };
  if (maintenanceCheckLoading) {
    return (
      <View style={{
        flex: 1,
        backgroundColor: "#102C3D",
        justifyContent: "center",
        alignItems: "center",
        padding: 28
      }}>
        <ActivityIndicator size="large" color="#12A58F" />
        <Text style={{
          color: "#FFFFFF",
          marginTop: 15,
          fontWeight: "700"
        }}>
          Checking ZYVORA status...
        </Text>
      </View>
    );
  }

  if (platformMaintenance?.maintenance_mode) {
    return (
      <View style={{
        flex: 1,
        backgroundColor: "#102C3D",
        justifyContent: "center",
        alignItems: "center",
        padding: 28
      }}>
        <StatusBar
          backgroundColor="#102C3D"
          barStyle="light-content"
        />

        <Text style={{ fontSize: 52, marginBottom: 18 }}>
          🔧
        </Text>

        <Text style={{
          fontSize: 27,
          fontWeight: "900",
          color: "#12A58F",
          marginBottom: 12
        }}>
          {platformMaintenance.app_name || "ZYVORA"}
        </Text>

        <Text style={{
          fontSize: 21,
          fontWeight: "800",
          color: "#FFFFFF",
          textAlign: "center",
          marginBottom: 12
        }}>
          We’ll Be Back Soon
        </Text>

        <Text style={{
          fontSize: 15,
          color: "#D1DCE5",
          textAlign: "center",
          lineHeight: 24
        }}>
          {platformMaintenance.maintenance_message ||
            "ZYVORA is temporarily under maintenance. Please try again later."}
        </Text>

        {!!platformMaintenance.support_phone && (
          <Text style={{
            color: "#12A58F",
            marginTop: 22,
            fontWeight: "800"
          }}>
            Support: {platformMaintenance.support_phone}
          </Text>
        )}

        {!!platformMaintenance.support_email && (
          <Text style={{
            color: "#12A58F",
            marginTop: 12,
            fontWeight: "800"
          }}>
            {platformMaintenance.support_email}
          </Text>
        )}

        <Text style={{
          color: "#82909E",
          marginTop: 30,
          fontSize: 12
        }}>
          ZYVORA CAPTAIN PARTNER
        </Text>
      </View>
    );
  }
  if (mode === "dashboard" && session) {
    return (
      <CaptainDashboard
        session={session}
        onLogout={logout}
                  notificationRideId={notificationRideId}
      />
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar
        backgroundColor="#102C3D"
        barStyle="light-content"
      />

      <View style={styles.header}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
<Image
  source={require("./assets/captain.png")}
  style={{
    width: 58,
    height: 58,
    resizeMode: "contain"
  }}
/>

  <View style={{ marginLeft: 12 }}>
    <Text style={styles.logo}>ZYVORA</Text>
    <Text style={styles.subtitle}>CAPTAIN PARTNER</Text>
  </View>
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
            : "Captain Login"}
        </Text>

        <Text style={styles.description}>
          {mode === "register"
            ? "Create your account and submit your documents for verification."
            : "Sign in with your registered email and password."}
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
          placeholder="Enter password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        {(mode === "register" || mode === "documents") && (
          <>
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
              <View
                style={styles.documentCard}
                key={item.key}
              >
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
                Private Document Storage
              </Text>
              <Text style={styles.privacyText}>
                Documents are submitted for Admin verification.
                Do not use real identity documents until the app and
                document access policies have been tested.
              </Text>
            </View>
          </>
        )}

        <TouchableOpacity
          style={[
            styles.submitButton,
            busy && styles.disabledButton
          ]}
          onPress={
  mode === "register"
    ? register
    : mode === "documents"
    ? submitDocuments
    : loginAndContinue
}
          disabled={busy || !draftLoaded}
        >
          {busy ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.submitText}>
              {mode === "register"
  ? "CREATE ACCOUNT & SUBMIT"
  : mode === "documents"
  ? "SUBMIT DOCUMENTS"
  : "LOGIN"}
            </Text>
          )}
        {mode !== "documents" && (
  <TouchableOpacity
    style={styles.modeButton}
    disabled={busy}
    onPress={() => {
      const next =
        mode === "register" ? "login" : "register";

      if (next === "register") {
        setDraftEnabled(true);
      }

      setMode(next);
    }}
  >
    <Text style={styles.modeText}>
      {mode === "register"
        ? "Already registered? Login"
        : "New Captain? Create Account"}
    </Text>
  </TouchableOpacity>
)}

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
    backgroundColor: "#F1F5F3"
  },
  header: {
    backgroundColor: "#101B1B",
    paddingHorizontal: 21,
    paddingTop: 27,
    paddingBottom: 22,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: "#18B981",
    elevation: 8,
    shadowColor: "#00C98D",
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 }
  },
  logo: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "900",
    letterSpacing: 3
  },
  subtitle: {
    color: "#75E5B8",
    fontSize: 11,
    marginTop: 5
  },
  captainLogoOuter: {
    width: 58,
    height: 58,
    borderRadius: 15,
    borderWidth: 2.5,
    borderColor: "#B8FFE0",
    backgroundColor: "#087F58",
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "45deg" }],
    elevation: 9,
    shadowColor: "#18D995",
    shadowOpacity: 0.4,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 3 }
  },
  captainLogoInner: {
    width: 43,
    height: 43,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: "#E7FFF3",
    backgroundColor: "#064D38",
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "-45deg" }]
  },
  captainLogoZ: {
    color: "#F0FFF7",
    fontSize: 29,
    fontWeight: "900",
    textShadowColor: "#65F5B7",
    textShadowRadius: 6
  },
  badge: {
    backgroundColor: "#D7FBEA",
    color: "#087F58",
    padding: 10,
    borderRadius: 20,
    fontWeight: "900",
    overflow: "hidden"
  },
  content: {
    padding: 19,
    paddingBottom: 45
  },
  heading: {
    color: "#142B24",
    fontSize: 25,
    fontWeight: "900",
    marginTop: 5
  },
  description: {
    color: "#74877E",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8
  },
  section: {
    color: "#07865A",
    fontSize: 18,
    fontWeight: "900",
    marginTop: 25
  },
  label: {
    color: "#29483C",
    fontSize: 13,
    fontWeight: "800",
    marginTop: 14,
    marginBottom: 7
  },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1.3,
    borderColor: "#C9DFD3",
    borderRadius: 13,
    padding: 14,
    fontSize: 14,
    color: "#173B2D",
    fontWeight: "600"
  },
  vehicleRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10
  },
  vehicleButton: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.3,
    borderColor: "#C9DFD3",
    borderRadius: 13,
    padding: 14,
    alignItems: "center",
    elevation: 1
  },
  vehicleSelected: {
    backgroundColor: "#DDF9EA",
    borderColor: "#0DAA70",
    borderWidth: 2
  },
  vehicleText: {
    color: "#526B60",
    fontWeight: "800"
  },
  selectedText: {
    color: "#087F58",
    fontWeight: "900"
  },
  documentCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    padding: 15,
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#D6E7DD",
    elevation: 2,
    shadowColor: "#174B35",
    shadowOpacity: 0.06,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 }
  },
  documentTitle: {
    color: "#193B2D",
    fontSize: 14,
    fontWeight: "900"
  },
  status: {
    color: "#74877E",
    fontSize: 12,
    marginTop: 7
  },
  uploadButton: {
    backgroundColor: "#123D2D",
    borderRadius: 11,
    padding: 14,
    alignItems: "center",
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#22C889",
    elevation: 3
  },
  uploadText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "900"
  },
  privacyBox: {
    backgroundColor: "#E1F8EC",
    borderRadius: 14,
    padding: 15,
    marginTop: 22,
    borderWidth: 1,
    borderColor: "#B7EBD0"
  },
  privacyTitle: {
    color: "#087F58",
    fontWeight: "900",
    fontSize: 14
  },
  privacyText: {
    color: "#426B56",
    fontSize: 12,
    lineHeight: 19,
    marginTop: 6
  },
  submitButton: {
    backgroundColor: "#079B68",
    borderRadius: 14,
    padding: 17,
    alignItems: "center",
    marginTop: 22,
    borderWidth: 1,
    borderColor: "#4DE5A5",
    elevation: 5,
    shadowColor: "#079B68",
    shadowOpacity: 0.24,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 3 }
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
    color: "#07865A",
    fontWeight: "900"
  },
  footer: {
    color: "#91A198",
    fontSize: 11,
    textAlign: "center",
    marginTop: 15
  }
});

      
