
import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  Platform,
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
  Linking,
  RefreshControl,
  Share
} from "react-native";
import CaptainLiveMap from "./CaptainLiveMap";
import { supabase } from "./supabase";
import * as Location from "expo-location";
const rideTypes = [
  { id: "Bike", icon: "🏍️", detail: "Quick & affordable" },
  { id: "Auto", icon: "🛺", detail: "Comfortable city ride" },
  { id: "Cab", icon: "🚕", detail: "Travel with comfort" }
];

const statusLabels = {
  requested: "REQUESTED",
  accepted: "CAPTAIN ACCEPTED",
  arriving: "CAPTAIN ARRIVING",
  started: "RIDE STARTED",
  completed: "RIDE COMPLETED",
  cancelled: "RIDE CANCELLED"
};


export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [mode, setMode] = useState("login");
  const [platformMaintenance, setPlatformMaintenance] = useState(null);
  const [maintenanceCheckLoading, setMaintenanceCheckLoading] = useState(true);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
    const [referralCode, setReferralCode] = useState("");
  // Customer Account Settings
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [showAccountSettings, setShowAccountSettings] = useState(false);
    // ZYVORA Saved Addresses
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [addressesLoading, setAddressesLoading] = useState(false);
  const [addressSaving, setAddressSaving] = useState(false);
  const [showSavedAddresses, setShowSavedAddresses] = useState(false);
  const [addressLabel, setAddressLabel] = useState("Home");
  const [addressText, setAddressText] = useState("");
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [defaultAddressId, setDefaultAddressId] = useState(null);
   // ZYVORA Current GPS Location
  const [gpsLoading, setGpsLoading] = useState(false);
  const [pickupCoordinates, setPickupCoordinates] = useState(null);
const [destinationCoordinates, setDestinationCoordinates] = useState(null);

const [pickup, setPickup] = useState("");
const [destination, setDestination] = useState("");

const [stops, setStops] = useState([]);
const [stopSuggestions, setStopSuggestions] = useState([]);
const [activeStopIndex, setActiveStopIndex] = useState(null);
const [pickupSuggestions, setPickupSuggestions] = useState([]);
const [dropSuggestions, setDropSuggestions] = useState([]);

const [locationSearchLoading, setLocationSearchLoading] = useState("");
const pickupSearchTimer = useRef(null);
const dropSearchTimer = useRef(null);
const stopSearchTimers = useRef({});
  const [selectedRide, setSelectedRide] = useState("Bike");
const [routeDistanceKm, setRouteDistanceKm] = useState(null);
const [estimatedFare, setEstimatedFare] = useState(null);
const [fareLoading, setFareLoading] = useState(false);
const [paymentMethod, setPaymentMethod] = useState("cash");
  const [fareErrorMessage, setFareErrorMessage] = useState("");
const [promoCode, setPromoCode] = useState("");
const [sosSendingRideId, setSosSendingRideId] = useState(null);

const [bookingType, setBookingType] = useState("ride");
const [parcelType, setParcelType] = useState("other");
const [parcelWeight, setParcelWeight] = useState("");
const [parcelSize, setParcelSize] = useState("small");
const [parcelNotes, setParcelNotes] = useState("");
const [parcelIsFragile, setParcelIsFragile] = useState(false);

const [rideShareLinks, setRideShareLinks] = useState({});
const [sharingRideId, setSharingRideId] = useState(null);
    const [parcelClockNow, setParcelClockNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setParcelClockNow(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);
  
  useEffect(() => {
    return () => {
      if (pickupSearchTimer.current) clearTimeout(pickupSearchTimer.current);
      if (dropSearchTimer.current) clearTimeout(dropSearchTimer.current);
      Object.values(stopSearchTimers.current || {}).forEach((timer) => {
        if (timer) clearTimeout(timer);
      });
    };
  }, []);

  const fareInputsRef = useRef({
    pickup,
    destination,
    stops,
    selectedRide,
    bookingType,
    pickupCoordinates,
    destinationCoordinates
  });

  useEffect(() => {
    fareInputsRef.current = {
      pickup,
      destination,
      stops,
      selectedRide,
      bookingType,
      pickupCoordinates,
      destinationCoordinates
    };
  }, [
    pickup,
    destination,
    stops,
    selectedRide,
    bookingType,
    pickupCoordinates,
    destinationCoordinates
  ]);



  
    
    const [captainLocations, setCaptainLocations] = useState({});
  const [rides, setRides] = useState([]);
const [cancellingRideId, setCancellingRideId] = useState(null);
  
const [reviewingRideId, setReviewingRideId] = useState(null);
const [reviewRating, setReviewRating] = useState(5);
const [reviewComment, setReviewComment] = useState("");
const [reviewSubmitting, setReviewSubmitting] = useState(false);
const [ratedRideIds, setRatedRideIds] = useState([]);
  const [customerSOSHistory, setCustomerSOSHistory] = useState([]);
  const [showCustomerSOSHistory, setShowCustomerSOSHistory] = useState(false);
  // ZYVORA Customer Notification Inbox
  const [customerNotifications, setCustomerNotifications] = useState([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationError, setNotificationError] = useState("");

  function showAppMessage(title, message) {
    Alert.alert(String(title || "ZYVORA"), String(message || ""));
  }

  async function loadCustomerNotifications() {
    const userId = session?.user?.id;
    if (!userId) {
      setCustomerNotifications([]);
      return;
    }

    setNotificationsLoading(true);
    setNotificationError("");

    try {
      const { data, error } = await supabase
        .from("customer_notifications")
        .select("id, title, message, notification_type, is_read, created_at")
        .eq("customer_id", userId)
        .order("created_at", { ascending: false })
        .limit(100);

      if (error) throw error;
      setCustomerNotifications(data || []);
    } catch (error) {
      setNotificationError(error.message);
    } finally {
      setNotificationsLoading(false);
    }
  }

  async function markCustomerNotificationRead(notificationId) {
    const { error } = await supabase
      .from("customer_notifications")
      .update({ is_read: true })
      .eq("id", notificationId)
      .eq("customer_id", session.user.id);

    if (error) {
      Alert.alert("Notification Error", error.message);
      return;
    }

    setCustomerNotifications((previous) =>
      previous.map((item) =>
        item.id === notificationId ? { ...item, is_read: true } : item
      )
    );
  }

  useEffect(() => {
    if (!session?.user?.id) {
      setCustomerNotifications([]);
      return;
    }

    loadCustomerNotifications();

    const interval = setInterval(() => {
      loadCustomerNotifications();
    }, 30000);

    return () => clearInterval(interval);
  }, [session?.user?.id]);
    // ZYVORA Customer SOS History
  useEffect(() => {
    if (!session?.user?.id) {
      setCustomerSOSHistory([]);
      return;
    }

    let cancelled = false;

    const loadCustomerSOSHistory = async () => {
      const { data, error } = await supabase
        .from("zyvora_emergency_alerts")
        .select("*")
        .eq("customer_id", session.user.id)
        .order("created_at", { ascending: false })
        .limit(100);

      if (!cancelled && !error) {
        setCustomerSOSHistory(data || []);
      }
    };

    loadCustomerSOSHistory();

    const interval = setInterval(loadCustomerSOSHistory, 30000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [session?.user?.id]);
    // ZYVORA Referral Rewards
  const [showReferral, setShowReferral] = useState(false);
  const [myReferralCode, setMyReferralCode] = useState("");
  const [referralRewards, setReferralRewards] = useState([]);
  const [referralLoading, setReferralLoading] = useState(false);
  const [referralError, setReferralError] = useState("");

  async function loadReferralDetails() {
    const userId = session?.user?.id;
    if (!userId) return;

    setReferralLoading(true);
    setReferralError("");

    try {
      const [profileResult, rewardsResult] = await Promise.all([
        supabase
          .from("profiles")
          .select("referral_code")
          .eq("id", userId)
          .maybeSingle(),

        supabase
          .from("zyvora_referral_rewards")
          .select("id, amount, reward_type, created_at, referred_customer_id")
          .eq("recipient_id", userId)
          .order("created_at", { ascending: false })
      ]);

      if (profileResult.error) throw profileResult.error;
      if (rewardsResult.error) throw rewardsResult.error;

      setMyReferralCode(profileResult.data?.referral_code || "");
      setReferralRewards(rewardsResult.data || []);
    } catch (error) {
      setReferralError(error.message || "Referral details load nahi hue.");
    } finally {
      setReferralLoading(false);
    }
  }
  // ZYVORA Customer Wallet
  const [showWallet, setShowWallet] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [walletTransactions, setWalletTransactions] = useState([]);
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletError, setWalletError] = useState("");

  async function loadCustomerWallet() {
    const userId = session?.user?.id;
    if (!userId) {
      setWalletBalance(0);
      setWalletTransactions([]);
      setWalletError("");
      return;
    }

    setWalletLoading(true);
    setWalletError("");

    try {
      const [walletResult, transactionResult] = await Promise.all([
        supabase
          .from("customer_wallets")
          .select("balance")
          .eq("customer_id", userId)
          .maybeSingle(),

        supabase
          .from("customer_wallet_transactions")
          .select("id, transaction_type, amount, description, created_at")
          .eq("customer_id", userId)
          .order("created_at", { ascending: false })
          .limit(50)
      ]);

      if (walletResult.error) throw walletResult.error;
      if (transactionResult.error) throw transactionResult.error;

      setWalletBalance(Number(walletResult.data?.balance || 0));
      setWalletTransactions(transactionResult.data || []);
    } catch (error) {
      setWalletError(error.message || "Wallet load nahi ho paya.");
    } finally {
      setWalletLoading(false);
    }
  }
  // Customer Support
  const [supportTickets, setSupportTickets] = useState([]);
  const [supportReplies, setSupportReplies] = useState({});
  const [supportSubject, setSupportSubject] = useState("");
  const [supportMessage, setSupportMessage] = useState("");
  const [supportLoading, setSupportLoading] = useState(false);
  const [supportSending, setSupportSending] = useState(false);
  const [supportError, setSupportError] = useState("");
  const [supportReplyDrafts, setSupportReplyDrafts] = useState({});
  const [supportReplySending, setSupportReplySending] = useState(null);
  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) Alert.alert("Session Error", error.message);
      setSession(data?.session || null);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        if (mounted) setSession(newSession);
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);
    // Check ZYVORA Platform Maintenance
  useEffect(() => {
    let mounted = true;

    async function checkPlatformMaintenance() {
      try {
        const { data, error } = await supabase
          .from("zyvora_platform_settings")
          .select("maintenance_mode, maintenance_message, support_phone, support_email")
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
    // ZYVORA Customer Push Notification Registration
  useEffect(() => {
    let mounted = true;

    async function registerCustomerPushToken() {
      if (!session?.user?.id) return;

      try {
        const Notifications = await import("expo-notifications");
        const Device = await import("expo-device");

        if (!Device.isDevice) return;

        const permission =
          await Notifications.getPermissionsAsync();

        let finalStatus = permission.status;

        if (finalStatus !== "granted") {
          const requested =
            await Notifications.requestPermissionsAsync();

          finalStatus = requested.status;
        }

        if (finalStatus !== "granted") return;

        const tokenResult =
          await Notifications.getExpoPushTokenAsync();

        const expoPushToken = tokenResult.data;

        if (!mounted || !expoPushToken) return;

        const { error } = await supabase
          .from("customer_push_tokens")
          .upsert({
            customer_id: session.user.id,
            expo_push_token: expoPushToken,
            device_platform: Platform.OS,
            is_active: true,
            updated_at: new Date().toISOString()
          }, {
            onConflict: "expo_push_token"
          });

        if (error) throw error;

        console.log("Customer push token registered.");
      } catch (error) {
        console.log("Customer push registration error:", error.message);
      }
    }

    registerCustomerPushToken();

    return () => {
      mounted = false;
    };
  }, [session?.user?.id]);
  // Load Customer Account Profile
  useEffect(() => {
    let mounted = true;

    async function loadCustomerProfile() {
      if (!session?.user?.id) {
        setProfileName("");
        setProfilePhone("");
        setProfileEmail("");
        return;
      }

      setProfileLoading(true);

      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("full_name, phone")
          .eq("id", session.user.id)
          .maybeSingle();

        if (error) throw error;

        if (mounted) {
          setProfileName(data?.full_name || "");
          setProfilePhone(data?.phone || "");
          setProfileEmail(session.user.email || "");
        }
      } catch (error) {
        if (mounted) {
          Alert.alert("Profile Error", error.message);
        }
      } finally {
        if (mounted) setProfileLoading(false);
      }
    }

    loadCustomerProfile();

    return () => {
      mounted = false;
    };
  }, [session?.user?.id, session?.user?.email]);
    // Load Customer Saved Addresses
  useEffect(() => {
    let mounted = true;

    async function loadSavedAddresses() {
      const userId = session?.user?.id;

      if (!userId) {
        setSavedAddresses([]);
        setDefaultAddressId(null);
        return;
      }

      setAddressesLoading(true);

      try {
        const { data, error } = await supabase
          .from("saved_addresses")
          .select("id, label, address, is_default, latitude, longitude")
          .eq("user_id", userId)
          .order("created_at", { ascending: false });

        if (error) throw error;

        if (mounted) {
          const addresses = data || [];
          setSavedAddresses(addresses);

          const defaultAddress = addresses.find(
            (item) => item.is_default
          );

          setDefaultAddressId(defaultAddress?.id || null);
        }
      } catch (error) {
        if (mounted) {
          Alert.alert("Saved Addresses", error.message);
        }
      } finally {
        if (mounted) {
          setAddressesLoading(false);
        }
      }
    }

    loadSavedAddresses();

    return () => {
      mounted = false;
    };
  }, [session?.user?.id]);
  const loadRides = useCallback(async (silent = false) => {
    const userId = session?.user?.id;
    if (!userId) {
      setRides([]);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("rides")
        .select(
          "id, ride_type, booking_type, parcel_type, parcel_weight_kg, parcel_size, parcel_notes, parcel_is_fragile, parcel_pickup_arrived_at, parcel_waiting_minutes, parcel_waiting_fee, pickup_address, drop_address, stops, status, estimated_fare, final_fare, requested_at, accepted_at, completed_at, captain_id"
          )          
        .eq("customer_id", userId)
        .order("requested_at", { ascending: false })
        .limit(20);

      if (error) throw error;
      setRides(data || []);
    } catch (error) {
      if (!silent) {
        Alert.alert("Ride History", error.message);
      }
    }
  }, [session?.user?.id]);

    // Customer Ride Status Auto Refresh
  useEffect(() => {
    if (!session?.user?.id) {
      setRides([]);
      return;
    }

    loadRides(true);

    const interval = setInterval(() => {
      loadRides(true);
    }, 8000);

    return () => clearInterval(interval);
  }, [session?.user?.id, loadRides]);

  // ZYVORA Customer - Live Captain Location
  useEffect(() => {
    let cancelled = false;

    const fetchCaptainLocations = async () => {
      const activeRides = rides.filter((ride) =>
        ["accepted", "arriving", "started"].includes(ride.status)
      );

      if (activeRides.length === 0) {
        setCaptainLocations({});
        return;
      }

      const updates = {};

      for (const ride of activeRides) {
        const { data, error } = await supabase.rpc(
          "customer_get_captain_location",
          { p_ride_id: ride.id }
        );

        if (cancelled) return;

        if (!error && data?.length > 0) {
          updates[ride.id] = data[0];
        }
      }

      if (!cancelled) {
        setCaptainLocations(updates);
      }
    };

    fetchCaptainLocations();

    const interval = setInterval(fetchCaptainLocations, 5000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [rides]);

    
  // Customer Support - Auto Refresh Tickets and Conversation
  useEffect(() => {
    const userId = session?.user?.id;

    if (!userId) {
      setSupportTickets([]);
      setSupportReplies({});
      return;
    }

    let cancelled = false;

    async function loadCustomerSupport(silent = false) {
      if (!silent) {
        setSupportLoading(true);
      }

      const { data: tickets, error: ticketError } = await supabase
        .from("support_tickets")
        .select("id, subject, message, status, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (cancelled) return;

      if (ticketError) {
        setSupportError(ticketError.message);
        if (!silent) setSupportLoading(false);
        return;
      }

      setSupportTickets(tickets || []);

      if (!tickets || tickets.length === 0) {
        setSupportReplies({});
        if (!silent) setSupportLoading(false);
        return;
      }

      const ticketIds = tickets.map((ticket) => ticket.id);

      const [
        { data: oldReplies, error: oldReplyError },
        { data: messages, error: messageError }
      ] = await Promise.all([
        supabase
          .from("support_replies")
          .select("id, ticket_id, message, created_at")
          .in("ticket_id", ticketIds)
          .order("created_at", { ascending: true }),

        supabase
          .from("support_messages")
          .select("id, ticket_id, sender_id, sender_role, message, created_at")
          .in("ticket_id", ticketIds)
          .order("created_at", { ascending: true })
      ]);

      if (cancelled) return;

      if (oldReplyError || messageError) {
        setSupportError(
          oldReplyError?.message || messageError?.message
        );
      } else {
        const replyMap = {};

        (oldReplies || []).forEach((reply) => {
          if (!replyMap[reply.ticket_id]) {
            replyMap[reply.ticket_id] = [];
          }

          replyMap[reply.ticket_id].push({
            ...reply,
            sender_role: "admin"
          });
        });

        (messages || []).forEach((message) => {
          if (!replyMap[message.ticket_id]) {
            replyMap[message.ticket_id] = [];
          }

          replyMap[message.ticket_id].push(message);
        });

        Object.keys(replyMap).forEach((ticketId) => {
          replyMap[ticketId].sort(
            (a, b) =>
              new Date(a.created_at).getTime() -
              new Date(b.created_at).getTime()
          );
        });

        setSupportReplies(replyMap);
        setSupportError("");
      }

      if (!silent) {
        setSupportLoading(false);
      }
    }

    loadCustomerSupport();

    const supportInterval = setInterval(() => {
      loadCustomerSupport(true);
    }, 8000);

    return () => {
      cancelled = true;
      clearInterval(supportInterval);
    };
  }, [session?.user?.id])    
// Customer Support - Send Ticket
async function sendSupportTicket() {
  const subject = supportSubject.trim();
  const message = supportMessage.trim();

  if (!subject || !message) {
    Alert.alert("Required", "Subject aur message dono bharo.");
    return;
  }

  if (!session?.user?.id) {
    Alert.alert("Login Required", "Please login again.");
    return;
  }

  setSupportSending(true);
  setSupportError("");

  try {
    const { data, error } = await supabase
      .from("support_tickets")
      .insert({
        user_id: session.user.id,
        subject,
        message,
        status: "open"
      })
      .select("id, subject, message, status, created_at")
      .single();

    if (error) throw error;

    setSupportTickets((previous) => [data, ...previous]);
    setSupportSubject("");
    setSupportMessage("");

    Alert.alert("Success", "Your support ticket has been submitted.");
  } catch (error) {
    setSupportError(error.message || "Ticket submit nahi hua.");
  } finally {
    setSupportSending(false);
  }
}
    // Customer Support - Send Follow-up Message
  async function sendCustomerSupportMessage(ticketId) {
    const message = (supportReplyDrafts[ticketId] || "").trim();

    if (!message || !session?.user?.id) {
      return;
    }

    setSupportReplySending(ticketId);
    setSupportError("");

    try {
      const { data, error } = await supabase
        .from("support_messages")
        .insert({
          ticket_id: ticketId,
          sender_id: session.user.id,
          sender_role: "customer",
          message
        })
        .select("id, ticket_id, sender_id, sender_role, message, created_at")
        .single();

      if (error) throw error;

      setSupportReplies((previous) => ({
        ...previous,
        [ticketId]: [...(previous[ticketId] || []), data]
      }));

      setSupportReplyDrafts((previous) => ({
        ...previous,
        [ticketId]: ""
      }));
    } catch (error) {
      setSupportError(error.message || "Message send nahi hua.");
    } finally {
      setSupportReplySending(null);
    }
  }
  async function authenticate() {
    if (busy) return;

    if (!email.trim() || !password) {
      Alert.alert("Required", "Email aur password bharo.");
      return;
    }

    if (mode === "signup") {
      if (!name.trim() || !/^[0-9]{10}$/.test(phone.trim())) {
        Alert.alert("Required", "Naam aur valid 10-digit mobile number bharo.");
        return;
      }
    }

    if (password.length < 8) {
      Alert.alert("Password", "Password kam se kam 8 characters ka hona chahiye.");
      return;
    }

    setBusy(true);

    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: {
                        data: {
              full_name: name.trim(),
              referral_code: referralCode.trim().toUpperCase()
            }
          }
        });

        if (error) throw error;

        if (!data.session) {
          Alert.alert(
            "Verify Email",
            "Account ban gaya hai. Email verify karo, phir Login karo."
          );
          setMode("login");
        } else {
          await saveProfile();
          Alert.alert("Welcome", "ZYVORA account ready hai.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password
        });

        if (error) throw error;
      }
    } catch (error) {
      Alert.alert("Account Error", error.message || "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function saveProfile() {
    const { data, error: userError } = await supabase.auth.getUser();
    if (userError) throw userError;

    const user = data?.user;
    if (!user) return;

    const updates = {};
    if (name.trim()) updates.full_name = name.trim();
    if (phone.trim()) updates.phone = phone.trim();

    if (Object.keys(updates).length) {
      const { error } = await supabase
        .from("profiles")
        .update(updates)
        .eq("id", user.id);

      if (error) throw error;
    }
  }
  // Update Customer Account Profile
  async function updateCustomerProfile() {
    if (profileSaving) return;

    const updatedName = profileName.trim();
    const updatedPhone = profilePhone.trim();

    if (!updatedName) {
      Alert.alert("Required", "Apna naam bharo.");
      return;
    }

    if (!/^[0-9]{10}$/.test(updatedPhone)) {
      Alert.alert("Invalid Phone", "10 digit mobile number bharo.");
      return;
    }

    if (!session?.user?.id) {
      Alert.alert("Login Required", "Please login again.");
      return;
    }

    setProfileSaving(true);

    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: updatedName,
          phone: updatedPhone,
        })
        .eq("id", session.user.id);

      if (error) throw error;

      Alert.alert("Success", "Your profile has been updated.");
    } catch (error) {
      Alert.alert("Profile Error", error.message || "Profile update nahi hua.");
    } finally {
      setProfileSaving(false);
    }
  }
    // Customer Password Reset
  async function sendCustomerPasswordReset() {
    const customerEmail = session?.user?.email;

    if (!customerEmail) {
      Alert.alert("Email Missing", "Account email nahi mila.");
      return;
    }

    try {
      setProfileSaving(true);

      const { error } = await supabase.auth.resetPasswordForEmail(
        customerEmail
      );

      if (error) throw error;

      Alert.alert(
        "Password Reset Email Sent",
        `Password reset link ${customerEmail} par bhej diya gaya hai.`
      );
    } catch (error) {
      Alert.alert("Reset Error", error.message || "Reset email nahi bheja ja saka.");
    } finally {
      setProfileSaving(false);
    }
  }

  
  // Save or Update Customer Address with Coordinates
  async function saveCustomerAddress() {
    const userId = session?.user?.id;
    const address = addressText.trim();

    if (!userId) {
      Alert.alert("Login Required", "Pehle login karo.");
      return;
    }

    if (address.length < 5) {
      Alert.alert("Address Required", "Pura address enter karo.");
      return;
    }

    try {
      setAddressSaving(true);

      // Address ke exact coordinates find karo
      const coordinates = await getCoordinatesFromAddress(address);

      if (!isValidCoordinates(coordinates)) {
        throw new Error("Address ke valid coordinates nahi mile.");
      }

      const addressData = {
        label: addressLabel,
        address,
        latitude: Number(coordinates.latitude),
        longitude: Number(coordinates.longitude),
        updated_at: new Date().toISOString()
      };

      if (editingAddressId) {
        const { data, error } = await supabase
          .from("saved_addresses")
          .update(addressData)
          .eq("id", editingAddressId)
          .eq("user_id", userId)
          .select()
          .single();

        if (error) throw error;

        setSavedAddresses((previous) =>
          previous.map((item) =>
            item.id === editingAddressId ? data : item
          )
        );
      } else {
        const makeDefault = savedAddresses.length === 0;

        const { data, error } = await supabase
          .from("saved_addresses")
          .insert({
            user_id: userId,
            ...addressData,
            is_default: makeDefault
          })
          .select()
          .single();

        if (error) throw error;

        setSavedAddresses((previous) => [data, ...previous]);

        if (makeDefault) {
          setDefaultAddressId(data.id);
        }
      }

      setAddressText("");
      setAddressLabel("Home");
      setEditingAddressId(null);

      Alert.alert(
        "Success",
        "Address aur location coordinates save ho gaye."
      );
    } catch (error) {
      Alert.alert(
        "Address Error",
        error.message || "Address save nahi ho paya."
      );
    } finally {
      setAddressSaving(false);
    }
  }

  // Edit Saved Address
  function editCustomerAddress(item) {
    setEditingAddressId(item.id);
    setAddressLabel(item.label || "Home");
    setAddressText(item.address || "");
    setShowSavedAddresses(true);
  }

  // Set Default Address
  async function makeDefaultAddress(addressId) {
    const userId = session?.user?.id;
    if (!userId) return;

    try {
      const { error: clearError } = await supabase
        .from("saved_addresses")
        .update({ is_default: false })
        .eq("user_id", userId);

      if (clearError) throw clearError;

      const { error: updateError } = await supabase
        .from("saved_addresses")
        .update({
          is_default: true,
          updated_at: new Date().toISOString()
        })
        .eq("id", addressId)
        .eq("user_id", userId);

      if (updateError) throw updateError;

      setSavedAddresses((previous) =>
        previous.map((item) => ({
          ...item,
          is_default: item.id === addressId
        }))
      );

      setDefaultAddressId(addressId);

      Alert.alert("Success", "Default address update ho gaya.");
    } catch (error) {
      Alert.alert("Default Address Error", error.message);
    }
  }

  // Delete Saved Address
  
  // Delete Saved Address
  function deleteCustomerAddress(addressId) {
    Alert.alert(
      "Delete Address",
      "Kya aap ye address delete karna chahte ho?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            const userId = session?.user?.id;

            if (!userId) {
              Alert.alert("Login Required", "Pehle login karo.");
              return;
            }

            try {
              const { error } = await supabase
                .from("saved_addresses")
                .delete()
                .eq("id", addressId)
                .eq("user_id", userId);

              if (error) throw error;

              const remainingAddresses = savedAddresses.filter(
                (item) => item.id !== addressId
              );

              setSavedAddresses(remainingAddresses);

              const wasDefault =
                defaultAddressId === addressId ||
                savedAddresses.some(
                  (item) =>
                    item.id === addressId && item.is_default === true
                );

              if (wasDefault) {
                setDefaultAddressId(null);

                if (remainingAddresses.length > 0) {
                  const nextAddress = remainingAddresses[0];

                  const { error: defaultError } = await supabase
                    .from("saved_addresses")
                    .update({
                      is_default: true,
                      updated_at: new Date().toISOString()
                    })
                    .eq("id", nextAddress.id)
                    .eq("user_id", userId);

                  if (defaultError) {
                    Alert.alert(
                      "Address Deleted",
                      "Address delete ho gaya, lekin naya default set nahi hua. Dobara default select karein."
                    );
                    return;
                  }

                  setSavedAddresses((previous) =>
                    previous.map((item) => ({
                      ...item,
                      is_default: item.id === nextAddress.id
                    }))
                  );

                  setDefaultAddressId(nextAddress.id);
                }
              }

              Alert.alert("Success", "Address delete ho gaya.");
            } catch (error) {
              Alert.alert(
                "Delete Error",
                error.message || "Address delete nahi ho paya."
              );
            }
          }
        }
      ]
    );
  }

            

              
      async function useCurrentLocation() {
    if (gpsLoading) return;

    setGpsLoading(true);
    setEstimatedFare(null);
    setRouteDistanceKm(null);
    setPickupSuggestions([]);

    if (pickupSearchTimer.current) {
      clearTimeout(pickupSearchTimer.current);
      pickupSearchTimer.current = null;
    }

    try {
      const { status } =
        await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        Alert.alert(
          "Permission Required",
          "Pickup location ke liye location permission allow karein."
        );
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;

            let address = "";

      // 1. Native reverse geocoder
      try {
        const results = await Location.reverseGeocodeAsync({
          latitude,
          longitude,
        });

        if (results && results.length > 0) {
          const place = results[0];

          address = [
            place.name,
            place.street,
            place.district,
            place.city,
            place.region,
            place.postalCode,
            place.country,
          ]
            .filter(Boolean)
            .filter((value, index, array) =>
              array.indexOf(value) === index
            )
            .join(", ");
        }
      } catch (error) {
        console.log("Native address lookup error:", error);
      }

      // 2. Photon reverse geocoder
      if (!address) {
        try {
          const response = await fetchJsonWithTimeout(
            "https://photon.komoot.io/reverse?lat=" +
            encodeURIComponent(latitude) +
            "&lon=" +
            encodeURIComponent(longitude) +
            "&limit=1",
            12000
          );

          const place = response.features?.[0]?.properties || {};

          address = [
            place.name,
            place.street,
            place.district,
            place.city,
            place.state,
            place.postcode,
            place.country
          ]
            .filter(Boolean)
            .filter((value, index, array) =>
              array.indexOf(value) === index
            )
            .join(", ");
        } catch (error) {
          console.log("Photon reverse lookup error:", error);
        }
      }

      // 3. OpenStreetMap backup
      if (!address) {
        try {
          const response = await fetchJsonWithTimeout(
            "https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=" +
            encodeURIComponent(latitude) +
            "&lon=" +
            encodeURIComponent(longitude) +
            "&addressdetails=1",
            12000
          );

          address = String(response.display_name || "").trim();
        } catch (error) {
          console.log("Nominatim reverse lookup error:", error);
        }
      }

      if (!address) {
        throw new Error(
          "Current location ka naam/address nahi mil paya. GPS dobara try karo ya pickup manually search karo."
        );
      }

      setPickup(address);
      setPickupCoordinates({ latitude, longitude });
      setFareErrorMessage("");

      Alert.alert(
        "Location Found",
        "Current pickup location set ho gayi."
      );
    } catch (error) {
      Alert.alert(
        "Location Error",
        error.message || "Current location nahi mil payi."
      );
    } finally {
      setGpsLoading(false);
    }
  }
async function searchLocationSuggestions(query) {
  const cleanQuery = String(query || "").trim();

  if (cleanQuery.length < 3) return [];

  const searchText =
    cleanQuery + ", Ahmedabad, Gujarat, India";

  const response = await fetchJsonWithTimeout(
    "https://photon.komoot.io/api/?q=" +
    encodeURIComponent(searchText) +
    "&limit=15&lat=23.0225&lon=72.5714"
  );

  const features = response.features || [];

  return features
    .map((item, index) => {
      const coordinates = item.geometry?.coordinates || [];
      const p = item.properties || {};

      return {
        id: String(index) + "-" + String(coordinates[0]),
        name: [
          p.name,
          p.street,
          p.district,
          p.city,
          p.state
        ]
          .filter(Boolean)
          .filter((value, i, array) => array.indexOf(value) === i)
          .join(", "),
        latitude: Number(coordinates[1]),
        longitude: Number(coordinates[0])
      };
    })
    .filter((item) =>
      item.name &&
      isValidCoordinates(item) &&
      item.latitude >= 22.75 &&
      item.latitude <= 23.35 &&
      item.longitude >= 72.25 &&
      item.longitude <= 72.95
    );
}

async function handleLocationSearch(query, type) {
  const isPickup = type === "pickup";

  const setSuggestions = isPickup
    ? setPickupSuggestions
    : setDropSuggestions;

  const getCurrentQuery = () => {
    const current = fareInputsRef.current;

    return String(
      isPickup ? current.pickup : current.destination
    ).trim();
  };

  const cleanQuery = String(query || "").trim();

  if (cleanQuery.length < 3) {
    setSuggestions([]);
    setLocationSearchLoading("");
    return;
  }

  if (getCurrentQuery() !== cleanQuery) {
    setLocationSearchLoading("");
    return;
  }

  setLocationSearchLoading(type);

  try {
    const results = await searchLocationSuggestions(cleanQuery);

    if (getCurrentQuery() !== cleanQuery) return;

    setSuggestions(results);
  } catch (error) {
    if (getCurrentQuery() !== cleanQuery) return;

    console.log("Location search error:", error);
    setSuggestions([]);
  } finally {
    if (getCurrentQuery() === cleanQuery) {
      setLocationSearchLoading("");
    }
  }
}
    function addRideStop() {
  if (stops.length >= 3) {
    showAppMessage("Stop Limit", "Maximum 3 stops add kar sakte hain.");
    return;
  }

  setFareErrorMessage("");
  setStops((current) => [
    ...current,
    {
      address: "",
      latitude: null,
      longitude: null
    }
  ]);

  setEstimatedFare(null);
  setRouteDistanceKm(null);
}

function removeRideStop(index) {
  setFareErrorMessage("");
  setStops((current) => current.filter((_, i) => i !== index));
  setStopSuggestions([]);
  setActiveStopIndex(null);
  setEstimatedFare(null);
  setRouteDistanceKm(null);
}

async function handleStopLocationSearch(query, index) {
  const cleanQuery = String(query || "").trim();

  if (cleanQuery.length < 3) {
    setStopSuggestions([]);
    return;
  }

  setActiveStopIndex(index);
  setLocationSearchLoading("stop-" + index);

  try {
    const results = await searchLocationSuggestions(cleanQuery);
    const currentStop = fareInputsRef.current.stops[index];

    if (currentStop?.address?.trim() === cleanQuery) {
      setStopSuggestions(results);
    }
  } catch (error) {
    console.log("Stop search error:", error);
    setStopSuggestions([]);
  } finally {
    setLocationSearchLoading("");
  }
}

function selectStopLocation(item, index) {
  if (!item || !item.name || !isValidCoordinates(item)) {
    showAppMessage("Invalid Location", "Dobara location suggestion select karein.");
    return;
  }

  setFareErrorMessage("");
  setStops((current) =>
    current.map((stop, i) =>
      i === index
        ? {
            address: item.name,
            latitude: Number(item.latitude),
            longitude: Number(item.longitude)
          }
        : stop
    )
  );

  setStopSuggestions([]);
  setActiveStopIndex(null);
  setEstimatedFare(null);
  setRouteDistanceKm(null);
}

    
// ZYVORA Location, Route and Database Fare Engine
function selectSuggestedLocation(item, type) {
  if (!item || !item.name || !isValidCoordinates(item)) {
    showAppMessage(
      "Invalid Location",
      "Please dobara location suggestion select karein."
    );
    return;
  }

  const coordinates = {
    latitude: Number(item.latitude),
    longitude: Number(item.longitude)
  };

  if (type === "pickup") {
    setPickup(item.name);
    setPickupCoordinates(coordinates);
    setFareErrorMessage("");
    setPickupSuggestions([]);
    setEstimatedFare(null);
    setRouteDistanceKm(null);

    if (pickupSearchTimer.current) {
      clearTimeout(pickupSearchTimer.current);
      pickupSearchTimer.current = null;
    }
  } else if (type === "drop") {
    setDestination(item.name);
    setDestinationCoordinates(coordinates);
    setFareErrorMessage("");
    setDropSuggestions([]);
    setEstimatedFare(null);
    setRouteDistanceKm(null);

    if (dropSearchTimer.current) {
      clearTimeout(dropSearchTimer.current);
      dropSearchTimer.current = null;
    }
  } else {
    return;
  }

  setEstimatedFare(null);
  setRouteDistanceKm(null);
  setLocationSearchLoading("");
}
async function fetchJsonWithTimeout(url, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error("Service HTTP " + response.status);
    }

    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}


function isValidCoordinates(point) {
  if (!point) return false;

  const latitude = point.latitude;
  const longitude = point.longitude;

  if (
    latitude === null ||
    latitude === undefined ||
    longitude === null ||
    longitude === undefined ||
    String(latitude).trim() === "" ||
    String(longitude).trim() === ""
  ) {
    return false;
  }

  const lat = Number(latitude);
  const lon = Number(longitude);

  return (
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
}




async function getCoordinatesFromAddress(address) {
  const cleanAddress = String(address || "").trim();

  if (cleanAddress.length < 3) {
    throw new Error("Society, area ya building ka naam bharo.");
  }

  // Load active service areas from database
  const { data: serviceAreas, error: serviceAreaError } =
    await supabase
      .from("zyvora_service_areas")
      .select(
        "name, city, state, min_latitude, max_latitude, min_longitude, max_longitude"
      )
      .eq("active", true);

  if (serviceAreaError) {
    console.log("Service area lookup error:", serviceAreaError.message);
    throw new Error("Service area information unavailable. Please try again.");
  }

  if (!serviceAreas || serviceAreas.length === 0) {
    throw new Error("Currently no active ZYVORA service area is available.");
  }

  const isServiceAreaPoint = (point) => {
    if (!isValidCoordinates(point)) return false;

    return serviceAreas.some((area) =>
      Number(point.latitude) >= area.min_latitude &&
      Number(point.latitude) <= area.max_latitude &&
      Number(point.longitude) >= area.min_longitude &&
      Number(point.longitude) <= area.max_longitude
    );
  };

  const searchQueries = [
    ...new Set(
      serviceAreas.map((area) =>
        `${cleanAddress}, ${area.city}, ${area.state}, India`
      )
    )
  ];

  // Native mobile geocoder
  if (Platform.OS !== "web") {
    for (const searchQuery of searchQueries) {
      try {
        const results = await Location.geocodeAsync(searchQuery);

        const place = (results || []).find((item) =>
          isServiceAreaPoint({
            latitude: Number(item.latitude),
            longitude: Number(item.longitude)
          })
        );

        if (place) {
          return {
            latitude: Number(place.latitude),
            longitude: Number(place.longitude)
          };
        }
      } catch (error) {
        console.log("Native geocoder error:", error.message);
      }
    }
  }

  // Photon geocoder
  for (const searchQuery of searchQueries) {
    try {
      const params = new URLSearchParams({
        q: searchQuery,
        limit: "15",
        lang: "en"
      });

      const result = await fetchJsonWithTimeout(
        "https://photon.komoot.io/api/?" + params.toString()
      );

      const place = (result.features || []).find((item) => {
        const coordinates = item.geometry?.coordinates || [];

        return isServiceAreaPoint({
          latitude: Number(coordinates[1]),
          longitude: Number(coordinates[0])
        });
      });

      const coordinates = place?.geometry?.coordinates;

      if (coordinates?.length === 2) {
        return {
          latitude: Number(coordinates[1]),
          longitude: Number(coordinates[0])
        };
      }
    } catch (error) {
      console.log("Photon geocoder error:", error.message);
    }
  }

  // Backup geocoder: OpenStreetMap Nominatim
  for (const searchQuery of searchQueries) {
    try {
      const params = new URLSearchParams({
        format: "jsonv2",
        q: searchQuery,
        limit: "10",
        countrycodes: "in",
        addressdetails: "1"
      });

      const results = await fetchJsonWithTimeout(
        "https://nominatim.openstreetmap.org/search?" +
        params.toString()
      );

      const place = (results || []).find((item) =>
        isServiceAreaPoint({
          latitude: Number(item.lat),
          longitude: Number(item.lon)
        })
      );

      if (place) {
        return {
          latitude: Number(place.lat),
          longitude: Number(place.lon)
        };
      }
    } catch (error) {
      console.log("Nominatim geocoder error:", error.message);
    }
  }

  throw new Error(
    "Location ZYVORA ke active service area mein nahi mili. " +
    "Society, area aur city ka naam check karo."
  );
}
  // Backup geocoder: OpenStreetMap Nominatim
  
async function calculateFare() {
  if (fareLoading) return;

  const snapshot = {
    pickup: String(fareInputsRef.current.pickup || "").trim(),
    destination: String(fareInputsRef.current.destination || "").trim(),
    selectedRide: fareInputsRef.current.selectedRide,
    bookingType: fareInputsRef.current.bookingType,
    pickupCoordinates: fareInputsRef.current.pickupCoordinates
      ? { ...fareInputsRef.current.pickupCoordinates }
      : null,
    destinationCoordinates: fareInputsRef.current.destinationCoordinates
      ? { ...fareInputsRef.current.destinationCoordinates }
      : null,
    stops: (fareInputsRef.current.stops || []).map((stop) => ({
      address: String(stop.address || "").trim(),
      latitude: stop.latitude,
      longitude: stop.longitude
    }))
  };

  function inputsAreUnchanged() {
    const current = fareInputsRef.current;

    const sameCoordinates = (a, b) => {
      if (!a && !b) return true;
      if (!a || !b) return false;

      return (
        Number(a.latitude) === Number(b.latitude) &&
        Number(a.longitude) === Number(b.longitude)
      );
    };

    const currentStops = (current.stops || []).map((stop) => ({
      address: String(stop.address || "").trim(),
      latitude: stop.latitude,
      longitude: stop.longitude
    }));

    return (
      String(current.pickup || "").trim() === snapshot.pickup &&
      String(current.destination || "").trim() === snapshot.destination &&
      current.bookingType === snapshot.bookingType &&
      current.selectedRide === snapshot.selectedRide &&
      sameCoordinates(current.pickupCoordinates, snapshot.pickupCoordinates) &&
      sameCoordinates(current.destinationCoordinates, snapshot.destinationCoordinates) &&
      JSON.stringify(currentStops) === JSON.stringify(snapshot.stops)
    );
  }

  if (!snapshot.pickup || !snapshot.destination) {
    showAppMessage("Locations Required", "Pickup aur drop location bharo.");
    return;
  }

  if (snapshot.stops.length > 3) {
    showAppMessage("Stop Limit", "Maximum 3 stops add kar sakte hain.");
    return;
  }

  if (snapshot.stops.some((stop) => !stop.address)) {
    showAppMessage("Stop Required", "Har added stop ki location select karo.");
    return;
  }

  setFareLoading(true);
    setFareErrorMessage("");
  setEstimatedFare(null);
  setRouteDistanceKm(null);

  try {
    let start = snapshot.pickupCoordinates;
    let end = snapshot.destinationCoordinates;

    if (!isValidCoordinates(start)) {
      start = await getCoordinatesFromAddress(snapshot.pickup);
    }

    if (!isValidCoordinates(end)) {
      end = await getCoordinatesFromAddress(snapshot.destination);
    }

    const resolvedStops = [];

    for (const stop of snapshot.stops) {
      let coordinates = {
        latitude: stop.latitude,
        longitude: stop.longitude
      };

      if (!isValidCoordinates(coordinates)) {
        coordinates = await getCoordinatesFromAddress(stop.address);
      }

      if (!isValidCoordinates(coordinates)) {
        throw new Error("Stop ki valid location nahi mili: " + stop.address);
      }

      resolvedStops.push({
        address: stop.address,
        latitude: Number(coordinates.latitude),
        longitude: Number(coordinates.longitude)
      });
    }

    if (!inputsAreUnchanged()) {
      throw new Error("LOCATION_CHANGED");
    }

    const routePoints = [
      start,
      ...resolvedStops,
      end
    ];

    for (let i = 1; i < routePoints.length; i++) {
      const previous = routePoints[i - 1];
      const current = routePoints[i];

      if (
        Math.abs(Number(previous.latitude) - Number(current.latitude)) < 0.000001 &&
        Math.abs(Number(previous.longitude) - Number(current.longitude)) < 0.000001
      ) {
        throw new Error("Pickup, stops aur drop ki locations alag honi chahiye.");
      }
    }


    const routeCoordinates = routePoints
      .map((point) => `${point.longitude},${point.latitude}`)
      .join(";");

    const routeServers = [
      "https://router.project-osrm.org/route/v1/driving/",
      "https://routing.openstreetmap.de/routed-car/route/v1/driving/"
    ];

    async function requestRoadDistance(points) {
      const coordinates = points
        .map((point) => `${point.longitude},${point.latitude}`)
        .join(";");

      let lastError = null;

      for (const server of routeServers) {
        if (!inputsAreUnchanged()) {
          throw new Error("LOCATION_CHANGED");
        }

        try {
          const result = await fetchJsonWithTimeout(
            server + coordinates + "?overview=false",
            20000
          );

          if (!inputsAreUnchanged()) {
            throw new Error("LOCATION_CHANGED");
          }

          if (
            result.code === "Ok" &&
            result.routes?.length &&
            Number(result.routes[0].distance) > 0
          ) {
            return Number(result.routes[0].distance);
          }

          lastError = new Error(result.code || "Road route nahi mila.");
        } catch (error) {
          if (error.message === "LOCATION_CHANGED") throw error;
          lastError = error;
        }
      }

      throw lastError || new Error("Road route nahi mila.");
    }

    let totalDistanceMeters = 0;

    try {
      totalDistanceMeters = await requestRoadDistance(routePoints);
    } catch (fullRouteError) {
      if (fullRouteError.message === "LOCATION_CHANGED") {
        throw fullRouteError;
      }

      totalDistanceMeters = 0;

      for (let i = 1; i < routePoints.length; i++) {
        const legDistance = await requestRoadDistance([
          routePoints[i - 1],
          routePoints[i]
        ]);

        totalDistanceMeters += legDistance;
      }
    }

    const km = Number(totalDistanceMeters) / 1000;


    if (!Number.isFinite(km) || km <= 0) {
      throw new Error("Road distance valid nahi mila.");
    }

        const fareRideType =
  snapshot.bookingType === "parcel" ? "Bike" : snapshot.selectedRide;

    const { data: rate, error: fareError } = await supabase
      .from("ride_fare_settings")
      .select("base_fare, per_km_fare, minimum_fare")
      .eq("ride_type", fareRideType)
      .maybeSingle();

    if (!inputsAreUnchanged()) {
      throw new Error("LOCATION_CHANGED");
    }

    if (fareError) throw fareError;

    if (!rate) {
      throw new Error(fareRideType + " ka fare database mein set nahi hai.");
    }

    const baseFare = Number(rate.base_fare);
    const perKmFare = Number(rate.per_km_fare);
    const minimumFare = Number(rate.minimum_fare);

    if (
      !Number.isFinite(baseFare) ||
      !Number.isFinite(perKmFare) ||
      !Number.isFinite(minimumFare) ||
      baseFare < 0 ||
      perKmFare < 0 ||
      minimumFare < 0
    ) {
      throw new Error("Database fare settings valid nahi hain.");
    }

        const calculatedFare = snapshot.bookingType === "parcel"
  ? Math.max(
      48,
      48 + Math.max(0, km - 1) * perKmFare
    )
  : Math.max(
      minimumFare,
      baseFare + km * perKmFare
    );

    if (!inputsAreUnchanged()) {
      throw new Error("LOCATION_CHANGED");
    }

    setPickupCoordinates(start);
    setDestinationCoordinates(end);
    setStops(resolvedStops);
    setRouteDistanceKm(Number(km.toFixed(2)));
    setEstimatedFare(Number(calculatedFare.toFixed(2)));


  

  } catch (error) {
    setEstimatedFare(null);
    setRouteDistanceKm(null);

    const message =
      error?.message === "LOCATION_CHANGED"
        ? "Pickup, drop, stop ya ride type badal gaya. Dobara Calculate Fare dabao."
        : error?.message || "Fare calculate nahi ho paya. Dobara try karo.";

    setFareErrorMessage(message);
    console.error("ZYVORA Fare Calculation Error:", error);

    if (error?.message === "LOCATION_CHANGED") {
      showAppMessage("Location Changed", message);
    } else {
      showAppMessage("Fare Error", message);
    }
  } finally {
    setFareLoading(false);
  }
}

// Load reviews already submitted by this customer so a completed ride cannot be rated twice.
useEffect(() => {
  const customerId = session?.user?.id;
  if (!customerId) {
    setRatedRideIds([]);
    return;
  }

  let cancelled = false;
  async function loadRatedRides() {
    const { data, error } = await supabase
      .from("reviews")
      .select("ride_id")
      .eq("customer_id", customerId);

    if (!cancelled && !error) {
      const ids = (data || []).map((item) => item.ride_id);
      setRatedRideIds((previous) => Array.from(new Set([...previous, ...ids])));
    }
  }

  loadRatedRides();
  return () => { cancelled = true; };
}, [session?.user?.id]);

function openReviewForm(ride) {
  if (!ride || ride.status !== "completed") {
    showAppMessage("Review Unavailable", "Sirf completed ride ko rate kar sakte hain.");
    return;
  }
  if (!ride.captain_id) {
    showAppMessage("Review Unavailable", "Is ride ka captain record nahi mila.");
    return;
  }
  if (ratedRideIds.includes(ride.id)) {
    showAppMessage("Already Rated", "Aap is ride ko pehle hi rate kar chuke hain.");
    return;
  }
  setReviewRating(5);
  setReviewComment("");
  setReviewingRideId(ride.id);
}

async function submitRideReview(rideId) {
  if (reviewSubmitting) return;
  const customerId = session?.user?.id;
  const ride = rides.find((item) => item.id === rideId);
  const rating = Number(reviewRating);

  if (!customerId) {
    showAppMessage("Login Required", "Review submit karne ke liye login karo.");
    return;
  }
  if (!ride || ride.status !== "completed" || !ride.captain_id) {
    showAppMessage("Review Error", "Completed ride ya captain details nahi mili.");
    return;
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    showAppMessage("Invalid Rating", "1 se 5 stars select karo.");
    return;
  }

  setReviewSubmitting(true);
  try {
    const { error } = await supabase.from("reviews").insert({
      ride_id: ride.id,
      customer_id: customerId,
      captain_id: ride.captain_id,
      rating,
      comment: reviewComment.trim() || null
    });

    if (error) {
      if (error.code === "23505") {
        setRatedRideIds((previous) => Array.from(new Set([...previous, rideId])));
        setReviewingRideId(null);
        showAppMessage("Already Rated", "Is ride ka review pehle hi submit ho chuka hai.");
        return;
      }
      throw error;
    }

    setRatedRideIds((previous) => Array.from(new Set([...previous, rideId])));
    setReviewingRideId(null);
    setReviewComment("");
    showAppMessage("Thank You", "Aapka captain review submit ho gaya.");
  } catch (error) {
    showAppMessage("Review Error", error.message || "Review submit nahi ho paya.");
  } finally {
    setReviewSubmitting(false);
  }
}

async function cancelRide(rideId) {
  if (cancellingRideId) return;

  Alert.alert(
    "Cancel Ride",
    "Kya aap is ride ko cancel karna chahte hain?",
    [
      { text: "Nahi", style: "cancel" },
      {
        text: "Haan, Cancel",
        style: "destructive",
        onPress: async () => {
          if (cancellingRideId) return;
          setCancellingRideId(rideId);

          try {
            const { data, error } = await supabase.rpc(
              "customer_cancel_ride",
              { p_ride_id: rideId }
            );

            if (error) throw error;

            if (data !== true) {
              showAppMessage(
                "Cannot Cancel",
                "Ye ride ab cancel nahi ho sakti."
              );
              await loadRides(true);
              return;
            }

            showAppMessage("Ride Cancelled", "Aapki ride cancel ho gayi hai.");
            await loadRides(true);
          } catch (error) {
            showAppMessage(
              "Cancel Error",
              error.message || "Ride cancel nahi ho payi."
            );
          } finally {
            setCancellingRideId(null);
          }
        }
      }
    ]
  );
}

async function bookRide() {
  if (busy) return;

  const cleanPickup = String(pickup || "").trim();
  const cleanDestination = String(destination || "").trim();

  if (!session?.user?.id) {
    showAppMessage("Login Required", "Booking ke liye dobara login karein.");
    return;
  }

  if (!cleanPickup || !cleanDestination) {
    showAppMessage("Locations Required", "Pickup aur drop location bharo.");
    return;
  }

  if (cleanPickup.toLowerCase() === cleanDestination.toLowerCase()) {
    showAppMessage("Invalid Locations", "Pickup aur drop alag hone chahiye.");
    return;
  }

  if (stops.length > 3) {
    showAppMessage("Stop Limit", "Maximum 3 stops add kar sakte hain.");
    return;
  }

  if (stops.some((stop) => !String(stop.address || "").trim())) {
    showAppMessage("Stop Required", "Har added stop ki location select karo.");
    return;
  }

  if (
    !isValidCoordinates(pickupCoordinates) ||
    !isValidCoordinates(destinationCoordinates)
  ) {
    showAppMessage(
      "Location Error",
      "Pickup aur drop ki valid location select karke fare dobara calculate karo."
    );
    return;
  }

  if (
    stops.some(
      (stop) =>
        !isValidCoordinates({
          latitude: stop.latitude,
          longitude: stop.longitude
        })
    )
  ) {
    showAppMessage(
      "Stop Location Error",
      "Har stop ki valid location select karke fare dobara calculate karo."
    );
    return;
  }
  if (
    bookingType === "parcel" &&
    (
      !Number.isFinite(Number(parcelWeight)) ||
      Number(parcelWeight) <= 0 ||
      Number(parcelWeight) > 20
    )
  ) {
    showAppMessage(
      "Invalid Parcel Weight",
      "Parcel ka weight 0 se zyada aur maximum 20 KG hona chahiye."
    );
    return;
  }
  if (
    estimatedFare == null ||
    !Number.isFinite(Number(estimatedFare)) ||
    routeDistanceKm == null ||
    !Number.isFinite(Number(routeDistanceKm))
  ) {
    showAppMessage(
      "Calculate Fare",
      "Booking se pehle estimated fare calculate karein."
    );
    return;
  }

  const bookingStops = stops.map((stop) => ({
    address: String(stop.address).trim(),
    latitude: Number(stop.latitude),
    longitude: Number(stop.longitude)
  }));

  setBusy(true);

  try {
    const { data, error } = await supabase.functions.invoke(
      "create-ride",
      {
        body: {
  ride_type: bookingType === "parcel" ? "Bike" : selectedRide,
  booking_type: bookingType,
  parcel_type: bookingType === "parcel" ? parcelType : null,
  parcel_weight_kg: bookingType === "parcel" ? Number(parcelWeight) : null,
  parcel_size: bookingType === "parcel" ? parcelSize : null,
  parcel_notes: bookingType === "parcel" ? parcelNotes.trim() : null,
  parcel_is_fragile: bookingType === "parcel" ? parcelIsFragile : false,
  pickup_address: cleanPickup,
  drop_address: cleanDestination,
  pickup_latitude: Number(pickupCoordinates.latitude),
  pickup_longitude: Number(pickupCoordinates.longitude),
  drop_latitude: Number(destinationCoordinates.latitude),
  drop_longitude: Number(destinationCoordinates.longitude),
  stops: bookingStops,
  payment_method: paymentMethod,
  promo_code: promoCode.trim().toUpperCase() || null
}
      }
    );

    if (error) throw error;

    if (!data?.success || !data?.ride?.id) {
      throw new Error(data?.error || "Ride booking failed.");
    }

    if (!/^[0-9]{6}$/.test(String(data.ride_pin || ""))) {
      throw new Error(
        "Ride create ho gayi, lekin PIN response nahi mila. Support se contact karein."
      );
    }

    const finalFare = Number(data.estimated_fare);

    if (!Number.isFinite(finalFare) || finalFare < 0) {
      throw new Error("Server se valid fare response nahi mila.");
    }

    const discount = Number(data.discount_amount || 0);

    showAppMessage(
  bookingType === "parcel" ? "Parcel Requested" : "Booking Requested",
  "Aapki " +
  (bookingType === "parcel"
    ? "parcel delivery"
    : selectedRide + " ride") +
  " request submit ho gayi hai.\n\n" +
  "Stops: " + bookingStops.length +
      "\nEstimated Fare: ₹" + finalFare.toFixed(2) +
      (discount > 0
        ? "\nPromo Discount: -₹" + discount.toFixed(2)
        : "") +
      "\n\nYOUR RIDE PIN: " + data.ride_pin +
      "\n\nYe 6-digit PIN captain ko ride start karne se pehle batayein. " +
      "PIN kisi aur ke saath share na karein."
    );

        setPickup("");
    setPickupCoordinates(null);
    setDestination("");
    setDestinationCoordinates(null);
    setStops([]);
    setStopSuggestions([]);
    setActiveStopIndex(null);
    setEstimatedFare(null);
    setRouteDistanceKm(null);
    setPromoCode("");

    if (paymentMethod === "wallet") {
      await loadCustomerWallet();
    }

    await loadRides(true);
  } catch (error) {
    showAppMessage(
      "Booking Error",
      error.message || "Ride request nahi hui."
    );
  } finally {
    setBusy(false);
  }
}

async function sendEmergencySOS(ride) {
  if (!session?.user?.id || sosSendingRideId) return;

  Alert.alert(
    "Emergency SOS",
    "Kya aap emergency alert bhejna chahte hain? Aapki available GPS location bhi share hogi.",
    [
      { text: "Cancel", style: "cancel" },
      {
        text: "SEND SOS",
        style: "destructive",
        onPress: async () => {
          setSosSendingRideId(ride.id);

          try {
            let latitude = null;
            let longitude = null;

            try {
              const permission =
                await Location.requestForegroundPermissionsAsync();

              if (permission.status === "granted") {
                const position =
                  await Location.getCurrentPositionAsync({
                    accuracy: Location.Accuracy.Balanced
                  });

                latitude = position.coords.latitude;
                longitude = position.coords.longitude;
              }
            } catch (locationError) {
              console.log("SOS location unavailable:", locationError);
            }

            const { data: existingAlert, error: checkError } =
              await supabase
                .from("zyvora_emergency_alerts")
                .select("id")
                .eq("customer_id", session.user.id)
                .eq("ride_id", ride.id)
                .in("status", ["open", "acknowledged"])
                .limit(1)
                .maybeSingle();

            if (checkError) throw checkError;

            if (existingAlert) {
              showAppMessage(
                "SOS Already Sent",
                "Is ride ke liye emergency alert pehle se active hai."
              );
              return;
            }

            const { error } = await supabase
              .from("zyvora_emergency_alerts")
              .insert({
                customer_id: session.user.id,
                ride_id: ride.id,
                alert_type: "sos",
                message: "Customer requested emergency assistance.",
                latitude,
                longitude
              });

            if (error) throw error;

            showAppMessage(
              "SOS Alert Saved",
              "Emergency alert ZYVORA system mein save ho gaya hai."
            );
          } catch (error) {
            showAppMessage(
              "SOS Error",
              error.message || "Emergency alert save nahi ho paya."
            );
          } finally {
            setSosSendingRideId(null);
          }
        }
      }
    ]
  );
}

  // Cancel Customer Emergency SOS Alert
  async function cancelEmergencySOS(ride) {
    Alert.alert(
      "Cancel Emergency SOS",
      "Kya aap is ride ka active SOS alert cancel karna chahte hain?",
      [
        { text: "Keep Alert", style: "cancel" },
        {
          text: "CANCEL SOS",
          style: "destructive",
          onPress: async () => {
            try {
              const { data: alertData, error: findError } = await supabase
                .from("zyvora_emergency_alerts")
                .select("id")
                .eq("customer_id", session.user.id)
                .eq("ride_id", ride.id)
                .in("status", ["open", "acknowledged"])
                .limit(1)
                .maybeSingle();

              if (findError) throw findError;

              if (!alertData) {
                showAppMessage("No Active SOS", "Is ride ke liye koi active SOS nahi mila.");
                return;
              }

              const { error } = await supabase
                .from("zyvora_emergency_alerts")
                .update({
                  status: "cancelled",
                  updated_at: new Date().toISOString()
                })
                .eq("id", alertData.id);

              if (error) throw error;

              showAppMessage("SOS Cancelled", "Aapka emergency alert cancel ho gaya hai.");
            } catch (error) {
              showAppMessage(
                "Cancel Error",
                error.message || "SOS cancel nahi ho paya."
              );
            }
          }
        }
      ]
    );
  }

  async function logout() {
    const { error } = await supabase.auth.signOut();
    if (error) Alert.alert("Logout Error", error.message);
  }

  async function manualRefresh() {
    setRefreshing(true);
    await loadRides(false);
    setRefreshing(false);
  }
  async function shareLiveRide(ride) {
    try {
      setSharingRideId(ride.id);

      const { data, error } = await supabase.rpc(
        "zyvora_create_ride_share",
        { p_ride_id: ride.id }
      );

      if (error) throw error;

      const token = data?.[0]?.share_token;
      if (!token) throw new Error("Share link generate nahi hua.");

      const link = `https://zyvora-mobility.vercel.app/track/${token}`;

      setRideShareLinks((previous) => ({
        ...previous,
        [ride.id]: link
      }));

      await Share.share({
        message: `My ZYVORA live trip location: ${link}`
      });
    } catch (error) {
      showAppMessage("Share Trip Error", error.message);
    } finally {
      setSharingRideId(null);
    }
  }

  async function stopLiveRideSharing(ride) {
    try {
      const { error } = await supabase.rpc(
        "zyvora_revoke_ride_share",
        { p_ride_id: ride.id }
      );

      if (error) throw error;

      setRideShareLinks((previous) => {
        const updated = { ...previous };
        delete updated[ride.id];
        return updated;
      });

      showAppMessage("Sharing Stopped", "Live trip sharing band kar di gayi hai.");
    } catch (error) {
      showAppMessage("Stop Sharing Error", error.message);
    }
  }
  function getStatusColor(status) {
    switch (status) {
      case "completed":
        return "#087F73";
      case "cancelled":
        return "#C0392B";
      case "started":
        return "#2463A6";
      case "arriving":
        return "#B7791F";
      case "accepted":
        return "#087F73";
      default:
        return "#82909E";
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#12A58F" />
        <Text style={styles.muted}>ZYVORA loading...</Text>
      </View>
    );
  }
  if (maintenanceCheckLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#12A58F" />
        <Text style={styles.muted}>Checking ZYVORA status...</Text>
      </View>
    );
  }

  if (platformMaintenance?.maintenance_mode) {
    return (
      <View style={[styles.container, styles.center, { padding: 28 }]}>
        <StatusBar backgroundColor="#102C3D" barStyle="light-content" />

        <Text style={{ fontSize: 52, marginBottom: 18 }}>🔧</Text>

        <Text style={{
          fontSize: 26,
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
          lineHeight: 23
        }}>
          {platformMaintenance.maintenance_message ||
            "ZYVORA is temporarily under maintenance. Please try again later."}
        </Text>

        {!!platformMaintenance.support_phone && (
          <TouchableOpacity
            onPress={() => Linking.openURL(
              `tel:${platformMaintenance.support_phone}`
            )}
            style={{ marginTop: 24 }}
          >
            <Text style={{ color: "#12A58F", fontWeight: "800" }}>
              Call Support: {platformMaintenance.support_phone}
            </Text>
          </TouchableOpacity>
        )}

        {!!platformMaintenance.support_email && (
          <TouchableOpacity
            onPress={() => Linking.openURL(
              `mailto:${platformMaintenance.support_email}`
            )}
            style={{ marginTop: 14 }}
          >
            <Text style={{ color: "#12A58F", fontWeight: "800" }}>
              Email Support
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }
  if (!session) {
    return (
      <View style={styles.container}>
        <StatusBar backgroundColor="#102C3D" barStyle="light-content" />

        <View style={styles.authHeader}>
  <Image
  source={require("./assets/customer.png")}
  style={{
    width: 100,
    height: 100,
    resizeMode: "contain",
    marginBottom: 15
  }}
/>

  <Text style={styles.customerBrand}>ZYVORA</Text>
  <Text style={styles.customerBrandTag}>
    EVERY RIDE. EVERY JOURNEY.
  </Text>
  <Text style={styles.tagline}>
    Premium Ride Experience
  </Text>
</View>

        <ScrollView contentContainerStyle={styles.authContent}>
          <Text style={styles.heading}>
            {mode === "login" ? "Welcome Back" : "Create Your Account"}
          </Text>

          <Text style={styles.muted}>
            {mode === "login"
              ? "Login to book your ride."
              : "Join ZYVORA and start your journey."}
          </Text>

                    {mode === "signup" && (
            <>
              <Text style={styles.label}>FULL NAME</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Enter your name"
              />

              <Text style={styles.label}>MOBILE NUMBER</Text>
              <TextInput
                style={styles.input}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                maxLength={10}
                placeholder="10-digit mobile number"
              />

              <Text style={styles.label}>REFERRAL CODE (OPTIONAL)</Text>
              <TextInput
                style={styles.input}
                value={referralCode}
                onChangeText={(value) =>
                  setReferralCode(value.toUpperCase().trim())
                }
                autoCapitalize="characters"
                maxLength={10}
                placeholder="Enter friend's referral code"
              />
            </>
          )}

              
              
          <Text style={styles.label}>EMAIL</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="Enter email"
          />

          <Text style={styles.label}>PASSWORD</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="Minimum 8 characters"
          />

          <TouchableOpacity
            style={[styles.primaryButton, busy && styles.disabled]}
            onPress={authenticate}
            disabled={busy}
          >
            {busy ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>
                {mode === "login" ? "LOGIN" : "CREATE ACCOUNT"}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setMode(mode === "login" ? "signup" : "login")}
            style={styles.switchButton}
          >
            <Text style={styles.switchText}>
              {mode === "login"
                ? "New user? Create account"
                : "Already registered? Login"}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#102C3D" barStyle="light-content" />

      <View style={styles.header}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
  <View>
    <Text style={styles.logo}>ZYVORA</Text>
    <Text style={styles.tagline}>Every Ride. Every Journey.</Text>
  </View>
</View>

        <TouchableOpacity onPress={logout} style={styles.logout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={manualRefresh}
          />
        }
      >
              <View
          style={{
            marginHorizontal: 16,
            marginTop: 18,
            marginBottom: 18,
            padding: 24,
            borderRadius: 20,
            backgroundColor: "#102D62",
            borderWidth: 1,
            borderColor: "#C7D5E5",
            elevation: 5,
            shadowColor: "#102D62",
            shadowOpacity: 0.18,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 4 }
          }}
        >
          <Text
            style={{
              color: "#C7D5E5",
              fontSize: 11,
              fontWeight: "800",
              letterSpacing: 2,
              marginBottom: 12
            }}
          >
ZYVORA  •  CITY MOBILITY
          </Text>

          <Text
            style={{
              color: "#FFFFFF",
              fontSize: 27,
              fontWeight: "900",
              lineHeight: 34
            }}
          >
            Where are you going?
          </Text>

          <Text
            style={{
              color: "#D7E2F0",
              fontSize: 14,
              marginTop: 9,
              lineHeight: 21
            }}
          >
            Your journey starts here. Book your ride in just a few steps.
          </Text>
        </View>
      <TouchableOpacity
        onPress={() => {
          setShowNotifications(!showNotifications);
          if (!showNotifications) loadCustomerNotifications();
        }}
        style={{
          marginHorizontal: 16,
          marginTop: 12,
          padding: 16,
          borderRadius: 12,
          backgroundColor: "#173B50",
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center"
        }}
      >
        <Text style={{ color: "#FFFFFF", fontWeight: "bold", fontSize: 16 }}>
          🔔 Notifications
        </Text>
        <Text style={{ color: "#FFFFFF", fontWeight: "bold" }}>
          {customerNotifications.filter(item => !item.is_read).length} NEW
        </Text>
      </TouchableOpacity>

      {showNotifications && (
        <View style={{
          marginHorizontal: 16,
          marginTop: 10,
          padding: 14,
          backgroundColor: "#FFFFFF",
          borderRadius: 12
        }}>
          <Text style={{ fontSize: 17, fontWeight: "bold", color: "#173B50" }}>
            My Notifications
          </Text>

          {notificationsLoading ? (
            <ActivityIndicator color="#173B50" style={{ margin: 15 }} />
          ) : notificationError ? (
            <Text style={{ color: "#C0392B", marginTop: 10 }}>
              {notificationError}
            </Text>
          ) : customerNotifications.length === 0 ? (
            <Text style={{ color: "#718096", marginTop: 12 }}>
              No notifications yet.
            </Text>
          ) : (
            customerNotifications.map(item => (
              <TouchableOpacity
                key={item.id}
                onPress={() => !item.is_read && markCustomerNotificationRead(item.id)}
                style={{
                  padding: 12,
                  marginTop: 10,
                  borderRadius: 10,
                  backgroundColor: item.is_read ? "#F4F7FA" : "#EAF3FF",
                  borderWidth: 1,
                  borderColor: "#DCE6EC"
                }}
              >
                <Text style={{ fontWeight: "bold", color: "#173B50" }}>
                  {item.title}
                </Text>
                <Text style={{ color: "#405466", marginTop: 5 }}>
                  {item.message}
                </Text>
                <Text style={{ color: "#8793A1", fontSize: 10, marginTop: 8 }}>
                  {new Date(item.created_at).toLocaleString()}
                  {item.is_read ? " • READ" : " • TAP TO MARK READ"}
                </Text>
              </TouchableOpacity>
            ))
          )}
        </View>
      )}            
    
          <TextInput
            value={pickup}
            onChangeText={(value) => {
              setPickup(value);
              setPickupCoordinates(null);
              setEstimatedFare(null);
              setRouteDistanceKm(null);
              setPickupSuggestions([]);

              if (pickupSearchTimer.current) {
                clearTimeout(pickupSearchTimer.current);
              }

              if (value.trim().length >= 3) {
                pickupSearchTimer.current = setTimeout(() => {
                  handleLocationSearch(value, "pickup");
                }, 500);
              }
            }}
            placeholder="Society, building, area or address"
            style={styles.input}
          />

          {locationSearchLoading === "pickup" && (
            <ActivityIndicator color="#173B50" style={{ margin: 8 }} />
          )}

          {pickupSuggestions.length > 0 && (
            <View style={{
              backgroundColor: "#FFFFFF",
              borderWidth: 1,
              borderColor: "#DCE6EC",
              borderRadius: 10,
              marginBottom: 10
            }}>
              {pickupSuggestions.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => selectSuggestedLocation(item, "pickup")}
                  style={{
                    padding: 12,
                    borderBottomWidth: 1,
                    borderBottomColor: "#E8EEF2"
                  }}
                >
                  <Text style={{ color: "#173B50", fontWeight: "bold" }}>
                    📍 {item.name}
                  </Text>
                  <Text style={{ color: "#687782", fontSize: 12, marginTop: 3 }}>
                    Select pickup location
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <TouchableOpacity
            style={styles.gpsButton}
            onPress={() => {
              setEstimatedFare(null);
              setRouteDistanceKm(null);
              useCurrentLocation();
            }}
            disabled={gpsLoading}
          >
            {gpsLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.gpsButtonText}>
                📍 Use Current Location
              </Text>
            )}
          </TouchableOpacity>

          <View style={styles.line} />

          <Text style={styles.label}>DROP LOCATION</Text>

          <TextInput
            value={destination}
            onChangeText={(value) => {
              setDestination(value);
              setDestinationCoordinates(null);
              setEstimatedFare(null);
              setRouteDistanceKm(null);
              setDropSuggestions([]);

              if (dropSearchTimer.current) {
                clearTimeout(dropSearchTimer.current);
              }

              if (value.trim().length >= 3) {
                dropSearchTimer.current = setTimeout(() => {
                  handleLocationSearch(value, "drop");
                }, 500);
              }
            }}
            placeholder="Society, building, area or destination"
            style={styles.input}
          />

          {locationSearchLoading === "drop" && (
            <ActivityIndicator color="#173B50" style={{ margin: 8 }} />
          )}

          {dropSuggestions.length > 0 && (
            <View style={{
              backgroundColor: "#FFFFFF",
              borderWidth: 1,
              borderColor: "#DCE6EC",
              borderRadius: 10,
              marginBottom: 10
            }}>
              {dropSuggestions.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => selectSuggestedLocation(item, "drop")}
                  style={{
                    padding: 12,
                    borderBottomWidth: 1,
                    borderBottomColor: "#E8EEF2"
                  }}
                >
                  <Text style={{ color: "#173B50", fontWeight: "bold" }}>
                    📍 {item.name}
                  </Text>
                  <Text style={{ color: "#687782", fontSize: 12, marginTop: 3 }}>
                    Select drop location
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
            <View style={{ marginTop: 12, marginBottom: 12 }}>
  <Text style={styles.label}>RIDE STOPS (OPTIONAL)</Text>

  {stops.map((stop, index) => (
    <View key={index} style={{ marginBottom: 12 }}>
      <Text style={{ color: "#173B50", fontWeight: "bold", marginBottom: 6 }}>
        STOP {index + 1}
      </Text>

      <TextInput
        value={stop.address}
        onChangeText={(value) => {
          setStops((current) =>
            current.map((item, i) =>
              i === index
                ? { ...item, address: value, latitude: null, longitude: null }
                : item
            )
          );

          setStopSuggestions([]);
          setFareErrorMessage("");
          setEstimatedFare(null);
          setRouteDistanceKm(null);

          if (stopSearchTimers.current[index]) {
            clearTimeout(stopSearchTimers.current[index]);
          }

          if (value.trim().length >= 3) {
            stopSearchTimers.current[index] = setTimeout(() => {
              handleStopLocationSearch(value, index);
            }, 500);
          }
        }}
        placeholder="Enter stop location"
        style={styles.input}
      />

      {locationSearchLoading === "stop-" + index && (
        <ActivityIndicator color="#173B50" style={{ margin: 8 }} />
      )}

      {activeStopIndex === index && stopSuggestions.length > 0 && (
        <View style={{
          backgroundColor: "#FFFFFF",
          borderWidth: 1,
          borderColor: "#DCE6EC",
          borderRadius: 10,
          marginBottom: 8
        }}>
          {stopSuggestions.map((item) => (
            <TouchableOpacity
              key={item.id}
              onPress={() => selectStopLocation(item, index)}
              style={{
                padding: 12,
                borderBottomWidth: 1,
                borderBottomColor: "#E8EEF2"
              }}
            >
              <Text style={{ color: "#173B50", fontWeight: "bold" }}>
                📍 {item.name}
              </Text>
              <Text style={{ color: "#687782", fontSize: 12, marginTop: 3 }}>
                Select this stop
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <TouchableOpacity onPress={() => removeRideStop(index)}>
        <Text style={{ color: "#D32F2F", fontWeight: "bold" }}>
          ✕ Remove Stop
        </Text>
      </TouchableOpacity>
    </View>
  ))}

  {stops.length < 3 && (
    <TouchableOpacity
      onPress={addRideStop}
      style={{
        padding: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: "#173B50",
        alignItems: "center"
      }}
    >
      <Text style={{ color: "#173B50", fontWeight: "bold" }}>
        + ADD ANOTHER STOP
      </Text>
    </TouchableOpacity>
  )}
</View>
        


        <Text style={styles.sectionTitle}>Choose Service</Text>


        <View style={{ flexDirection: "row", gap: 12, marginBottom: 20 }}>
          {[
            { id: "ride", label: "Book a Ride", emoji: "🚕", subtitle: "Travel to your destination" },
            { id: "parcel", label: "Send a Parcel", emoji: "📦", subtitle: "Deliver your package" }
          ].map((item) => (
            <TouchableOpacity
              key={item.id}
              onPress={() => {
                setBookingType(item.id);
                setFareErrorMessage("");
                setEstimatedFare(null);
                setRouteDistanceKm(null);
              }}
              style={{
                flex: 1,
                paddingVertical: 20,
                paddingHorizontal: 10,
                borderRadius: 17,
                borderWidth: 2,
                borderColor: bookingType === item.id ? "#102D62" : "#C7D5E5",
                backgroundColor: bookingType === item.id ? "#E8EEF8" : "#FFFFFF",
                alignItems: "center",
                elevation: bookingType === item.id ? 4 : 1
              }}
            >
              <Text style={{ fontSize: 30, marginBottom: 10 }}>
                {item.emoji}
              </Text>
              <Text style={{
                color: "#102D62",
                fontSize: 15,
                fontWeight: "900",
                textAlign: "center"
              }}>
                {item.label}
              </Text>
              <Text style={{
                color: "#64748B",
                fontSize: 10,
                marginTop: 6,
                textAlign: "center"
              }}>
                {item.subtitle}
              </Text>
              {bookingType === item.id && (
                <Text style={{
                  color: "#102D62",
                  fontSize: 10,
                  fontWeight: "900",
                  marginTop: 9
                }}>
                  ✓ SELECTED
                </Text>
              )}
            </TouchableOpacity>
          ))}
        </View>

{bookingType === "parcel" ? (
  <View style={{ marginBottom: 18 }}>
    <Text style={styles.sectionTitle}>Parcel Details</Text>

    <Text style={styles.muted}>Parcel Type</Text>
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: 10 }}>
      {[
        { id: "document", label: "📄 Documents" },
        { id: "food", label: "🍱 Food" },
        { id: "electronics", label: "📱 Electronics" },
        { id: "clothes", label: "👕 Clothes" },
        { id: "other", label: "📦 Other" }
      ].map((item) => (
        <TouchableOpacity
          key={item.id}
          onPress={() => setParcelType(item.id)}
          style={{
            padding: 10,
            borderRadius: 9,
            borderWidth: 1,
            borderColor: parcelType === item.id ? "#173B50" : "#D1D5DB",
            backgroundColor: parcelType === item.id ? "#E8F1F5" : "#FFFFFF"
          }}
        >
          <Text style={{ color: "#173B50" }}>{item.label}</Text>
        </TouchableOpacity>
      ))}
    </View>

    <Text style={styles.muted}>Parcel Weight (KG)</Text>
    <TextInput
      style={styles.input}
      placeholder="Enter weight in KG"
      keyboardType="decimal-pad"
      value={parcelWeight}
      onChangeText={setParcelWeight}
    />

    <Text style={styles.muted}>Parcel Size</Text>
    <View style={{ flexDirection: "row", gap: 8, marginVertical: 10 }}>
      {["small", "medium", "large"].map((item) => (
        <TouchableOpacity
          key={item}
          onPress={() => setParcelSize(item)}
          style={{
            flex: 1,
            padding: 12,
            borderRadius: 9,
            borderWidth: 1,
            borderColor: parcelSize === item ? "#173B50" : "#D1D5DB",
            backgroundColor: parcelSize === item ? "#E8F1F5" : "#FFFFFF",
            alignItems: "center"
          }}
        >
          <Text style={{ color: "#173B50", fontWeight: "bold" }}>
            {item.toUpperCase()}
          </Text>
        </TouchableOpacity>
      ))}
    </View>

    <Text style={styles.muted}>Parcel Instructions (Optional)</Text>
    <TextInput
      style={[styles.input, { minHeight: 75, textAlignVertical: "top" }]}
      placeholder="Any special instructions..."
      multiline
      value={parcelNotes}
      onChangeText={setParcelNotes}
    />

    <TouchableOpacity
      onPress={() => setParcelIsFragile(!parcelIsFragile)}
      style={{ flexDirection: "row", alignItems: "center", paddingVertical: 12 }}
    >
      <Text style={{ fontSize: 20, marginRight: 10 }}>
        {parcelIsFragile ? "☑" : "☐"}
      </Text>
      <Text style={styles.rideName}>Fragile Item (Handle with Care)</Text>
    </TouchableOpacity>
  </View>
) : (
  <>
    {rideTypes.map((ride) => (
      <TouchableOpacity
        key={ride.id}
        style={[
          styles.rideCard,
          selectedRide === ride.id && styles.selectedRide
        ]}
        onPress={() => {
          setSelectedRide(ride.id);
          setFareErrorMessage("");
          setEstimatedFare(null);
          setRouteDistanceKm(null);
        }}
      >
        <Text style={styles.rideIcon}>{ride.icon}</Text>

        <View style={{ flex: 1 }}>
          <Text style={styles.rideName}>{ride.id}</Text>
          <Text style={styles.muted}>{ride.detail}</Text>
        </View>

        <Text style={styles.rideName}>
          {selectedRide === ride.id ? "●" : "○"}
        </Text>
      </TouchableOpacity>
    ))}
  </>
)}


        <TouchableOpacity
          style={[
            styles.primaryButton,
            fareLoading && styles.disabled
          ]}
          onPress={calculateFare}
          disabled={fareLoading}
        >
          {fareLoading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>
              CALCULATE FARE
            </Text>
          )}
        </TouchableOpacity>

        {fareErrorMessage !== "" && (
          <Text
            style={{
              color: "#D32F2F",
              backgroundColor: "#FDECEC",
              padding: 12,
              borderRadius: 8,
              marginTop: 10,
              marginBottom: 10,
              fontWeight: "600"
            }}
          >
            {fareErrorMessage}
          </Text>
        )}

        {estimatedFare != null && (
          <View
            
            style={{
              marginTop: 14,
              marginBottom: 14,
              padding: 18,
              borderRadius: 16,
              backgroundColor: "#EAF0FA",
              borderWidth: 1.5,
              borderColor: "#AFC2DF",
              elevation: 3
            }}

          >
            
            <Text
              style={{
                color: "#102D62",
                fontWeight: "900",
                fontSize: 20
              }}
            >
              Estimated Fare: ₹{estimatedFare.toFixed(2)}
            </Text>

            <Text style={{ color: "#315B43", marginTop: 5 }}>
              Route Distance: {routeDistanceKm} km
            </Text>

            <Text
              style={{
                color: "#567064",
                marginTop: 4,
                fontSize: 12
              }}
            >
              Final fare may change according to actual trip distance.
            </Text>
          </View>
        )}
          <View style={{
  marginTop: 10,
  marginBottom: 12,
  padding: 14,
  borderRadius: 12,
  backgroundColor: "#F1F5FA"
}}>
  <Text style={{
    color: "#173F68",
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 8
  }}>
    Have a Promo Code?
  </Text>

  <TextInput
    value={promoCode}
    onChangeText={(value) =>
      setPromoCode(value.toUpperCase().replace(/\s/g, ""))
    }
    placeholder="Enter promo code"
    autoCapitalize="characters"
    autoCorrect={false}
    maxLength={40}
    style={{
      backgroundColor: "#FFFFFF",
      borderWidth: 1,
      borderColor: "#C8D4E0",
      borderRadius: 9,
      padding: 13,
      color: "#173F68",
      fontWeight: "bold"
    }}
  />

  <Text style={{
    color: "#526779",
    fontSize: 12,
    marginTop: 6
  }}>
    Valid promo code ka discount booking ke waqt apply hoga.
  </Text>
</View>
        <View style={{
          marginTop: 10,
          marginBottom: 14,
          padding: 14,
          borderRadius: 12,
          backgroundColor: "#F1F5FA"
        }}>
          <Text style={{
            color: "#173F68",
            fontSize: 16,
            fontWeight: "bold",
            marginBottom: 12
          }}>
            Select Payment Method
          </Text>

          <TouchableOpacity
            onPress={() => setPaymentMethod("cash")}
            style={{
              padding: 13,
              borderRadius: 9,
              marginBottom: 8,
              backgroundColor: paymentMethod === "cash" ? "#D9EBDD" : "#FFFFFF",
              borderWidth: paymentMethod === "cash" ? 2 : 1,
              borderColor: paymentMethod === "cash" ? "#16834A" : "#D5DDE5"
            }}
          >
            <Text style={{ color: "#263B4A", fontWeight: "bold" }}>
              {paymentMethod === "cash" ? "●" : "○"}  Cash Payment
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => { setPaymentMethod("wallet"); loadCustomerWallet(); }}
            style={{
              padding: 13,
              borderRadius: 9,
              backgroundColor: paymentMethod === "wallet" ? "#D9EBDD" : "#FFFFFF",
              borderWidth: paymentMethod === "wallet" ? 2 : 1,
              borderColor: paymentMethod === "wallet" ? "#16834A" : "#D5DDE5"
            }}
          >
            <Text style={{ color: "#263B4A", fontWeight: "bold" }}>
              {paymentMethod === "wallet" ? "●" : "○"}  ZYVORA Wallet
            </Text>
            <Text style={{ color: "#526779", marginTop: 5 }}>
              Available Balance: ₹{Number(walletBalance).toFixed(2)}
            </Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={[
            styles.primaryButton,
            busy && styles.disabled
          ]}
          onPress={bookRide}
          disabled={busy}
        >
          {busy ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>
  {bookingType === "parcel"
    ? "REQUEST PARCEL DELIVERY"
    : `REQUEST ${selectedRide.toUpperCase()} RIDE`}
</Text>
          )}
        </TouchableOpacity>


        <View style={styles.historyHeader}>
          <Text style={styles.sectionTitle}>My Recent Rides</Text>

          <TouchableOpacity onPress={manualRefresh}>
            <Text style={styles.switchText}>Refresh</Text>
          </TouchableOpacity>
        </View>

        {rides.length === 0 ? (
          <Text style={styles.empty}>
            No rides yet. Book your first ride!
          </Text>
        ) : (
          rides.map((ride) => (
            <View key={ride.id} style={styles.historyCard}>
              <View style={styles.historyTop}>
                                <Text style={styles.rideName}>
                  {ride.booking_type === "parcel"
                    ? "📦 Parcel Delivery"
                    : `${ride.ride_type} Ride`}
                </Text>

                {ride.booking_type === "parcel" && (
                  <View style={{
                    backgroundColor: "#ECFDF5",
                    padding: 10,
                    borderRadius: 10,
                    marginTop: 8,
                    marginBottom: 8
                  }}>
                    <Text style={{ fontWeight: "bold", color: "#047857" }}>
                      PARCEL DETAILS
                    </Text>
                    <Text style={styles.historyText}>
                      Type: {ride.parcel_type || "Other"}
                    </Text>
                    <Text style={styles.historyText}>
                      Weight: {ride.parcel_weight_kg || "—"} KG
                    </Text>
                    <Text style={styles.historyText}>
                      Size: {ride.parcel_size || "Not specified"}
                    </Text>
                    <Text style={styles.historyText}>
                      Fragile: {ride.parcel_is_fragile ? "Yes" : "No"}
                    </Text>
                    {!!ride.parcel_notes && (
                      <Text style={styles.historyText}>
                        Notes: {ride.parcel_notes}
                      </Text>
                    )}
                  </View>
                )}
                                {ride.booking_type === "parcel" &&
                  ride.parcel_pickup_arrived_at && (
                    <View style={{
                      backgroundColor: "#FFF7ED",
                      padding: 10,
                      borderRadius: 10,
                      marginTop: 8,
                      marginBottom: 8
                    }}>
                      <Text style={{ fontWeight: "bold", color: "#9A3412" }}>
                        PARCEL PICKUP WAITING CHARGES
                      </Text>

                      {ride.status === "arriving" ? (
                        <>
                          <Text style={styles.historyText}>
                            Elapsed: {Math.floor(Math.max(
                              0,
                              parcelClockNow - new Date(ride.parcel_pickup_arrived_at).getTime()
                            ) / 60000)} minutes
                          </Text>
                          <Text style={styles.historyText}>
                            First 10 minutes: FREE
                          </Text>
                          <Text style={styles.historyText}>
                            Estimated waiting fee: ₹{Math.max(
                              0,
                              Math.ceil(Math.max(
                                0,
                                parcelClockNow - new Date(ride.parcel_pickup_arrived_at).getTime()
                              ) / 60000) - 10
                            )}
                          </Text>
                        </>
                      ) : (
                        <>
                          <Text style={styles.historyText}>
                            Chargeable minutes: {ride.parcel_waiting_minutes || 0}
                          </Text>
                          <Text style={styles.historyText}>
                            Final waiting fee: ₹{Number(ride.parcel_waiting_fee || 0).toFixed(2)}
                          </Text>
                        </>
                      )}
                    </View>
                  )}
                <Text
                  style={[
                    styles.status,
                    { color: getStatusColor(ride.status) }
                  ]}
                >
                  {ride.booking_type === "parcel"
  ? ride.status === "started"
    ? "PICKED UP"
    : ride.status === "completed"
      ? "DELIVERED"
      : (statusLabels[ride.status] || ride.status?.toUpperCase())
  : (statusLabels[ride.status] || ride.status?.toUpperCase())}
                </Text>
              </View>

              <Text style={styles.historyText}>
                From: {ride.pickup_address}
              </Text>

                            <Text style={styles.historyText}>
                To: {ride.drop_address}
              </Text>
              {Array.isArray(ride.stops) &&
                ride.stops.length > 0 && (
                  <View style={{ marginTop: 8, marginBottom: 8 }}>
                    <Text style={styles.historyText}>
                      Intermediate Stops:
                    </Text>
                    {ride.stops.map((stop, index) => (
                      <Text
                        key={`customer-stop-${index}`}
                        style={styles.historyText}
                      >
                        {index + 1}. {stop.address}
                      </Text>
                    ))}
                  </View>
                )}
              {captainLocations[ride.id] && (
  <View style={{
    marginTop: 12,
    padding: 12,
    backgroundColor: "#EAF7EF",
    borderRadius: 10
  }}>
    <Text style={{ color: "#16723B", fontWeight: "bold" }}>
      ● CAPTAIN LIVE LOCATION
    </Text>

    <Text style={styles.historyText}>
      Latitude: {captainLocations[ride.id].latitude}
    </Text>

    <Text style={styles.historyText}>
      Longitude: {captainLocations[ride.id].longitude}
    </Text>

    <CaptainLiveMap location={captainLocations[ride.id]} />
  </View>
)}
{["accepted", "arriving", "started"].includes(ride.status) && (
  <View style={{ marginTop: 12 }}>
    {rideShareLinks[ride.id] ? (
      <>
        <TouchableOpacity
          onPress={() => Share.share({
            message: `My ZYVORA live trip location: ${rideShareLinks[ride.id]}`
          })}
          style={{
            backgroundColor: "#1D4ED8",
            padding: 13,
            borderRadius: 10,
            alignItems: "center"
          }}
        >
          <Text style={{ color: "#FFFFFF", fontWeight: "bold" }}>
            SHARE LIVE TRIP AGAIN
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => stopLiveRideSharing(ride)}
          style={{
            backgroundColor: "#FDECEC",
            padding: 13,
            borderRadius: 10,
            alignItems: "center",
            marginTop: 8
          }}
        >
          <Text style={{ color: "#B42318", fontWeight: "bold" }}>
            STOP SHARING
          </Text>
        </TouchableOpacity>
      </>
    ) : (
      <TouchableOpacity
        onPress={() => shareLiveRide(ride)}
        disabled={sharingRideId === ride.id}
        style={{
          backgroundColor: "#087F73",
          padding: 14,
          borderRadius: 10,
          alignItems: "center"
        }}
      >
        {sharingRideId === ride.id ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={{ color: "#FFFFFF", fontWeight: "bold" }}>
            SHARE LIVE TRIP
          </Text>
        )}
      </TouchableOpacity>
    )}
  </View>
)}
              {ride.estimated_fare != null && (
                <Text style={styles.fare}>
                  Estimated Fare: ₹{Number(ride.estimated_fare).toFixed(2)}
                </Text>
              )}

              {ride.final_fare != null && (
                <Text style={styles.fare}>
                  Final Fare: ₹{Number(ride.final_fare).toFixed(2)}
                </Text>
              )}

{ride.status === "completed" && (
  <View style={{
    marginTop: 12,
    padding: 12,
    backgroundColor: "#FFF8E7",
    borderRadius: 10
  }}>
    {ratedRideIds.includes(ride.id) ? (
      <Text style={{ color: "#16723B", fontWeight: "bold" }}>
        ✓ RATING SUBMITTED
      </Text>
    ) : reviewingRideId === ride.id ? (
      <View>
        <Text style={{ fontWeight: "bold", fontSize: 16 }}>
          Rate Your Captain
        </Text>

        <View style={{
          flexDirection: "row",
          justifyContent: "center",
          marginVertical: 12
        }}>
          {[1, 2, 3, 4, 5].map((star) => (
            <TouchableOpacity
              key={star}
              onPress={() => setReviewRating(star)}
              style={{ padding: 5 }}
            >
              <Text style={{
                fontSize: 30,
                color: star <= reviewRating ? "#F5A623" : "#BBBBBB"
              }}>
                ★
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TextInput
          value={reviewComment}
          onChangeText={setReviewComment}
          placeholder="Write your feedback (optional)"
          multiline
          maxLength={500}
          style={{
            minHeight: 75,
            borderWidth: 1,
            borderColor: "#DDDDDD",
            borderRadius: 8,
            padding: 10,
            backgroundColor: "#FFFFFF",
            textAlignVertical: "top"
          }}
        />

        <TouchableOpacity
          onPress={() => submitRideReview(ride.id)}
          disabled={reviewSubmitting}
          style={{
            backgroundColor: "#111827",
            padding: 12,
            borderRadius: 8,
            alignItems: "center",
            marginTop: 10
          }}
        >
          {reviewSubmitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={{ color: "#FFFFFF", fontWeight: "bold" }}>
              SUBMIT RATING
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setReviewingRideId(null)}
          style={{ padding: 10, alignItems: "center" }}
        >
          <Text>Cancel</Text>
        </TouchableOpacity>
      </View>
    ) : (
      <TouchableOpacity
        onPress={() => openReviewForm(ride)}
        style={{
          backgroundColor: "#F5A623",
          padding: 12,
          borderRadius: 8,
          alignItems: "center"
        }}
      >
        <Text style={{ color: "#222222", fontWeight: "bold" }}>
          ★ RATE YOUR CAPTAIN
        </Text>
      </TouchableOpacity>
    )}
  </View>
)}

              {["requested", "accepted", "arriving"].includes(ride.status) && (
                <TouchableOpacity
                  style={{
                    marginTop: 12,
                    padding: 12,
                    borderRadius: 10,
                    backgroundColor: "#FDECEC",
                    alignItems: "center"
                  }}
                  onPress={() => cancelRide(ride.id)}
                  disabled={cancellingRideId === ride.id}
                >
                  {cancellingRideId === ride.id ? (
                    <ActivityIndicator color="#B42318" />
                  ) : (
                    <Text style={{
                      color: "#B42318",
                      fontWeight: "bold"
                    }}>
                      CANCEL RIDE
                    </Text>
                  )}
                </TouchableOpacity>
              )}

{["requested", "accepted", "arriving", "started"].includes(ride.status) && (
  <TouchableOpacity
    onPress={() => sendEmergencySOS(ride)}
    disabled={sosSendingRideId === ride.id}
    style={{
      marginTop: 12,
      padding: 15,
      borderRadius: 10,
      backgroundColor: "#B42318",
      alignItems: "center"
    }}
  >
    {sosSendingRideId === ride.id ? (
      <ActivityIndicator color="#FFFFFF" />
    ) : (
      <Text style={{
        color: "#FFFFFF",
        fontWeight: "bold",
        fontSize: 16
      }}>
        🆘 EMERGENCY SOS
      </Text>
    )}
  </TouchableOpacity>
)}

              {["requested", "accepted", "arriving", "started"].includes(ride.status) && (
                <TouchableOpacity
                  onPress={() => cancelEmergencySOS(ride)}
                  style={{
                    marginTop: 8,
                    padding: 12,
                    borderRadius: 10,
                    backgroundColor: "#FFF1F0",
                    borderWidth: 1,
                    borderColor: "#B42318",
                    alignItems: "center"
                  }}
                >
                  <Text style={{
                    color: "#B42318",
                    fontWeight: "bold"
                  }}>
                    CANCEL ACTIVE SOS
                  </Text>
                </TouchableOpacity>
              )}

              <Text style={styles.historyDate}>
                Requested: {new Date(ride.requested_at).toLocaleString()}
              </Text>
            </View>
              ))
          )}

{/* ZYVORA MY REFERRALS */}
      <TouchableOpacity
        onPress={() => {
          setShowReferral(!showReferral);
          if (!showReferral) loadReferralDetails();
        }}
        style={{
          marginHorizontal: 16,
          marginTop: 10,
          padding: 17,
          borderRadius: 14,
          backgroundColor: "#173F68",
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center"
        }}
      >
        <View>
          <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "bold" }}>
            🎁 My Referral & Rewards
          </Text>
          <Text style={{ color: "#C7D5E5", marginTop: 5 }}>
            Invite friends and earn rewards
          </Text>
        </View>
        <Text style={{ color: "#FFFFFF", fontSize: 22 }}>₹</Text>
      </TouchableOpacity>
{showReferral && (
        <View style={{
          marginHorizontal: 16,
          marginTop: 10,
          padding: 16,
          borderRadius: 14,
          backgroundColor: "#FFFFFF"
        }}>
          {referralLoading ? (
            <ActivityIndicator color="#173F68" />
          ) : (
            <>
              <Text style={{ color: "#173F68", fontSize: 13, fontWeight: "bold" }}>
                YOUR REFERRAL CODE
              </Text>

              <Text style={{
                color: "#173F68",
                fontSize: 26,
                fontWeight: "900",
                marginTop: 8
              }}>
                {myReferralCode || "Not available"}
              </Text>

                            <Text style={{ color: "#526779", marginTop: 8 }}>
                Share this code with friends.
              </Text>

              <TouchableOpacity
                onPress={async () => {
                  if (!myReferralCode) {
                    Alert.alert("Referral Code", "Your referral code is not available yet.");
                    return;
                  }
  try {
                    await Share.share({
                      message: `Join me on ZYVORA! Use my referral code ${myReferralCode} when signing up. I get ₹50 and you get ₹25 after your first completed ride.`
                    });
                  } catch (error) {
                    Alert.alert("Share Error", error.message || "Unable to share referral code.");
                  }
                }}
                style={{
                  marginTop: 12,
                  padding: 14,
                  borderRadius: 10,
                  backgroundColor: "#16723B",
                  alignItems: "center"
                }}
              >
                <Text style={{ color: "#FFFFFF", fontWeight: "bold" }}>
                  Share Referral Code
                </Text>
              </TouchableOpacity>
              <View style={{
                backgroundColor: "#EAF7EF",
                padding: 13,
                borderRadius: 10,
                marginTop: 14
              }}>
 <Text style={{ color: "#16723B", fontWeight: "bold" }}>
                  Invite a friend: ₹50 reward
                </Text>
                <Text style={{ color: "#315B43", marginTop: 5 }}>
                  New customer: ₹25 reward
                </Text>
                <Text style={{ color: "#315B43", marginTop: 5, fontSize: 12 }}>
                  Rewards are credited after your friend's first completed ride.
                </Text>
              </View>

              <Text style={{
                color: "#173F68",
                fontSize: 16,
                fontWeight: "bold",
                marginTop: 20
              }}>
                Your Earned Rewards: ₹
                {referralRewards.reduce(
                  (total, item) => total + Number(item.amount || 0), 0
                ).toFixed(2)}
              </Text>

              <Text style={{
                color: "#173F68",
                fontWeight: "bold",
                marginTop: 18,
                marginBottom: 8
              }}>
                REWARD HISTORY
              </Text>
  {referralRewards.length === 0 ? (
                <Text style={{ color: "#8793A1" }}>
                  No rewards yet. Invite friends to start earning!
                </Text>
              ) : (
                referralRewards.map((item) => (
                  <View
                    key={item.id}
                    style={{
                      paddingVertical: 11,
                      borderBottomWidth: 1,
                      borderBottomColor: "#E9EDF2"
                    }}
                  >
                    <Text style={{ color: "#173F68", fontWeight: "bold" }}>
                      ₹{Number(item.amount).toFixed(2)} • {item.reward_type}
                    </Text>
                    <Text style={{ color: "#8793A1", fontSize: 11, marginTop: 4 }}>
                      {new Date(item.created_at).toLocaleString()}
                    </Text>
                  </View>
                ))
              )}       
 {!!referralError && (
                <Text style={{ color: "#D32F2F", marginTop: 10 }}>
                  {referralError}
                </Text>
              )}

              <TouchableOpacity
                onPress={loadReferralDetails}
                disabled={referralLoading}
                style={{
                  marginTop: 14,
                  padding: 12,
                  borderRadius: 9,
                  backgroundColor: "#EAF3FF",
                  alignItems: "center"
                }}
              >
                <Text style={{ color: "#173F68", fontWeight: "bold" }}>
                  ↻ Refresh Rewards
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      )}
{/* ZYVORA MY WALLET */}
      <TouchableOpacity
        onPress={() => {
          setShowWallet(!showWallet);
          if (!showWallet) loadCustomerWallet();
        }}
        style={{
          marginHorizontal: 16,
          marginTop: 10,
          padding: 17,
          borderRadius: 14,
          backgroundColor: "#173F68",
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center"
        }}
      >
        <View>
          <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "bold" }}>
            💳 My Wallet
          </Text>
          <Text style={{ color: "#C7D5E5", marginTop: 5 }}>
            Check balance and transactions
          </Text>
        </View>
        <Text style={{ color: "#FFFFFF", fontSize: 20 }}>₹</Text>
      </TouchableOpacity>
{showWallet && (
        <View style={{
          marginHorizontal: 16,
          marginTop: 10,
          padding: 16,
          borderRadius: 14,
          backgroundColor: "#FFFFFF"
        }}>
          <Text style={{ color: "#687888", fontWeight: "700" }}>
            AVAILABLE WALLET BALANCE
          </Text>

          <Text style={{
            color: "#173F68",
            fontSize: 30,
            fontWeight: "900",
            marginTop: 7
          }}>
            ₹{walletBalance.toFixed(2)}
          </Text>

          <TouchableOpacity
            onPress={loadCustomerWallet}
            disabled={walletLoading}
            style={{
              marginTop: 12,
              padding: 12,
              borderRadius: 9,
              backgroundColor: "#EAF3FF",
              alignItems: "center"
            }}
          >
<Text style={{ color: "#173F68", fontWeight: "bold" }}>
              ↻ Refresh Wallet
            </Text>
          </TouchableOpacity>

          <Text style={{
            color: "#173F68",
            fontSize: 16,
            fontWeight: "bold",
            marginTop: 20
          }}>
            Transaction History
          </Text>

          {walletLoading ? (
            <ActivityIndicator color="#173F68" style={{ margin: 18 }} />
          ) : walletError ? (
            <Text style={{ color: "#C0392B", marginTop: 12 }}>
              {walletError}
            </Text>
          ) : walletTransactions.length === 0 ? (
            <Text style={{ color: "#8793A1", marginTop: 12 }}>
              No wallet transactions yet.
            </Text>
          ) : (
            walletTransactions.map(item => (
              <View
                key={item.id}
                style={{
                  paddingVertical: 13,
                  borderBottomWidth: 1,
                  borderBottomColor: "#E9EDF2"
                }}
              >
<View style={{
                  flexDirection: "row",
                  justifyContent: "space-between"
                }}>
                  <Text style={{
                    color: "#263B4A",
                    fontWeight: "bold",
                    flex: 1
                  }}>
                    {item.description}
                  </Text>

                  <Text style={{
                    color: item.transaction_type === "debit"
                      ? "#C0392B" : "#087F73",
                    fontWeight: "900"
                  }}>
                    {item.transaction_type === "debit" ? "- " : "+ "}
                    ₹{Number(item.amount).toFixed(2)}
                  </Text>
                </View>

                <Text style={{
                  color: "#8793A1",
                  fontSize: 10,
                  marginTop: 6
                }}>
                  {item.transaction_type.toUpperCase()} •{" "}
                  {new Date(item.created_at).toLocaleString()}
                </Text>
              </View>
            ))
          )}
        </View>
      )}
         
        
  {/* ZYVORA My Account */}
        <View style={{ marginHorizontal: 16, marginBottom: 18 }}>
          <TouchableOpacity
            onPress={() => setShowAccountSettings(!showAccountSettings)}
            
            style={{
              backgroundColor: "#102D62",
              padding: 18,
              borderRadius: 16,
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              borderWidth: 1,
              borderColor: "#C7D5E5",
              elevation: 3
            }}

          >
            <View>
              <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "bold" }}>
                My Account
              </Text>
              <Text style={{ color: "#B8D0DC", marginTop: 4 }}>
                View and update your profile
              </Text>
            </View>
            <Text style={{ color: "#FFFFFF", fontSize: 20 }}>
              {showAccountSettings ? "−" : "+"}
            </Text>
          </TouchableOpacity>

          {showAccountSettings && (
            <View
              style={{
                backgroundColor: "#FFFFFF",
                padding: 16,
                borderRadius: 14,
                marginTop: 10,
                borderWidth: 1,
                borderColor: "#DCE6EC",
              }}
            >
              <Text style={styles.sectionTitle}>Personal Information</Text>
  {profileLoading ? (
                <ActivityIndicator size="large" color="#173B50" />
              ) : (
                <>
                  <Text style={styles.label}>FULL NAME</Text>
                  <TextInput
                    value={profileName}
                    onChangeText={setProfileName}
                    placeholder="Enter your full name"
                    style={styles.input}
                  />

                  <Text style={styles.label}>MOBILE NUMBER</Text>
                  <TextInput
                    value={profilePhone}
                    onChangeText={setProfilePhone}
                    placeholder="10 digit mobile number"
                    keyboardType="phone-pad"
                    maxLength={10}
                    style={styles.input}
                  />
                  <Text style={styles.label}>EMAIL ADDRESS</Text>
                  <TextInput
                    value={profileEmail}
                    editable={false}
                    style={[styles.input, { color: "#777777" }]}
                  />

                  <TouchableOpacity
                    onPress={updateCustomerProfile}
                    disabled={profileSaving || profileLoading}
                    style={{
                      backgroundColor: "#173B50",
                      padding: 15,
                      borderRadius: 10,
                      alignItems: "center",
                      marginTop: 18,
                      opacity: profileSaving ? 0.6 : 1,
                    }}
                  >
  {profileSaving ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={{ color: "#FFFFFF", fontWeight: "bold" }}>
                        Save Profile
                      </Text>
                    )}
                  </TouchableOpacity>
                                        <TouchableOpacity
                    onPress={sendCustomerPasswordReset}
                    disabled={profileSaving}
                    style={{
                      backgroundColor: "#EAF1F5",
                      padding: 14,
                      borderRadius: 10,
                      alignItems: "center",
                      marginTop: 10,
                    }}
                  >
   <Text style={{ color: "#173B50", fontWeight: "bold" }}>
                      Change Password / Reset Password
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}
        </View>
                    {/* ZYVORA Saved Addresses */}
        <View style={{ marginHorizontal: 16, marginBottom: 18 }}>
          <TouchableOpacity
            onPress={() => setShowSavedAddresses(!showSavedAddresses)}
            
            style={{
              backgroundColor: "#102D62",
              padding: 18,
              borderRadius: 16,
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              borderWidth: 1,
              borderColor: "#C7D5E5",
              elevation: 3
            }}


          >
   <View>
              <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "bold" }}>
                Saved Addresses
              </Text>
              <Text style={{ color: "#B8D0DC", marginTop: 4 }}>
                {savedAddresses.length} address saved
              </Text>
            </View>
            <Text style={{ color: "#FFFFFF", fontSize: 20 }}>
              {showSavedAddresses ? "−" : "+"}
            </Text>
          </TouchableOpacity>

          {showSavedAddresses && (
            <View style={{
              backgroundColor: "#FFFFFF",
              padding: 15,
              borderRadius: 14,
              marginTop: 10,
              borderWidth: 1,
              borderColor: "#DCE6EC"
            }}>
              <Text style={styles.sectionTitle}>
                {editingAddressId ? "Edit Address" : "Add New Address"}
              </Text>
              <Text style={styles.label}>ADDRESS TYPE</Text>
              <View style={{ flexDirection: "row", gap: 8, marginBottom: 14 }}>
                {["Home", "Work", "Other"].map((label) => (
                  <TouchableOpacity
                    key={label}
                    onPress={() => setAddressLabel(label)}
                    style={{
                      flex: 1,
                      padding: 11,
                      borderRadius: 9,
                      alignItems: "center",
                      backgroundColor: addressLabel === label ? "#173B50" : "#EAF1F5"
                    }}
                  >
                    <Text style={{
                      color: addressLabel === label ? "#FFFFFF" : "#173B50",
                      fontWeight: "bold"
                    }}>
                      {label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
<Text style={styles.label}>FULL ADDRESS</Text>
              <TextInput
                value={addressText}
                onChangeText={setAddressText}
                placeholder="Enter complete address"
                multiline
                style={[styles.input, { minHeight: 85, textAlignVertical: "top" }]}
              />

              <TouchableOpacity
                onPress={saveCustomerAddress}
                disabled={addressSaving}
                style={{
                  backgroundColor: "#173B50",
                  padding: 15,
                  borderRadius: 10,
                  alignItems: "center",
                  marginTop: 10,
                  opacity: addressSaving ? 0.6 : 1
                }}
              >
{addressSaving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={{ color: "#FFFFFF", fontWeight: "bold" }}>
                    {editingAddressId ? "Update Address" : "Save Address"}
                  </Text>
                )}
              </TouchableOpacity>

              {editingAddressId && (
                <TouchableOpacity
                  onPress={() => {
                    setEditingAddressId(null);
                    setAddressText("");
                    setAddressLabel("Home");
                  }}
                  style={{ padding: 12, alignItems: "center" }}
                >
                  <Text style={{ color: "#B42318", fontWeight: "bold" }}>
                    Cancel Editing
                  </Text>
                </TouchableOpacity>
              )}
  <View style={{ height: 1, backgroundColor: "#DCE6EC", marginVertical: 18 }} />

              <Text style={styles.sectionTitle}>My Saved Addresses</Text>

              {addressesLoading ? (
                <ActivityIndicator size="large" color="#173B50" />
              ) : savedAddresses.length === 0 ? (
                <Text style={styles.muted}>Abhi koi address save nahi hai.</Text>
              ) : (
                savedAddresses.map((item) => (
                  <View
                    key={item.id}
                    style={{
                      borderWidth: 1,
                      borderColor: "#DCE6EC",
                      borderRadius: 11,
                      padding: 12,
                      marginTop: 10
                    }}
                  >
<View style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "center"
                    }}>
                      <Text style={{ color: "#173B50", fontWeight: "bold", fontSize: 15 }}>
                        {item.label}
                      </Text>
                      {item.is_default && (
                        <Text style={{ color: "#16803C", fontWeight: "bold" }}>
                          DEFAULT
                        </Text>
                      )}
                    </View>

                    <Text style={{ color: "#444444", marginTop: 7 }}>
                      {item.address}
                    </Text>

                    <TouchableOpacity
                      onPress={() => {
  setPickup(item.address);
const savedCoordinates = {
    latitude: Number(item.latitude),
    longitude: Number(item.longitude)
  };

  if (isValidCoordinates(savedCoordinates)) {
    setPickupCoordinates(savedCoordinates);
  } else {
    setPickupCoordinates(null);
  }

  setEstimatedFare(null);
  setRouteDistanceKm(null);
  setPickupSuggestions([]);
  setShowSavedAddresses(false);

  Alert.alert(
    "Pickup Selected",
    "Saved address pickup location mein set ho gaya."
  );
}}
style={{
                        backgroundColor: "#173B50",
                        padding: 11,
                        borderRadius: 8,
                        alignItems: "center",
                        marginTop: 12
                      }}
                    >
                      <Text style={{ color: "#FFFFFF", fontWeight: "bold" }}>
                        Use for Pickup
                      </Text>
                    </TouchableOpacity>

                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 12 }}>
                      {!item.is_default && (
                        <TouchableOpacity onPress={() => makeDefaultAddress(item.id)}>
                          <Text style={{ color: "#16803C", fontWeight: "bold" }}>
                            Set Default
                          </Text>
                        </TouchableOpacity>
                      )}
<TouchableOpacity onPress={() => editCustomerAddress(item)}>
                        <Text style={{ color: "#1769AA", fontWeight: "bold" }}>
                          Edit
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity onPress={() => deleteCustomerAddress(item.id)}>
                        <Text style={{ color: "#B42318", fontWeight: "bold" }}>
                          Delete
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                        ))
              )}
            </View>
          )}
        </View>
        {/* CUSTOMER SOS HISTORY */}
        <View style={{
          marginHorizontal: 16,
          marginTop: 20,
          padding: 16,
          backgroundColor: "#FFFFFF",
          borderRadius: 15,
          elevation: 2
        }}>
          <TouchableOpacity
            onPress={() =>
              setShowCustomerSOSHistory(!showCustomerSOSHistory)
            }
            style={{
              backgroundColor: "#B42318",
              padding: 14,
              borderRadius: 10
            }}
          >
            <Text style={{
              color: "#FFFFFF",
              fontWeight: "900",
              textAlign: "center"
            }}>
              {showCustomerSOSHistory
                ? "HIDE SOS HISTORY"
                : "VIEW MY SOS HISTORY"}
            </Text>
          </TouchableOpacity>

          {showCustomerSOSHistory && (
            <View style={{ marginTop: 14 }}>
              <Text style={{
                fontWeight: "900",
                fontSize: 17,
                color: "#172B3B"
              }}>
                MY PAST EMERGENCY ALERTS
              </Text>

              {customerSOSHistory.length === 0 ? (
                <Text style={{ marginTop: 12, color: "#82909E" }}>
                  No SOS history found.
                </Text>
              ) : (
                customerSOSHistory.map((alert) => (
                  <View
                    key={alert.id}
                    style={{
                      backgroundColor: "#FEF2F2",
                      borderColor: "#FCA5A5",
                      borderWidth: 1,
                      borderRadius: 10,
                      padding: 12,
                      marginTop: 12
                    }}
                  >
                    <Text style={{
                      color: "#991B1B",
                      fontWeight: "900"
                    }}>
                      SOS — {alert.status?.toUpperCase()}
                    </Text>

                    <Text style={{ marginTop: 6, color: "#444444" }}>
                      Message: {alert.message || "Emergency"}
                    </Text>

                    <Text style={{ marginTop: 6, color: "#555555" }}>
                      Received: {alert.created_at
                        ? new Date(alert.created_at).toLocaleString()
                        : "—"}
                    </Text>

                    <Text style={{ marginTop: 5, color: "#555555" }}>
                      Captain Acknowledged: {alert.acknowledged_at
                        ? new Date(alert.acknowledged_at).toLocaleString()
                        : "—"}
                    </Text>

                    <Text style={{ marginTop: 5, color: "#555555" }}>
                      Cancelled: {alert.cancelled_at
                        ? new Date(alert.cancelled_at).toLocaleString()
                        : "—"}
                    </Text>

                    <Text style={{ marginTop: 5, color: "#555555" }}>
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
        {/* CUSTOMER SUPPORT */}
        <View style={{
          marginHorizontal: 16,
          marginTop: 25,
          padding: 16,
          backgroundColor: "#FFFFFF",
          borderRadius: 15,
          elevation: 2
        }}>
          <Text style={{
            fontSize: 19,
            fontWeight: "900",
            color: "#172B3B",
            marginBottom: 5
          }}>
            Customer Support
          </Text>

          <Text style={{ color: "#718096", fontSize: 12, marginBottom: 15 }}>
            Need help? Send us a message.
          </Text>

          <TextInput
            style={[styles.input, { marginBottom: 10 }]}
            placeholder="Subject"
            value={supportSubject}
            onChangeText={setSupportSubject}
            editable={!supportSending}
          />

          <TextInput
            style={[styles.input, {
              height: 95,
              textAlignVertical: "top",
              marginBottom: 12
            }]}
            placeholder="Describe your issue..."
            value={supportMessage}
            onChangeText={setSupportMessage}
            multiline
            editable={!supportSending}
          />

          <TouchableOpacity
            style={[styles.primaryButton, {
              marginHorizontal: 0,
              marginTop: 0
            }, supportSending && styles.disabled]}
            onPress={sendSupportTicket}
            disabled={supportSending}
          >
            {supportSending ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>SUBMIT SUPPORT TICKET</Text>
            )}
          </TouchableOpacity>

          {!!supportError && (
            <Text style={{
              color: "#C0392B",
              marginTop: 10,
              fontSize: 12
            }}>
              {supportError}
            </Text>
          )}
        </View>

        <Text style={[styles.sectionTitle, { marginTop: 25 }]}>
          My Support Tickets
        </Text>

        {supportLoading ? (
          <ActivityIndicator
            color="#12A58F"
            style={{ margin: 20 }}
          />
        ) : supportTickets.length === 0 ? (
          <Text style={styles.empty}>No support tickets yet.</Text>
        ) : (
          supportTickets.map((ticket) => {
  return (
            <View
              key={ticket.id}
              style={[styles.historyCard, { padding: 16 }]}
            >
              <Text style={{
                color: "#172B3B",
                fontSize: 15,
                fontWeight: "900"
              }}>
                {ticket.subject}
              </Text>

              <Text style={styles.historyText}>
                {ticket.message}
              </Text>

              <Text style={{
                color: ticket.status === "closed" ? "#C0392B" : "#087F73",
                fontWeight: "800",
                fontSize: 11,
                marginTop: 10
              }}>
                STATUS: {(ticket.status || "open").toUpperCase()}
              </Text>

              <Text style={styles.historyDate}>
                Submitted: {new Date(ticket.created_at).toLocaleString()}
              </Text>

              <View style={{
                height: 1,
                backgroundColor: "#E9EDF2",
                marginVertical: 13
              }} />

                            <Text style={{
                color: "#172B3B",
                fontWeight: "900",
                marginBottom: 8
              }}>
                Support Conversation
              </Text>

              {(supportReplies[ticket.id] || []).map((reply) => {
                const isCustomer = reply.sender_role === "customer";

                return (
                  <View
                    key={reply.id}
                    style={{
                      backgroundColor: isCustomer ? "#EAF2FF" : "#F0FBF8",
                      padding: 12,
                      borderRadius: 10,
                      marginTop: 7,
                      alignSelf: isCustomer ? "flex-end" : "flex-start",
                      width: "90%"
                    }}
                  >
                    <Text style={{
                      color: isCustomer ? "#2457A6" : "#087F73",
                      fontWeight: "800",
                      fontSize: 11,
                      marginBottom: 5
                    }}>
                      {isCustomer ? "YOU" : "ZYVORA SUPPORT"}
                    </Text>

                    <Text style={{
                      color: "#263746",
                      fontSize: 13
                    }}>
                      {reply.message}
                    </Text>

                    <Text style={styles.historyDate}>
                      {new Date(reply.created_at).toLocaleString()}
                    </Text>
                  </View>
                );
              })}

              {ticket.status === "closed" ? (
                <Text style={{
                  color: "#B45309",
                  fontSize: 12,
                  marginTop: 12
                }}>
                  This ticket is closed. You cannot send more messages.
                </Text>
              ) : (
                <View style={{ marginTop: 12 }}>
                  <TextInput
                    value={supportReplyDrafts[ticket.id] || ""}
                    onChangeText={(value) => {
                      setSupportReplyDrafts((previous) => ({
                        ...previous,
                        [ticket.id]: value
                      }));
                    }}
                    placeholder="Write your message..."
                    multiline
                    style={{
                      minHeight: 75,
                      borderWidth: 1,
                      borderColor: "#D9E1E8",
                      borderRadius: 10,
                      padding: 12,
                      color: "#263746",
                      textAlignVertical: "top"
                    }}
                  />

                  <TouchableOpacity
                    disabled={
                      !supportReplyDrafts[ticket.id]?.trim() ||
                      supportReplySending === ticket.id
                    }
                    onPress={() => sendCustomerSupportMessage(ticket.id)}
                    style={{
                      backgroundColor:
                        !supportReplyDrafts[ticket.id]?.trim() ||
                        supportReplySending === ticket.id
                          ? "#9AA8B5"
                          : "#1769D2",
                      padding: 12,
                      borderRadius: 10,
                      alignItems: "center",
                      marginTop: 8
                    }}
                  >
                    <Text style={{
                      color: "#FFFFFF",
                      fontWeight: "800"
                    }}>
                      {supportReplySending === ticket.id
                        ? "Sending..."
                        : "Send Message"}
                    </Text>
                  </TouchableOpacity>
                </View>
              
                                                                      )}
            </View>
                    );
              }))}
        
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
    backgroundColor: "#F2F6FC"
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F2F6FC"
  },

  authHeader: {
    backgroundColor: "#101D3A",
    padding: 28,
    paddingTop: 55,
    alignItems: "center",
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28
  },

  customerLogoOuter: {
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 3,
    borderColor: "#38BDF8",
    backgroundColor: "#173F68",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
    elevation: 12,
    shadowColor: "#38BDF8",
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 }
  },

  customerLogoInner: {
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 2,
    borderColor: "#D9F3FF",
    backgroundColor: "#0B2C50",
    alignItems: "center",
    justifyContent: "center"
  },

  customerLogoZ: {
    color: "#E7F7FF",
    fontSize: 43,
    fontWeight: "900",
    textShadowColor: "#38BDF8",
    textShadowRadius: 9
  },

  customerBrand: {
    color: "#FFFFFF",
    fontSize: 29,
    fontWeight: "900",
    letterSpacing: 5,
    marginTop: 2
  },

  customerBrandTag: {
    color: "#8EDCFF",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
    marginTop: 7
  },

  customerHeaderLogo: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: "#38BDF8",
    backgroundColor: "#173F68",
    alignItems: "center",
    justifyContent: "center",
    elevation: 7,
    shadowColor: "#38BDF8",
    shadowOpacity: 0.3,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 3 }
  },

  customerHeaderLogoZ: {
    color: "#E7F7FF",
    fontSize: 28,
    fontWeight: "900",
    textShadowColor: "#38BDF8",
    textShadowRadius: 5
  },

  header: {
    backgroundColor: "#101D3A",
    paddingHorizontal: 22,
    paddingTop: 45,
    paddingBottom: 22,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: "#168BCE",
    elevation: 8,
    shadowColor: "#102D62",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 }
  },

  logo: {
    color: "#FFFFFF",
    fontSize: 25,
    fontWeight: "900",
    letterSpacing: 3
  },

  tagline: {
    color: "#8EDCFF",
    fontSize: 11,
    marginTop: 4
  },

  logout: {
    backgroundColor: "#173B70",
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#38BDF8"
  },

  logoutText: {
    color: "#FFFFFF",
    fontWeight: "800"
  },

  authContent: {
    padding: 22,
    paddingTop: 30
  },

  welcome: {
    padding: 22,
    paddingBottom: 15
  },

  heading: {
    fontSize: 23,
    fontWeight: "900",
    color: "#102447"
  },

  muted: {
    color: "#718096",
    fontSize: 13,
    marginTop: 6
  },

  label: {
    color: "#385477",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.8,
    marginTop: 15,
    marginBottom: 6
  },

  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#C9D9EC",
    borderRadius: 14,
    padding: 15,
    color: "#102D62",
    fontSize: 14,
    fontWeight: "600",
    elevation: 1
  },

  gpsButton: {
    backgroundColor: "#123D78",
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
    minHeight: 48,
    borderWidth: 1,
    borderColor: "#38BDF8",
    elevation: 4,
    shadowColor: "#168BCE",
    shadowOpacity: 0.18,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 }
  },

  gpsButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "900"
  },

  locationCard: {
    marginHorizontal: 16,
    backgroundColor: "#FFFFFF",
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#D5E4F5",
    elevation: 5,
    shadowColor: "#102D62",
    shadowOpacity: 0.09,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 3 }
  },

  line: {
    height: 1,
    backgroundColor: "#E2EAF4",
    marginTop: 15
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#102447",
    marginHorizontal: 20,
    marginTop: 25,
    marginBottom: 12
  },

  rideCard: {
    marginHorizontal: 16,
    marginBottom: 11,
    padding: 16,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.2,
    borderColor: "#DCE7F4",
    borderRadius: 17,
    flexDirection: "row",
    alignItems: "center",
    elevation: 2,
    shadowColor: "#183B65",
    shadowOpacity: 0.06,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 }
  },

  selectedRide: {
    borderColor: "#078BD1",
    borderWidth: 2,
    backgroundColor: "#EAF8FF"
  },

  rideIcon: {
    fontSize: 30,
    marginRight: 15
  },

  rideName: {
    color: "#102D62",
    fontSize: 15,
    fontWeight: "900"
  },

  primaryButton: {
    marginHorizontal: 16,
    marginTop: 18,
    padding: 17,
    backgroundColor: "#087FC1",
    borderRadius: 15,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#39C5F4",
    elevation: 5,
    shadowColor: "#087FC1",
    shadowOpacity: 0.25,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 3 }
  },

  disabled: {
    opacity: 0.5
  },

  buttonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: 0.3
  },

  switchButton: {
    padding: 18,
    alignItems: "center"
  },

  switchText: {
    color: "#087FC1",
    fontWeight: "900"
  },

  historyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginRight: 20
  },

  historyCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    marginBottom: 11,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#DCE7F4",
    elevation: 2,
    shadowColor: "#102D62",
    shadowOpacity: 0.06,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 }
  },

  historyTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap"
  },

  historyText: {
    color: "#53677F",
    marginTop: 7,
    fontSize: 12
  },

  status: {
    fontWeight: "900",
    marginTop: 5,
    fontSize: 11,
    color: "#087FC1"
  },

  fare: {
    color: "#087D69",
    fontWeight: "900",
    marginTop: 8
  },

  historyDate: {
    color: "#8999AC",
    fontSize: 10,
    marginTop: 9
  },

  empty: {
    color: "#718096",
    textAlign: "center",
    padding: 18
  },

  bottomNote: {
    color: "#8999AC",
    textAlign: "center",
    fontSize: 11,
    marginTop: 23,
    marginBottom: 30
  }
});
 
    
