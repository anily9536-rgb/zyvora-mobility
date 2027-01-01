
import React, { useCallback, useEffect, useState } from "react";
import {
  View, Text, Image, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert, StyleSheet, RefreshControl, TextInput, Linking
} from "react-native";
import { supabase } from "./supabase";
import * as Location from "expo-location";
export default function CaptainDashboard({ session, onLogout, notificationRideId }) {
  const [profile, setProfile] = useState(null);
  const [accountProfile, setAccountProfile] = useState(null);
const [editProfile, setEditProfile] = useState(false);
const [profileName, setProfileName] = useState("");
const [profilePhone, setProfilePhone] = useState("");
const [profileSaving, setProfileSaving] = useState(false);
    const [rides, setRides] = useState([]);
  const [captainAvatarUrl, setCaptainAvatarUrl] = useState(null);
  const [currentRide, setCurrentRide] = useState(null);
  const [activeCustomerContact, setActiveCustomerContact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ridePin, setRidePin] = useState("");
const [parcelClockNow, setParcelClockNow] = useState(Date.now());

useEffect(() => {
  if (
    currentRide?.booking_type !== "parcel" ||
    !currentRide?.parcel_pickup_arrived_at
  ) {
    return;
  }

  const timer = setInterval(() => {
    setParcelClockNow(Date.now());
  }, 1000);

  return () => clearInterval(timer);
}, [
  currentRide?.id,
  currentRide?.booking_type,
  currentRide?.parcel_pickup_arrived_at
]);
const [captainReviews, setCaptainReviews] = useState([]);
  const [captainEarnings, setCaptainEarnings] = useState(null);
    const [captainWallet, setCaptainWallet] = useState(null);
  const [walletLoading, setWalletLoading] = useState(false);
    const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawUpi, setWithdrawUpi] = useState("");
  const [withdrawBusy, setWithdrawBusy] = useState(false);
    const [withdrawalHistory, setWithdrawalHistory] = useState([]);
 const [walletTransactions, setWalletTransactions] = useState([]);
    // Captain Incentive Progress
  const [captainIncentives, setCaptainIncentives] = useState([]);
  const [incentivesLoading, setIncentivesLoading] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  const [emergencyAlerts, setEmergencyAlerts] = useState([]);
  const [emergencyAlertHistory, setEmergencyAlertHistory] = useState([]);
  const [showEmergencyAlertHistory, setShowEmergencyAlertHistory] = useState(false);
  const captainId = session?.user?.id;

  // Captain Daily Attendance
  const [attendance, setAttendance] = useState(null);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [attendanceBusy, setAttendanceBusy] = useState(false);

  async function loadCaptainAttendance() {
    if (!captainId) return;

    setAttendanceLoading(true);

    try {
      const today = new Date().toLocaleDateString("en-CA", {
        timeZone: "Asia/Kolkata"
      });

      const { data, error } = await supabase
        .from("zyvora_captain_attendance")
        .select("*")
        .eq("captain_id", captainId)
        .eq("attendance_date", today)
        .maybeSingle();

      if (error) throw error;

      setAttendance(data || null);
    } catch (error) {
      console.log("Attendance loading error:", error.message);
    } finally {
      setAttendanceLoading(false);
    }
  }

  async function getAttendanceLocation() {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        return { p_latitude: null, p_longitude: null };
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced
      });

      return {
        p_latitude: position.coords.latitude,
        p_longitude: position.coords.longitude
      };
    } catch (error) {
      console.log("Attendance location error:", error.message);
      return { p_latitude: null, p_longitude: null };
    }
  }

  async function captainCheckIn() {
    if (attendanceBusy) return;

    setAttendanceBusy(true);

    try {
      const location = await getAttendanceLocation();

      const { error } = await supabase.rpc(
        "zyvora_captain_check_in",
        location
      );

      if (error) throw error;

      Alert.alert("ZYVORA Attendance", "Your check-in is successful.");
      await loadCaptainAttendance();
    } catch (error) {
      Alert.alert("Check-In Failed", error.message);
    } finally {
      setAttendanceBusy(false);
    }
  }

  async function captainCheckOut() {
    if (attendanceBusy) return;

    setAttendanceBusy(true);

    try {
      const location = await getAttendanceLocation();

      const { error } = await supabase.rpc(
        "zyvora_captain_check_out",
        location
      );

      if (error) throw error;

      Alert.alert("ZYVORA Attendance", "Your check-out is successful.");
      await loadCaptainAttendance();
    } catch (error) {
      Alert.alert("Check-Out Failed", error.message);
    } finally {
      setAttendanceBusy(false);
    }
  }

    async function loadCaptainIncentives() {
    if (!captainId) return;

    setIncentivesLoading(true);

    try {
      const now = new Date().toISOString();

      const { data: rules, error: rulesError } = await supabase
        .from("zyvora_captain_incentive_rules")
        .select("id, title, description, target_completed_rides, bonus_amount, starts_at, ends_at")
        .eq("active", true)
        .lte("starts_at", now)
        .gte("ends_at", now)
        .order("ends_at", { ascending: true });

      if (rulesError) throw rulesError;

      const { data: rewards, error: rewardsError } = await supabase
        .from("zyvora_captain_incentive_rewards")
        .select("rule_id, bonus_amount, created_at")
        .eq("captain_id", captainId);

      if (rewardsError) throw rewardsError;

      const progress = await Promise.all(
        (rules || []).map(async (rule) => {
          const { count, error } = await supabase
            .from("rides")
            .select("id", { count: "exact", head: true })
            .eq("captain_id", captainId)
            .eq("status", "completed")
            .gte("completed_at", rule.starts_at)
            .lte("completed_at", rule.ends_at);

          if (error) throw error;

          const reward = (rewards || []).find(
            item => item.rule_id === rule.id
          );

          return {
            ...rule,
            completed_rides: count || 0,
            earned: Boolean(reward),
            earned_amount: reward?.bonus_amount || 0
          };
        })
      );

      setCaptainIncentives(progress);
    } catch (error) {
      console.log("Captain incentive loading error:", error.message);
      setCaptainIncentives([]);
    } finally {
      setIncentivesLoading(false);
    }
  }
  const loadDashboard = useCallback(async () => {
    if (!captainId) {
      setLoading(false);
      setRefreshing(false);
      setWalletLoading(false);
      return;
    }

    setWalletLoading(true);

    try {
      const { data: captain, error: profileError } = await supabase
        .from("captain_profiles")
        .select("id, verification_status, is_online, vehicle_type, vehicle_number")
        .eq("id", captainId)
        .single();

      if (profileError) throw profileError;
      setProfile(captain);

      const { data: accountData, error: accountError } =
        await supabase
          .from("profiles")
          .select("id, full_name, phone, email")
          .eq("id", captainId)
          .single();

      if (accountError) throw accountError;

      setAccountProfile(accountData);
      setProfileName(accountData.full_name || "");
      setProfilePhone(accountData.phone || "");
      const { data: selfieData } = await supabase
        .from("captain_documents")
        .select("storage_path")
        .eq("captain_id", captainId)
        .eq("document_type", "captain_selfie")
        .limit(1)
        .maybeSingle();

      if (selfieData?.storage_path) {
        const { data: signedPhoto } = await supabase.storage
          .from("zyvora-captain-documents")
          .createSignedUrl(selfieData.storage_path, 3600);

        setCaptainAvatarUrl(signedPhoto?.signedUrl || null);
      } else {
        setCaptainAvatarUrl(null);
      }
      const { data: reviewData, error: reviewError } =
        await supabase.rpc("captain_get_my_reviews");

      if (reviewError) throw reviewError;
      setCaptainReviews(reviewData || []);

      const { data: earningsData, error: earningsError } =
        await supabase.rpc("captain_get_my_earnings");

      if (earningsError) throw earningsError;

      setCaptainEarnings(
        Array.isArray(earningsData) ? earningsData[0] || null : earningsData
      );

      const { data: walletData, error: walletError } =
        await supabase.rpc("captain_get_my_wallet");

      if (walletError) throw walletError;

      setCaptainWallet(
        Array.isArray(walletData) ? walletData[0] || null : walletData
      );

      const { data: withdrawalData, error: withdrawalError } =
        await supabase
          .from("captain_withdrawals")
          .select("id, amount, status, payout_address, admin_note, transfer_reference, requested_at, reviewed_at")
          .eq("captain_id", captainId)
          .order("requested_at", { ascending: false })
          .limit(10);

      if (withdrawalError) throw withdrawalError;
      setWithdrawalHistory(withdrawalData || []);

      const { data: transactionData, error: transactionError } =
        await supabase
          .from("captain_wallet_transactions")
          .select("id, entry_type, amount, reference_id, description, created_at")
          .eq("captain_id", captainId)
          .order("created_at", { ascending: false })
          .limit(30);

      if (transactionError) throw transactionError;
      setWalletTransactions(transactionData || []);
      await loadCaptainIncentives();
      await loadCaptainAttendance();
      const { data: notificationData, error: notificationError } =
        await supabase
          .from("captain_notifications")
          .select("id, title, message, notification_type, is_read, created_at")
          .eq("captain_id", captainId)
          .order("created_at", { ascending: false })
          .limit(30);

      if (notificationError) throw notificationError;
      setNotifications(notificationData || []);

      if (captain.verification_status !== "approved") {
        setCurrentRide(null);
        setRides([]);
        return;
      }

      const { data: activeData, error: activeError } =
        await supabase.rpc("captain_current_ride");

      if (activeError) throw activeError;

      let active = Array.isArray(activeData)
        ? activeData[0] || null
        : activeData || null;

      if (active?.id) {
        const { data: stopRows, error: stopsError } =
          await supabase.rpc("captain_get_ride_stops", {
            p_ride_ids: [active.id]
          });

        if (stopsError) throw stopsError;

        active = {
          ...active,
          stops:
            stopRows?.find((row) => row.ride_id === active.id)?.stops || []
        };
      }
      if (active?.id && active.booking_type === "parcel") {
        const { data: parcelTiming, error: timingError } = await supabase
          .from("rides")
          .select(
            "parcel_pickup_arrived_at, parcel_waiting_minutes, parcel_waiting_fee"
          )
          .eq("id", active.id)
          .single();

        if (timingError) throw timingError;

        active = {
          ...active,
          ...parcelTiming
        };
      }
      setCurrentRide(active);

      if (!active && captain.is_online) {
        const { data: available, error: rideError } =
          await supabase.rpc("captain_available_rides");

        if (rideError) throw rideError;

        const availableIds = (available || [])
          .map((ride) => ride.id)
          .filter(Boolean);

        let ridesWithStops = available || [];

        if (availableIds.length > 0) {
          const { data: stopsRows, error: stopsError } =
            await supabase.rpc("captain_get_ride_stops", {
              p_ride_ids: availableIds
            });

          if (stopsError) throw stopsError;

          const stopsByRide = new Map(
            (stopsRows || []).map((row) => [
              row.ride_id,
              row.stops || []
            ])
          );

          ridesWithStops = (available || []).map((ride) => ({
            ...ride,
            stops: stopsByRide.get(ride.id) || []
          }));
        }

        setRides(ridesWithStops);
      } else {
        setRides([]);
      }
    } catch (error) {
      Alert.alert(
        "Dashboard Error",
        error?.message || "Unable to load dashboard."
      );
    } finally {
      setWalletLoading(false);
      setLoading(false);
      setRefreshing(false);
    }
  }, [captainId]);
  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);
    // Refresh available rides when Captain opens a ride notification.
  useEffect(() => {
    if (!notificationRideId) return;

    setShowNotifications(false);
    loadDashboard();

    Alert.alert(
            "New ZYVORA Ride or Parcel Request",
      "A new booking is available. Check the available requests list."
    );
  }, [notificationRideId, loadDashboard]);
    // Load Active Ride Customer Contact
  useEffect(() => {
    let cancelled = false;

    async function loadActiveCustomerContact() {
      if (!currentRide?.id) {
        setActiveCustomerContact(null);
        return;
      }

      const { data, error } = await supabase.rpc(
        "captain_get_active_customer_contact",
        {
          p_ride_id: currentRide.id
        }
      );

      if (cancelled) return;

      if (error) {
        setActiveCustomerContact(null);
        console.log("Customer contact error:", error.message);
        return;
      }

      const contact = Array.isArray(data) ? data[0] : data;
      setActiveCustomerContact(contact || null);
    }

    loadActiveCustomerContact();

    return () => {
      cancelled = true;
    };
  }, [currentRide?.id, currentRide?.status]);
  // ZYVORA Captain Realtime Notifications
  useEffect(() => {
    if (!captainId) return;

    const notificationChannel = supabase
      .channel(`captain-notifications-${captainId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "captain_notifications",
          filter: `captain_id=eq.${captainId}`,
        },
        (payload) => {
          const newNotification = payload.new;

          setNotifications((previous) => {
            if (previous.some((item) => item.id === newNotification.id)) {
              return previous;
            }

            return [newNotification, ...previous].slice(0, 30);
          });

          Alert.alert(
            newNotification.title || "ZYVORA Notification",
            newNotification.message || "You have a new notification."
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(notificationChannel);
    };
  }, [captainId]);

  // ZYVORA Captain Active Ride Emergency Alerts
  useEffect(() => {
    if (!currentRide?.id) {
      setEmergencyAlerts([]);
      return;
    }

    let cancelled = false;

    const loadRideEmergencyAlerts = async () => {
      const { data, error } = await supabase
        .from("zyvora_emergency_alerts")
        .select("id, ride_id, message, status, latitude, longitude, created_at")
        .eq("ride_id", currentRide.id)
        .in("status", ["open", "acknowledged"])
        .order("created_at", { ascending: false });

      if (!cancelled && !error) {
        setEmergencyAlerts(data || []);
      }
    };

    loadRideEmergencyAlerts();

    const interval = setInterval(
      loadRideEmergencyAlerts,
      15000
    );

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [currentRide?.id]);
  // ZYVORA Captain SOS Alert History
  useEffect(() => {
    if (!captainId) {
      setEmergencyAlertHistory([]);
      return;
    }

    let cancelled = false;

    const loadEmergencyAlertHistory = async () => {
      try {
        const { data: captainRides, error: ridesError } = await supabase
          .from("rides")
          .select("id")
          .eq("captain_id", captainId)
          .order("requested_at", { ascending: false })
          .limit(500);

        if (ridesError) throw ridesError;

        const rideIds = (captainRides || []).map((ride) => ride.id);

        if (rideIds.length === 0) {
          if (!cancelled) setEmergencyAlertHistory([]);
          return;
        }

        const { data, error } = await supabase
          .from("zyvora_emergency_alerts")
          .select("*")
          .in("ride_id", rideIds)
          .order("created_at", { ascending: false })
          .limit(100);

        if (error) throw error;

        if (!cancelled) {
          setEmergencyAlertHistory(data || []);
        }
      } catch (error) {
        console.log("SOS history error:", error.message);
      }
    };

    loadEmergencyAlertHistory();

    const interval = setInterval(loadEmergencyAlertHistory, 30000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [captainId]);
  // Captain acknowledges an active SOS alert
  async function acknowledgeEmergencySOS(alertId) {
    try {
      const { error } = await supabase
        .from("zyvora_emergency_alerts")
                        .update({
          status: "acknowledged",
          updated_at: new Date().toISOString()
        })
        .eq("id", alertId)
        .eq("status", "open");

      if (error) throw error;

      const { data, error: refreshError } = await supabase
        .from("zyvora_emergency_alerts")
        .select("id, ride_id, message, status, latitude, longitude, created_at")
        .eq("ride_id", currentRide.id)
        .in("status", ["open", "acknowledged"])
        .order("created_at", { ascending: false });

      if (refreshError) throw refreshError;

      setEmergencyAlerts(data || []);
      Alert.alert("SOS Acknowledged", "Emergency alert successfully acknowledged.");
    } catch (error) {
      Alert.alert(
        "SOS Error",
        error.message || "SOS acknowledge nahi ho paya."
      );
    }
  }

    const saveCaptainProfile = async () => {
    const cleanPhone = profilePhone.trim();
    const phoneDigits = cleanPhone.replace(/\D/g, "");

    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      Alert.alert(
        "Invalid Phone",
        "Please enter a valid phone number with 10 to 15 digits."
      );
      return;
    }

    if (!captainId) {
      Alert.alert("Error", "Captain account not found.");
      return;
    }

    try {
      setProfileSaving(true);

      const { data, error } = await supabase
        .from("profiles")
        .update({
          phone: cleanPhone
        })
        .eq("id", captainId)
        .select("id, full_name, phone, email")
        .single();

      if (error) throw error;

      setAccountProfile(data);
      setProfilePhone(data.phone || "");
      setEditProfile(false);

      Alert.alert("Success", "Phone number updated successfully.");
    } catch (error) {
      Alert.alert(
        "Profile Update Failed",
        error.message || "Please try again."
      );
    } finally {
      setProfileSaving(false);
    }
  };
        
        

  const markNotificationRead = async (notificationId) => {
    try {
      const { error } = await supabase
        .from("captain_notifications")
        .update({ is_read: true })
        .eq("id", notificationId)
        .eq("captain_id", captainId);

      if (error) throw error;

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notificationId
            ? { ...item, is_read: true }
            : item
        )
      );
    } catch (error) {
      Alert.alert("Notification Error", error.message);
    }
  };

  // ZYVORA Captain Live GPS Tracking
  useEffect(() => {
    let locationSubscription = null;
    let cancelled = false;

    async function startLocationTracking() {
      if (
        !captainId ||
        !profile?.is_online ||
        profile?.verification_status !== "approved"
      ) {
        return;
      }

      try {
        const { status } =
          await Location.requestForegroundPermissionsAsync();

        if (status !== "granted" || cancelled) {
          console.log("Captain GPS permission not granted");
          return;
        }

        locationSubscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: 5000,
            distanceInterval: 10,
          },
          async (location) => {
            if (cancelled) return;

            try {
              const { error } = await supabase.rpc(
                "captain_update_location",
                {
                  p_latitude: location.coords.latitude,
                  p_longitude: location.coords.longitude,
                }
              );

              if (error) {
                console.log("GPS update error:", error.message);
              }
            } catch (error) {
              console.log("GPS tracking error:", error.message);
            }
          }
        );
      } catch (error) {
        console.log("GPS start error:", error.message);
      }
    }

    startLocationTracking();

    return () => {
      cancelled = true;

      if (locationSubscription) {
        locationSubscription.remove();
      }
    };
  }, [
    captainId,
    profile?.is_online,
    profile?.verification_status,
  ]);
  const refresh = () => {
    setRefreshing(true);
    loadDashboard();
  };
  const requestWithdrawal = async () => {
    if (withdrawBusy) return;

    const amount = Number(withdrawAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      Alert.alert("Invalid Amount", "Enter a valid withdrawal amount.");
      return;
    }

    if (!withdrawUpi.trim()) {
      Alert.alert("UPI Required", "Enter your UPI ID.");
      return;
    }

    if (amount > Number(captainWallet?.available_balance || 0)) {
      Alert.alert("Insufficient Balance", "Your available wallet balance is too low.");
      return;
    }

    try {
      setWithdrawBusy(true);

      const { data, error } = await supabase.rpc(
        "captain_request_withdrawal",
        {
          p_amount: amount,
          p_upi_id: withdrawUpi.trim()
        }
      );

      if (error) throw error;

      setWithdrawAmount("");
      await loadDashboard();

      Alert.alert(
        "Request Submitted",
        "Your withdrawal request has been sent to ZYVORA Admin."
      );
    } catch (error) {
      Alert.alert("Withdrawal Failed", error.message);
    } finally {
      setWithdrawBusy(false);
    }
  };
  const changeOnlineStatus = async () => {
    if (busy || !profile) return;

    const nextStatus = !profile.is_online;

    if (nextStatus && profile.verification_status !== "approved") {
      Alert.alert("Verification Pending", "Admin approval is required.");
      return;
    }

    if (nextStatus && currentRide) {
      Alert.alert("Active Ride", "Complete your current ride first.");
      return;
    }

    try {
      setBusy(true);

      const { error } = await supabase.rpc("captain_set_online", {
        p_is_online: nextStatus
      });

      if (error) throw error;

      await loadDashboard();
      Alert.alert("Status Updated", nextStatus ? "You are online." : "You are offline.");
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

      await loadDashboard();
      Alert.alert("Ride Accepted", "Ride assigned successfully.");
    } catch (error) {
      Alert.alert("Unable to Accept", error.message);
      await loadDashboard();
    } finally {
      setBusy(false);
    }
  };
    const verifyRidePin = async () => {
    if (!currentRide || ridePin.length !== 6 || busy) {
      Alert.alert(
        "Invalid PIN",
        "Enter the customer's 6-digit ride PIN."
      );
      return;
    }

    try {
      setBusy(true);

      const { data, error } = await supabase.rpc(
        "captain_verify_ride_pin",
        {
          p_ride_id: currentRide.id,
          p_pin: ridePin
        }
      );

      if (error) throw error;

      if (data !== true) {
        setRidePin("");
        Alert.alert(
          "PIN Not Verified",
          "Incorrect PIN or verification temporarily locked after 5 failed attempts. Please try again later."
        );
        return;
      }

      setRidePin("");
      await loadDashboard();

      Alert.alert(
        "PIN Verified",
        "Customer PIN verified. You can now start the ride."
      );
    } catch (error) {
      Alert.alert("PIN Verification Failed", error.message);
    } finally {
      setBusy(false);
    }
  };
  const updateRideStatus = async (nextStatus) => {
    if (busy || !currentRide) return;

    const messages = {
      arriving: "Confirm that you are going to the pickup location?",
      started: "Confirm that the passenger has boarded and the ride is starting?",
      completed: "Confirm that the ride is completed?"
    };

    Alert.alert(
      "Confirm Ride Status",
      messages[nextStatus],
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Confirm",
          onPress: async () => {
            try {
              setBusy(true);

                            if (
                nextStatus === "started" &&
                currentRide.booking_type === "parcel" &&
                !currentRide.parcel_pickup_arrived_at
              ) {
                const { error } = await supabase.rpc(
                  "captain_mark_parcel_arrived",
                  { p_ride_id: currentRide.id }
                );

                if (error) throw error;

                await loadDashboard();
                Alert.alert(
                  "Pickup Arrived",
                  "Waiting timer has started. First 10 minutes are free."
                );
                return;
              }

                            if (
                nextStatus === "started" &&
                currentRide.booking_type === "parcel"
              ) {
                const { error } = await supabase.rpc(
                  "captain_pickup_parcel",
                  { p_ride_id: currentRide.id }
                );

                if (error) throw error;
              } else {
                const { error } = await supabase.rpc(
                  "captain_update_ride_status",
                  {
                    p_ride_id: currentRide.id,
                    p_next_status: nextStatus
                  }
                );

                if (error) throw error;
              }

              await loadDashboard();

              if (nextStatus === "completed") {
                Alert.alert("Ride Completed", "Your ride has been completed.");
              }
            } catch (error) {
              Alert.alert("Update Failed", error.message);
            } finally {
              setBusy(false);
            }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#12A58F" />
        <Text style={styles.muted}>Loading Captain Dashboard...</Text>
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={styles.center}>
        <Text style={styles.heading}>Captain Profile Not Found</Text>
        <TouchableOpacity style={styles.button} onPress={onLogout}>
          <Text style={styles.buttonText}>LOGOUT</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const approved = profile.verification_status === "approved";

    const isParcelRide = currentRide?.booking_type === "parcel";

  const nextAction = {
    accepted: {
      status: "arriving",
      label: "I AM GOING TO PICKUP"
    },
    arriving: {
      status: "started",
      label: isParcelRide
  ? (currentRide.parcel_pickup_arrived_at
      ? "PICKED UP PARCEL"
      : "ARRIVED AT PICKUP")
  : "START RIDE"
    },
    started: {
      status: "completed",
      label: isParcelRide ? "DELIVER PARCEL" : "COMPLETE RIDE"
    }
  };

  const action = currentRide ? nextAction[currentRide.status] : null;

  return (
    <View style={styles.container}>
            <View style={styles.header}>
        <View>
          <Text style={styles.logo}>ZYVORA</Text>
          <Text style={styles.headerSub}>CAPTAIN DASHBOARD</Text>
        </View>

        <View style={styles.headerRight}>
          <View style={styles.headerProfile}>
            {captainAvatarUrl ? (
              <Image
                source={{ uri: captainAvatarUrl }}
                style={styles.headerAvatar}
              />
            ) : (
              <View style={styles.headerAvatarFallback}>
                <Text style={styles.headerInitial}>
                  {(accountProfile?.full_name || "C").charAt(0).toUpperCase()}
                </Text>
              </View>
            )}

            <Text style={styles.headerName} numberOfLines={1}>
              {accountProfile?.full_name || "Captain"}
            </Text>
          </View>

          <TouchableOpacity onPress={onLogout}>
            <Text style={styles.logout}>LOGOUT</Text>
          </TouchableOpacity>
        </View>
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
      >
        <Text style={styles.welcome}>Welcome, Captain!</Text>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>ZYVORA DAILY ATTENDANCE</Text>

          {attendanceLoading ? (
            <ActivityIndicator color="#12A58F" />
          ) : (
            <>
              <Text style={{
                color: attendance?.status === "checked_in"
                  ? "#15803D"
                  : attendance?.status === "checked_out"
                    ? "#64748B"
                    : "#D97706",
                fontSize: 16,
                fontWeight: "900",
                marginTop: 8
              }}>
                {attendance?.status === "checked_in"
                  ? "● CHECKED IN"
                  : attendance?.status === "checked_out"
                    ? "✓ CHECKED OUT"
                    : "● NOT CHECKED IN"}
              </Text>

              {attendance?.check_in_at && (
                <Text style={styles.muted}>
                  Check-In: {new Date(attendance.check_in_at).toLocaleTimeString("en-IN")}
                </Text>
              )}

              {attendance?.check_out_at && (
                <Text style={styles.muted}>
                  Check-Out: {new Date(attendance.check_out_at).toLocaleTimeString("en-IN")}
                </Text>
              )}

              {!attendance ? (
                <TouchableOpacity
                  style={[styles.button, { marginTop: 14 }]}
                  disabled={attendanceBusy}
                  onPress={captainCheckIn}
                >
                  <Text style={styles.buttonText}>
                    {attendanceBusy ? "PLEASE WAIT..." : "CHECK IN"}
                  </Text>
                </TouchableOpacity>
              ) : attendance.status === "checked_in" ? (
                <TouchableOpacity
                  style={[styles.button, {
                    marginTop: 14,
                    backgroundColor: "#B45309"
                  }]}
                  disabled={attendanceBusy}
                  onPress={captainCheckOut}
                >
                  <Text style={styles.buttonText}>
                    {attendanceBusy ? "PLEASE WAIT..." : "CHECK OUT"}
                  </Text>
                </TouchableOpacity>
              ) : (
                <Text style={[styles.muted, { marginTop: 12 }]}>
                  Today's attendance is complete.
                </Text>
              )}
            </>
          )}
        </View>

        <View style={styles.card}>
          <TouchableOpacity
            onPress={() => setShowNotifications(!showNotifications)}
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center"
            }}
          >
            <Text style={styles.sectionTitle}>
              🔔 NOTIFICATIONS
            </Text>

            <Text style={{
              color: "#087F73",
              fontWeight: "900"
            }}>
              {notifications.filter((item) => !item.is_read).length} NEW
            </Text>
          </TouchableOpacity>

          {showNotifications && (
            <View style={{ marginTop: 12 }}>
              {notifications.length === 0 ? (
                <Text style={styles.muted}>
                  No notifications yet.
                </Text>
              ) : (
                notifications.map((item) => (
                  <View
                    key={item.id}
                    style={{
                      padding: 12,
                      marginTop: 10,
                      borderRadius: 10,
                      backgroundColor: item.is_read
                        ? "#F3F6FA"
                        : "#E5F5F2"
                    }}
                  >
                    <Text style={{
                      color: "#172B3B",
                      fontWeight: "900"
                    }}>
                      {item.title}
                    </Text>

                    <Text style={styles.muted}>
                      {item.message}
                    </Text>

                    {!item.is_read && (
                      <TouchableOpacity
                        onPress={() => markNotificationRead(item.id)}
                        style={{
                          alignSelf: "flex-start",
                          marginTop: 10
                        }}
                      >
                        <Text style={{
                          color: "#087F73",
                          fontWeight: "900"
                        }}>
                          MARK AS READ
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ))
              )}
            </View>
          )}
        </View>

        {accountProfile && (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>MY ACCOUNT SETTINGS</Text>

                        <Text style={styles.muted}>FULL NAME · READ ONLY</Text>
            <Text style={styles.vehicle}>
              {accountProfile.full_name || "Not available"}
            </Text>

            <Text style={styles.muted}>PHONE NUMBER</Text>
            {editProfile ? (
              <TextInput
                value={profilePhone}
                onChangeText={setProfilePhone}
                placeholder="Enter phone number"
                keyboardType="phone-pad"
                maxLength={15}
                style={{
                  borderWidth: 1,
                  borderColor: "#DCE5EA",
                  borderRadius: 10,
                  padding: 12,
                  color: "#172B3B",
                  marginTop: 8
                }}
              />
            ) : (
              <Text style={styles.vehicle}>
                {accountProfile.phone || "Not available"}
              </Text>
            )}

            <Text style={styles.muted}>EMAIL ADDRESS · READ ONLY</Text>
            <Text style={styles.vehicle}>
              {accountProfile.email || "Not available"}
            </Text>

            {editProfile ? (
              <>
                <TouchableOpacity
                  style={[
                    styles.acceptButton,
                    profileSaving && styles.disabled
                  ]}
                  onPress={saveCaptainProfile}
                  disabled={profileSaving}
                >
                  {profileSaving ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.buttonText}>SAVE PROFILE</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.button}
                  disabled={profileSaving}
                  onPress={() => {
                    setProfileName(accountProfile.full_name || "");
                    setProfilePhone(accountProfile.phone || "");
                    setEditProfile(false);
                  }}
                >
                  <Text style={styles.buttonText}>CANCEL</Text>
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity
                style={styles.acceptButton}
                onPress={() => setEditProfile(true)}
              >
                <Text style={styles.buttonText}>EDIT PROFILE</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.cardLabel}>VERIFICATION STATUS</Text>
          <Text style={[styles.status, {
            color: approved ? "#087F73" : "#B7791F"
          }]}>
            {(profile.verification_status || "pending").toUpperCase()}
          </Text>
          {!approved && (
            <Text style={styles.muted}>
              Admin approval is required before receiving rides.
            </Text>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>YOUR VEHICLE</Text>
          <Text style={styles.vehicle}>{profile.vehicle_type || "Not available"}</Text>
          <Text style={styles.muted}>{profile.vehicle_number || ""}</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.cardLabel}>CUSTOMER RATING</Text>

          <Text style={styles.vehicle}>
            {captainReviews.length
              ? `${(
                  captainReviews.reduce(
                    (sum, review) => sum + Number(review.rating || 0),
                    0
                  ) / captainReviews.length
                ).toFixed(1)} / 5`
              : "NEW CAPTAIN"}
          </Text>

          <Text style={styles.muted}>
            {captainReviews.length} customer review(s)
          </Text>

          {captainReviews.slice(0, 5).map((review) => (
            <View
              key={review.review_id}
              style={{
                borderTopWidth: 1,
                borderTopColor: "#E5E7EB",
                paddingTop: 10,
                marginTop: 10
              }}
            >
              <Text style={{ color: "#F5A623", fontSize: 18 }}>
                {"★".repeat(Number(review.rating || 0))}
                {"☆".repeat(5 - Number(review.rating || 0))}
              </Text>

              <Text style={styles.muted}>
                {review.comment || "No written comment"}
              </Text>
            </View>
          ))}
                    </View>
                    <View style={styles.card}>
          <Text style={styles.cardLabel}>
            ZYVORA CAPTAIN INCENTIVES
          </Text>

          {incentivesLoading ? (
            <ActivityIndicator color="#12A58F" />
          ) : captainIncentives.length === 0 ? (
            <Text style={styles.muted}>
              No active incentives available right now.
            </Text>
          ) : (
            captainIncentives.map((item) => {
              const progress = Math.min(
                100,
                (item.completed_rides /
                  item.target_completed_rides) * 100
              );

              return (
                <View
                  key={item.id}
                  style={{
                    backgroundColor: "#F3F6FA",
                    padding: 14,
                    borderRadius: 12,
                    marginTop: 12
                  }}
                >
                  <Text style={styles.vehicle}>
                    {item.title}
                  </Text>

                  {item.description ? (
                    <Text style={styles.muted}>
                      {item.description}
                    </Text>
                  ) : null}

                  <Text style={styles.cardLabel}>
                    BONUS: ₹{Number(item.bonus_amount).toFixed(2)}
                  </Text>

                  <Text style={styles.muted}>
                    Completed rides: {item.completed_rides} / {item.target_completed_rides}
                  </Text>

                  <View style={{
                    height: 9,
                    backgroundColor: "#DCE4EC",
                    borderRadius: 10,
                    overflow: "hidden",
                    marginTop: 10
                  }}>
                    <View style={{
                      height: 9,
                      width: `${progress}%`,
                      backgroundColor: "#12A58F",
                      borderRadius: 10
                    }} />
                  </View>

                  <Text style={{
                    color: item.earned ? "#15803D" : "#526273",
                    fontWeight: "700",
                    marginTop: 10
                  }}>
                    {item.earned
                      ? `BONUS EARNED: ₹${Number(item.earned_amount).toFixed(2)}`
                      : `${Math.max(
                          0,
                          item.target_completed_rides - item.completed_rides
                        )} more rides to earn bonus`}
                  </Text>

                  <Text style={styles.muted}>
                    Valid till: {new Date(item.ends_at).toLocaleString("en-IN")}
                  </Text>
                </View>
              );
            })
          )}
        </View>
                    <View style={styles.card}>
          <Text style={styles.cardLabel}>YOUR EARNINGS</Text>

          <Text style={styles.vehicle}>
            ₹{Number(captainEarnings?.daily_earnings || 0).toFixed(2)}
          </Text>
          <Text style={styles.muted}>
            TODAY · {captainEarnings?.daily_rides || 0} completed rides
          </Text>

          <View style={{ borderTopWidth: 1, borderTopColor: "#E5E7EB", marginTop: 14, paddingTop: 12 }}>
            <Text style={styles.cardLabel}>THIS WEEK</Text>
            <Text style={styles.vehicle}>
              ₹{Number(captainEarnings?.weekly_earnings || 0).toFixed(2)}
            </Text>
            <Text style={styles.muted}>
              {captainEarnings?.weekly_rides || 0} completed rides
            </Text>
          </View>

          <View style={{ borderTopWidth: 1, borderTopColor: "#E5E7EB", marginTop: 14, paddingTop: 12 }}>
            <Text style={styles.cardLabel}>THIS MONTH</Text>
            <Text style={styles.vehicle}>
              ₹{Number(captainEarnings?.monthly_earnings || 0).toFixed(2)}
            </Text>
            <Text style={styles.muted}>
              {captainEarnings?.monthly_rides || 0} completed rides
            </Text>
          </View>

          <Text style={styles.muted}>
            Total completed rides: {captainEarnings?.total_completed_rides || 0}
          </Text>
          <Text style={styles.muted}>
            Gross ride fare before platform commission.
          </Text>
        </View>
        
                    <View style={styles.card}>
          <Text style={styles.cardLabel}>MY WALLET</Text>

          {walletLoading ? (
            <ActivityIndicator color="#12A58F" />
          ) : (
            <>
              <Text style={styles.vehicle}>
                ₹{Number(captainWallet?.wallet_balance || 0).toFixed(2)}
              </Text>
              <Text style={styles.muted}>TOTAL WALLET BALANCE</Text>

              <View style={{
                borderTopWidth: 1,
                borderTopColor: "#E5E7EB",
                marginTop: 14,
                paddingTop: 12
              }}>
                <Text style={styles.cardLabel}>AVAILABLE TO WITHDRAW</Text>
                <Text style={styles.vehicle}>
                  ₹{Number(captainWallet?.available_balance || 0).toFixed(2)}
                </Text>
              </View>

              <Text style={styles.muted}>
                Locked amount: ₹
                {Number(captainWallet?.locked_balance || 0).toFixed(2)}
              </Text>
            </>
          )}
          <View style={{
            borderTopWidth: 1,
            borderTopColor: "#E5E7EB",
            marginTop: 16,
            paddingTop: 14
          }}>
            <Text style={styles.cardLabel}>WITHDRAW MONEY</Text>

            <TextInput
              style={{
                backgroundColor: "#F3F6FA",
                padding: 14,
                borderRadius: 10,
                marginTop: 12,
                color: "#172B3B"
              }}
              placeholder="Enter amount in ₹"
              placeholderTextColor="#82909E"
              keyboardType="decimal-pad"
              value={withdrawAmount}
              onChangeText={setWithdrawAmount}
            />

            <TextInput
              style={{
                backgroundColor: "#F3F6FA",
                padding: 14,
                borderRadius: 10,
                marginTop: 10,
                color: "#172B3B"
              }}
              placeholder="Enter UPI ID"
              placeholderTextColor="#82909E"
              autoCapitalize="none"
              value={withdrawUpi}
              onChangeText={setWithdrawUpi}
            />

            <TouchableOpacity
              style={[
                styles.acceptButton,
                withdrawBusy && styles.disabled
              ]}
              onPress={requestWithdrawal}
              disabled={withdrawBusy || walletLoading}
            >
              {withdrawBusy ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonText}>REQUEST WITHDRAWAL</Text>
              )}
            </TouchableOpacity>

                        <Text style={styles.muted}>
              Withdrawal requests require Admin approval.
            </Text>

            <View style={{
              borderTopWidth: 1,
              borderTopColor: "#E5E7EB",
              marginTop: 18,
              paddingTop: 14
            }}>
              <Text style={styles.cardLabel}>WITHDRAWAL HISTORY</Text>

              {withdrawalHistory.length === 0 ? (
                <Text style={styles.muted}>
                  No withdrawal requests yet.
                </Text>
              ) : (
                withdrawalHistory.map((item) => (
                  <View key={item.id} style={{
                    backgroundColor: "#F3F6FA",
                    padding: 12,
                    borderRadius: 10,
                    marginTop: 10
                  }}>
                    <Text style={styles.vehicle}>
                      ₹{Number(item.amount || 0).toFixed(2)}
                    </Text>
                    <Text style={styles.muted}>
                      Status: {String(item.status || "pending").toUpperCase()}
                    </Text>
                    <Text style={styles.muted}>
                      UPI: {item.payout_address || "-"}
                    </Text>
                    <Text style={styles.muted}>
                      Requested: {item.requested_at
                        ? new Date(item.requested_at).toLocaleString("en-IN")
                        : "-"}
                    </Text>
                    {item.transfer_reference ? (
                      <Text style={styles.muted}>
                        Transfer Ref: {item.transfer_reference}
                      </Text>
                    ) : null}
                    {item.admin_note ? (
                      <Text style={styles.muted}>
                        Admin Note: {item.admin_note}
                      </Text>
                    ) : null}
                  </View>
                ))
              )}
            </View>

            <View style={{
              borderTopWidth: 1,
              borderTopColor: "#E5E7EB",
              marginTop: 18,
              paddingTop: 14
            }}>
              <Text style={styles.cardLabel}>
                WALLET TRANSACTION HISTORY
              </Text>
              <Text style={styles.muted}>
                Latest 30 wallet transactions
              </Text>

              {walletTransactions.length === 0 ? (
                <Text style={styles.muted}>
                  No wallet transactions yet.
                </Text>
              ) : (
                walletTransactions.map((item) => (
                  <View key={item.id} style={{
                    backgroundColor: "#F3F6FA",
                    padding: 12,
                    borderRadius: 10,
                    marginTop: 10
                  }}>
                    <Text style={styles.vehicle}>
                      ₹{Number(item.amount || 0).toFixed(2)}
                    </Text>
                    <Text style={styles.muted}>
                      Type: {String(item.entry_type || "")
                        .replace(/_/g, " ").toUpperCase()}
                    </Text>
                    <Text style={styles.muted}>
                      Description: {item.description || "-"}
                    </Text>
                    <Text style={styles.muted}>
                      Reference: {item.reference_id || "-"}
                    </Text>
                    <Text style={styles.muted}>
                      Date: {item.created_at
                        ? new Date(item.created_at).toLocaleString("en-IN")
                        : "-"}
                    </Text>
                  </View>
                ))
              )}
            </View>
          </View>
        </View>
        <View style={styles.card}>
          <Text style={styles.cardLabel}>CAPTAIN AVAILABILITY</Text>
          <Text style={styles.vehicle}>
            {profile.is_online ? "YOU ARE ONLINE" : "YOU ARE OFFLINE"}
          </Text>

          <TouchableOpacity
            style={[
              styles.onlineButton,
              profile.is_online ? styles.offlineButton : styles.goOnlineButton,
              (!approved || busy || !!currentRide) && styles.disabled
            ]}
            onPress={changeOnlineStatus}
            disabled={!approved || busy || !!currentRide}
          >
            <Text style={styles.buttonText}>
              {profile.is_online ? "GO OFFLINE" : "GO ONLINE"}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.rideHeader}>
          <Text style={styles.sectionTitle}>
            {currentRide ? "YOUR ACTIVE RIDE" : "AVAILABLE RIDES"}
          </Text>
          <TouchableOpacity onPress={refresh}>
            <Text style={styles.refreshText}>REFRESH</Text>
          </TouchableOpacity>
        </View>

        {currentRide ? (
          <View style={styles.rideCard}>
                        <Text style={styles.rideTitle}>
              {currentRide.booking_type === "parcel"
                ? "📦 ACTIVE PARCEL DELIVERY"
                : "ACTIVE RIDE"}
            </Text>
            {currentRide.booking_type === "parcel" && (
              <View style={{
                backgroundColor: "#ECFDF5",
                padding: 12,
                borderRadius: 10,
                marginTop: 10,
                marginBottom: 12
              }}>
                <Text style={{
                  fontWeight: "900",
                  color: "#047857",
                  fontSize: 16
                }}>
                  📦 PARCEL DETAILS
                </Text>

                <Text style={styles.rideAddress}>
                  Type: {currentRide.parcel_type || "Other"}
                </Text>

                <Text style={styles.rideAddress}>
                  Weight: {currentRide.parcel_weight_kg || "—"} KG
                </Text>

                <Text style={styles.rideAddress}>
                  Size: {currentRide.parcel_size || "Not specified"}
                </Text>

                <Text style={styles.rideAddress}>
                  Fragile: {currentRide.parcel_is_fragile ? "Yes" : "No"}
                </Text>

                {!!currentRide.parcel_notes && (
                  <Text style={styles.rideAddress}>
                    Notes: {currentRide.parcel_notes}
                  </Text>
                )}
              </View>
            )}
              {currentRide.booking_type === "parcel" &&
 currentRide.parcel_pickup_arrived_at && (
  <View style={{
    backgroundColor: "#FFF7ED",
    padding: 12,
    borderRadius: 10,
    marginTop: 10,
    marginBottom: 12
  }}>
    <Text style={{ fontWeight: "900", color: "#9A3412" }}>
      PARCEL PICKUP WAITING
    </Text>

    <Text style={{ color: "#9A3412", marginTop: 6 }}>
        {currentRide.status === "arriving" ? (
      <>
        <Text style={{ color: "#9A3412", marginTop: 6 }}>
          Elapsed: {Math.floor(
            Math.max(
              0,
              parcelClockNow -
              new Date(currentRide.parcel_pickup_arrived_at).getTime()
            ) / 60000
          )} minutes
        </Text>

        <Text style={{ color: "#047857", marginTop: 6 }}>
          Free time: First 10 minutes
        </Text>

        <Text style={{ color: "#9A3412", marginTop: 6 }}>
          Waiting fee: ₹{Math.max(
            0,
            Math.ceil(
              Math.max(
                0,
                parcelClockNow -
                new Date(currentRide.parcel_pickup_arrived_at).getTime()
              ) / 60000
            ) - 10
          )}
        </Text>
      </>
    ) : (
      <>
        <Text style={{ color: "#9A3412", marginTop: 6 }}>
          Chargeable minutes: {currentRide.parcel_waiting_minutes || 0}
        </Text>

        <Text style={{ color: "#9A3412", marginTop: 6 }}>
          Final waiting fee: ₹{Number(currentRide.parcel_waiting_fee || 0).toFixed(2)}
        </Text>
      </>
    )}
  </View>
)}
            <Text style={styles.cardLabel}>RIDE STATUS</Text>
            <Text style={styles.activeStatus}>
              {currentRide.booking_type === "parcel"
  ? currentRide.status === "started"
    ? "PICKED UP"
    : currentRide.status === "completed"
      ? "DELIVERED"
      : (currentRide.status || "").toUpperCase()
  : (currentRide.status || "").toUpperCase()}
            </Text>

            <Text style={styles.rideLabel}>PICKUP</Text>
            <Text style={styles.rideAddress}>
              {currentRide.pickup_address}
            </Text>
            {currentRide.status !== "started" && (
              <TouchableOpacity
                style={{
                  backgroundColor: "#1664D9",
                  padding: 13,
                  borderRadius: 10,
                  marginTop: 10
                }}
                                onPress={() => {
                  const destination =
                    currentRide.pickup_latitude != null &&
                    currentRide.pickup_longitude != null
                      ? `${currentRide.pickup_latitude},${currentRide.pickup_longitude}`
                      : encodeURIComponent(currentRide.pickup_address || "");

                  Linking.openURL(
                    `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=driving`
                  );
                }}
              >
                <Text style={{
                  color: "#FFFFFF",
                  fontWeight: "bold",
                  textAlign: "center"
                }}>
                  NAVIGATE TO PICKUP
                </Text>
              </TouchableOpacity>
            )}
              {Array.isArray(currentRide.stops) &&
  currentRide.stops.length > 0 && (
    <View style={{ marginTop: 12, marginBottom: 12 }}>
      <Text style={styles.rideLabel}>INTERMEDIATE STOPS</Text>
      {currentRide.stops.map((stop, index) => (
        <View key={`stop-${index}`} style={{ marginTop: 8 }}>
          <Text style={styles.rideAddress}>
            {index + 1}. {stop.address}
          </Text>
        </View>
      ))}
    </View>
  )}
            <Text style={styles.rideLabel}>DROP</Text>
            <Text style={styles.rideAddress}>
              {currentRide.drop_address}
            </Text>
            {currentRide.status === "started" && (
              <TouchableOpacity
                style={{
                  backgroundColor: "#15803D",
                  padding: 13,
                  borderRadius: 10,
                  marginTop: 10,
                  marginBottom: 10
                }}
                                                onPress={() => {
                  const destination =
                    currentRide.drop_latitude != null &&
                    currentRide.drop_longitude != null
                      ? `${currentRide.drop_latitude},${currentRide.drop_longitude}`
                      : encodeURIComponent(currentRide.drop_address || "");

                  const waypoints = (
                    Array.isArray(currentRide.stops)
                      ? currentRide.stops
                      : []
                  )
                    .map((stop) =>
                      stop.latitude != null &&
                      stop.longitude != null
                        ? `${stop.latitude},${stop.longitude}`
                        : stop.address || ""
                    )
                    .filter(Boolean);

                  const waypointsParam = waypoints.length
                    ? `&waypoints=${encodeURIComponent(waypoints.join("|"))}`
                    : "";

                  Linking.openURL(
                    `https://www.google.com/maps/dir/?api=1&destination=${destination}${waypointsParam}&travelmode=driving`
                  );
                }}
              >
                <Text style={{
                  color: "#FFFFFF",
                  fontWeight: "bold",
                  textAlign: "center"
                }}>
                                    NAVIGATE VIA STOPS & DROP
                </Text>
              </TouchableOpacity>
            )}
            <Text style={styles.muted}>
              Vehicle: {currentRide.ride_type || profile.vehicle_type}
            </Text>
            <View style={{
              backgroundColor: "#ECFDF5",
              borderColor: "#059669",
              borderWidth: 1,
              borderRadius: 12,
              padding: 14,
              marginTop: 12
            }}>
              <Text style={{
                color: "#065F46",
                fontSize: 16,
                fontWeight: "bold"
              }}>
                CUSTOMER DETAILS
              </Text>

              <Text style={{
                color: "#064E3B",
                marginTop: 8,
                fontSize: 15
              }}>
                Name: {activeCustomerContact?.full_name || "Customer"}
              </Text>

              <Text style={{
                color: "#064E3B",
                marginTop: 5
              }}>
                Phone: {activeCustomerContact?.phone || "Unavailable"}
              </Text>

              {!!activeCustomerContact?.phone && (
                <TouchableOpacity
                  style={{
                    backgroundColor: "#059669",
                    padding: 13,
                    borderRadius: 10,
                    marginTop: 12
                  }}
                  onPress={() => {
                    Linking.openURL(
                      `tel:${activeCustomerContact.phone}`
                    );
                  }}
                >
                  <Text style={{
                    color: "#FFFFFF",
                    fontWeight: "bold",
                    textAlign: "center"
                  }}>
                    CALL CUSTOMER
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            {emergencyAlerts.map((alert) => (
              <View
                key={alert.id}
                style={{
                  backgroundColor: "#FEF2F2",
                  borderColor: "#DC2626",
                  borderWidth: 2,
                  borderRadius: 12,
                  padding: 14,
                  marginTop: 16
                }}
              >
                <Text style={{
                  color: "#B91C1C",
                  fontSize: 18,
                  fontWeight: "bold"
                }}>
                  SOS EMERGENCY ALERT
                </Text>

                <Text style={{ color: "#991B1B", marginTop: 8 }}>
                  {alert.message}
                </Text>

                <Text style={{ color: "#991B1B", marginTop: 8 }}>
                  Status: {alert.status?.toUpperCase()}
                </Text>

                <Text style={{ color: "#991B1B", marginTop: 8 }}>
                  Latitude: {alert.latitude ?? "Not available"}
                </Text>

                <Text style={{ color: "#991B1B", marginTop: 4 }}>
                  Longitude: {alert.longitude ?? "Not available"}
                </Text>

                {alert.latitude != null && alert.longitude != null && (
                  <TouchableOpacity
                    style={{
                      backgroundColor: "#B91C1C",
                      padding: 12,
                      borderRadius: 8,
                      marginTop: 12
                    }}
                    onPress={() =>
                      Linking.openURL(
                        `https://www.google.com/maps?q=${alert.latitude},${alert.longitude}`
                      )
                    }
                  >
                    <Text style={{
                      color: "#FFFFFF",
                      fontWeight: "bold",
                      textAlign: "center"
                    }}>
                      OPEN CUSTOMER LOCATION
                    </Text>
                  </TouchableOpacity>
                )}
                  
                {alert.status === "open" && (
                  <TouchableOpacity
                    style={{
                      backgroundColor: "#B91C1C",
                      padding: 12,
                      borderRadius: 8,
                      marginTop: 12
                    }}
                    onPress={() => acknowledgeEmergencySOS(alert.id)}
                  >
                    <Text style={{
                      color: "#FFFFFF",
                      fontWeight: "bold",
                      textAlign: "center"
                    }}>
                      ACKNOWLEDGE SOS ALERT
                    </Text>
                  </TouchableOpacity>
                )}

              </View>
            ))}

                                    {currentRide.status === "arriving" &&
            !currentRide.ride_pin_verified_at ? (
              <View style={{ marginTop: 18 }}>
                <Text style={styles.rideLabel}>
                  CUSTOMER RIDE PIN
                </Text>

                <TextInput
                  style={{
                    backgroundColor: "#FFFFFF",
                    color: "#111827",
                    borderWidth: 1,
                    borderColor: "#D1D5DB",
                    borderRadius: 12,
                    padding: 14,
                    fontSize: 20,
                    letterSpacing: 8,
                    textAlign: "center",
                    marginTop: 8
                  }}
                  value={ridePin}
                  onChangeText={(value) =>
                    setRidePin(value.replace(/[^0-9]/g, "").slice(0, 6))
                  }
                  keyboardType="number-pad"
                  maxLength={6}
                  placeholder="000000"
                  placeholderTextColor="#9CA3AF"
                />

                <TouchableOpacity
                  style={[
                    styles.acceptButton,
                    (busy || ridePin.length !== 6) && styles.disabled
                  ]}
                  onPress={verifyRidePin}
                  disabled={busy || ridePin.length !== 6}
                >
                  {busy ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.buttonText}>
                      VERIFY CUSTOMER PIN
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            ) : null}

            {action &&
            (currentRide.status !== "arriving" ||
            currentRide.ride_pin_verified_at) && (
              <TouchableOpacity
                style={[styles.acceptButton, busy && styles.disabled]}
                onPress={() => updateRideStatus(action.status)}
                disabled={busy}
              >
                {busy ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.buttonText}>{action.label}</Text>
                )}
              </TouchableOpacity>
            )}
          </View>
        ) : !approved ? (
          <Text style={styles.empty}>Complete verification to receive rides.</Text>
        ) : !profile.is_online ? (
          <Text style={styles.empty}>Go online to see available ride requests.</Text>
        ) : rides.length === 0 ? (
          <Text style={styles.empty}>No ride requests available right now.</Text>
        ) : (
                    [...rides]
  .sort((a, b) =>
    Number(b.id === notificationRideId) -
    Number(a.id === notificationRideId)
  )
  .map((ride) => (
            <View
              style={[
                styles.rideCard,
                notificationRideId === ride.id && {
                  borderWidth: 2,
                  borderColor: "#16A34A",
                  backgroundColor: "#ECFDF5"
                }
              ]}
              key={ride.id}
            >
                            <Text style={styles.rideTitle}>
                {ride.booking_type === "parcel"
                  ? "📦 NEW PARCEL REQUEST"
                  : notificationRideId === ride.id
                    ? "★ NEW NOTIFIED RIDE"
                    : "NEW RIDE REQUEST"}
              </Text>

              {ride.booking_type === "parcel" && (
                <View style={{
                  backgroundColor: "#ECFDF5",
                  padding: 12,
                  borderRadius: 10,
                  marginTop: 10,
                  marginBottom: 12
                }}>
                  <Text style={{ fontWeight: "900", color: "#047857" }}>
                    PARCEL DETAILS
                  </Text>
                  <Text style={styles.rideAddress}>
                    Type: {ride.parcel_type || "Other"}
                  </Text>
                  <Text style={styles.rideAddress}>
                    Weight: {ride.parcel_weight_kg} KG
                  </Text>
                  <Text style={styles.rideAddress}>
                    Size: {ride.parcel_size || "Not specified"}
                  </Text>
                  <Text style={styles.rideAddress}>
                    Fragile: {ride.parcel_is_fragile ? "Yes" : "No"}
                  </Text>
                  {!!ride.parcel_notes && (
                    <Text style={styles.rideAddress}>
                      Notes: {ride.parcel_notes}
                    </Text>
                  )}
                </View>
              )}

              <Text style={styles.rideLabel}>PICKUP</Text>
              <Text style={styles.rideAddress}>{ride.pickup_address}</Text>
              {Array.isArray(ride.stops) &&
                ride.stops.length > 0 && (
                  <View style={{ marginTop: 10, marginBottom: 10 }}>
                    <Text style={styles.rideLabel}>
                      INTERMEDIATE STOPS
                    </Text>
                    {ride.stops.map((stop, index) => (
                      <Text
                        key={`available-stop-${index}`}
                        style={styles.rideAddress}
                      >
                        {index + 1}. {stop.address}
                      </Text>
                    ))}
                  </View>
                )}
              <Text style={styles.rideLabel}>DROP</Text>
              <Text style={styles.rideAddress}>{ride.drop_address}</Text>

              <Text style={styles.muted}>
                Vehicle: {ride.ride_type || profile.vehicle_type}
              </Text>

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
        <View style={styles.rideCard}>
          <TouchableOpacity
            onPress={() =>
              setShowEmergencyAlertHistory(!showEmergencyAlertHistory)
            }
            style={{
              backgroundColor: "#102C3D",
              padding: 14,
              borderRadius: 10
            }}
          >
            <Text style={{
              color: "#FFFFFF",
              fontWeight: "900",
              textAlign: "center"
            }}>
              {showEmergencyAlertHistory
                ? "HIDE SOS HISTORY"
                : "VIEW SOS ALERT HISTORY"}
            </Text>
          </TouchableOpacity>

          {showEmergencyAlertHistory && (
            <View style={{ marginTop: 14 }}>
              <Text style={styles.rideTitle}>PAST SOS ALERTS</Text>

              {emergencyAlertHistory.length === 0 ? (
                <Text style={styles.empty}>No SOS history found.</Text>
              ) : (
                emergencyAlertHistory.map((alert) => (
                  <View
                    key={alert.id}
                    style={{
                      backgroundColor: "#FEF2F2",
                      borderWidth: 1,
                      borderColor: "#FCA5A5",
                      borderRadius: 10,
                      padding: 12,
                      marginTop: 10
                    }}
                  >
                    <Text style={{ color: "#991B1B", fontWeight: "900" }}>
                      SOS — {alert.status?.toUpperCase()}
                    </Text>

                    <Text style={styles.muted}>
                      Message: {alert.message || "Emergency"}
                    </Text>

                    <Text style={styles.muted}>
                      Received: {alert.created_at
                        ? new Date(alert.created_at).toLocaleString()
                        : "—"}
                    </Text>

                    <Text style={styles.muted}>
                      Acknowledged: {alert.acknowledged_at
                        ? new Date(alert.acknowledged_at).toLocaleString()
                        : "—"}
                    </Text>

                    <Text style={styles.muted}>
                      Cancelled: {alert.cancelled_at
                        ? new Date(alert.cancelled_at).toLocaleString()
                        : "—"}
                    </Text>

                    <Text style={styles.muted}>
                      Resolved: {alert.resolved_at
                        ? new Date(alert.resolved_at).toLocaleString()
                        : "—"}
                    </Text>
                  </View>
                ))
              )}
            </View>
          )}
        </View>
        <Text style={styles.footer}>
          ZYVORA Captain · Every Ride. Every Journey.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F3F6FA" },
  center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 25 },
  header: {
    backgroundColor: "#102C3D", padding: 22, paddingTop: 30,
    flexDirection: "row", justifyContent: "space-between", alignItems: "center"
  },
  logo: { color: "#FFFFFF", fontSize: 25, fontWeight: "900", letterSpacing: 3 },
  headerSub: { color: "#9DDCD4", fontSize: 10, marginTop: 5 },
  logout: { color: "#FFFFFF", fontWeight: "900" },
      headerRight: {
    alignItems: "center"
  },
  headerProfile: {
    alignItems: "center",
    maxWidth: 105
  },
  headerAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2,
    borderColor: "#9DDCD4"
  },
  headerAvatarFallback: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#12A58F",
    borderWidth: 2,
    borderColor: "#9DDCD4",
    justifyContent: "center",
    alignItems: "center"
  },
  headerInitial: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "900"
  },
  headerName: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
    marginTop: 4,
    maxWidth: 100
  },
  content: { padding: 18, paddingBottom: 40 },
  welcome: { color: "#172B3B", fontSize: 23, fontWeight: "900", marginBottom: 18 },
  card: { backgroundColor: "#FFFFFF", padding: 18, borderRadius: 14, marginBottom: 14 },
  cardLabel: { color: "#82909E", fontSize: 11, fontWeight: "900" },
  status: { fontSize: 22, fontWeight: "900", marginTop: 10 },
  muted: { color: "#82909E", fontSize: 12, lineHeight: 19, marginTop: 7 },
  vehicle: { color: "#172B3B", fontSize: 20, fontWeight: "900", marginTop: 8 },
  onlineButton: { padding: 16, borderRadius: 10, alignItems: "center", marginTop: 15 },
  goOnlineButton: { backgroundColor: "#12A58F" },
  offlineButton: { backgroundColor: "#C0392B" },
  disabled: { opacity: 0.5 },
  buttonText: { color: "#FFFFFF", fontWeight: "900", textAlign: "center" },
  rideHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { color: "#172B3B", fontSize: 19, fontWeight: "900" },
  refreshText: { color: "#087F73", fontWeight: "900" },
  empty: {
    color: "#82909E", backgroundColor: "#FFFFFF", padding: 20,
    borderRadius: 12, marginTop: 14, textAlign: "center", lineHeight: 21
  },
  rideCard: {
    backgroundColor: "#FFFFFF", padding: 17, borderRadius: 14,
    marginTop: 14, borderWidth: 1, borderColor: "#DCE5EA"
  },
  rideTitle: { color: "#087F73", fontSize: 17, fontWeight: "900", marginBottom: 14 },
  activeStatus: { color: "#087F73", fontSize: 20, fontWeight: "900", marginTop: 8 },
  rideLabel: { color: "#82909E", fontSize: 10, fontWeight: "900", marginTop: 12 },
  rideAddress: { color: "#172B3B", fontSize: 14, fontWeight: "700", marginTop: 4 },
  acceptButton: { backgroundColor: "#12A58F", padding: 15, borderRadius: 10, marginTop: 17 },
  button: { backgroundColor: "#102C3D", padding: 15, borderRadius: 10, marginTop: 20 },
  heading: { fontSize: 20, fontWeight: "900", color: "#172B3B" },
  footer: { color: "#9AA5AF", fontSize: 11, textAlign: "center", marginTop: 30 }
});
