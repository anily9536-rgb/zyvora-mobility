
import React, { useEffect, useState, useRef } from "react";
import { supabase } from "./supabase";
import PublicRideTracker from "./PublicRideTracker";
const BUCKET = "zyvora-captain-documents";

const menuItems = [
  { id: "overview", label: "Overview", icon: "▦" },
  { id: "customers", label: "Customers", icon: "♙" },
  { id: "captains", label: "Captains", icon: "♧" },
  { id: "rides", label: "All Rides", icon: "↗" },
  { id: "payments", label: "Payments", icon: "₹" },
  { id: "fares", label: "Fare Management", icon: "₹" },
  { id: "commission", label: "Commission Management", icon: "%" },
 { id: "commission-ledger", label: "Company Commission Ledger", icon: "₹" },
 { id: "financial-reports", label: "Financial Reports", icon: "₹" },
  { id: "support", label: "Support", icon: "?" },
  
  { id: "notifications", label: "Notifications", icon: "♧" },

    { id: "withdrawals", label: "Captain Withdrawals", icon: "₹" },
{ id: "promos", label: "Promo Code Management", icon: "%" },
  { id: "incentives", label: "Captain Incentives", icon: "★" },
  { id: "service-areas", label: "Service Area Management", icon: "⌖" },
  { id: "attendance", label: "Captain Attendance", icon: "◷" },
    { id: "fraud-alerts", label: "Fraud Alerts", icon: "⚠" },
{ id: "settings", label: "Settings", icon: "⚙" }
];

const documentNames = {
  aadhaar_front: "Aadhaar Front",
  aadhaar_back: "Aadhaar Back",
  pan_card: "PAN Card",
  vehicle_rc: "Vehicle RC",
  puc: "PUC Certificate",
  driving_licence: "Driving Licence",
  captain_selfie: "Captain Selfie",
  vehicle_front: "Vehicle Front Photo",
  vehicle_back: "Vehicle Back Photo"
};

const requiredDocumentTypes = Object.keys(documentNames);

const initialStats = [
  { label: "Total Customers", value: "0", note: "Registered customers", icon: "♙" },
  { label: "Total Captains", value: "0", note: "Registered captains", icon: "♧" },
  { label: "Total Rides", value: "0", note: "All bookings", icon: "↗" },
  { label: "Total Revenue", value: "₹0", note: "Paid payments", icon: "₹" }
];

const isConfigured = Boolean(
  import.meta.env.VITE_SUPABASE_URL &&
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
);

const money = (amount) =>
  "₹" + Number(amount || 0).toLocaleString("en-IN");

const dateTime = (value) =>
  value ? new Date(value).toLocaleString("en-IN") : "—";

const dateOnly = (value) =>
  value ? new Date(value).toLocaleDateString("en-IN") : "—";

const statusColor = (status) => {
  if (["approved", "completed", "paid"].includes(status)) return "#15803d";
  if (["rejected", "cancelled", "failed"].includes(status)) return "#dc2626";
  return "#d97706";
};

function AdminApp() {
  const [active, setActive] = useState("overview");
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [dashboardStats, setDashboardStats] = useState(initialStats);
  const [recentRides, setRecentRides] = useState([]);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState("");

  const [customers, setCustomers] = useState([]);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customersLoading, setCustomersLoading] = useState(false);
  const [customersError, setCustomersError] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const [captains, setCaptains] = useState([]);
  const [captainSearch, setCaptainSearch] = useState("");
  const [captainsLoading, setCaptainsLoading] = useState(false);
  const [captainsError, setCaptainsError] = useState("");
  const [selectedCaptain, setSelectedCaptain] = useState(null);
  const [updatingCaptain, setUpdatingCaptain] = useState(null);

  const [captainDocuments, setCaptainDocuments] = useState([]);
  const [documentsLoading, setDocumentsLoading] = useState(false);
  const [documentsError, setDocumentsError] = useState("");
  const [updatingDocument, setUpdatingDocument] = useState(null);
  const [documentNotes, setDocumentNotes] = useState({});

  const [rides, setRides] = useState([]);
  const [ridesLoading, setRidesLoading] = useState(false);
  const [ridesError, setRidesError] = useState("");
  const [rideSearch, setRideSearch] = useState("");
  const [rideStatusFilter, setRideStatusFilter] = useState("all");
  const [rideTypeFilter, setRideTypeFilter] = useState("all");
  const [selectedRide, setSelectedRide] = useState(null);
    const [parcelClockNow, setParcelClockNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setParcelClockNow(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);
  // Payments Management
  const [payments, setPayments] = useState([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [paymentsError, setPaymentsError] = useState("");
  const [paymentSearch, setPaymentSearch] = useState("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [selectedPayment, setSelectedPayment] = useState(null);
    // Fare Management
  const [fareSettings, setFareSettings] = useState([]);
  const [faresLoading, setFaresLoading] = useState(false);
  const [faresError, setFaresError] = useState("");
    const [faresSaving, setFaresSaving] = useState(false);
    // Commission Management
  const [commissionSettings, setCommissionSettings] = useState([]);
  const [commissionLoading, setCommissionLoading] = useState(false);
  const [commissionSaving, setCommissionSaving] = useState(false);
  const [commissionError, setCommissionError] = useState("");
    // Company Commission Ledger
  const [commissionLedger, setCommissionLedger] = useState([]);
  const [commissionLedgerLoading, setCommissionLedgerLoading] = useState(false);
  const [commissionLedgerError, setCommissionLedgerError] = useState("");
     // Financial Reports
  const [financialReport, setFinancialReport] = useState(null);
  const [financialReportLoading, setFinancialReportLoading] = useState(false);
  const [financialReportError, setFinancialReportError] = useState("");
  const [reportFrom, setReportFrom] = useState("");
  const [reportTo, setReportTo] = useState("");
 
  // Platform Settings
  const [platformSettings, setPlatformSettings] = useState({
    app_name: "ZYVORA",
    support_phone: "",
    support_email: "",
    maintenance_mode: false,
    maintenance_message: "ZYVORA is temporarily under maintenance. Please try again later."
  });
  const [platformSettingsLoading, setPlatformSettingsLoading] = useState(false);
  const [platformSettingsSaving, setPlatformSettingsSaving] = useState(false);
  const [platformSettingsError, setPlatformSettingsError] = useState("");
  const [platformSettingsSuccess, setPlatformSettingsSuccess] = useState("");

  // Captain Withdrawal Management
  const [captainWithdrawals, setCaptainWithdrawals] = useState([]);
  const [withdrawalsLoading, setWithdrawalsLoading] = useState(false);
  const [withdrawalsError, setWithdrawalsError] = useState("");
  const [withdrawalRefresh, setWithdrawalRefresh] = useState(0);
  const [withdrawalTransferRefs, setWithdrawalTransferRefs] = useState({});
  const [withdrawalAdminNotes, setWithdrawalAdminNotes] = useState({});
  const [updatingWithdrawal, setUpdatingWithdrawal] = useState(null);
   // Promo Code Management
  const [promoCodes, setPromoCodes] = useState([]);
  const [promosLoading, setPromosLoading] = useState(false);
  const [promosError, setPromosError] = useState("");
  const [promoSaving, setPromoSaving] = useState(false);
  const [editingPromoId, setEditingPromoId] = useState(null);
  const [promoForm, setPromoForm] = useState({
    code: "",
    description: "",
    discount_type: "percentage",
    discount_value: "",
    max_discount: "",
    minimum_fare: "0",
    max_uses: "",
    per_user_limit: "1",
    eligible_ride_type: "all",
    starts_at: "",
    expires_at: "",
    is_active: true
  });
    // Captain Incentive Management
  const [incentiveRules, setIncentiveRules] = useState([]);
  const [incentivesLoading, setIncentivesLoading] = useState(false);
  const [incentivesError, setIncentivesError] = useState("");
  const [incentiveSaving, setIncentiveSaving] = useState(false);
  const [editingIncentiveId, setEditingIncentiveId] = useState(null);
  const [incentiveForm, setIncentiveForm] = useState({
    title: "",
    description: "",
    target_completed_rides: "10",
    bonus_amount: "200",
    starts_at: "",
    ends_at: "",
    active: true
  });
    // Service Area Management
  const [serviceAreas, setServiceAreas] = useState([]);
  const [serviceAreasLoading, setServiceAreasLoading] = useState(false);
  const [serviceAreasError, setServiceAreasError] = useState("");
  const [serviceAreaSaving, setServiceAreaSaving] = useState(false);
  const [editingServiceAreaId, setEditingServiceAreaId] = useState(null);
  const [serviceAreaForm, setServiceAreaForm] = useState({
    name: "",
    city: "",
    state: "Gujarat",
    min_latitude: "",
    max_latitude: "",
    min_longitude: "",
    max_longitude: "",
    active: true
  });
    // Captain Attendance Management
  const [captainAttendance, setCaptainAttendance] = useState([]);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [attendanceError, setAttendanceError] = useState("");
   const [attendanceDateFilter, setAttendanceDateFilter] = useState("");
  const [attendanceStatusFilter, setAttendanceStatusFilter] = useState("all");
  const [attendanceSearch, setAttendanceSearch] = useState("");
    // Fraud Alert Management
  const [fraudAlerts, setFraudAlerts] = useState([]);
  const [fraudAlertsLoading, setFraudAlertsLoading] = useState(false);
  const [fraudAlertsError, setFraudAlertsError] = useState("");
  const [fraudAlertFilter, setFraudAlertFilter] = useState("open");
  const [updatingFraudAlert, setUpdatingFraudAlert] = useState(null);
    const [fraudSeverityFilter, setFraudSeverityFilter] = useState("all");
    const [fraudAlertSearch, setFraudAlertSearch] = useState("");
    const [fraudDateFrom, setFraudDateFrom] = useState("");
  const [fraudDateTo, setFraudDateTo] = useState("");
    const [fraudAlertSummary, setFraudAlertSummary] = useState({
    total: 0,
    critical: 0,
    high: 0,
    open: 0,
    resolved: 0
  });
    const notifiedCriticalAlertIds = useRef(new Set());
  const fraudAlertsInitialLoad = useRef(true);
  // Support Management
  const [supportTickets, setSupportTickets] = useState([]);
  const [supportLoading, setSupportLoading] = useState(false);
  const [supportError, setSupportError] = useState("");
  const [supportSearch, setSupportSearch] = useState("");
  const [supportStatusFilter, setSupportStatusFilter] = useState("all");
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [updatingTicket, setUpdatingTicket] = useState(null);

  const [supportReplies, setSupportReplies] = useState([]);
  const [replyMessage, setReplyMessage] = useState("");
  const [repliesLoading, setRepliesLoading] = useState(false);
  const [sendingReply, setSendingReply] = useState(false);
  const [replyError, setReplyError] = useState("");

  const [notificationCaptains, setNotificationCaptains] = useState([]);
  const [notificationCaptainId, setNotificationCaptainId] = useState("all");
  const [notificationTitle, setNotificationTitle] = useState("");
  const [notificationMessage, setNotificationMessage] = useState("");
  const [notificationType, setNotificationType] = useState("general");
  const [notificationSending, setNotificationSending] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [notificationSuccess, setNotificationSuccess] = useState("");
  const [receiptChecking, setReceiptChecking] = useState(false);
  const [receiptError, setReceiptError] = useState("");
  const [receiptResult, setReceiptResult] = useState(null);
    // Customer Notifications
  const [notificationCustomers, setNotificationCustomers] = useState([]);
  const [notificationCustomerId, setNotificationCustomerId] = useState("all");
  const [customerNotificationTitle, setCustomerNotificationTitle] = useState("");
  const [customerNotificationMessage, setCustomerNotificationMessage] = useState("");
  const [customerNotificationType, setCustomerNotificationType] = useState("general");
  const [customerNotificationSending, setCustomerNotificationSending] = useState(false);
  const [customerNotificationError, setCustomerNotificationError] = useState("");
  const [customerNotificationSuccess, setCustomerNotificationSuccess] = useState("");
    // Emergency SOS Alerts
  const [emergencyAlerts, setEmergencyAlerts] = useState([]);
  const [emergencyAlertsLoading, setEmergencyAlertsLoading] = useState(false);
  const [emergencyAlertsError, setEmergencyAlertsError] = useState("");
    const [emergencyAlertFilter, setEmergencyAlertFilter] = useState("all");
    const [emergencyAlertSearch, setEmergencyAlertSearch] = useState("");
    const emergencyAlertCounts = {
    all: emergencyAlerts.length,
    open: emergencyAlerts.filter((alert) => alert.status === "open").length,
    acknowledged: emergencyAlerts.filter((alert) => alert.status === "acknowledged").length,
    resolved: emergencyAlerts.filter((alert) => alert.status === "resolved").length,
    cancelled: emergencyAlerts.filter((alert) => alert.status === "cancelled").length
  };
  const current = menuItems.find((item) => item.id === active);

  async function verifyAdmin(currentSession) {
    if (!currentSession) {
      setSession(null);
      setChecking(false);
      return false;
    }

    const { data, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", currentSession.user.id)
      .maybeSingle();

    if (profileError || data?.role !== "admin") {
      await supabase.auth.signOut();
      setSession(null);
      setError(
        profileError
          ? "Admin permission verify nahi ho paya: " + profileError.message
          : "Is account ko ZYVORA Admin access nahi mila hai."
      );
      setChecking(false);
      return false;
    }

    setSession(currentSession);
    setError("");
    setChecking(false);
    return true;
  }

  
  useEffect(() => {
    let activeEffect = true;

    async function loadSession() {
      if (!isConfigured) {
        setChecking(false);
        return;
      }

      const { data, error: sessionError } =
        await supabase.auth.getSession();

      if (!activeEffect) return;

      if (sessionError) {
        setError(sessionError.message);
        setChecking(false);
        return;
      }

      await verifyAdmin(data.session);
    }

    loadSession();

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setTimeout(() => {
        if (activeEffect) verifyAdmin(newSession);
      }, 0);
    });

    return () => {
      activeEffect = false;
      subscription.unsubscribe();
    };
  }, []);

  // Load incentive rules when Admin opens Captain Incentives
  useEffect(() => {
    if (session && active === "incentives") {
      loadIncentiveRules();
    }
  }, [session, active]);


      

  // Load promo codes when admin opens Promo Management
  useEffect(() => {
    if (session && active === "promos") {
      loadPromoCodes();
    }
  }, [session, active]);
    // Dashboard

  // Load service areas when Admin opens Service Area Management
  useEffect(() => {
    if (session && active === "service-areas") {
      loadServiceAreas();
    }
  }, [session, active]);

  // Load captain attendance when Admin opens Attendance
  useEffect(() => {
    if (session && active === "attendance") {
      loadCaptainAttendance();
    }
  }, [session, active]);

    // Load fraud alerts when Admin opens Fraud Alerts
  useEffect(() => {
    if (session && active === "fraud-alerts") {
      loadFraudAlerts();
    }
  }, [session, active, fraudAlertFilter]);

  // Automatically refresh fraud alerts every 30 seconds
  useEffect(() => {
    if (!session || active !== "fraud-alerts") return;

    const fraudRefreshInterval = window.setInterval(() => {
      loadFraudAlerts();
    }, 30000);

    return () => {
      window.clearInterval(fraudRefreshInterval);
    };
  }, [session, active, fraudAlertFilter]);

  useEffect(() => {
    if (!session) return;

    let cancelled = false;

    async function loadDashboard() {
      setDashboardLoading(true);
      setDashboardError("");

      const [
        customerResult,
        captainResult,
        rideResult,
        paymentResult,
        recentResult
      ] = await Promise.all([
        supabase.from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("role", "customer"),

        supabase.from("captain_profiles")
          .select("id", { count: "exact", head: true }),

        supabase.from("rides")
          .select("id", { count: "exact", head: true }),

        supabase.from("payments")
          .select("amount")
          .eq("payment_status", "paid"),

        supabase.from("rides")
          .select("id, ride_type, pickup_address, drop_address, status, estimated_fare, final_fare, requested_at")
          .order("requested_at", { ascending: false })
          .limit(5)
      ]);

      if (cancelled) return;

      const failed = [
        customerResult,
        captainResult,
        rideResult,
        paymentResult,
        recentResult
      ].find((result) => result.error);

      if (failed) {
        setDashboardError(failed.error.message);
        setDashboardLoading(false);
        return;
      }

      const revenue = (paymentResult.data || []).reduce(
        (total, payment) => total + Number(payment.amount || 0),
        0
      );

      setDashboardStats([
        { ...initialStats[0], value: String(customerResult.count ?? 0) },
        { ...initialStats[1], value: String(captainResult.count ?? 0) },
        { ...initialStats[2], value: String(rideResult.count ?? 0) },
        { ...initialStats[3], value: money(revenue) }
      ]);

      setRecentRides(recentResult.data || []);
      setDashboardLoading(false);
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [session]);
  // Load promo codes when admin opens Promo Management
  useEffect(() => {
    if (!session || active !== "promos") return;
    loadPromoCodes();
  }, [session, active]);
  // Customers
  useEffect(() => {
    if (!session || active !== "customers") return;

    let cancelled = false;

    async function loadCustomers() {
      setCustomersLoading(true);
      setCustomersError("");

      const { data, error: fetchError } = await supabase
        .from("profiles")
        .select("id, full_name, email, phone, created_at")
        .eq("role", "customer")
        .order("created_at", { ascending: false })
        .limit(200);

      if (cancelled) return;

      if (fetchError) {
        setCustomersError(fetchError.message);
        setCustomers([]);
      } else {
        setCustomers(data || []);
      }

      setCustomersLoading(false);
    }

    loadCustomers();

    return () => {
      cancelled = true;
    };
  }, [session, active]);

  // Captains
  useEffect(() => {
    if (!session || active !== "captains") return;

    let cancelled = false;

    async function loadCaptains() {
      setCaptainsLoading(true);
      setCaptainsError("");

      const { data: profiles, error: profileError } = await supabase
        .from("profiles")
        .select("id, full_name, email, phone, created_at")
        .eq("role", "captain")
        .order("created_at", { ascending: false })
        .limit(200);

      if (cancelled) return;

      if (profileError) {
        setCaptainsError(profileError.message);
        setCaptains([]);
        setCaptainsLoading(false);
        return;
      }

      if (!profiles || profiles.length === 0) {
        setCaptains([]);
        setCaptainsLoading(false);
        return;
      }

      const ids = profiles.map((profile) => profile.id);

      const { data: captainProfiles, error: captainError } =
        await supabase
          .from("captain_profiles")
          .select("id, verification_status, is_online, vehicle_type, vehicle_number, license_number, created_at")
          .in("id", ids);

      if (cancelled) return;

      if (captainError) {
        setCaptainsError(captainError.message);
        setCaptains([]);
      } else {
        const captainMap = new Map(
          (captainProfiles || []).map((captain) => [
            captain.id,
            captain
          ])
        );

        setCaptains(
          profiles.map((profile) => ({
            ...profile,
            captain: captainMap.get(profile.id) || null
          }))
        );
      }

      setCaptainsLoading(false);
    }

    loadCaptains();

    return () => {
      cancelled = true;
    };
  }, [session, active]);

  // Captain documents
  useEffect(() => {
    if (!session || !selectedCaptain || active !== "captains") {
      setCaptainDocuments([]);
      setDocumentsError("");
      return;
    }

    let cancelled = false;

    async function loadCaptainDocuments() {
      setDocumentsLoading(true);
      setDocumentsError("");
      setCaptainDocuments([]);

      const { data, error: fetchError } = await supabase
        .from("captain_documents")
        .select("id, captain_id, document_type, storage_path, review_status, admin_note, uploaded_at, reviewed_at")
        .eq("captain_id", selectedCaptain.id)
        .order("uploaded_at", { ascending: true });

      if (cancelled) return;

      if (fetchError) {
        setDocumentsError(fetchError.message);
        setDocumentsLoading(false);
        return;
      }

      const documentsWithLinks = await Promise.all(
        (data || []).map(async (doc) => {
          const { data: signedData, error: signedError } =
            await supabase.storage
              .from(BUCKET)
              .createSignedUrl(doc.storage_path, 60 * 5);

          return {
            ...doc,
            signedUrl: signedError ? null : signedData?.signedUrl || null,
            signedError: signedError?.message || null
          };
        })
      );

      if (cancelled) return;

      setCaptainDocuments(documentsWithLinks);
      setDocumentsLoading(false);
    }

    loadCaptainDocuments();

    return () => {
      cancelled = true;
    };
  }, [session, selectedCaptain, active]);

  // All Rides
  useEffect(() => {
    if (!session || active !== "rides") return;

    let cancelled = false;

    async function loadRides() {
      setRidesLoading(true);
      setRidesError("");

      const { data: rideData, error: rideError } = await supabase
        .from("rides")
                .select(
                  "id, customer_id, captain_id, ride_type, booking_type, parcel_type, parcel_weight_kg, parcel_size, parcel_notes, parcel_is_fragile, parcel_pickup_arrived_at, parcel_waiting_minutes, parcel_waiting_fee, pickup_address, drop_address, stops, estimated_fare, final_fare, status, requested_at, accepted_at, completed_at"
          )
        .order("requested_at", { ascending: false })
        .limit(500);

      if (cancelled) return;

      if (rideError) {
        setRidesError(rideError.message);
        setRides([]);
        setRidesLoading(false);
        return;
      }

      const userIds = [
        ...new Set(
          (rideData || [])
            .flatMap((ride) => [ride.customer_id, ride.captain_id])
            .filter(Boolean)
        )
      ];

      let profileMap = new Map();

      if (userIds.length > 0) {
        const { data: profileData, error: profileError } = await supabase
          .from("profiles")
          .select("id, full_name, phone, email")
          .in("id", userIds);

        if (cancelled) return;

        if (profileError) {
          setRidesError(profileError.message);
          setRides([]);
          setRidesLoading(false);
          return;
        }

        profileMap = new Map(
          (profileData || []).map((profile) => [profile.id, profile])
        );
      }

      const enrichedRides = (rideData || []).map((ride) => ({
        ...ride,
        customer: profileMap.get(ride.customer_id) || null,
        captain: ride.captain_id
          ? profileMap.get(ride.captain_id) || null
          : null
      }));

      if (!cancelled) {
        setRides(enrichedRides);
        setRidesLoading(false);
      }
    }

    loadRides();

    return () => {
      cancelled = true;
    };
  }, [session, active]);

  // Payments Management - Load Payments
  useEffect(() => {
    if (!session || active !== "payments") return;

    let cancelled = false;

    async function loadPayments() {
      setPaymentsLoading(true);
      setPaymentsError("");

      const { data: paymentData, error: paymentError } = await supabase
        .from("payments")
        .select("id, ride_id, customer_id, captain_id, amount, payment_method, payment_status, provider_reference, created_at")
        .order("created_at", { ascending: false })
        .limit(500);

      if (cancelled) return;

      if (paymentError) {
        setPaymentsError(paymentError.message);
        setPayments([]);
        setPaymentsLoading(false);
        return;
      }

      const userIds = [
        ...new Set(
          (paymentData || [])
            .flatMap((payment) => [
              payment.customer_id,
              payment.captain_id
            ])
            .filter(Boolean)
        )
      ];

      const rideIds = [
        ...new Set(
          (paymentData || [])
            .map((payment) => payment.ride_id)
            .filter(Boolean)
        )
      ];

      let profileMap = new Map();
      let rideMap = new Map();

      if (userIds.length > 0) {
        const { data, error } = await supabase
          .from("profiles")
          .select("id, full_name, phone, email")
          .in("id", userIds);

        if (cancelled) return;

        if (error) {
          setPaymentsError(error.message);
          setPayments([]);
          setPaymentsLoading(false);
          return;
        }

        profileMap = new Map(
          (data || []).map((profile) => [profile.id, profile])
        );
      }

      if (rideIds.length > 0) {
        const { data, error } = await supabase
          .from("rides")
          .select("id, ride_type, pickup_address, drop_address, status")
          .in("id", rideIds);

        if (cancelled) return;

        if (error) {
          setPaymentsError(error.message);
          setPayments([]);
          setPaymentsLoading(false);
          return;
        }

        rideMap = new Map(
          (data || []).map((ride) => [ride.id, ride])
        );
      }

      const enrichedPayments = (paymentData || []).map((payment) => ({
        ...payment,
        customer: profileMap.get(payment.customer_id) || null,
        captain: payment.captain_id
          ? profileMap.get(payment.captain_id) || null
          : null,
        ride: rideMap.get(payment.ride_id) || null
      }));

      if (!cancelled) {
        setPayments(enrichedPayments);
        setPaymentsLoading(false);
      }
    }

    loadPayments();

    return () => {
      cancelled = true;
    };
  }, [session, active]);
    // Commission Management - Load Settings
  useEffect(() => {
    if (!session || active !== "commission") return;

    let cancelled = false;

    async function loadCommissionSettings() {
      setCommissionLoading(true);
      setCommissionError("");

      const { data, error } = await supabase
        .from("ride_commission_settings")
        .select("ride_type, commission_percent")
        .order("ride_type");

      if (cancelled) return;

      if (error) {
        setCommissionError(error.message);
        setCommissionSettings([]);
      } else {
        setCommissionSettings(data || []);
      }

      setCommissionLoading(false);
    }

    loadCommissionSettings();

    return () => {
      cancelled = true;
    };
  }, [session, active]);
    // Company Commission Ledger - Load Records
  useEffect(() => {
    if (!session || active !== "commission-ledger") return;

    let cancelled = false;

    async function loadCommissionLedger() {
      setCommissionLedgerLoading(true);
      setCommissionLedgerError("");

      const { data, error } = await supabase
        .from("zyvora_commission_ledger")
        .select("id, ride_id, captain_id, ride_type, gross_fare, commission_percent, commission_amount, captain_earning, created_at")
        .order("created_at", { ascending: false })
        .limit(500);

      if (cancelled) return;

      if (error) {
        setCommissionLedgerError(error.message);
        setCommissionLedger([]);
      } else {
        setCommissionLedger(data || []);
      }

      setCommissionLedgerLoading(false);
    }

    loadCommissionLedger();

    return () => {
      cancelled = true;
    };
  }, [session, active]);
  // Fare Management - Load Fare Settings
  useEffect(() => {
    if (!session || active !== "fares") return;

    let cancelled = false;

    async function loadFareSettings() {
      setFaresLoading(true);
      setFaresError("");

      const { data, error } = await supabase
        .from("ride_fare_settings")
        .select("ride_type, base_fare, per_km_fare, minimum_fare")
        .order("ride_type");

      if (cancelled) return;

      if (error) {
        setFaresError(error.message);
        setFareSettings([]);
      } else {
        setFareSettings(data || []);
      }

      setFaresLoading(false);
    }

    loadFareSettings();

    return () => {
      cancelled = true;
    };
  }, [session, active]);
  
  // Platform Settings - Load
  useEffect(() => {
    if (!session || active !== "settings") return;

    let cancelled = false;

    async function loadPlatformSettings() {
      setPlatformSettingsLoading(true);
      setPlatformSettingsError("");
      setPlatformSettingsSuccess("");

      const { data, error } = await supabase
        .from("zyvora_platform_settings")
        .select("app_name, support_phone, support_email, maintenance_mode, maintenance_message")
        .eq("id", 1)
        .single();

      if (cancelled) return;

      if (error) {
        setPlatformSettingsError(error.message);
      } else if (data) {
        setPlatformSettings({
          app_name: data.app_name || "ZYVORA",
          support_phone: data.support_phone || "",
          support_email: data.support_email || "",
          maintenance_mode: Boolean(data.maintenance_mode),
          maintenance_message: data.maintenance_message || ""
        });
      }

      setPlatformSettingsLoading(false);
    }

    loadPlatformSettings();

    return () => {
      cancelled = true;
    };
  }, [session, active]);

  // Captain Withdrawal Management - Load Requests
  useEffect(() => {
    if (!session || active !== "withdrawals") return;

    let cancelled = false;

    async function loadCaptainWithdrawals() {
      setWithdrawalsLoading(true);
      setWithdrawalsError("");

      const { data, error } = await supabase
        .from("captain_withdrawals")
        .select(`
          id,
          captain_id,
          amount,
          payout_method,
          payout_address,
          status,
          admin_note,
          transfer_reference,
          requested_at,
          reviewed_at
        `)
        .order("requested_at", { ascending: false })
        .limit(500);

      if (cancelled) return;

      if (error) {
        setWithdrawalsError(error.message);
        setCaptainWithdrawals([]);
        setWithdrawalsLoading(false);
        return;
      }

      const captainIds = [
        ...new Set((data || []).map((item) => item.captain_id))
      ];

      let profileMap = new Map();

      if (captainIds.length > 0) {
        const { data: profiles, error: profileError } =
          await supabase
            .from("profiles")
            .select("id, full_name, phone, email")
            .in("id", captainIds);

        if (cancelled) return;

        if (profileError) {
          setWithdrawalsError(profileError.message);
          setCaptainWithdrawals([]);
          setWithdrawalsLoading(false);
          return;
        }

        profileMap = new Map(
          (profiles || []).map((profile) => [profile.id, profile])
        );
      }

      const enriched = (data || []).map((item) => ({
        ...item,
        captain: profileMap.get(item.captain_id) || null
      }));

      if (!cancelled) {
        setCaptainWithdrawals(enriched);
        setWithdrawalsLoading(false);
      }
    }

    loadCaptainWithdrawals();

    return () => {
      cancelled = true;
    };
  }, [session, active, withdrawalRefresh]);
  
  // Captain Notification Management
  useEffect(() => {
    if (!session || active !== "notifications") return;

    let cancelled = false;

    async function loadNotificationCaptains() {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, phone")
        .eq("role", "captain")
        .order("full_name", { ascending: true });

      if (cancelled) return;

      if (error) {
        setNotificationError(error.message);
      } else {
        setNotificationCaptains(data || []);
      }
    }

    loadNotificationCaptains();

    return () => {
      cancelled = true;
    };
  }, [session, active]);

  // Customer Notification Management
  useEffect(() => {
    if (!session || active !== "notifications") return;

    let cancelled = false;

    async function loadNotificationCustomers() {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, phone")
        .eq("role", "customer")
        .order("full_name", { ascending: true });

      if (cancelled) return;

      if (error) {
        setCustomerNotificationError(error.message);
      } else {
        setNotificationCustomers(data || []);
      }
    }

    loadNotificationCustomers();

    return () => {
      cancelled = true;
    };
  }, [session, active]);
  async function sendCaptainNotification() {
    const title = notificationTitle.trim();
    const message = notificationMessage.trim();

    if (!title || !message) {
      setNotificationError("Title and message are required.");
      return;
    }

    const recipients = notificationCaptainId === "all"
      ? notificationCaptains
      : notificationCaptains.filter(
          (captain) => captain.id === notificationCaptainId
        );

    if (recipients.length === 0) {
      setNotificationError("No captain selected or registered.");
      return;
    }

    setNotificationSending(true);
    setNotificationError("");
    setNotificationSuccess("");

    const rows = recipients.map((captain) => ({
      captain_id: captain.id,
      title,
      message,
      notification_type: notificationType
    }));

    const { error: insertError } = await supabase
      .from("captain_notifications")
      .insert(rows);

    if (insertError) {
      setNotificationError(insertError.message);
      setNotificationSending(false);
      return;
    }

    const { data: pushData, error: pushError } =
      await supabase.functions.invoke("send-captain-push", {
        body: {
          captain_ids: recipients.map((captain) => captain.id),
          title,
          message,
          notification_type: notificationType
        }
      });

    if (pushError) {
      setNotificationError(
        "In-app notification saved, but push failed: " +
        pushError.message
      );
    } else if (pushData?.success) {
      setNotificationSuccess(
        `Notification saved. Push accepted: ${pushData.sent || 0} of ${pushData.attempted || 0} captain(s).`
      );
      setNotificationTitle("");
      setNotificationMessage("");
    } else {
      setNotificationError(
        "Notification saved, but push response was unsuccessful."
      );
    }

    setNotificationSending(false);
  }
  // Send Customer Notification
  async function sendCustomerNotification() {
    const title = customerNotificationTitle.trim();
    const message = customerNotificationMessage.trim();

    if (!title || !message) {
      setCustomerNotificationError("Title and message are required.");
      return;
    }

    const recipients = notificationCustomerId === "all"
      ? notificationCustomers
      : notificationCustomers.filter(
          (customer) => customer.id === notificationCustomerId
        );

    if (recipients.length === 0) {
      setCustomerNotificationError("No customer selected or registered.");
      return;
    }

    setCustomerNotificationSending(true);
    setCustomerNotificationError("");
    setCustomerNotificationSuccess("");

    try {
      const { data, error } = await supabase.functions.invoke(
        "send-customer-push",
        {
          body: {
            customer_ids: recipients.map((customer) => customer.id),
            title,
            message,
            notification_type: customerNotificationType
          }
        }
      );

      if (error) {
        setCustomerNotificationError(error.message);
      } else if (data?.success) {
        setCustomerNotificationSuccess(
          `Notification saved for ${data.customers_notified} customer(s). Push accepted: ${data.sent || 0} of ${data.attempted || 0}.`
        );
        setCustomerNotificationTitle("");
        setCustomerNotificationMessage("");
      } else {
        setCustomerNotificationError(
          data?.error || "Notification could not be sent."
        );
      }
    } catch (error) {
      setCustomerNotificationError(
        error instanceof Error ? error.message : "Notification failed."
      );
    } finally {
      setCustomerNotificationSending(false);
    }
  }
  async function checkCaptainPushReceipts() {
    setReceiptChecking(true);
    setReceiptError("");
    setReceiptResult(null);

    try {
      const { data, error: invokeError } = await supabase.functions.invoke(
        "check-captain-push-receipts",
        { body: {} }
      );

      if (invokeError) {
        setReceiptError(invokeError.message);
      } else if (!data?.success) {
        setReceiptError(data?.error || "Receipt check was unsuccessful.");
      } else {
        setReceiptResult(data);
      }
    } catch (error) {
      setReceiptError(error instanceof Error ? error.message : "Receipt check failed.");
    } finally {
      setReceiptChecking(false);
    }
  }
    // Load ZYVORA Emergency SOS Alerts
    async function loadEmergencyAlerts() {
    setEmergencyAlertsLoading(true);
    setEmergencyAlertsError("");

    try {
      const { data: alerts, error } = await supabase
        .from("zyvora_emergency_alerts")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);

      if (error) throw error;

      const rideIds = [
        ...new Set((alerts || []).map((alert) => alert.ride_id).filter(Boolean))
      ];

      let rideMap = new Map();

      if (rideIds.length > 0) {
        const { data: rideData, error: rideError } = await supabase
          .from("rides")
          .select("id, captain_id")
          .in("id", rideIds);

        if (rideError) throw rideError;

        rideMap = new Map(
          (rideData || []).map((ride) => [ride.id, ride])
        );
      }

      const userIds = [
        ...new Set([
          ...(alerts || []).map((alert) => alert.customer_id),
          ...Array.from(rideMap.values()).map((ride) => ride.captain_id)
        ].filter(Boolean))
      ];

      let profileMap = new Map();

      if (userIds.length > 0) {
        const { data: profiles, error: profileError } = await supabase
          .from("profiles")
          .select("id, full_name, phone, role")
          .in("id", userIds);

        if (profileError) throw profileError;

        profileMap = new Map(
          (profiles || []).map((profile) => [profile.id, profile])
        );
      }

      const enrichedAlerts = (alerts || []).map((alert) => {
        const ride = rideMap.get(alert.ride_id);
        const customer = profileMap.get(alert.customer_id);
        const captain = profileMap.get(ride?.captain_id);

        return {
          ...alert,
          customer_name: customer?.full_name || "Not available",
          customer_phone: customer?.phone || "Not provided",
          captain_name: captain?.full_name || "Not assigned",
          captain_phone: captain?.phone || "Not available"
        };
      });

      setEmergencyAlerts(enrichedAlerts);
    } catch (error) {
      setEmergencyAlertsError(
        error.message || "Emergency alerts load nahi ho paye."
      );
    } finally {
      setEmergencyAlertsLoading(false);
    }
  }
  
  // Update ZYVORA Emergency SOS Alert Status
  async function updateEmergencyAlertStatus(alertId, nextStatus) {
    setEmergencyAlertsError("");

    try {
      const { error } = await supabase
        .from("zyvora_emergency_alerts")
        .update({
          status: nextStatus,
          updated_at: new Date().toISOString()
        })
        .eq("id", alertId);

      if (error) throw error;

      await loadEmergencyAlerts();
    } catch (error) {
      setEmergencyAlertsError(
        error.message || "Emergency alert status update nahi ho paya."
      );
    }
  }
  // Export ZYVORA Emergency SOS Alerts
    // Export Filtered ZYVORA Emergency SOS Alerts
  function exportEmergencyAlerts() {
    const searchValue = emergencyAlertSearch.trim().toLowerCase();

    const filteredAlerts = emergencyAlerts.filter((alert) => {
      const matchesStatus =
        emergencyAlertFilter === "all" ||
        alert.status === emergencyAlertFilter;

      const searchText = [
        alert.customer_name,
        alert.customer_phone,
        alert.ride_id,
        alert.message
      ].join(" ").toLowerCase();

      return matchesStatus &&
        (!searchValue || searchText.includes(searchValue));
    });

    if (!filteredAlerts.length) {
      window.alert("No matching emergency alerts to export.");
      return;
    }

    const headers = [
      "Alert ID",
      "Customer Name",
      "Customer Phone",
      "Captain Name",
      "Captain Phone",
      "Ride ID",
      "Message",
      "Status",
      "Received At",
      "Acknowledged At",
      "Cancelled At",
      "Resolved At",
      "Latitude",
      "Longitude"
    ];

    const rows = filteredAlerts.map((alert) => [
      alert.id,
      alert.customer_name,
      alert.customer_phone,
      alert.captain_name,
      alert.captain_phone,
      alert.ride_id,
      alert.message,
      alert.status,
      alert.created_at,
      alert.acknowledged_at,
      alert.cancelled_at,
      alert.resolved_at,
      alert.latitude,
      alert.longitude
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row.map((value) =>
          `"${String(value ?? "").replace(/"/g, '""')}"`
        ).join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "zyvora-emergency-sos-report.csv";
    link.click();
    URL.revokeObjectURL(url);
  }
    
  // Automatic Emergency SOS Alert Refresh
  useEffect(() => {
    if (!session || active !== "notifications") return;

    loadEmergencyAlerts();

    const interval = setInterval(() => {
      loadEmergencyAlerts();
    }, 15000);

    return () => clearInterval(interval);
  }, [session, active]);

    // Support Management - Auto Refresh Tickets
  useEffect(() => {
    if (!session || active !== "support") return;

    let cancelled = false;

    async function loadSupportTickets(showLoading = false) {
      if (showLoading) setSupportLoading(true);

      const { data: ticketData, error: ticketError } = await supabase
        .from("support_tickets")
        .select("id, user_id, ride_id, subject, message, status, created_at")
        .order("created_at", { ascending: false })
        .limit(500);

      if (cancelled) return;

      if (ticketError) {
        setSupportError(ticketError.message);
        if (showLoading) setSupportLoading(false);
        return;
      }

      const userIds = [
        ...new Set(
          (ticketData || [])
            .map((ticket) => ticket.user_id)
            .filter(Boolean)
        )
      ];

      let profileMap = new Map();

      if (userIds.length > 0) {
        const { data, error } = await supabase
          .from("profiles")
          .select("id, full_name, phone, email, role")
          .in("id", userIds);

        if (cancelled) return;

        if (error) {
          setSupportError(error.message);
          if (showLoading) setSupportLoading(false);
          return;
        }

        profileMap = new Map(
          (data || []).map((profile) => [profile.id, profile])
        );
      }

      const enrichedTickets = (ticketData || []).map((ticket) => ({
        ...ticket,
        user: profileMap.get(ticket.user_id) || null
      }));

      if (!cancelled) {
        setSupportTickets(enrichedTickets);
        setSupportError("");
        if (showLoading) setSupportLoading(false);
      }
    }

    loadSupportTickets(true);

    const interval = setInterval(() => {
      loadSupportTickets(false);
    }, 10000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [session, active]);
    // Support Management - Auto Refresh Conversation
  useEffect(() => {
    if (!session || !selectedTicket?.id) {
      setSupportReplies([]);
      setReplyMessage("");
      setReplyError("");
      return;
    }

    let cancelled = false;

    async function loadSupportReplies(showLoading = false) {
      if (showLoading) setRepliesLoading(true);

      const [oldRepliesResult, messagesResult] = await Promise.all([
        supabase
          .from("support_replies")
          .select("id, ticket_id, admin_id, message, created_at")
          .eq("ticket_id", selectedTicket.id)
          .order("created_at", { ascending: true }),

        supabase
          .from("support_messages")
          .select("id, ticket_id, sender_id, sender_role, message, created_at")
          .eq("ticket_id", selectedTicket.id)
          .order("created_at", { ascending: true })
      ]);

      if (cancelled) return;

      if (oldRepliesResult.error || messagesResult.error) {
        setReplyError(
          oldRepliesResult.error?.message ||
          messagesResult.error?.message
        );
      } else {
        const oldReplies = (oldRepliesResult.data || []).map((reply) => ({
          ...reply,
          sender_role: "admin"
        }));

        const conversation = [
          ...oldReplies,
          ...(messagesResult.data || [])
        ].sort(
          (a, b) =>
            new Date(a.created_at).getTime() -
            new Date(b.created_at).getTime()
        );

        setSupportReplies(conversation);
        setReplyError("");
      }

      if (showLoading) setRepliesLoading(false);
    }

    loadSupportReplies(true);

    const interval = setInterval(() => {
      loadSupportReplies(false);
    }, 5000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [session, selectedTicket?.id]);

      // Support Management - Send Reply
  async function sendSupportReply() {
    const message = replyMessage.trim();

    if (!selectedTicket?.id || !message || !session?.user?.id) {
      setReplyError("Please enter a reply message.");
      return;
    }

    setSendingReply(true);
    setReplyError("");

    try {
      const { data, error } = await supabase
        .from("support_messages")
        .insert({
          ticket_id: selectedTicket.id,
          sender_id: session.user.id,
          sender_role: "admin",
          message
        })
        .select("id, ticket_id, sender_id, sender_role, message, created_at")
        .single();

      if (error) throw error;

      setSupportReplies((previous) => [...previous, data]);
      setReplyMessage("");

      try {
        const { error: notificationError } =
          await supabase.functions.invoke("send-customer-push", {
            body: {
              customer_ids: [selectedTicket.user_id],
              title: "New ZYVORA Support Reply",
              message: `Admin replied to your ticket: ${selectedTicket.subject}`,
              notification_type: "support_reply"
            }
          });

        if (notificationError) {
          setReplyError(
            "Reply sent, but notification failed: " +
            notificationError.message
          );
        }
      } catch (notificationError) {
        setReplyError("Reply sent, but customer notification failed.");
      }

    } catch (error) {
      setReplyError(error.message || "Reply send nahi hua.");
    } finally {
      setSendingReply(false);
    }
  }
    
    // Support Management - Update Ticket Status
  async function updateSupportTicket(ticketId, newStatus) {
    const allowedStatuses = ["open", "in_progress", "closed"];

    if (!allowedStatuses.includes(newStatus)) return;

    const ticket = supportTickets.find(
      (item) => item.id === ticketId
    );

    if (!ticket) {
      setSupportError("Support ticket not found.");
      return;
    }

    if (ticket.status === newStatus) return;

    if (!window.confirm(
      `Is support ticket ka status ${newStatus.toUpperCase()} karna hai?`
    )) return;

    setUpdatingTicket(ticketId);
    setSupportError("");

    const { error } = await supabase
      .from("support_tickets")
      .update({ status: newStatus })
      .eq("id", ticketId);

    if (error) {
      setSupportError(error.message);
      setUpdatingTicket(null);
      return;
    }

    setSupportTickets((previous) =>
      previous.map((item) =>
        item.id === ticketId
          ? { ...item, status: newStatus }
          : item
      )
    );

    setSelectedTicket((previous) =>
      previous?.id === ticketId
        ? { ...previous, status: newStatus }
        : previous
    );

    try {
      const { error: notificationError } =
        await supabase.functions.invoke("send-customer-push", {
          body: {
            customer_ids: [ticket.user_id],
            title: "ZYVORA Support Update",
            message: `Your support ticket "${ticket.subject}" status is now ${newStatus.replace("_", " ")}.`,
            notification_type: "support"
          }
        });

      if (notificationError) {
        setSupportError(
          "Status updated, but customer notification failed: " +
          notificationError.message
        );
      }
    } catch (notificationError) {
      setSupportError(
        "Status updated, but customer notification failed."
      );
    }

    setUpdatingTicket(null);
  }
  // Document review
  async function reviewDocument(documentId, newStatus) {
    const note = documentNotes[documentId] || "";

    if (!window.confirm(
      `Is document ko ${newStatus.toUpperCase()} karna hai?`
    )) return;

    setUpdatingDocument(documentId);
    setDocumentsError("");

    const { data, error: reviewError } = await supabase.rpc(
      "admin_review_captain_document",
      {
        p_document_id: documentId,
        p_review_status: newStatus,
        p_admin_note: note.trim() || null
      }
    );

    if (reviewError || data !== true) {
      setDocumentsError(
        reviewError?.message || "Document review update nahi hua."
      );
      setUpdatingDocument(null);
      return;
    }

    setCaptainDocuments((previous) =>
      previous.map((doc) =>
        doc.id === documentId
          ? {
              ...doc,
              review_status: newStatus,
              admin_note: note.trim() || null,
              reviewed_at: new Date().toISOString()
            }
          : doc
      )
    );

    setUpdatingDocument(null);
  }

  // Captain approval
  async function updateCaptainStatus(captainId, newStatus) {
    if (!window.confirm(
      `Is Captain ko ${newStatus.toUpperCase()} karna hai?`
    )) return;

    setUpdatingCaptain(captainId);
    setCaptainsError("");

    const { data, error: updateError } = await supabase.rpc(
      "admin_set_captain_status",
      {
        p_captain_id: captainId,
        p_status: newStatus
      }
    );

    if (updateError || data !== true) {
      setCaptainsError(
        updateError?.message || "Captain status update nahi ho paya."
      );
      setUpdatingCaptain(null);
      return;
    }

    setCaptains((previous) =>
      previous.map((item) =>
        item.id === captainId
          ? {
              ...item,
              captain: {
                ...item.captain,
                verification_status: newStatus,
                is_online: false
              }
            }
          : item
      )
    );

    if (selectedCaptain?.id === captainId) {
      setSelectedCaptain((previous) => ({
        ...previous,
        captain: {
          ...previous.captain,
          verification_status: newStatus,
          is_online: false
        }
      }));
    }

    setUpdatingCaptain(null);
  }
    // Save Commission Settings
  async function saveCommissionSettings() {
    setCommissionSaving(true);
    setCommissionError("");

    for (const item of commissionSettings) {
      const percentage = Number(item.commission_percent);

      if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) {
        setCommissionError("Commission 0 se 100 ke beech hona chahiye.");
        setCommissionSaving(false);
        return;
      }

      const { error } = await supabase
        .from("ride_commission_settings")
        .update({
          commission_percent: percentage,
          updated_at: new Date().toISOString()
        })
        .eq("ride_type", item.ride_type);

      if (error) {
        setCommissionError(error.message);
        setCommissionSaving(false);
        return;
      }
    }

    setCommissionSaving(false);
    window.alert("Commission settings successfully saved!");
  }
  // Save Fare Settings
  async function saveFareSettings() {
    setFaresSaving(true);
    setFaresError("");

    for (const fare of fareSettings) {
      const { error } = await supabase
        .from("ride_fare_settings")
        .update({
          base_fare: Number(fare.base_fare),
          per_km_fare: Number(fare.per_km_fare),
          minimum_fare: Number(fare.minimum_fare),
          updated_at: new Date().toISOString()
        })
        .eq("ride_type", fare.ride_type);

      if (error) {
        setFaresError(error.message);
        setFaresSaving(false);
        return;
      }
    }

    setFaresSaving(false);
    window.alert("Fare settings successfully saved!");
  }
    // Save Platform Settings
  async function savePlatformSettings() {
    setPlatformSettingsSaving(true);
    setPlatformSettingsError("");
    setPlatformSettingsSuccess("");

    const cleanSettings = {
      app_name: platformSettings.app_name.trim() || "ZYVORA",
      support_phone: platformSettings.support_phone.trim(),
      support_email: platformSettings.support_email.trim(),
      maintenance_mode: Boolean(platformSettings.maintenance_mode),
      maintenance_message: platformSettings.maintenance_message.trim()
    };

    if (
      cleanSettings.support_email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanSettings.support_email)
    ) {
      setPlatformSettingsError("Valid support email address enter karein.");
      setPlatformSettingsSaving(false);
      return;
    }

    const { error } = await supabase
      .from("zyvora_platform_settings")
      .update({
        ...cleanSettings,
        updated_at: new Date().toISOString()
      })
      .eq("id", 1);

    if (error) {
      setPlatformSettingsError(error.message);
    } else {
      setPlatformSettings(cleanSettings);
      setPlatformSettingsSuccess("Platform settings successfully saved.");
    }

    setPlatformSettingsSaving(false);
  }
  async function handleLogin(event) {
    event.preventDefault();
    setError("");

    if (!isConfigured) {
      setError("Supabase configuration complete nahi hai.");
      return;
    }

    if (!email.trim() || !password) {
      setError("Email aur password dono bhariye.");
      return;
    }

    setLoading(true);

    const { data, error: loginError } =
      await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      });

    if (loginError) {
      setError(loginError.message);
      setLoading(false);
      return;
    }

    const allowed = await verifyAdmin(data.session);

    if (!allowed) setPassword("");

    setLoading(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setSession(null);
    setPassword("");
    setActive("overview");
    setRecentRides([]);
    setCustomers([]);
    setCaptains([]);
    setRides([]);
    setSelectedCustomer(null);
    setSelectedCaptain(null);
    setSelectedRide(null);
    setCaptainDocuments([]);
    setDashboardStats(initialStats);
  }
  async function reviewCaptainWithdrawal(withdrawalId, decision) {
    if (updatingWithdrawal) return;

    const transferReference =
      (withdrawalTransferRefs[withdrawalId] || "").trim();

    const adminNote =
      (withdrawalAdminNotes[withdrawalId] || "").trim();

    if (decision === "paid" && !transferReference) {
      window.alert("Enter the UPI transfer reference / UTR first.");
      return;
    }

    const confirmation = window.confirm(
      decision === "paid"
        ? "Confirm that the UPI payment has already been transferred?"
        : "Are you sure you want to reject this withdrawal request?"
    );

    if (!confirmation) return;

    try {
      setUpdatingWithdrawal(withdrawalId);

      const { error } = await supabase.rpc(
        "admin_review_captain_withdrawal",
        {
          p_withdrawal_id: withdrawalId,
          p_decision: decision,
          p_transfer_reference:
            decision === "paid" ? transferReference : null,
          p_admin_note: adminNote || null
        }
      );

      if (error) throw error;

      window.alert(
        decision === "paid"
          ? "Withdrawal marked as paid successfully."
          : "Withdrawal rejected successfully."
      );

      setWithdrawalRefresh((value) => value + 1);
    } catch (error) {
      window.alert("Withdrawal update failed: " + error.message);
    } finally {
      setUpdatingWithdrawal(null);
    }
  }
    // Promo Code Management Functions
  async function loadPromoCodes() {
    setPromosLoading(true);
    setPromosError("");

    try {
      const { data, error } = await supabase
        .from("zyvora_promo_codes")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      setPromoCodes(data || []);
    } catch (error) {
      setPromosError(error.message);
    } finally {
      setPromosLoading(false);
    }
  }

  function resetPromoForm() {
    setEditingPromoId(null);
    setPromoForm({
      code: "",
      description: "",
      discount_type: "percentage",
      discount_value: "",
      max_discount: "",
      minimum_fare: "0",
      max_uses: "",
      per_user_limit: "1",
      eligible_ride_type: "all",
      starts_at: "",
      expires_at: "",
      is_active: true
    });
  }

  function editPromoCode(promo) {
    setEditingPromoId(promo.id);
    setPromoForm({
      code: promo.code || "",
      description: promo.description || "",
      discount_type: promo.discount_type || "percentage",
      discount_value: String(promo.discount_value ?? ""),
      max_discount: String(promo.max_discount ?? ""),
      minimum_fare: String(promo.minimum_fare ?? "0"),
      max_uses: String(promo.max_uses ?? ""),
      per_user_limit: String(promo.per_user_limit ?? "1"),
      eligible_ride_type: promo.eligible_ride_type || "all",
      starts_at: promo.starts_at
        ? new Date(promo.starts_at).toISOString().slice(0, 16)
        : "",
      expires_at: promo.expires_at
        ? new Date(promo.expires_at).toISOString().slice(0, 16)
        : "",
      is_active: Boolean(promo.is_active)
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function savePromoCode(event) {
    event.preventDefault();

    if (promoSaving) return;

    const code = promoForm.code.trim().toUpperCase();
    const discountValue = Number(promoForm.discount_value);

    if (!code || !Number.isFinite(discountValue) || discountValue <= 0) {
      window.alert("Valid promo code aur discount value enter karein.");
      return;
    }

    if (
      promoForm.discount_type === "percentage" &&
      discountValue > 100
    ) {
      window.alert("Percentage discount 100 se zyada nahi ho sakta.");
      return;
    }

    const payload = {
      code,
      description: promoForm.description.trim() || null,
      discount_type: promoForm.discount_type,
      discount_value: discountValue,
      max_discount: promoForm.max_discount === ""
        ? null : Number(promoForm.max_discount),
      minimum_fare: Number(promoForm.minimum_fare || 0),
      max_uses: promoForm.max_uses === ""
        ? null : Number(promoForm.max_uses),
      per_user_limit: Number(promoForm.per_user_limit || 1),
      eligible_ride_type: promoForm.eligible_ride_type,
      starts_at: promoForm.starts_at
        ? new Date(promoForm.starts_at).toISOString() : null,
      expires_at: promoForm.expires_at
        ? new Date(promoForm.expires_at).toISOString() : null,
      is_active: promoForm.is_active,
      updated_at: new Date().toISOString()
    };

    if (
      payload.max_discount !== null &&
      (!Number.isFinite(payload.max_discount) || payload.max_discount < 0)
    ) {
      window.alert("Maximum discount valid amount hona chahiye.");
      return;
    }

    if (
      !Number.isFinite(payload.minimum_fare) ||
      payload.minimum_fare < 0 ||
      !Number.isInteger(payload.per_user_limit) ||
      payload.per_user_limit < 1 ||
      (payload.max_uses !== null &&
        (!Number.isInteger(payload.max_uses) || payload.max_uses < 1))
    ) {
      window.alert("Fare aur usage limits sahi enter karein.");
      return;
    }

    if (
      payload.starts_at &&
      payload.expires_at &&
      new Date(payload.expires_at) <= new Date(payload.starts_at)
    ) {
      window.alert("Expiry date start date ke baad honi chahiye.");
      return;
    }

    try {
      setPromoSaving(true);

      const query = supabase.from("zyvora_promo_codes");

      const result = editingPromoId
        ? await query.update(payload).eq("id", editingPromoId)
        : await query.insert({
            ...payload,
            used_count: 0
          });

      if (result.error) throw result.error;

      window.alert(
        editingPromoId
          ? "Promo code updated successfully."
          : "Promo code created successfully."
      );

      resetPromoForm();
      await loadPromoCodes();
    } catch (error) {
      window.alert("Promo save failed: " + error.message);
    } finally {
      setPromoSaving(false);
    }
  }

  async function togglePromoStatus(promo) {
    const { error } = await supabase
      .from("zyvora_promo_codes")
      .update({
        is_active: !promo.is_active,
        updated_at: new Date().toISOString()
      })
      .eq("id", promo.id);

    if (error) {
      window.alert("Promo status update failed: " + error.message);
      return;
    }

    await loadPromoCodes();
  }

  async function deletePromoCode(promo) {
    if (!window.confirm(
      `Delete promo code ${promo.code}?`
    )) return;

    const { error } = await supabase
      .from("zyvora_promo_codes")
      .delete()
      .eq("id", promo.id);

    if (error) {
      window.alert("Promo delete failed: " + error.message);
      return;
    }

    if (editingPromoId === promo.id) resetPromoForm();

    await loadPromoCodes();
  }
    // Captain Incentive Management Functions
  async function loadIncentiveRules() {
    setIncentivesLoading(true);
    setIncentivesError("");

    try {
      const { data, error } = await supabase
        .from("zyvora_captain_incentive_rules")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      setIncentiveRules(data || []);
    } catch (error) {
      setIncentivesError(error.message);
    } finally {
      setIncentivesLoading(false);
    }
  }

  function resetIncentiveForm() {
    setEditingIncentiveId(null);
    setIncentiveForm({
      title: "",
      description: "",
      target_completed_rides: "10",
      bonus_amount: "200",
      starts_at: "",
      ends_at: "",
      active: true
    });
  }

  function editIncentiveRule(rule) {
    setEditingIncentiveId(rule.id);
    setIncentiveForm({
      title: rule.title || "",
      description: rule.description || "",
      target_completed_rides: String(rule.target_completed_rides),
      bonus_amount: String(rule.bonus_amount),
      starts_at: rule.starts_at
        ? new Date(rule.starts_at).toISOString().slice(0, 16)
        : "",
      ends_at: rule.ends_at
        ? new Date(rule.ends_at).toISOString().slice(0, 16)
        : "",
      active: Boolean(rule.active)
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveIncentiveRule(event) {
    event.preventDefault();

    if (incentiveSaving) return;

    const target = Number(incentiveForm.target_completed_rides);
    const bonus = Number(incentiveForm.bonus_amount);

    if (
      !incentiveForm.title.trim() ||
      !Number.isInteger(target) ||
      target <= 0 ||
      !Number.isFinite(bonus) ||
      bonus <= 0 ||
      !incentiveForm.starts_at ||
      !incentiveForm.ends_at
    ) {
      window.alert("Please enter valid incentive details.");
      return;
    }

    const startsAt = new Date(incentiveForm.starts_at);
    const endsAt = new Date(incentiveForm.ends_at);

    if (
      Number.isNaN(startsAt.getTime()) ||
      Number.isNaN(endsAt.getTime()) ||
      endsAt <= startsAt
    ) {
      window.alert("End date must be after start date.");
      return;
    }

    const payload = {
      title: incentiveForm.title.trim(),
      description: incentiveForm.description.trim() || null,
      target_completed_rides: target,
      bonus_amount: bonus,
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
      active: incentiveForm.active,
      updated_at: new Date().toISOString()
    };

    try {
      setIncentiveSaving(true);

      const result = editingIncentiveId
        ? await supabase
            .from("zyvora_captain_incentive_rules")
            .update(payload)
            .eq("id", editingIncentiveId)
        : await supabase
            .from("zyvora_captain_incentive_rules")
            .insert(payload);

      if (result.error) throw result.error;

      window.alert(
        editingIncentiveId
          ? "Incentive rule updated successfully."
          : "Incentive rule created successfully."
      );

      resetIncentiveForm();
      await loadIncentiveRules();
    } catch (error) {
      window.alert("Incentive save failed: " + error.message);
    } finally {
      setIncentiveSaving(false);
    }
  }

  async function toggleIncentiveStatus(rule) {
    const { error } = await supabase
      .from("zyvora_captain_incentive_rules")
      .update({
        active: !rule.active,
        updated_at: new Date().toISOString()
      })
      .eq("id", rule.id);

    if (error) {
      window.alert("Incentive status update failed: " + error.message);
      return;
    }

    await loadIncentiveRules();
  }
      async function loadCaptainAttendance() {
    setAttendanceLoading(true);
    setAttendanceError("");

    try {
      const { data, error } = await supabase
        .from("zyvora_captain_attendance")
        .select("*")
        .order("attendance_date", { ascending: false })
        .order("check_in_at", { ascending: false })
        .limit(500);

      if (error) throw error;

      const attendanceRows = data || [];
      const captainIds = [
        ...new Set(
          attendanceRows
            .map((item) => item.captain_id)
            .filter(Boolean)
        )
      ];

      let profilesById = {};

      if (captainIds.length > 0) {
        const { data: profiles, error: profileError } = await supabase
          .from("profiles")
          .select("id, full_name, phone")
          .in("id", captainIds);

        if (profileError) throw profileError;

        profilesById = Object.fromEntries(
          (profiles || []).map((profile) => [
            profile.id,
            profile
          ])
        );
      }

      setCaptainAttendance(
        attendanceRows.map((item) => ({
          ...item,
          captain_name:
            profilesById[item.captain_id]?.full_name || "Name unavailable",
          captain_phone:
            profilesById[item.captain_id]?.phone || "Phone unavailable"
        }))
      );
    } catch (error) {
      setAttendanceError(error.message);
      setCaptainAttendance([]);
    } finally {
      setAttendanceLoading(false);
    }
  }
        // Fraud Alert Management
  
  async function loadFraudAlerts() {
    setFraudAlertsLoading(true);
    setFraudAlertsError("");

    try {
            const { data: summaryRows, error: summaryError } = await supabase
        .from("zyvora_fraud_alerts")
        .select("severity, status");

      if (summaryError) throw summaryError;

      const allAlerts = summaryRows || [];

      setFraudAlertSummary({
        total: allAlerts.length,
        critical: allAlerts.filter((a) => a.severity === "critical").length,
        high: allAlerts.filter((a) => a.severity === "high").length,
        open: allAlerts.filter((a) => a.status === "open").length,
        resolved: allAlerts.filter((a) => a.status === "resolved").length
      });
      let query = supabase
        .from("zyvora_fraud_alerts")
        .select("*")
        .order("created_at", { ascending: false });

      if (fraudAlertFilter !== "all") {
        query = query.eq("status", fraudAlertFilter);
      }

      const { data, error } = await query;
      if (error) throw error;

      const alerts = data || [];
            // Fetch all critical alerts, independent of selected status filter
      const { data: criticalAlertRows, error: criticalAlertError } =
        await supabase
          .from("zyvora_fraud_alerts")
          .select("id, severity, alert_type, description")
          .eq("severity", "critical")
          .order("created_at", { ascending: false });

      if (criticalAlertError) throw criticalAlertError;

      const criticalAlerts = criticalAlertRows || [];

      if (fraudAlertsInitialLoad.current) {
        criticalAlerts.forEach((alert) => {
          notifiedCriticalAlertIds.current.add(alert.id);
        });

        fraudAlertsInitialLoad.current = false;
      } else if (
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        criticalAlerts.forEach((alert) => {
          if (notifiedCriticalAlertIds.current.has(alert.id)) return;

          notifiedCriticalAlertIds.current.add(alert.id);

          new Notification("ZYVORA Critical Fraud Alert", {
            body:
              alert.alert_type +
              ": " +
              (alert.description ||
                "New critical alert requires Admin attention.")
          });
        });
      }

      

      const rideIds = [
        ...new Set(
          alerts
            .map((alert) =>
              alert.ride_id ||
              (alert.subject_type === "ride" ? alert.subject_id : null)
            )
            .filter(Boolean)
        )
      ];

      let ridesById = {};

      if (rideIds.length > 0) {
        const { data: rides, error: ridesError } = await supabase
          .from("rides")
          .select(
            "id, customer_id, captain_id, ride_type, pickup_address, drop_address, status, requested_at"
          )
          .in("id", rideIds);

        if (ridesError) throw ridesError;

        ridesById = Object.fromEntries(
          (rides || []).map((ride) => [ride.id, ride])
        );
      }

      const relatedUserIds = [
        ...new Set([
          ...alerts.map((alert) => alert.subject_id),
          ...(Object.values(ridesById).flatMap((ride) => [
            ride.customer_id,
            ride.captain_id
          ]))
        ].filter(Boolean))
      ];

      let profilesById = {};

      if (relatedUserIds.length > 0) {
        const { data: profiles, error: profileError } = await supabase
          .from("profiles")
          .select("id, full_name, phone, email")
          .in("id", relatedUserIds);

        if (profileError) throw profileError;

        profilesById = Object.fromEntries(
          (profiles || []).map((profile) => [profile.id, profile])
        );
      }

      const captainIds = [
        ...new Set([
          ...alerts
            .filter((alert) => alert.subject_type === "captain")
            .map((alert) => alert.subject_id),
          ...Object.values(ridesById)
            .map((ride) => ride.captain_id)
        ].filter(Boolean))
      ];

      let captainDetailsById = {};

      if (captainIds.length > 0) {
        const { data: captainDetails, error: captainError } = await supabase
          .from("captain_profiles")
          .select(
            "id, verification_status, is_online, vehicle_type, vehicle_number, license_number"
          )
          .in("id", captainIds);

        if (captainError) throw captainError;

        captainDetailsById = Object.fromEntries(
          (captainDetails || []).map((captain) => [
            captain.id,
            captain
          ])
        );
      }

      setFraudAlerts(
        alerts.map((alert) => {
          const relatedRideId =
            alert.ride_id ||
            (alert.subject_type === "ride" ? alert.subject_id : null);

          const ride = ridesById[relatedRideId] || null;
          const captainId =
            alert.subject_type === "captain"
              ? alert.subject_id
              : ride?.captain_id;

          const subjectProfile = profilesById[alert.subject_id];

          return {
            ...alert,
            subject_name:
              subjectProfile?.full_name || "Name unavailable",
            subject_phone:
              subjectProfile?.phone || "Phone unavailable",
            ride_details: ride,
            ride_customer:
              ride?.customer_id
                ? profilesById[ride.customer_id] || null
                : null,
            related_captain:
              captainId
                ? profilesById[captainId] || null
                : null,
            captain_details:
              captainId
                ? captainDetailsById[captainId] || null
                : null
          };
        })
      );
    } catch (error) {
      setFraudAlertsError(error.message);
      setFraudAlerts([]);
    } finally {
      setFraudAlertsLoading(false);
    }
  }        
    async function updateFraudAlertStatus(alertId, nextStatus) {
    setUpdatingFraudAlert(alertId);

    try {
      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser();

      if (userError) throw userError;

      const { error } = await supabase
        .from("zyvora_fraud_alerts")
        .update({
          status: nextStatus,
          reviewed_by: user?.id || null,
          reviewed_at: new Date().toISOString()
        })
        .eq("id", alertId);

      if (error) throw error;

      await loadFraudAlerts();
    } catch (error) {
      window.alert("Fraud alert update failed: " + error.message);
    } finally {
      setUpdatingFraudAlert(null);
    }
  }
    function exportFraudAlertsCSV() {
    const search = fraudAlertSearch.trim().toLowerCase();

    const filteredAlerts = fraudAlerts.filter((alert) => {
      const matchesSeverity =
        fraudSeverityFilter === "all" ||
        alert.severity === fraudSeverityFilter;

      const matchesSearch =
        !search ||
        [
          alert.id,
          alert.alert_type,
          alert.subject_id,
          alert.subject_name,
          alert.subject_phone,
          alert.ride_id,
          alert.description
        ]
          .filter(Boolean)
          .some((value) =>
            String(value).toLowerCase().includes(search)
          );

      const alertDate = alert.created_at
        ? new Date(alert.created_at).toISOString().slice(0, 10)
        : "";

      return (
        matchesSeverity &&
        matchesSearch &&
        (!fraudDateFrom || alertDate >= fraudDateFrom) &&
        (!fraudDateTo || alertDate <= fraudDateTo)
      );
    });

    if (filteredAlerts.length === 0) {
      window.alert("No fraud alerts available to export.");
      return;
    }

    const headers = [
      "Alert ID",
      "Alert Type",
      "Severity",
      "Status",
      "Subject Type",
      "Subject ID",
      "Name",
      "Mobile",
      "Ride ID",
      "Description",
      "Created At"
    ];

    const escapeCSV = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const rows = filteredAlerts.map((alert) => [
      alert.id,
      alert.alert_type,
      alert.severity,
      alert.status,
      alert.subject_type,
      alert.subject_id,
      alert.subject_name,
      alert.subject_phone,
      alert.ride_id,
      alert.description,
      alert.created_at
    ]);

    const csv = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(","))
    ].join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "zyvora-fraud-alerts.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
  // Service Area Management Functions
  async function loadServiceAreas() {
    setServiceAreasLoading(true);
    setServiceAreasError("");

    try {
      const { data, error } = await supabase
        .from("zyvora_service_areas")
        .select("*")
        .order("city", { ascending: true })
        .order("name", { ascending: true });

      if (error) throw error;

      setServiceAreas(data || []);
    } catch (error) {
      setServiceAreasError(error.message);
    } finally {
      setServiceAreasLoading(false);
    }
  }

  function resetServiceAreaForm() {
    setEditingServiceAreaId(null);
    setServiceAreaForm({
      name: "",
      city: "",
      state: "Gujarat",
      min_latitude: "",
      max_latitude: "",
      min_longitude: "",
      max_longitude: "",
      active: true
    });
  }

  function editServiceArea(area) {
    setEditingServiceAreaId(area.id);
    setServiceAreaForm({
      name: area.name || "",
      city: area.city || "",
      state: area.state || "Gujarat",
      min_latitude: String(area.min_latitude),
      max_latitude: String(area.max_latitude),
      min_longitude: String(area.min_longitude),
      max_longitude: String(area.max_longitude),
      active: Boolean(area.active)
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveServiceArea(event) {
    event.preventDefault();

    if (serviceAreaSaving) return;

    const minLat = Number(serviceAreaForm.min_latitude);
    const maxLat = Number(serviceAreaForm.max_latitude);
    const minLng = Number(serviceAreaForm.min_longitude);
    const maxLng = Number(serviceAreaForm.max_longitude);

    if (
      !serviceAreaForm.name.trim() ||
      !serviceAreaForm.city.trim() ||
      !serviceAreaForm.state.trim() ||
      !Number.isFinite(minLat) ||
      !Number.isFinite(maxLat) ||
      !Number.isFinite(minLng) ||
      !Number.isFinite(maxLng) ||
      minLat < -90 ||
      maxLat > 90 ||
      minLng < -180 ||
      maxLng > 180 ||
      minLat >= maxLat ||
      minLng >= maxLng
    ) {
      window.alert("Please enter valid service area details and coordinates.");
      return;
    }

    const payload = {
      name: serviceAreaForm.name.trim(),
      city: serviceAreaForm.city.trim(),
      state: serviceAreaForm.state.trim(),
      country: "India",
      min_latitude: minLat,
      max_latitude: maxLat,
      min_longitude: minLng,
      max_longitude: maxLng,
      active: serviceAreaForm.active,
      updated_at: new Date().toISOString()
    };

    try {
      setServiceAreaSaving(true);

      const result = editingServiceAreaId
        ? await supabase
            .from("zyvora_service_areas")
            .update(payload)
            .eq("id", editingServiceAreaId)
        : await supabase
            .from("zyvora_service_areas")
            .insert(payload);

      if (result.error) throw result.error;

      window.alert(
        editingServiceAreaId
          ? "Service area updated successfully."
          : "Service area created successfully."
      );

      resetServiceAreaForm();
      await loadServiceAreas();
    } catch (error) {
      window.alert("Service area save failed: " + error.message);
    } finally {
      setServiceAreaSaving(false);
    }
  }

  async function toggleServiceAreaStatus(area) {
    const { error } = await supabase
      .from("zyvora_service_areas")
      .update({
        active: !area.active,
        updated_at: new Date().toISOString()
      })
      .eq("id", area.id);

    if (error) {
      window.alert("Service area status update failed: " + error.message);
      return;
    }

    await loadServiceAreas();
  }

    async function loadFinancialReport() {
    try {
      setFinancialReportLoading(true);
      setFinancialReportError("");

      const fromValue = reportFrom
        ? new Date(`${reportFrom}T00:00:00`).toISOString()
        : null;

      const toValue = reportTo
        ? new Date(`${reportTo}T23:59:59.999`).toISOString()
        : null;

      const { data, error } = await supabase.rpc(
        "admin_get_financial_summary",
        {
          p_from: fromValue,
          p_to: toValue
        }
      );

      if (error) throw error;

      setFinancialReport(data?.[0] || null);
    } catch (error) {
      setFinancialReportError(error.message);
      setFinancialReport(null);
    } finally {
      setFinancialReportLoading(false);
    }
  }
  const filteredCustomers = customers.filter((customer) => {
    const search = customerSearch.trim().toLowerCase();

    return (
      !search ||
      (customer.full_name || "").toLowerCase().includes(search) ||
      (customer.email || "").toLowerCase().includes(search) ||
      (customer.phone || "").toLowerCase().includes(search)
    );
  });

  const filteredCaptains = captains.filter((item) => {
    const search = captainSearch.trim().toLowerCase();
    const captain = item.captain || {};

    return (
      !search ||
      (item.full_name || "").toLowerCase().includes(search) ||
      (item.email || "").toLowerCase().includes(search) ||
      (item.phone || "").toLowerCase().includes(search) ||
      (captain.vehicle_number || "").toLowerCase().includes(search)
    );
  });

  const filteredRides = rides.filter((ride) => {
    const search = rideSearch.trim().toLowerCase();

    const matchesSearch =
      !search ||
      ride.id.toLowerCase().includes(search) ||
      (ride.customer?.full_name || "").toLowerCase().includes(search) ||
      (ride.customer?.phone || "").toLowerCase().includes(search) ||
      (ride.captain?.full_name || "").toLowerCase().includes(search) ||
      (ride.pickup_address || "").toLowerCase().includes(search) ||
      (ride.drop_address || "").toLowerCase().includes(search);

    const matchesStatus =
      rideStatusFilter === "all" || ride.status === rideStatusFilter;

    const matchesBookingType =
  rideTypeFilter === "all" ||
  (rideTypeFilter === "parcel"
    ? ride.booking_type === "parcel"
    : (ride.booking_type || "ride") === "ride");

return matchesSearch && matchesStatus && matchesBookingType;
  });

  // Support Tickets Search and Status Filter
  const filteredSupportTickets = supportTickets.filter((ticket) => {
    const search = supportSearch.trim().toLowerCase();

    const matchesSearch =
      !search ||
      String(ticket.id || "").toLowerCase().includes(search) ||
      String(ticket.ride_id || "").toLowerCase().includes(search) ||
      (ticket.subject || "").toLowerCase().includes(search) ||
      (ticket.message || "").toLowerCase().includes(search) ||
      (ticket.user?.full_name || "").toLowerCase().includes(search) ||
      (ticket.user?.email || "").toLowerCase().includes(search) ||
      (ticket.user?.phone || "").toLowerCase().includes(search);

    const matchesStatus =
      supportStatusFilter === "all" ||
      ticket.status === supportStatusFilter;

    return matchesSearch && matchesStatus;
  });

  // Payments Search and Status Filter
  const filteredPayments = payments.filter((payment) => {
    const search = paymentSearch.trim().toLowerCase();

    const matchesSearch =
      !search ||
      String(payment.id || "").toLowerCase().includes(search) ||
      String(payment.ride_id || "").toLowerCase().includes(search) ||
      String(payment.provider_reference || "").toLowerCase().includes(search) ||
      (payment.customer?.full_name || "").toLowerCase().includes(search) ||
      (payment.customer?.phone || "").toLowerCase().includes(search) ||
      (payment.captain?.full_name || "").toLowerCase().includes(search);

    const matchesStatus =
      paymentStatusFilter === "all" ||
      payment.payment_status === paymentStatusFilter;

    return matchesSearch && matchesStatus;
  });

  const approvedDocumentCount = captainDocuments.filter(
    (doc) => doc.review_status === "approved"
  ).length;

  const pendingDocumentCount = captainDocuments.filter(
    (doc) => doc.review_status === "pending"
  ).length;

  const rejectedDocumentCount = captainDocuments.filter(
    (doc) => doc.review_status === "rejected"
  ).length;

  if (checking) {
    return (
      <div style={centerStyle}>
        <h2>ZYVORA</h2>
        <p>Checking secure admin access...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div style={loginPageStyle}>
        <form onSubmit={handleLogin} style={loginCardStyle}>
          <div style={logoStyle}>Z</div>
          <h1 style={{ margin: "12px 0 4px" }}>ZYVORA</h1>
          <p style={{ color: "#64748b", marginTop: 0 }}>ADMIN PANEL</p>

          <h2 style={{ marginTop: 30 }}>Admin Login</h2>
          <p style={{ color: "#64748b", fontSize: 14 }}>
            Sign in with your authorized administrator account.
          </p>

          {!isConfigured && (
            <div style={warningStyle}>
              Supabase URL aur Publishable Key configure karna baaki hai.
            </div>
          )}

          <label style={labelStyle}>Email Address</label>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter admin email"
            autoComplete="username"
            style={inputStyle}
            disabled={!isConfigured || loading}
          />

          <label style={labelStyle}>Password</label>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter password"
            autoComplete="current-password"
            style={inputStyle}
            disabled={!isConfigured || loading}
          />

          {error && <div style={errorStyle}>{error}</div>}

          <button
            type="submit"
            disabled={!isConfigured || loading}
            style={loginButtonStyle}
          >
            {loading ? "Please wait..." : "Secure Login"}
          </button>

          <p style={{ color: "#94a3b8", fontSize: 12, marginTop: 24 }}>
            ZYVORA Admin · Authorized access only
          </p>
        </form>
      </div>
    );
  }
  const filteredCaptainAttendance = captainAttendance.filter((item) => {
    const matchesDate =
      !attendanceDateFilter ||
      item.attendance_date === attendanceDateFilter;

    const matchesStatus =
      attendanceStatusFilter === "all" ||
      item.status === attendanceStatusFilter;

    const searchText = attendanceSearch.trim().toLowerCase();

    const matchesSearch =
      !searchText ||
      (item.captain_name || "").toLowerCase().includes(searchText) ||
      (item.captain_phone || "").toLowerCase().includes(searchText) ||
      (item.captain_id || "").toLowerCase().includes(searchText);

    return matchesDate && matchesStatus && matchesSearch;
  });
  return (
    <div className="admin-layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">Z</div>
          <div>
            <h2>ZYVORA</h2>
            <span>ADMIN PANEL</span>
          </div>
        </div>

        <div className="menu-heading">MANAGEMENT</div>

        <nav>
          {menuItems.map((item) => (
            <button
              key={item.id}
              className={`menu-item ${active === item.id ? "active" : ""}`}
              onClick={() => {
                setActive(item.id);
                setSelectedCustomer(null);
                setSelectedCaptain(null);
                setSelectedRide(null);
                setCaptainDocuments([]);
              }}
            >
              <span className="menu-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="admin-avatar">A</div>
          <div>
            <strong>Administrator</strong>
            <span>{session.user.email}</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="breadcrumb">ZYVORA / ADMIN</span>
            <h1>{current?.label || "Dashboard"}</h1>
          </div>

          <div className="topbar-right">
            <span className="system-status">
              <span className="status-dot"></span>
              Admin Signed In
            </span>
            <button className="outline-button" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        {active === "overview" && (
          <>
            <section className="welcome-section">
              <div>
                <h2>Welcome to ZYVORA</h2>
                <p>Every Ride. Every Journey.</p>
              </div>
              <div className="welcome-symbol">Z</div>
            </section>

            {dashboardLoading && <p>Loading live dashboard data...</p>}

            {dashboardError && (
              <div style={errorStyle}>
                Dashboard data error: {dashboardError}
              </div>
            )}

            <section className="stats-grid">
              {dashboardStats.map((stat) => (
                <article className="stat-card" key={stat.label}>
                  <div className="stat-top">
                    <span>{stat.label}</span>
                    <div className="stat-icon">{stat.icon}</div>
                  </div>
                  <h3>{stat.value}</h3>
                  <p>{stat.note}</p>
                </article>
              ))}
            </section>

            <section className="content-card">
              <div className="section-title">
                <div>
                  <h2>Recent Rides</h2>
                  <p>Latest ride bookings from Supabase.</p>
                </div>
                <button
                  className="outline-button"
                  onClick={() => setActive("rides")}
                >
                  View All
                </button>
              </div>

              {recentRides.length === 0 && !dashboardLoading ? (
                <div className="empty-state">
                  <div className="empty-icon">↗</div>
                  <h3>No rides yet</h3>
                  <p>New bookings will appear here.</p>
                </div>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table style={tableStyle}>
                    <thead>
                      <tr>
                        <th style={cellStyle}>Ride Type</th>
                        <th style={cellStyle}>Pickup</th>
                        <th style={cellStyle}>Drop</th>
                        <th style={cellStyle}>Status</th>
                        <th style={cellStyle}>Fare</th>
                        <th style={cellStyle}>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentRides.map((ride) => (
                        <tr key={ride.id}>
                          <td style={cellStyle}>
  {ride.booking_type === "parcel" ? "📦 Parcel Delivery" : ride.ride_type}
</td>
                          <td style={cellStyle}>{ride.pickup_address}</td>
                          <td style={cellStyle}>{ride.drop_address}</td>
                          <td style={cellStyle}>
  {ride.booking_type === "parcel"
    ? ride.status === "started"
      ? "PICKED UP"
      : ride.status === "completed"
        ? "DELIVERED"
        : (ride.status || "").toUpperCase()
    : (ride.status || "").toUpperCase()}
</td>
                          <td style={cellStyle}>
                            {money(ride.final_fare ?? ride.estimated_fare)}
                          </td>
                          <td style={cellStyle}>{dateTime(ride.requested_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {active === "customers" && (
          <section className="content-card">
            <div className="section-title">
              <div>
                <h2>Customer Management</h2>
                <p>Registered customers from Supabase.</p>
              </div>
              <button className="outline-button" onClick={() => setActive("overview")}>
                Overview
              </button>
            </div>

            <input
              type="search"
              value={customerSearch}
              onChange={(event) => setCustomerSearch(event.target.value)}
              placeholder="Search name, email or phone..."
              style={{ ...inputStyle, maxWidth: 500, margin: "18px 0" }}
            />

            {customersLoading && <p>Loading customers...</p>}
            {customersError && <div style={errorStyle}>{customersError}</div>}

            {!customersLoading && !customersError && (
              <>
                <p style={{ color: "#64748b", fontSize: 13 }}>
                  Showing {filteredCustomers.length} of {customers.length} loaded customers.
                </p>

                {filteredCustomers.length === 0 ? (
                  <div className="empty-state">
                    <h3>No customers found</h3>
                    <p>No matching customer records.</p>
                  </div>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table style={tableStyle}>
                      <thead>
                        <tr>
                          <th style={cellStyle}>Customer</th>
                          <th style={cellStyle}>Email</th>
                          <th style={cellStyle}>Phone</th>
                          <th style={cellStyle}>Registered</th>
                          <th style={cellStyle}>Details</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredCustomers.map((customer) => (
                          <tr key={customer.id}>
                            <td style={cellStyle}>{customer.full_name || "Name not provided"}</td>
                            <td style={cellStyle}>{customer.email || "—"}</td>
                            <td style={cellStyle}>{customer.phone || "—"}</td>
                            <td style={cellStyle}>{dateOnly(customer.created_at)}</td>
                            <td style={cellStyle}>
                              <button
                                className="outline-button"
                                onClick={() => setSelectedCustomer(customer)}
                              >
                                View
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}

            {selectedCustomer && (
              <div style={detailCardStyle}>
                <h3>Customer Details</h3>
                <p><strong>Name:</strong> {selectedCustomer.full_name || "Not provided"}</p>
                <p><strong>Email:</strong> {selectedCustomer.email || "Not provided"}</p>
                <p><strong>Phone:</strong> {selectedCustomer.phone || "Not provided"}</p>
                <p><strong>Registration:</strong> {dateTime(selectedCustomer.created_at)}</p>
                <p style={{ overflowWrap: "anywhere" }}>
                  <strong>Customer ID:</strong> {selectedCustomer.id}
                </p>
                <button className="outline-button" onClick={() => setSelectedCustomer(null)}>
                  Close Details
                </button>
              </div>
            )}
          </section>
        )}

        {active === "captains" && (
          <section className="content-card">
            <div className="section-title">
              <div>
                <h2>Captain Management</h2>
                <p>Review registrations, documents and verification.</p>
              </div>
              <button className="outline-button" onClick={() => setActive("overview")}>
                Overview
              </button>
            </div>

            <input
              type="search"
              value={captainSearch}
              onChange={(event) => setCaptainSearch(event.target.value)}
              placeholder="Search captain, email, phone or vehicle..."
              style={{ ...inputStyle, maxWidth: 520, margin: "18px 0" }}
            />

            {captainsLoading && <p>Loading captains...</p>}

            {captainsError && (
              <div style={errorStyle}>
                Captain error: {captainsError}
              </div>
            )}

            {!captainsLoading && !captainsError && (
              <>
                <div style={summaryGridStyle}>
                  <div style={summaryCardStyle}>
                    <strong>{captains.length}</strong>
                    <span>Total Captains</span>
                  </div>
                  <div style={summaryCardStyle}>
                    <strong>{captains.filter((c) => c.captain?.verification_status === "pending").length}</strong>
                    <span>Pending</span>
                  </div>
                  <div style={summaryCardStyle}>
                    <strong>{captains.filter((c) => c.captain?.verification_status === "approved").length}</strong>
                    <span>Approved</span>
                  </div>
                  <div style={summaryCardStyle}>
                    <strong>{captains.filter((c) => c.captain?.is_online).length}</strong>
                    <span>Online</span>
                  </div>
                </div>

                {filteredCaptains.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">♧</div>
                    <h3>No captains found</h3>
                    <p>Captain records yahan registration ke baad dikhenge.</p>
                  </div>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table style={tableStyle}>
                      <thead>
                        <tr>
                          <th style={cellStyle}>Captain</th>
                          <th style={cellStyle}>Phone</th>
                          <th style={cellStyle}>Vehicle</th>
                          <th style={cellStyle}>Verification</th>
                          <th style={cellStyle}>Availability</th>
                          <th style={cellStyle}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredCaptains.map((item) => {
                          const captain = item.captain;
                          const status = captain?.verification_status || "profile missing";

                          return (
                            <tr key={item.id}>
                              <td style={cellStyle}>
                                <strong>{item.full_name || "Name not provided"}</strong>
                                <br />
                                <small>{item.email || "—"}</small>
                              </td>
                              <td style={cellStyle}>{item.phone || "—"}</td>
                              <td style={cellStyle}>
                                {captain
                                  ? `${captain.vehicle_type || "—"} / ${captain.vehicle_number || "—"}`
                                  : "Profile missing"}
                              </td>
                              <td style={cellStyle}>
                                <strong style={{ color: statusColor(status) }}>
                                  {status.toUpperCase()}
                                </strong>
                              </td>
                              <td style={cellStyle}>
                                {captain?.is_online ? "Online" : "Offline"}
                              </td>
                              <td style={cellStyle}>
                                <button
                                  className="outline-button"
                                  onClick={() => setSelectedCaptain(item)}
                                >
                                  Documents / Details
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}

            {selectedCaptain && (
              <div style={detailCardStyle}>
                <div style={sectionTitleStyle}>
                  <h3>Captain Details & Document Verification</h3>
                  <button
                    className="outline-button"
                    onClick={() => {
                      setSelectedCaptain(null);
                      setCaptainDocuments([]);
                    }}
                  >
                    Close
                  </button>
                </div>

                <p><strong>Name:</strong> {selectedCaptain.full_name || "Not provided"}</p>
                <p><strong>Email:</strong> {selectedCaptain.email || "Not provided"}</p>
                <p><strong>Phone:</strong> {selectedCaptain.phone || "Not provided"}</p>
                <p><strong>Vehicle Type:</strong> {selectedCaptain.captain?.vehicle_type || "Not provided"}</p>
                <p><strong>Vehicle Number:</strong> {selectedCaptain.captain?.vehicle_number || "Not provided"}</p>
                <p><strong>Driving Licence Number:</strong> {selectedCaptain.captain?.license_number || "Not provided"}</p>
                <p><strong>Verification:</strong> {selectedCaptain.captain?.verification_status || "Profile missing"}</p>
                <p><strong>Availability:</strong> {selectedCaptain.captain?.is_online ? "Online" : "Offline"}</p>
                <p><strong>Registered:</strong> {dateTime(selectedCaptain.created_at)}</p>
                <p style={{ overflowWrap: "anywhere" }}>
                  <strong>Captain ID:</strong> {selectedCaptain.id}
                </p>

                <hr />

                <h3>Document Review</h3>
                <p style={{ color: "#64748b", fontSize: 13 }}>
                  Private document links are temporary and are generated for Admin review.
                </p>

                {documentsLoading && <p>Loading private documents...</p>}

                {documentsError && (
                  <div style={errorStyle}>{documentsError}</div>
                )}

                {!documentsLoading && !documentsError && (
                  <>
                    <div style={summaryGridStyle}>
                      <div style={summaryCardStyle}>
                        <strong>{captainDocuments.length} / 9</strong>
                        <span>Uploaded</span>
                      </div>
                      <div style={summaryCardStyle}>
                        <strong>{approvedDocumentCount}</strong>
                        <span>Approved</span>
                      </div>
                      <div style={summaryCardStyle}>
                        <strong>{pendingDocumentCount}</strong>
                        <span>Pending</span>
                      </div>
                      <div style={summaryCardStyle}>
                        <strong>{rejectedDocumentCount}</strong>
                        <span>Rejected</span>
                      </div>
                    </div>

                    {requiredDocumentTypes.map((type) => {
                      const doc = captainDocuments.find(
                        (item) => item.document_type === type
                      );

                      return (
                        <div key={type} style={documentCardStyle}>
                          <div style={sectionTitleStyle}>
                            <div>
                              <strong>{documentNames[type]}</strong>
                              <p style={{ margin: "5px 0", color: "#64748b", fontSize: 12 }}>
                                {doc ? `Uploaded: ${dateTime(doc.uploaded_at)}` : "Not uploaded"}
                              </p>
                            </div>
                            <strong style={{ color: statusColor(doc?.review_status || "pending") }}>
                              {(doc?.review_status || "MISSING").toUpperCase()}
                            </strong>
                          </div>

                          {doc && (
                            <>
                              {doc.signedUrl ? (
                                <a
                                  href={doc.signedUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={documentLinkStyle}
                                >
                                  Open Private Document
                                </a>
                              ) : (
                                <p style={{ color: "#b91c1c", fontSize: 12 }}>
                                  Document link unavailable: {doc.signedError || "Check storage access policy."}
                                </p>
                              )}

                              <label style={labelStyle}>Admin Note</label>
                              <textarea
                                value={documentNotes[doc.id] ?? doc.admin_note ?? ""}
                                onChange={(event) =>
                                  setDocumentNotes((previous) => ({
                                    ...previous,
                                    [doc.id]: event.target.value
                                  }))
                                }
                                placeholder="Optional review note"
                                style={{ ...inputStyle, minHeight: 70, resize: "vertical" }}
                              />

                              <div style={buttonRowStyle}>
                                <button
                                  style={approveButtonStyle}
                                  disabled={updatingDocument === doc.id}
                                  onClick={() => reviewDocument(doc.id, "approved")}
                                >
                                  {updatingDocument === doc.id ? "Please wait..." : "Approve Document"}
                                </button>

                                <button
                                  style={rejectButtonStyle}
                                  disabled={updatingDocument === doc.id}
                                  onClick={() => reviewDocument(doc.id, "rejected")}
                                >
                                  Reject Document
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </>
                )}

                <hr />

                <h3>Captain Final Decision</h3>
                <p style={{ color: "#64748b", fontSize: 13 }}>
                  Captain approval is allowed only after all 9 documents have been approved.
                </p>

                <div style={buttonRowStyle}>
                  <button
                    style={approveButtonStyle}
                    disabled={
                      updatingCaptain === selectedCaptain.id ||
                      !selectedCaptain.captain ||
                      approvedDocumentCount !== 9 ||
                      documentsLoading
                    }
                    onClick={() => updateCaptainStatus(selectedCaptain.id, "approved")}
                  >
                    {updatingCaptain === selectedCaptain.id
                      ? "Please wait..."
                      : "Approve Captain"}
                  </button>

                  <button
                    style={rejectButtonStyle}
                    disabled={
                      updatingCaptain === selectedCaptain.id ||
                      !selectedCaptain.captain
                    }
                    onClick={() => updateCaptainStatus(selectedCaptain.id, "rejected")}
                  >
                    Reject Captain
                  </button>
                </div>

                {approvedDocumentCount !== 9 && (
                  <p style={{ color: "#b45309", fontSize: 13 }}>
                    Captain approval locked: {approvedDocumentCount} of 9 documents approved.
                  </p>
                )}
              </div>
            )}
          </section>
        )}

        {active === "rides" && (
          <section className="content-card">
            <div className="section-title">
              <div>
                <h2>All Rides Management</h2>
                <p>View and monitor customer bookings.</p>
              </div>
              <strong>{rides.length} Total Rides</strong>
            </div>

            <div style={summaryGridStyle}>
              {["requested", "accepted", "arriving", "started", "completed", "cancelled"].map((status) => (
                <div key={status} style={summaryCardStyle}>
                  <strong>
                    {rides.filter((ride) => ride.status === status).length}
                  </strong>
                  <span>{status.toUpperCase()}</span>
                </div>
              ))}
            </div>

            <div style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              margin: "18px 0"
            }}>
              <input
                type="search"
                value={rideSearch}
                onChange={(event) => setRideSearch(event.target.value)}
                placeholder="Search ride, customer, captain, phone or address..."
                style={{ ...inputStyle, flex: "1 1 240px" }}
              />

              <select
                value={rideStatusFilter}
                onChange={(event) => setRideStatusFilter(event.target.value)}
                style={{ ...inputStyle, flex: "0 1 180px" }}
              >
                <option value="all">All Statuses</option>
                <option value="requested">Requested</option>
                <option value="accepted">Accepted</option>
                <option value="arriving">Arriving</option>
                <option value="started">Started</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <select
  value={rideTypeFilter}
  onChange={(event) => setRideTypeFilter(event.target.value)}
  style={{ ...inputStyle, flex: "0 1 180px" }}
>
  <option value="all">All Bookings</option>
  <option value="ride">Rides Only</option>
  <option value="parcel">Parcels Only</option>
</select>
            </div>

            {ridesLoading && <p>Loading rides...</p>}

            {ridesError && (
              <div style={errorStyle}>
                Rides loading error: {ridesError}
              </div>
            )}

            {!ridesLoading && !ridesError && (
              <>
                <p style={{ color: "#64748b", fontSize: 13 }}>
                  Showing {filteredRides.length} of {rides.length} rides.
                </p>

                {filteredRides.length === 0 ? (
                  <div className="empty-state">
                    <h3>No rides found</h3>
                    <p>There are no matching ride records.</p>
                  </div>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table style={tableStyle}>
                      <thead>
                        <tr>
                          {["Ride ID", "Customer", "Captain", "Type", "Status", "Fare", "Date", "Action"].map((heading) => (
                            <th key={heading} style={cellStyle}>{heading}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredRides.map((ride) => (
                          <tr key={ride.id}>
                            <td style={cellStyle}>{ride.id.slice(0, 8)}...</td>
                            <td style={cellStyle}>
                              {ride.customer?.full_name || "Unknown"}
                              <br />
                              <small>{ride.customer?.phone || "—"}</small>
                            </td>
                            <td style={cellStyle}>
                              {ride.captain?.full_name || "Not assigned"}
                              <br />
                              <small>{ride.captain?.phone || ""}</small>
                            </td>
                            <td style={cellStyle}>
  {ride.booking_type === "parcel" ? (
    <>
      <strong>📦 Parcel Delivery</strong>
      <br />
      <small>{ride.parcel_type || "Other"} · {ride.parcel_weight_kg || "—"} KG</small>
    </>
  ) : (
    `${ride.ride_type} Ride`
  )}
</td>
                            <td style={cellStyle}>
                              <strong style={{ color: statusColor(ride.status) }}>
                                {ride.booking_type === "parcel"
  ? ride.status === "started"
    ? "PICKED UP"
    : ride.status === "completed"
      ? "DELIVERED"
      : (ride.status || "").toUpperCase()
  : (ride.status || "").toUpperCase()}
                              </strong>
                            </td>
                            <td style={cellStyle}>
                              {money(ride.final_fare ?? ride.estimated_fare)}
                            </td>
                            <td style={cellStyle}>{dateTime(ride.requested_at)}</td>
                            <td style={cellStyle}>
                              <button
                                className="outline-button"
                                onClick={() => setSelectedRide(ride)}
                              >
                                Details
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}

            {selectedRide && (
              <div style={detailCardStyle}>
                <div style={sectionTitleStyle}>
                  <h3>Ride Details</h3>
                  <button
                    className="outline-button"
                    onClick={() => setSelectedRide(null)}
                  >
                    Close
                  </button>
                </div>

                <p><strong>Ride ID:</strong> {selectedRide.id}</p>
                <p>
  <strong>Status:</strong>{" "}
  {selectedRide.booking_type === "parcel"
    ? selectedRide.status === "started"
      ? "PICKED UP"
      : selectedRide.status === "completed"
        ? "DELIVERED"
        : (selectedRide.status || "").toUpperCase()
    : (selectedRide.status || "").toUpperCase()}
</p>
<p>
  <strong>Booking Type:</strong>{" "}
  {selectedRide.booking_type === "parcel"
    ? "📦 Parcel Delivery"
    : `${selectedRide.ride_type} Ride`}
</p>
                {selectedRide.booking_type === "parcel" && (
  <div style={{
    background: "#ecfdf5",
    border: "1px solid #a7f3d0",
    borderRadius: 10,
    padding: 12,
    margin: "12px 0"
  }}>
    <h4 style={{ color: "#047857", marginTop: 0 }}>
      📦 PARCEL DETAILS
    </h4>
    <p><strong>Parcel Type:</strong> {selectedRide.parcel_type || "Other"}</p>
    <p><strong>Weight:</strong> {selectedRide.parcel_weight_kg || "—"} KG</p>
    <p><strong>Size:</strong> {selectedRide.parcel_size || "Not specified"}</p>
    <p><strong>Fragile:</strong> {selectedRide.parcel_is_fragile ? "Yes" : "No"}</p>
    <p><strong>Notes:</strong> {selectedRide.parcel_notes || "None"}</p>
  </div>
)}
                                               {selectedRide.booking_type === "parcel" &&
                  selectedRide.parcel_pickup_arrived_at && (
                    <div style={{
                      background: "#FFF7ED",
                      border: "1px solid #FED7AA",
                      borderRadius: 10,
                      padding: 12,
                      margin: "12px 0"
                    }}>
                      <h4 style={{ color: "#9A3412", marginTop: 0 }}>
                        PARCEL PICKUP WAITING CHARGES
                      </h4>

                      {selectedRide.status === "arriving" ? (
                        <>
                          <p>
                            <strong>Elapsed:</strong>{" "}
                            {Math.floor(Math.max(
                              0,
                              parcelClockNow - new Date(selectedRide.parcel_pickup_arrived_at).getTime()
                            ) / 60000)} minutes
                          </p>
                          <p><strong>First 10 minutes:</strong> FREE</p>
                          <p>
                            <strong>Estimated waiting fee:</strong>{" "}
                            {money(Math.max(
                              0,
                              Math.ceil(Math.max(
                                0,
                                parcelClockNow - new Date(selectedRide.parcel_pickup_arrived_at).getTime()
                              ) / 60000) - 10
                            ))}
                          </p>
                        </>
                      ) : (
                        <>
                          <p>
                            <strong>Chargeable Minutes:</strong>{" "}
                            {selectedRide.parcel_waiting_minutes || 0}
                          </p>
                          <p>
                            <strong>Final Waiting Fee:</strong>{" "}
                            {money(selectedRide.parcel_waiting_fee || 0)}
                          </p>
                        </>
                      )}
                    </div>
                  )} 
                <p><strong>Customer:</strong> {selectedRide.customer?.full_name || "Unknown"}</p>
                <p><strong>Customer Phone:</strong> {selectedRide.customer?.phone || "—"}</p>
                <p><strong>Captain:</strong> {selectedRide.captain?.full_name || "Not assigned"}</p>
                <p><strong>Captain Phone:</strong> {selectedRide.captain?.phone || "—"}</p>
                <p><strong>Pickup:</strong> {selectedRide.pickup_address}</p>
                <p><strong>Drop:</strong> {selectedRide.drop_address}</p>
                                {Array.isArray(selectedRide.stops) &&
                  selectedRide.stops.length > 0 && (
                    <div>
                      <p><strong>Intermediate Stops:</strong></p>
                      {selectedRide.stops.map((stop, index) => (
                        <p key={`admin-stop-${index}`}>
                          {index + 1}. {stop.address}
                        </p>
                      ))}
                    </div>
                  )}
                <p><strong>Estimated Fare:</strong> {money(selectedRide.estimated_fare)}</p>
                <p><strong>Final Fare:</strong> {money(selectedRide.final_fare)}</p>
                <p><strong>Requested:</strong> {dateTime(selectedRide.requested_at)}</p>
                <p><strong>Accepted:</strong> {dateTime(selectedRide.accepted_at)}</p>
                <p><strong>Completed:</strong> {dateTime(selectedRide.completed_at)}</p>

                <p style={{ color: "#64748b", fontSize: 12 }}>
                  Ride status is displayed from the database. Status changes are not enabled here.
                </p>
              </div>
            )}
          </section>
        )}

        {/* SUPPORT MANAGEMENT */}
        {active === "support" && (
          <section className="content-card">
            <div className="section-title">
              <div>
                <h2>Support Management</h2>
                <p>Manage customer support tickets and complaints.</p>
              </div>
              <strong>{supportTickets.length} Total Tickets</strong>
            </div>

            {/* Support Summary */}
            <div style={summaryGridStyle}>
              <div style={summaryCardStyle}>
                <strong>{supportTickets.length}</strong>
                <span>Total Tickets</span>
              </div>

              <div style={summaryCardStyle}>
                <strong>
                  {supportTickets.filter((t) => t.status === "open").length}
                </strong>
                <span>Open</span>
              </div>

              <div style={summaryCardStyle}>
                <strong>
                  {supportTickets.filter((t) => t.status === "in_progress").length}
                </strong>
                <span>In Progress</span>
              </div>

              <div style={summaryCardStyle}>
                <strong>
                  {supportTickets.filter((t) => t.status === "closed").length}
                </strong>
                <span>Closed</span>
              </div>
            </div>

            {/* Search and Filter */}
            <div style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              margin: "18px 0"
            }}>
              <input
                type="search"
                value={supportSearch}
                onChange={(event) => setSupportSearch(event.target.value)}
                placeholder="Search ticket, customer, phone or ride..."
                style={{ ...inputStyle, flex: "1 1 240px" }}
              />

              <select
                value={supportStatusFilter}
                onChange={(event) => setSupportStatusFilter(event.target.value)}
                style={{ ...inputStyle, flex: "0 1 180px" }}
              >
                <option value="all">All Statuses</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            {supportLoading && <p>Loading support tickets...</p>}

            {supportError && (
              <div style={errorStyle}>
                Support Error: {supportError}
              </div>
            )}

            {!supportLoading && !supportError && (
              <>
                <p style={{ color: "#64748b", fontSize: 13 }}>
                  Showing {filteredSupportTickets.length} of {supportTickets.length} tickets.
                </p>

                {filteredSupportTickets.length === 0 ? (
                  <div className="empty-state">
                    <h3>No Support Tickets Found</h3>
                    <p>Customer support tickets will appear here.</p>
                  </div>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table style={tableStyle}>
                      <thead>
                        <tr>
                          <th style={cellStyle}>Ticket ID</th>
                          <th style={cellStyle}>Customer</th>
                          <th style={cellStyle}>Subject</th>
                          <th style={cellStyle}>Status</th>
                          <th style={cellStyle}>Date</th>
                          <th style={cellStyle}>Action</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredSupportTickets.map((ticket) => (
                          <tr key={ticket.id}>
                            <td style={cellStyle}>
                              {ticket.id.slice(0, 8)}...
                            </td>

                            <td style={cellStyle}>
                              {ticket.user?.full_name || "Unknown"}
                              <br />
                              <small>{ticket.user?.phone || "—"}</small>
                            </td>

                            <td style={cellStyle}>
                              {ticket.subject || "—"}
                            </td>

                            <td style={cellStyle}>
                              <strong style={{
                                color: statusColor(ticket.status)
                              }}>
                                {(ticket.status || "unknown")
                                  .replace("_", " ")
                                  .toUpperCase()}
                              </strong>
                            </td>

                            <td style={cellStyle}>
                              {dateTime(ticket.created_at)}
                            </td>

                            <td style={cellStyle}>
                              <button
                                className="outline-button"
                                onClick={() => setSelectedTicket(ticket)}
                              >
                                Details
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}

            {/* Selected Ticket Details */}
            {selectedTicket && (
              <div style={detailCardStyle}>
                <div style={sectionTitleStyle}>
                  <h3>Support Ticket Details</h3>

                  <button
                    className="outline-button"
                    onClick={() => setSelectedTicket(null)}
                  >
                    Close
                  </button>
                </div>

                <p>
                  <strong>Ticket ID:</strong> {selectedTicket.id}
                </p>

                <p>
                  <strong>Customer:</strong>{" "}
                  {selectedTicket.user?.full_name || "Unknown"}
                </p>

                <p>
                  <strong>Phone:</strong>{" "}
                  {selectedTicket.user?.phone || "—"}
                </p>

                <p>
                  <strong>Email:</strong>{" "}
                  {selectedTicket.user?.email || "—"}
                </p>

                <p>
                  <strong>Role:</strong>{" "}
                  {selectedTicket.user?.role || "—"}
                </p>

                <p>
                  <strong>Ride ID:</strong>{" "}
                  {selectedTicket.ride_id || "Not linked"}
                </p>

                <p>
                  <strong>Subject:</strong> {selectedTicket.subject}
                </p>

                <div style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: 10,
                  padding: 14,
                  margin: "14px 0"
                }}>
                  <strong>Customer Message</strong>
                  <p style={{
                    whiteSpace: "pre-wrap",
                    lineHeight: 1.6
                  }}>
                    {selectedTicket.message}
                  </p>
                </div>

                <p>
                  <strong>Created:</strong>{" "}
                  {dateTime(selectedTicket.created_at)}
                </p>

                <p>
                  <strong>Current Status:</strong>{" "}
                  <span style={{
                    color: statusColor(selectedTicket.status)
                  }}>
                    {(selectedTicket.status || "unknown")
                      .replace("_", " ")
                      .toUpperCase()}
                  </span>
                </p>

  {/* Admin Reply Section */}
  <div style={{
    marginTop: 20,
    padding: 16,
    border: "1px solid #e2e8f0",
    borderRadius: 12,
    background: "#f8fafc"
  }}>
    <h3>Reply History</h3>

    {repliesLoading ? (
      <p>Loading replies...</p>
    ) : supportReplies.length === 0 ? (
      <p>No replies yet.</p>
    ) : (
            supportReplies.map((reply) => {
        const isCustomer = reply.sender_role === "customer";

        return (
          <div key={reply.id} style={{
            background: isCustomer ? "#eff6ff" : "#ecfdf5",
            padding: 12,
            borderRadius: 8,
            marginBottom: 10,
            border: "1px solid #e2e8f0",
            marginLeft: isCustomer ? 0 : 24,
            marginRight: isCustomer ? 24 : 0
          }}>
            <strong>
              {isCustomer ? "Customer" : "ZYVORA Admin"}
            </strong>
            <p style={{ whiteSpace: "pre-wrap" }}>
              {reply.message}
            </p>
            <small>{dateTime(reply.created_at)}</small>
          </div>
        );
      })
    )}

        {selectedTicket.status === "closed" ? (
      <div style={{
        marginTop: 16,
        padding: 14,
        borderRadius: 8,
        background: "#fef2f2",
        border: "1px solid #fecaca",
        color: "#991b1b"
      }}>
        <strong>Conversation Closed</strong>
        <p style={{ marginBottom: 0 }}>
          This support ticket is closed. Admin cannot send more replies.
        </p>
      </div>
    ) : (
      <>
        <h3>Send Reply to Customer</h3>

        <textarea
          value={replyMessage}
          onChange={(e) => setReplyMessage(e.target.value)}
          placeholder="Type your reply here..."
          rows={4}
          style={{
            width: "100%",
            padding: 12,
            borderRadius: 8,
            border: "1px solid #cbd5e1",
            boxSizing: "border-box"
          }}
        />

        {replyError && (
          <p style={{ color: "#dc2626" }}>{replyError}</p>
        )}

        <button
          className="primary-button"
          disabled={sendingReply || !replyMessage.trim()}
          onClick={sendSupportReply}
        >
          {sendingReply ? "Sending..." : "Send Reply"}
        </button>
      </>
    )}
  </div>

                <div style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 10,
                  marginTop: 18
                }}>
                  <button
                    className="outline-button"
                    disabled={updatingTicket === selectedTicket.id}
                    onClick={() =>
                      updateSupportTicket(selectedTicket.id, "open")
                    }
                  >
                    Open
                  </button>

                  <button
                    className="outline-button"
                    disabled={updatingTicket === selectedTicket.id}
                    onClick={() =>
                      updateSupportTicket(selectedTicket.id, "in_progress")
                    }
                  >
                    In Progress
                  </button>

                  <button
                    className="outline-button"
                    disabled={updatingTicket === selectedTicket.id}
                    onClick={() =>
                      updateSupportTicket(selectedTicket.id, "closed")
                    }
                  >
                    Close Ticket
                  </button>
                </div>

                {updatingTicket === selectedTicket.id && (
                  <p>Updating ticket status...</p>
                )}
              </div>
            )}
          </section>
        )}
        {active === "fares" && (
          <section className="content-card">
            <div className="section-title">
              <div>
                <h2>Fare Management</h2>
                <p>Bike, Auto aur Cab ka kiraya manage karein.</p>
              </div>
            </div>

            {faresLoading && <p>Loading fare settings...</p>}

            {faresError && (
              <p style={{ color: "red" }}>{faresError}</p>
            )}

            {!faresLoading && fareSettings.length === 0 && (
              <p>Fare settings nahi mili.</p>
            )}

            {fareSettings.map((fare, index) => (
              <div
                key={fare.ride_type}
                style={{
                  border: "1px solid #dbe3ed",
                  borderRadius: 10,
                  padding: 15,
                  marginTop: 12
                }}
              >
                <h3>{fare.ride_type}</h3>

                <label>Base Fare (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={fare.base_fare}
                  onChange={(e) => {
                    const updated = [...fareSettings];
                    updated[index] = {
                      ...updated[index],
                      base_fare: e.target.value
                    };
                    setFareSettings(updated);
                  }}
                />

                <label>Per KM Fare (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={fare.per_km_fare}
                  onChange={(e) => {
                    const updated = [...fareSettings];
                    updated[index] = {
                      ...updated[index],
                      per_km_fare: e.target.value
                    };
                    setFareSettings(updated);
                  }}
                />

                <label>Minimum Fare (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={fare.minimum_fare}
                  onChange={(e) => {
                    const updated = [...fareSettings];
                    updated[index] = {
                      ...updated[index],
                      minimum_fare: e.target.value
                    };
                    setFareSettings(updated);
                  }}
                />
              </div>
            ))}

            {!faresLoading && fareSettings.length > 0 && (
              <button
                className="primary-button"
                onClick={saveFareSettings}
                disabled={faresSaving}
                style={{ marginTop: 18 }}
              >
                {faresSaving ? "Saving..." : "Save Fare Settings"}
              </button>
            )}
          </section>
        )}
                {active === "commission" && (
          <section className="content-card">
            <div className="section-title">
              <div>
                <h2>Commission Management</h2>
                <p>Har ride par ZYVORA ka commission percentage set karein.</p>
              </div>
            </div>

            {commissionLoading && <p>Loading commission settings...</p>}

            {commissionError && (
              <p style={{ color: "red" }}>{commissionError}</p>
            )}

            {!commissionLoading && commissionSettings.length === 0 && (
              <p>Commission settings nahi mili.</p>
            )}

            {commissionSettings.map((item, index) => (
              <div
                key={item.ride_type}
                style={{
                  border: "1px solid #dbe3ed",
                  borderRadius: 10,
                  padding: 15,
                  marginTop: 12
                }}
              >
                <h3>{item.ride_type}</h3>

                <label>ZYVORA Commission (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={item.commission_percent}
                  onChange={(e) => {
                    const updated = [...commissionSettings];
                    updated[index] = {
                      ...updated[index],
                      commission_percent: e.target.value
                    };
                    setCommissionSettings(updated);
                  }}
                />
              </div>
            ))}

            {!commissionLoading && commissionSettings.length > 0 && (
              <button
                className="primary-button"
                onClick={saveCommissionSettings}
                disabled={commissionSaving}
                style={{ marginTop: 18 }}
              >
                {commissionSaving ? "Saving..." : "Save Commission Settings"}
              </button>
            )}
          </section>
        )}
                {active === "commission-ledger" && (
          <section className="content-card">
            <div className="section-title">
              <div>
                <h2>Company Commission Ledger</h2>
                <p>ZYVORA ki har completed ride se company ki earning.</p>
              </div>
              <strong>{commissionLedger.length} Records</strong>
            </div>

            {commissionLedgerLoading && <p>Loading commission ledger...</p>}

            {commissionLedgerError && (
              <p style={{ color: "red" }}>{commissionLedgerError}</p>
            )}

            <div style={summaryGridStyle}>
              <div style={summaryCardStyle}>
                <strong>
                  ₹{commissionLedger.reduce(
                    (sum, item) => sum + Number(item.commission_amount || 0), 0
                  ).toFixed(2)}
                </strong>
                <span>Total Company Commission</span>
              </div>

              <div style={summaryCardStyle}>
                <strong>
                  ₹{commissionLedger.reduce(
                    (sum, item) => sum + Number(item.gross_fare || 0), 0
                  ).toFixed(2)}
                </strong>
                <span>Total Ride Fare</span>
              </div>

              <div style={summaryCardStyle}>
                <strong>{commissionLedger.length}</strong>
                <span>Completed Rides</span>
              </div>
            </div>

            {!commissionLedgerLoading && commissionLedger.length === 0 && (
              <p>Abhi koi company commission record nahi hai.</p>
            )}
                
            {commissionLedger.length > 0 && (
              <div style={{ overflowX: "auto", marginTop: 18 }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Ride Type</th>
                      <th>Gross Fare</th>
                      <th>Commission %</th>
                      <th>Company Commission</th>
                      <th>Captain Earning</th>
                      <th>Ride ID</th>
                    </tr>
                  </thead>
                  <tbody>
                    {commissionLedger.map((item) => (
                      <tr key={item.id}>
                        <td>{new Date(item.created_at).toLocaleString("en-IN")}</td>
                        <td>{item.ride_type}</td>
                        <td>₹{Number(item.gross_fare || 0).toFixed(2)}</td>
                        <td>{item.commission_percent}%</td>
                        <td>₹{Number(item.commission_amount || 0).toFixed(2)}</td>
                        <td>₹{Number(item.captain_earning || 0).toFixed(2)}</td>
                        <td>{item.ride_id}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
        
        {active === "financial-reports" && (
          <section className="content-card">
            <div className="section-title">
              <div>
                <h2>ZYVORA Financial Reports</h2>
                <p>Company commission, captain earnings and wallet settlement.</p>
              </div>
            </div>

            <div style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 12,
              marginTop: 18
            }}>
              <div style={{ flex: "1 1 150px" }}>
                <label>From Date</label>
                <input
                  type="date"
                  value={reportFrom}
                  onChange={(e) => setReportFrom(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <div style={{ flex: "1 1 150px" }}>
                <label>To Date</label>
                <input
                  type="date"
                  value={reportTo}
                  onChange={(e) => setReportTo(e.target.value)}
                  style={inputStyle}
                />
              </div>

              <button
                className="primary-button"
                onClick={loadFinancialReport}
                disabled={financialReportLoading}
                style={{ alignSelf: "end" }}
              >
                {financialReportLoading ? "Loading..." : "Generate Report"}
              </button>
            </div>

            {financialReportError && (
              <p style={{ color: "red" }}>{financialReportError}</p>
            )}

            {financialReport && (
              <>
                <div style={summaryGridStyle}>
                  <div style={summaryCardStyle}>
                    <strong>{money(financialReport.total_gross_fare)}</strong>
                    <span>Total Ride Fare</span>
                  </div>
                  <div style={summaryCardStyle}>
                    <strong>{money(financialReport.total_company_commission)}</strong>
                    <span>ZYVORA Commission</span>
                  </div>
                  <div style={summaryCardStyle}>
                    <strong>{money(financialReport.total_captain_earning)}</strong>
                    <span>Captain Earnings</span>
                  </div>
                  <div style={summaryCardStyle}>
                    <strong>{financialReport.completed_rides}</strong>
                    <span>Completed Rides</span>
                  </div>
                  <div style={summaryCardStyle}>
                    <strong>{money(financialReport.paid_withdrawals)}</strong>
                    <span>Paid Withdrawals</span>
                  </div>
                  <div style={summaryCardStyle}>
                    <strong>{money(financialReport.pending_withdrawals)}</strong>
                    <span>Pending Withdrawals</span>
                  </div>
                  <div style={summaryCardStyle}>
                    <strong>{money(financialReport.rejected_withdrawals)}</strong>
                    <span>Rejected Withdrawals</span>
                  </div>
                  <div style={summaryCardStyle}>
                    <strong>{money(financialReport.captain_wallet_balance)}</strong>
                    <span>Total Captain Wallet Balance</span>
                  </div>
                  <div style={summaryCardStyle}>
                    <strong>{money(financialReport.captain_locked_balance)}</strong>
                    <span>Locked Wallet Balance</span>
                  </div>
                  <div style={summaryCardStyle}>
                    <strong>{money(financialReport.captain_available_balance)}</strong>
                    <span>Available Wallet Balance</span>
                  </div>
                </div>

                <button
                  className="primary-button"
                  onClick={() => {
                    const headers = [
                      "Total Ride Fare",
                      "ZYVORA Commission",
                      "Captain Earnings",
                      "Completed Rides",
                      "Paid Withdrawals",
                      "Pending Withdrawals",
                      "Rejected Withdrawals",
                      "Wallet Balance",
                      "Locked Balance",
                      "Available Balance"
                    ];

                    const values = [
                      financialReport.total_gross_fare,
                      financialReport.total_company_commission,
                      financialReport.total_captain_earning,
                      financialReport.completed_rides,
                      financialReport.paid_withdrawals,
                      financialReport.pending_withdrawals,
                      financialReport.rejected_withdrawals,
                      financialReport.captain_wallet_balance,
                      financialReport.captain_locked_balance,
                      financialReport.captain_available_balance
                    ];

                    const csv = [
                      headers.join(","),
                      values.join(",")
                    ].join("\n");

                    const blob = new Blob(
                      ["\uFEFF" + csv],
                      { type: "text/csv;charset=utf-8;" }
                    );

                    const url = URL.createObjectURL(blob);
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = "ZYVORA-Financial-Report.csv";
                    link.click();
                    URL.revokeObjectURL(url);
                  }}
                >
                  Download Financial Report CSV
                </button>
              </>
            )}

            {!financialReport && !financialReportLoading && (
              <p style={{ marginTop: 20 }}>
                Select dates and generate your financial report.
              </p>
            )}
          </section>
        )}

        {active === "payments" && (
          <section className="content-card">
            <div className="section-title">
              <div>
                <h2>Payments Management</h2>
                <p>View and monitor all customer payment records.</p>
              </div>
              <strong>{payments.length} Total Payments</strong>
            </div>

            <div style={summaryGridStyle}>
              <div style={summaryCardStyle}>
                <strong>{payments.length}</strong>
                <span>Total Payments</span>
              </div>
              <div style={summaryCardStyle}>
                <strong>
                  {money(payments
                    .filter((p) => p.payment_status === "paid")
                    .reduce((sum, p) => sum + Number(p.amount || 0), 0))}
                </strong>
                <span>Total Paid</span>
              </div>
              <div style={summaryCardStyle}>
                <strong>
                  {payments.filter((p) => p.payment_status === "pending").length}
                </strong>
                <span>Pending</span>
              </div>
              <div style={summaryCardStyle}>
                <strong>
                  {payments.filter((p) =>
                    ["failed", "refunded"].includes(p.payment_status)
                  ).length}
                </strong>
                <span>Failed / Refunded</span>
              </div>
            </div>

            <div style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 10,
              margin: "18px 0"
            }}>
              <input
                type="search"
                value={paymentSearch}
                onChange={(event) => setPaymentSearch(event.target.value)}
                placeholder="Search payment, ride, customer or reference..."
                style={{ ...inputStyle, flex: "1 1 240px" }}
              />

              <select
                value={paymentStatusFilter}
                onChange={(event) => setPaymentStatusFilter(event.target.value)}
                style={{ ...inputStyle, flex: "0 1 180px" }}
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>

            {paymentsLoading && <p>Loading payments...</p>}

            {paymentsError && (
              <div style={errorStyle}>
                Payments loading error: {paymentsError}
              </div>
            )}

            {!paymentsLoading && !paymentsError && (
              <>
                <p style={{ color: "#64748b", fontSize: 13 }}>
                  Showing {filteredPayments.length} of {payments.length} payments.
                </p>

                {filteredPayments.length === 0 ? (
                  <div className="empty-state">
                    <h3>No payments found</h3>
                    <p>Payment records will appear here when available.</p>
                  </div>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table style={tableStyle}>
                      <thead>
                        <tr>
                          <th style={cellStyle}>Payment ID</th>
                          <th style={cellStyle}>Customer</th>
                          <th style={cellStyle}>Amount</th>
                          <th style={cellStyle}>Method</th>
                          <th style={cellStyle}>Status</th>
                          <th style={cellStyle}>Date</th>
                          <th style={cellStyle}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredPayments.map((payment) => (
                          <tr key={payment.id}>
                            <td style={cellStyle}>
                              {payment.id.slice(0, 8)}...
                            </td>
                            <td style={cellStyle}>
                              {payment.customer?.full_name || "Unknown"}
                              <br />
                              <small>{payment.customer?.phone || "—"}</small>
                            </td>
                            <td style={cellStyle}>{money(payment.amount)}</td>
                            <td style={cellStyle}>
                              {(payment.payment_method || "—").toUpperCase()}
                            </td>
                            <td style={cellStyle}>
                              <strong style={{
                                color: statusColor(payment.payment_status)
                              }}>
                                {(payment.payment_status || "unknown").toUpperCase()}
                              </strong>
                            </td>
                            <td style={cellStyle}>
                              {dateTime(payment.created_at)}
                            </td>
                            <td style={cellStyle}>
                              <button
                                className="outline-button"
                                onClick={() => setSelectedPayment(payment)}
                              >
                                Details
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}

            {selectedPayment && (
              <div style={detailCardStyle}>
                <div style={sectionTitleStyle}>
                  <h3>Payment Details</h3>
                  <button
                    className="outline-button"
                    onClick={() => setSelectedPayment(null)}
                  >
                    Close
                  </button>
                </div>

                <p><strong>Payment ID:</strong> {selectedPayment.id}</p>
                <p><strong>Ride ID:</strong> {selectedPayment.ride_id}</p>
                <p><strong>Amount:</strong> {money(selectedPayment.amount)}</p>
                <p><strong>Method:</strong> {selectedPayment.payment_method}</p>
                <p>
                  <strong>Status:</strong>{" "}
                  <span style={{
                    color: statusColor(selectedPayment.payment_status)
                  }}>
                    {selectedPayment.payment_status}
                  </span>
                </p>
                <p><strong>Customer:</strong> {selectedPayment.customer?.full_name || "Unknown"}</p>
                <p><strong>Customer Phone:</strong> {selectedPayment.customer?.phone || "—"}</p>
                <p><strong>Captain:</strong> {selectedPayment.captain?.full_name || "Not assigned"}</p>
                <p><strong>Captain Phone:</strong> {selectedPayment.captain?.phone || "—"}</p>
                <p><strong>Ride Type:</strong> {selectedPayment.ride?.ride_type || "—"}</p>
                <p><strong>Provider Reference:</strong> {selectedPayment.provider_reference || "—"}</p>
                <p><strong>Created:</strong> {dateTime(selectedPayment.created_at)}</p>

                <p style={{ color: "#64748b", fontSize: 12 }}>
                  Payment records are read-only. Status changes require a secure payment verification backend.
                </p>
              </div>
            )}
          </section>
        )}

        {active === "notifications" && (
          <section className="content-card">
            <div className="section-title">
              <div>
                <h2>Captain Notifications</h2>
                <p>Send messages to one captain or all captains.</p>
              </div>
              <strong>{notificationCaptains.length} Captains</strong>
            </div>

            {notificationError && (
              <div style={errorStyle}>{notificationError}</div>
            )}

            {notificationSuccess && (
              <p style={{ color: "#15803d", fontWeight: 700 }}>
                {notificationSuccess}
              </p>
            )}
            <div style={{
              border: "1px solid #d1d5db",
              borderRadius: 12,
              padding: 16,
              marginTop: 20,
              maxWidth: 650
            }}>
              <h3>Push Delivery Receipts</h3>
              <p>
                Check delivery receipts for notifications sent at least
                15 minutes ago.
              </p>

              <button
                className="primary-button"
                onClick={checkCaptainPushReceipts}
                disabled={receiptChecking}
              >
                {receiptChecking ? "CHECKING RECEIPTS..." : "CHECK PUSH RECEIPTS"}
              </button>

              {receiptError && (
                <div style={errorStyle}>{receiptError}</div>
              )}

              {receiptResult && (
                <div style={{ marginTop: 12 }}>
                  <p>Checked: {receiptResult.checked ?? 0}</p>
                  <p>Successful: {receiptResult.successful ?? 0}</p>
                  <p>Failed: {receiptResult.failed ?? 0}</p>
                  <p>Tokens Disabled: {receiptResult.tokens_disabled ?? 0}</p>
                  <p>Pending Not Ready: {receiptResult.pending_not_ready ?? 0}</p>
                </div>
              )}
            </div>
            <div style={{
              display: "grid",
              gap: 14,
              maxWidth: 650,
              marginTop: 20
            }}>
              <label>
                Select Recipient
                <select
                  value={notificationCaptainId}
                  onChange={(e) => setNotificationCaptainId(e.target.value)}
                  style={inputStyle}
                >
                  <option value="all">All Captains</option>
                  {notificationCaptains.map((captain) => (
                    <option key={captain.id} value={captain.id}>
                      {captain.full_name || captain.phone || captain.id}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Notification Type
                <select
                  value={notificationType}
                  onChange={(e) => setNotificationType(e.target.value)}
                  style={inputStyle}
                >
                  <option value="general">General</option>
                  <option value="ride">Ride Update</option>
                  <option value="payment">Payment</option>
                  <option value="withdrawal">Withdrawal</option>
                  <option value="admin">Admin Message</option>
                </select>
              </label>

              <label>
                Notification Title
                <input
                  value={notificationTitle}
                  onChange={(e) => setNotificationTitle(e.target.value)}
                  placeholder="Enter notification title"
                  maxLength={100}
                  style={inputStyle}
                />
              </label>

              <label>
                Message
                <textarea
                  value={notificationMessage}
                  onChange={(e) => setNotificationMessage(e.target.value)}
                  placeholder="Write your message..."
                  maxLength={1000}
                  rows={5}
                  style={{ ...inputStyle, resize: "vertical" }}
                />
              </label>

              <button
                className="primary-button"
                onClick={sendCaptainNotification}
                disabled={notificationSending}
              >
                {notificationSending ? "SENDING..." : "SEND NOTIFICATION"}
              </button>
            </div>
                        {/* Customer Notifications */}
            <div style={{
              border: "1px solid #d1d5db",
              borderRadius: 12,
              padding: 16,
              marginTop: 28
            }}>
              <div className="section-title">
                <div>
                  <h2>Customer Notifications</h2>
                  <p>Send messages to one customer or all customers.</p>
                </div>
                <strong>{notificationCustomers.length} Customers</strong>
              </div>

              {customerNotificationError && (
                <div style={errorStyle}>{customerNotificationError}</div>
              )}

              {customerNotificationSuccess && (
                <p style={{ color: "#15803d", fontWeight: 700 }}>
                  {customerNotificationSuccess}
                </p>
              )}

              <div style={{
                display: "grid",
                gap: 14,
                maxWidth: 650,
                marginTop: 20
              }}>
                <label>
                  Select Customer
                  <select
                    value={notificationCustomerId}
                    onChange={(e) => setNotificationCustomerId(e.target.value)}
                    style={inputStyle}
                  >
                    <option value="all">All Customers</option>
                    {notificationCustomers.map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.full_name || customer.phone || customer.id}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Notification Type
                  <select
                    value={customerNotificationType}
                    onChange={(e) => setCustomerNotificationType(e.target.value)}
                    style={inputStyle}
                  >
                    <option value="general">General</option>
                    <option value="ride">Ride Update</option>
                    <option value="payment">Payment</option>
                    <option value="admin">Admin Message</option>
                  </select>
                </label>

                <label>
                  Notification Title
                  <input
                    value={customerNotificationTitle}
                    onChange={(e) => setCustomerNotificationTitle(e.target.value)}
                    placeholder="Enter notification title"
                    maxLength={100}
                    style={inputStyle}
                  />
                </label>

                <label>
                  Message
                  <textarea
                    value={customerNotificationMessage}
                    onChange={(e) => setCustomerNotificationMessage(e.target.value)}
                    placeholder="Write your message..."
                    maxLength={1000}
                    rows={5}
                    style={{ ...inputStyle, resize: "vertical" }}
                  />
                </label>

                <button
                  className="primary-button"
                  onClick={sendCustomerNotification}
                  disabled={customerNotificationSending}
                >
                  {customerNotificationSending
                    ? "SENDING..."
                    : "SEND TO CUSTOMER"}
                </button>
              </div>
            </div>
            
            {/* ZYVORA Emergency SOS Alerts */}
            <div style={{
              border: "2px solid #DC2626",
              borderRadius: 12,
              padding: 16,
              marginTop: 30
            }}>
              <div className="section-title">
                <div>
                  <h2 style={{ color: "#B91C1C" }}>
                    🆘 Emergency SOS Alerts
                  </h2>
                  <p>Customer emergency alerts and available GPS locations.</p>
                </div>
                <strong>{emergencyAlerts.length} Alerts</strong>
              </div>

              <button
                className="primary-button"
                onClick={loadEmergencyAlerts}
                disabled={emergencyAlertsLoading}
              >
                {emergencyAlertsLoading
                  ? "LOADING..."
                  : "REFRESH EMERGENCY ALERTS"}
              </button>
                            <button
                className="primary-button"
                onClick={exportEmergencyAlerts}
                disabled={emergencyAlertsLoading || emergencyAlerts.length === 0}
                style={{
                  marginTop: 10,
                  background: "#15803D"
                }}
              >
                DOWNLOAD SOS CSV REPORT
              </button>
                            <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
                gap: 10,
                marginTop: 16,
                marginBottom: 16
              }}>
                {[
                  { label: "TOTAL", value: emergencyAlertCounts.all, color: "#334155" },
                  { label: "OPEN", value: emergencyAlertCounts.open, color: "#B91C1C" },
                  { label: "ACKNOWLEDGED", value: emergencyAlertCounts.acknowledged, color: "#B45309" },
                  { label: "RESOLVED", value: emergencyAlertCounts.resolved, color: "#15803D" },
                  { label: "CANCELLED", value: emergencyAlertCounts.cancelled, color: "#64748B" }
                ].map((item) => (
                  <div key={item.label} style={{
                    padding: 13,
                    borderRadius: 10,
                    background: "#FFFFFF",
                    border: "1px solid #E2E8F0"
                  }}>
                    <div style={{
                      color: "#64748B",
                      fontSize: 11,
                      fontWeight: 800
                    }}>
                      {item.label}
                    </div>
                    <div style={{
                      color: item.color,
                      fontSize: 25,
                      fontWeight: 900,
                      marginTop: 5
                    }}>
                      {item.value}
                    </div>
                  </div>
                ))}
              </div>
              <div style={{
                display: "flex",
                gap: 8,
                flexWrap: "wrap",
                marginTop: 14
              }}>
                {[
                  { value: "all", label: "ALL" },
                  { value: "open", label: "OPEN" },
                  { value: "acknowledged", label: "ACKNOWLEDGED" },
                  { value: "resolved", label: "RESOLVED" },
                  { value: "cancelled", label: "CANCELLED" }
                ].map((filter) => (
                  <button
                    key={filter.value}
                    type="button"
                    onClick={() => setEmergencyAlertFilter(filter.value)}
                    style={{
                      padding: "9px 13px",
                      borderRadius: 8,
                      border: "1px solid #DC2626",
                      background: emergencyAlertFilter === filter.value
                        ? "#B91C1C"
                        : "#FFFFFF",
                      color: emergencyAlertFilter === filter.value
                        ? "#FFFFFF"
                        : "#991B1B",
                      fontWeight: 800,
                      cursor: "pointer"
                    }}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
              <div style={{
                display: "flex",
                gap: 8,
                marginTop: 14,
                marginBottom: 12
              }}>
                <input
                  type="text"
                  value={emergencyAlertSearch}
                  onChange={(e) => setEmergencyAlertSearch(e.target.value)}
                  placeholder="Search Customer Name, Phone or Ride ID..."
                  style={{
                    flex: 1,
                    minWidth: 0,
                    padding: 12,
                    border: "1px solid #CBD5E1",
                    borderRadius: 8,
                    fontSize: 14,
                    boxSizing: "border-box"
                  }}
                />
                <button
                  type="button"
                  onClick={() => setEmergencyAlertSearch("")}
                  style={{
                    padding: "10px 14px",
                    border: "1px solid #64748B",
                    borderRadius: 8,
                    background: "#FFFFFF",
                    color: "#334155",
                    fontWeight: 700,
                    cursor: "pointer"
                  }}
                >
                  CLEAR
                </button>
              </div>
                <button
                  type="button"
                  onClick={() => setEmergencyAlertSearch("")}
                  style={{
                    padding: "10px 14px",
                    border: "1px solid #64748B",
                    borderRadius: 8,
                    background: "#FFFFFF",
                    color: "#334155",
                    fontWeight: 700,
                    cursor: "pointer"
                  }}
                >
                  CLEAR
                </button>
              </div>
              {emergencyAlertsError && (
                <div style={errorStyle}>
                  {emergencyAlertsError}
                </div>
              )}

              {!emergencyAlertsLoading && emergencyAlerts.length === 0 && (
                <p style={{ color: "#64748b", marginTop: 16 }}>
                  No emergency alerts found.
                </p>
              )}
                            {!emergencyAlertsLoading &&
                emergencyAlerts.length > 0 &&
                !emergencyAlerts.some((alert) => {
                  const matchesStatus =
                    emergencyAlertFilter === "all" ||
                    alert.status === emergencyAlertFilter;

                  const searchText = [
                    alert.customer_name,
                    alert.customer_phone,
                    alert.ride_id,
                    alert.message
                  ].join(" ").toLowerCase();

                  const searchValue =
                    emergencyAlertSearch.trim().toLowerCase();

                  return matchesStatus &&
                    (!searchValue || searchText.includes(searchValue));
                }) && (
                  <p style={{
                    color: "#64748b",
                    marginTop: 16,
                    fontWeight: 700
                  }}>
                    No alerts found for this filter or search.
                  </p>
                )}
              <div style={{
                display: "grid",
                gap: 14,
                marginTop: 18
              }}>
                {emergencyAlerts
  .filter((alert) => {
    const matchesStatus =
      emergencyAlertFilter === "all" ||
      alert.status === emergencyAlertFilter;

    const searchText = [
      alert.customer_name,
      alert.customer_phone,
      alert.ride_id,
      alert.message
    ].join(" ").toLowerCase();

    const searchValue = emergencyAlertSearch.trim().toLowerCase();

    return matchesStatus &&
      (!searchValue || searchText.includes(searchValue));
  })
  .map((alert) => (
                  <div
                    key={alert.id}
                    style={{
                      border: "1px solid #FCA5A5",
                      borderRadius: 10,
                      padding: 14,
                      background: "#FFF7F7"
                    }}
                  >
                    <strong style={{ color: "#B91C1C" }}>
                      🆘 {alert.alert_type?.toUpperCase() || "SOS"}
                    </strong>

                    <p><strong>Alert ID:</strong> {alert.id}</p>
                    <p><strong>Customer ID:</strong> {alert.customer_id}</p>
                                        <p>
                      <strong>Customer Name:</strong>{" "}
                      {alert.customer_name || "Not available"}
                    </p>
                    <p>
                      <strong>Customer Phone:</strong>{" "}
                      {alert.customer_phone !== "Not provided" ? (
                        <a href={`tel:${alert.customer_phone}`}>
                          {alert.customer_phone}
                        </a>
                      ) : "Not provided"}
                    </p>
                    <p>
                      <strong>Captain Name:</strong>{" "}
                      {alert.captain_name || "Not assigned"}
                    </p>
                    <p>
                      <strong>Captain Phone:</strong>{" "}
                      {alert.captain_phone !== "Not available" ? (
                        <a href={`tel:${alert.captain_phone}`}>
                          {alert.captain_phone}
                        </a>
                      ) : "Not available"}
                    </p>
                    <p><strong>Ride ID:</strong> {alert.ride_id || "—"}</p>
                    <p><strong>Message:</strong> {alert.message}</p>
                    <p>
                      <strong>Status:</strong>{" "}
                      {alert.status?.toUpperCase()}
                    </p>
                    <p>
                      <strong>Received:</strong>{" "}
                      {dateTime(alert.created_at)}
                    </p>
                    <p>
                      <strong>Captain Acknowledged:</strong>{" "}
                      {alert.acknowledged_at
                        ? dateTime(alert.acknowledged_at)
                        : "Not acknowledged"}
                    </p>

                    <p>
                      <strong>Customer Cancelled:</strong>{" "}
                      {alert.cancelled_at
                        ? dateTime(alert.cancelled_at)
                        : "No"}
                    </p>

                    <p>
                      <strong>Admin Resolved:</strong>{" "}
                      {alert.resolved_at
                        ? dateTime(alert.resolved_at)
                        : "Not resolved"}
                    </p>
                    <p>
                      <strong>Latitude:</strong>{" "}
                      {alert.latitude ?? "Not available"}
                    </p>
                    <p>
                      <strong>Longitude:</strong>{" "}
                      {alert.longitude ?? "Not available"}
                    </p>

                    {alert.latitude != null && alert.longitude != null && (
                      <a
                        href={`https://www.google.com/maps?q=${alert.latitude},${alert.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: "inline-block",
                          marginTop: 8,
                          color: "#1D4ED8",
                          fontWeight: 700
                        }}
                      >
                        OPEN CUSTOMER LOCATION IN MAP
                      </a>
                    )}
                    
                    <div style={{
                      display: "flex",
                      gap: 10,
                      flexWrap: "wrap",
                      marginTop: 16
                    }}>
                      {alert.status === "open" && (
                        <button
                          className="primary-button"
                          onClick={() =>
                            updateEmergencyAlertStatus(
                              alert.id,
                              "acknowledged"
                            )
                          }
                        >
                          ACKNOWLEDGE ALERT
                        </button>
                      )}

                      {(alert.status === "open" ||
                        alert.status === "acknowledged") && (
                        <button
                          className="primary-button"
                          onClick={() =>
                            updateEmergencyAlertStatus(
                              alert.id,
                              "resolved"
                            )
                          }
                        >
                          MARK AS RESOLVED
                        </button>
                      )}
                    </div>

                  </div>
                ))}
              </div>
            </div>

          </section>
        )}

        {active === "withdrawals" && (
          <section className="content-card">
            <div className="section-title">
              <div>
                <h2>Captain Withdrawal Management</h2>
                <p>Review and manage captain payout requests.</p>
              </div>
              <strong>{captainWithdrawals.length} Requests</strong>
            </div>

            <div style={summaryGridStyle}>
              <div style={summaryCardStyle}>
                <strong>{captainWithdrawals.length}</strong>
                <span>Total Requests</span>
              </div>
              <div style={summaryCardStyle}>
                <strong>{captainWithdrawals.filter((item) => item.status === "pending").length}</strong>
                <span>Pending</span>
              </div>
              <div style={summaryCardStyle}>
                <strong>{captainWithdrawals.filter((item) => item.status === "paid").length}</strong>
                <span>Paid</span>
              </div>
              <div style={summaryCardStyle}>
                <strong>{captainWithdrawals.filter((item) => item.status === "rejected").length}</strong>
                <span>Rejected</span>
              </div>
            </div>

            {withdrawalsLoading && <p>Loading withdrawal requests...</p>}

            {withdrawalsError && (
              <div style={errorStyle}>
                Withdrawal Error: {withdrawalsError}
              </div>
            )}

            {!withdrawalsLoading && !withdrawalsError && (
              <>
                {captainWithdrawals.length === 0 ? (
                  <div className="empty-state">
                    <h3>No withdrawal requests</h3>
                    <p>Captain requests will appear here.</p>
                  </div>
                ) : (
                  <div style={{ display: "grid", gap: 16, marginTop: 18 }}>
                    {captainWithdrawals.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          border: "1px solid #e2e8f0",
                          borderRadius: 12,
                          padding: 16,
                          background: "#ffffff"
                        }}
                      >
                        <div style={sectionTitleStyle}>
                          <h3>{money(item.amount)}</h3>
                          <strong style={{ color: statusColor(item.status) }}>
                            {(item.status || "pending").toUpperCase()}
                          </strong>
                        </div>

                        <p><strong>Captain:</strong> {item.captain?.full_name || "Unknown"}</p>
                        <p><strong>Phone:</strong> {item.captain?.phone || "—"}</p>
                        <p><strong>Email:</strong> {item.captain?.email || "—"}</p>
                        <p><strong>UPI ID:</strong> {item.payout_address || "—"}</p>
                        <p><strong>Requested:</strong> {dateTime(item.requested_at)}</p>

                        {item.status === "pending" && (
                          <>
                            <input
                              type="text"
                              placeholder="Enter UPI UTR / Transfer Reference"
                              value={withdrawalTransferRefs[item.id] || ""}
                              onChange={(event) =>
                                setWithdrawalTransferRefs((previous) => ({
                                  ...previous,
                                  [item.id]: event.target.value
                                }))
                              }
                              style={{
                                ...inputStyle,
                                width: "100%",
                                boxSizing: "border-box",
                                marginTop: 10
                              }}
                            />

                            <textarea
                              placeholder="Admin note (optional)"
                              value={withdrawalAdminNotes[item.id] || ""}
                              onChange={(event) =>
                                setWithdrawalAdminNotes((previous) => ({
                                  ...previous,
                                  [item.id]: event.target.value
                                }))
                              }
                              rows={3}
                              style={{
                                ...inputStyle,
                                width: "100%",
                                boxSizing: "border-box",
                                marginTop: 10
                              }}
                            />

                            <div style={{
                              display: "flex",
                              flexWrap: "wrap",
                              gap: 10,
                              marginTop: 12
                            }}>
                              <button
                                className="primary-button"
                                disabled={updatingWithdrawal === item.id}
                                onClick={() =>
                                  reviewCaptainWithdrawal(item.id, "paid")
                                }
                              >
                                {updatingWithdrawal === item.id
                                  ? "Processing..."
                                  : "Mark as Paid"}
                              </button>

                              <button
                                className="outline-button"
                                disabled={updatingWithdrawal === item.id}
                                onClick={() =>
                                  reviewCaptainWithdrawal(item.id, "rejected")
                                }
                              >
                                Reject Request
                              </button>
                            </div>
                          </>
                        )}

                        {item.transfer_reference && (
                          <p>
                            <strong>Transfer Reference:</strong>{" "}
                            {item.transfer_reference}
                          </p>
                        )}

                        {item.admin_note && (
                          <p><strong>Admin Note:</strong> {item.admin_note}</p>
                        )}

                        {item.reviewed_at && (
                          <p><strong>Reviewed:</strong> {dateTime(item.reviewed_at)}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        )}
        {active === "promos" && (
          <section className="content-card">
            <div className="section-title">
              <div>
                <h2>Promo Code Management</h2>
                <p>Create, edit and manage customer discounts.</p>
              </div>
              <strong>{promoCodes.length} Promo Codes</strong>
            </div>

            {promosError && (
              <div style={errorStyle}>{promosError}</div>
            )}

            <form onSubmit={savePromoCode}>
              <h3>{editingPromoId ? "Edit Promo Code" : "Create New Promo Code"}</h3>

              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 14
              }}>
                <div>
                  <label>Promo Code *</label>
                  <input
                    required
                    maxLength={40}
                    style={inputStyle}
                    placeholder="WELCOME50"
                    value={promoForm.code}
                    onChange={(e) => setPromoForm(p => ({
                      ...p, code: e.target.value.toUpperCase().replace(/\s/g, "")
                    }))}
                  />
                </div>

                <div>
                  <label>Description</label>
                  <input
                    style={inputStyle}
                    placeholder="Welcome offer"
                    value={promoForm.description}
                    onChange={(e) => setPromoForm(p => ({
                      ...p, description: e.target.value
                    }))}
                  />
                </div>

                <div>
                  <label>Discount Type *</label>
                  <select
                    style={inputStyle}
                    value={promoForm.discount_type}
                    onChange={(e) => setPromoForm(p => ({
                      ...p, discount_type: e.target.value
                    }))}
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (₹)</option>
                  </select>
                </div>

                <div>
                  <label>Discount Value *</label>
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    style={inputStyle}
                    value={promoForm.discount_value}
                    onChange={(e) => setPromoForm(p => ({
                      ...p, discount_value: e.target.value
                    }))}
                  />
                </div>

                <div>
                  <label>Maximum Discount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    style={inputStyle}
                    value={promoForm.max_discount}
                    onChange={(e) => setPromoForm(p => ({
                      ...p, max_discount: e.target.value
                    }))}
                  />
                </div>

                <div>
                  <label>Minimum Fare (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    style={inputStyle}
                    value={promoForm.minimum_fare}
                    onChange={(e) => setPromoForm(p => ({
                      ...p, minimum_fare: e.target.value
                    }))}
                  />
                </div>

                <div>
                  <label>Maximum Total Uses</label>
                  <input
                    type="number"
                    min="1"
                    style={inputStyle}
                    placeholder="Unlimited"
                    value={promoForm.max_uses}
                    onChange={(e) => setPromoForm(p => ({
                      ...p, max_uses: e.target.value
                    }))}
                  />
                </div>

                <div>
                  <label>Per Customer Limit</label>
                  <input
                    required
                    type="number"
                    min="1"
                    style={inputStyle}
                    value={promoForm.per_user_limit}
                    onChange={(e) => setPromoForm(p => ({
                      ...p, per_user_limit: e.target.value
                    }))}
                  />
                </div>

                <div>
                  <label>Eligible Ride Type</label>
                  <select
                    style={inputStyle}
                    value={promoForm.eligible_ride_type}
                    onChange={(e) => setPromoForm(p => ({
                      ...p, eligible_ride_type: e.target.value
                    }))}
                  >
                    <option value="all">All Rides</option>
                    <option value="Bike">Bike</option>
                    <option value="Auto">Auto</option>
                    <option value="Cab">Cab</option>
                  </select>
                </div>

                <div>
                  <label>Start Date & Time</label>
                  <input
                    type="datetime-local"
                    style={inputStyle}
                    value={promoForm.starts_at}
                    onChange={(e) => setPromoForm(p => ({
                      ...p, starts_at: e.target.value
                    }))}
                  />
                </div>

                <div>
                  <label>Expiry Date & Time</label>
                  <input
                    type="datetime-local"
                    style={inputStyle}
                    value={promoForm.expires_at}
                    onChange={(e) => setPromoForm(p => ({
                      ...p, expires_at: e.target.value
                    }))}
                  />
                </div>
              </div>

              <label style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                marginTop: 16
              }}>
                <input
                  type="checkbox"
                  checked={promoForm.is_active}
                  onChange={(e) => setPromoForm(p => ({
                    ...p, is_active: e.target.checked
                  }))}
                />
                Activate this promo code
              </label>

              <div style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
                marginTop: 18
              }}>
                <button
                  type="submit"
                  className="primary-button"
                  disabled={promoSaving}
                >
                  {promoSaving
                    ? "Saving..."
                    : editingPromoId
                      ? "Update Promo Code"
                      : "Create Promo Code"}
                </button>

                {editingPromoId && (
                  <button
                    type="button"
                    className="outline-button"
                    onClick={resetPromoForm}
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>

            <hr style={{ margin: "28px 0", borderColor: "#e2e8f0" }} />

            <h3>All Promo Codes</h3>

            {promosLoading && <p>Loading promo codes...</p>}

            {!promosLoading && promoCodes.length === 0 && (
              <div className="empty-state">
                <h3>No Promo Codes Yet</h3>
                <p>Create your first customer discount above.</p>
              </div>
            )}

            <div style={{
              display: "grid",
              gap: 14,
              marginTop: 16
            }}>
              {promoCodes.map((promo) => (
                <div
                  key={promo.id}
                  style={{
                    border: "1px solid #dbe3ed",
                    borderRadius: 12,
                    padding: 16,
                    background: "#ffffff"
                  }}
                >
                  <div style={sectionTitleStyle}>
                    <h3>{promo.code}</h3>
                    <strong style={{
                      color: promo.is_active ? "#15803d" : "#dc2626"
                    }}>
                      {promo.is_active ? "ACTIVE" : "INACTIVE"}
                    </strong>
                  </div>

                  <p>{promo.description || "No description"}</p>
                  <p>
                    <strong>Discount:</strong>{" "}
                    {promo.discount_type === "percentage"
                      ? `${promo.discount_value}%`
                      : money(promo.discount_value)}
                  </p>
                  <p><strong>Maximum Discount:</strong> {promo.max_discount == null ? "No limit" : money(promo.max_discount)}</p>
                  <p><strong>Minimum Fare:</strong> {money(promo.minimum_fare)}</p>
                  <p><strong>Uses:</strong> {promo.used_count} / {promo.max_uses ?? "Unlimited"}</p>
                  <p><strong>Per Customer:</strong> {promo.per_user_limit}</p>
                  <p><strong>Ride Type:</strong> {promo.eligible_ride_type}</p>
                  <p><strong>Starts:</strong> {dateTime(promo.starts_at)}</p>
                  <p><strong>Expires:</strong> {dateTime(promo.expires_at)}</p>

                  <div style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 10,
                    marginTop: 12
                  }}>
                    <button
                      type="button"
                      className="outline-button"
                      onClick={() => editPromoCode(promo)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="outline-button"
                      onClick={() => togglePromoStatus(promo)}
                    >
                      {promo.is_active ? "Deactivate" : "Activate"}
                    </button>

                    <button
                      type="button"
                      className="outline-button"
                      onClick={() => deletePromoCode(promo)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
                {active === "incentives" && (
          <section className="content-card">
            <div className="section-title">
              <div>
                <h2>Captain Incentive Management</h2>
                <p>Create ride targets and automatic captain bonuses.</p>
              </div>
              <strong>{incentiveRules.length} Incentive Rules</strong>
            </div>

            {incentivesError && (
              <div style={errorStyle}>{incentivesError}</div>
            )}

            <form onSubmit={saveIncentiveRule}>
              <h3>
                {editingIncentiveId
                  ? "Edit Incentive Rule"
                  : "Create New Incentive"}
              </h3>

              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 14
              }}>
                <div>
                  <label>Incentive Title *</label>
                  <input
                    required
                    style={inputStyle}
                    placeholder="Complete 10 Rides"
                    value={incentiveForm.title}
                    onChange={(e) => setIncentiveForm(p => ({
                      ...p, title: e.target.value
                    }))}
                  />
                </div>

                <div>
                  <label>Description</label>
                  <input
                    style={inputStyle}
                    placeholder="Complete rides and earn bonus"
                    value={incentiveForm.description}
                    onChange={(e) => setIncentiveForm(p => ({
                      ...p, description: e.target.value
                    }))}
                  />
                </div>

                <div>
                  <label>Target Completed Rides *</label>
                  <input
                    required
                    type="number"
                    min="1"
                    step="1"
                    style={inputStyle}
                    value={incentiveForm.target_completed_rides}
                    onChange={(e) => setIncentiveForm(p => ({
                      ...p, target_completed_rides: e.target.value
                    }))}
                  />
                </div>

                <div>
                  <label>Bonus Amount (₹) *</label>
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    style={inputStyle}
                    value={incentiveForm.bonus_amount}
                    onChange={(e) => setIncentiveForm(p => ({
                      ...p, bonus_amount: e.target.value
                    }))}
                  />
                </div>

                <div>
                  <label>Start Date & Time *</label>
                  <input
                    required
                    type="datetime-local"
                    style={inputStyle}
                    value={incentiveForm.starts_at}
                    onChange={(e) => setIncentiveForm(p => ({
                      ...p, starts_at: e.target.value
                    }))}
                  />
                </div>

                <div>
                  <label>End Date & Time *</label>
                  <input
                    required
                    type="datetime-local"
                    style={inputStyle}
                    value={incentiveForm.ends_at}
                    onChange={(e) => setIncentiveForm(p => ({
                      ...p, ends_at: e.target.value
                    }))}
                  />
                </div>
              </div>

              <label style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                marginTop: 16
              }}>
                <input
                  type="checkbox"
                  checked={incentiveForm.active}
                  onChange={(e) => setIncentiveForm(p => ({
                    ...p, active: e.target.checked
                  }))}
                />
                Activate this incentive
              </label>

              <div style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
                marginTop: 18
              }}>
                <button
                  type="submit"
                  className="primary-button"
                  disabled={incentiveSaving}
                >
                  {incentiveSaving
                    ? "Saving..."
                    : editingIncentiveId
                      ? "Update Incentive"
                      : "Create Incentive"}
                </button>

                {editingIncentiveId && (
                  <button
                    type="button"
                    className="outline-button"
                    onClick={resetIncentiveForm}
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>

            <hr style={{ margin: "28px 0", borderColor: "#e2e8f0" }} />

            <h3>All Captain Incentives</h3>

            {incentivesLoading && <p>Loading incentives...</p>}

            {!incentivesLoading && incentiveRules.length === 0 && (
              <div className="empty-state">
                <h3>No Incentives Created</h3>
                <p>Create the first captain incentive above.</p>
              </div>
            )}

            <div style={{
              display: "grid",
              gap: 14,
              marginTop: 16
            }}>
              {incentiveRules.map((rule) => (
                <div
                  key={rule.id}
                  style={{
                    border: "1px solid #dbe3ed",
                    borderRadius: 12,
                    padding: 16,
                    background: "#ffffff"
                  }}
                >
                  <div style={sectionTitleStyle}>
                    <h3>{rule.title}</h3>
                    <strong style={{
                      color: rule.active ? "#15803d" : "#dc2626"
                    }}>
                      {rule.active ? "ACTIVE" : "INACTIVE"}
                    </strong>
                  </div>

                  <p>{rule.description || "No description"}</p>
                  <p>
                    <strong>Target:</strong>{" "}
                    {rule.target_completed_rides} completed rides
                  </p>
                  <p>
                    <strong>Bonus:</strong> {money(rule.bonus_amount)}
                  </p>
                  <p><strong>Starts:</strong> {dateTime(rule.starts_at)}</p>
                  <p><strong>Ends:</strong> {dateTime(rule.ends_at)}</p>

                  <div style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 10,
                    marginTop: 12
                  }}>
                    <button
                      type="button"
                      className="outline-button"
                      onClick={() => editIncentiveRule(rule)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="outline-button"
                      onClick={() => toggleIncentiveStatus(rule)}
                    >
                      {rule.active ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
        
        {active === "service-areas" && (
          <section className="content-card">
            <div className="section-title">
              <div>
                <h2>Service Area Management</h2>
                <p>Manage cities and locations where ZYVORA operates.</p>
              </div>
              <strong>{serviceAreas.length} Areas</strong>
            </div>

            {serviceAreasError && (
              <div style={errorStyle}>{serviceAreasError}</div>
            )}

            <form onSubmit={saveServiceArea}>
              <h3>
                {editingServiceAreaId ? "Edit Service Area" : "Add New Service Area"}
              </h3>

              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 14
              }}>
                <div>
                  <label>Area Name *</label>
                  <input required style={inputStyle}
                    value={serviceAreaForm.name}
                    onChange={(e) => setServiceAreaForm(p => ({
                      ...p, name: e.target.value
                    }))}
                    placeholder="Ahmedabad" />
                </div>

                <div>
                  <label>City *</label>
                  <input required style={inputStyle}
                    value={serviceAreaForm.city}
                    onChange={(e) => setServiceAreaForm(p => ({
                      ...p, city: e.target.value
                    }))}
                    placeholder="Ahmedabad" />
                </div>

                <div>
                  <label>State *</label>
                  <input required style={inputStyle}
                    value={serviceAreaForm.state}
                    onChange={(e) => setServiceAreaForm(p => ({
                      ...p, state: e.target.value
                    }))}
                    placeholder="Gujarat" />
                </div>

                <div>
                  <label>Minimum Latitude *</label>
                  <input required type="number" step="any" style={inputStyle}
                    value={serviceAreaForm.min_latitude}
                    onChange={(e) => setServiceAreaForm(p => ({
                      ...p, min_latitude: e.target.value
                    }))} />
                </div>

                <div>
                  <label>Maximum Latitude *</label>
                  <input required type="number" step="any" style={inputStyle}
                    value={serviceAreaForm.max_latitude}
                    onChange={(e) => setServiceAreaForm(p => ({
                      ...p, max_latitude: e.target.value
                    }))} />
                </div>

                <div>
                  <label>Minimum Longitude *</label>
                  <input required type="number" step="any" style={inputStyle}
                    value={serviceAreaForm.min_longitude}
                    onChange={(e) => setServiceAreaForm(p => ({
                      ...p, min_longitude: e.target.value
                    }))} />
                </div>

                <div>
                  <label>Maximum Longitude *</label>
                  <input required type="number" step="any" style={inputStyle}
                    value={serviceAreaForm.max_longitude}
                    onChange={(e) => setServiceAreaForm(p => ({
                      ...p, max_longitude: e.target.value
                    }))} />
                </div>
              </div>

              <label style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                marginTop: 16
              }}>
                <input type="checkbox"
                  checked={serviceAreaForm.active}
                  onChange={(e) => setServiceAreaForm(p => ({
                    ...p, active: e.target.checked
                  }))} />
                Activate this service area
              </label>

              <div style={buttonRowStyle}>
                <button type="submit" className="primary-button"
                  disabled={serviceAreaSaving}>
                  {serviceAreaSaving
                    ? "Saving..."
                    : editingServiceAreaId
                      ? "Update Service Area"
                      : "Add Service Area"}
                </button>

                {editingServiceAreaId && (
                  <button type="button" className="outline-button"
                    onClick={resetServiceAreaForm}>
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>

            <hr style={{ margin: "28px 0", borderColor: "#e2e8f0" }} />

            <div className="section-title">
              <h3>All Service Areas</h3>
              <button type="button" className="outline-button"
                onClick={loadServiceAreas}>
                Refresh
              </button>
            </div>

            {serviceAreasLoading && <p>Loading service areas...</p>}

            {!serviceAreasLoading && serviceAreas.length === 0 && (
              <div className="empty-state">
                <h3>No Service Areas Found</h3>
                <p>Add your first service area above.</p>
              </div>
            )}

            <div style={{ display: "grid", gap: 14, marginTop: 16 }}>
              {serviceAreas.map((area) => (
                <div key={area.id} style={{
                  border: "1px solid #dbe3ed",
                  borderRadius: 12,
                  padding: 16,
                  background: "#ffffff"
                }}>
                  <div style={sectionTitleStyle}>
                    <h3>{area.name} — {area.city}</h3>
                    <strong style={{
                      color: area.active ? "#15803d" : "#dc2626"
                    }}>
                      {area.active ? "ACTIVE" : "INACTIVE"}
                    </strong>
                  </div>

                  <p><strong>State:</strong> {area.state}</p>
                  <p><strong>Latitude:</strong> {area.min_latitude} to {area.max_latitude}</p>
                  <p><strong>Longitude:</strong> {area.min_longitude} to {area.max_longitude}</p>

                  <div style={buttonRowStyle}>
                    <button type="button" className="outline-button"
                      onClick={() => editServiceArea(area)}>
                      Edit
                    </button>
                    <button type="button" className="outline-button"
                      onClick={() => toggleServiceAreaStatus(area)}>
                      {area.active ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
        {active === "attendance" && (
          <section className="content-card">
            <div className="section-title">
              <div>
                <h2>Captain Attendance Management</h2>
                <p>View daily captain check-in and check-out records.</p>
              </div>

              <button
                type="button"
                className="outline-button"
                onClick={loadCaptainAttendance}
                disabled={attendanceLoading}
              >
                {attendanceLoading ? "Loading..." : "Refresh"}
              </button>
            </div>

            {attendanceError && (
              <p style={{ color: "#dc2626" }}>
                {attendanceError}
              </p>
            )}
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: 12,
              margin: "18px 0"
            }}>
              <input
                type="date"
                value={attendanceDateFilter}
                onChange={(e) => setAttendanceDateFilter(e.target.value)}
                style={{ padding: 12, borderRadius: 8, border: "1px solid #cbd5e1" }}
              />

              <select
                value={attendanceStatusFilter}
                onChange={(e) => setAttendanceStatusFilter(e.target.value)}
                style={{ padding: 12, borderRadius: 8, border: "1px solid #cbd5e1" }}
              >
                <option value="all">All Status</option>
                <option value="checked_in">Checked In</option>
                <option value="checked_out">Checked Out</option>
              </select>

              <input
                type="text"
                placeholder="Search captain name, mobile or ID"
                value={attendanceSearch}
                onChange={(e) => setAttendanceSearch(e.target.value)}
                style={{ padding: 12, borderRadius: 8, border: "1px solid #cbd5e1" }}
              />

              <button
                type="button"
                className="outline-button"
                onClick={() => {
                  setAttendanceDateFilter("");
                  setAttendanceStatusFilter("all");
                  setAttendanceSearch("");
                }}
              >
                Clear Filters
              </button>
            </div>
            <div style={{
              display: "flex",
              gap: 12,
              flexWrap: "wrap",
              margin: "16px 0"
            }}>
              <div className="stat-card">
                <strong>{captainAttendance.length}</strong>
                <p>Total Records</p>
              </div>

              <div className="stat-card">
                <strong>
                  {captainAttendance.filter(
                    (item) => item.status === "checked_in"
                  ).length}
                </strong>
                <p>Currently Checked In</p>
              </div>

              <div className="stat-card">
                <strong>
                  {captainAttendance.filter(
                    (item) => item.status === "checked_out"
                  ).length}
                </strong>
                <p>Checked Out</p>
              </div>
            </div>

            {attendanceLoading && (
              <p>Loading attendance records...</p>
            )}

            {!attendanceLoading && captainAttendance.length === 0 && (
              <div className="empty-state">
                <h3>No Attendance Records</h3>
                <p>Captain attendance records will appear here.</p>
              </div>
            )}
            {!attendanceLoading &&
              captainAttendance.length > 0 &&
              filteredCaptainAttendance.length === 0 && (
                <div className="empty-state">
                  <h3>No Matching Records</h3>
                  <p>Try changing the date, status, or search filter.</p>
                </div>
              )}
            <div style={{ display: "grid", gap: 14 }}>
              {filteredCaptainAttendance.map((item) => (
                <div
                  key={item.id}
                  style={{
                    border: "1px solid #dbe3ed",
                    borderRadius: 12,
                    padding: 16,
                    background: "#ffffff"
                  }}
                >
                                    <div className="section-title">
                    <div>
                      <strong>
                        {item.captain_name}
                      </strong>

                      <p style={{ margin: "6px 0 0" }}>
                        Mobile: {item.captain_phone}
                      </p>

                      <p style={{ margin: "6px 0 0", fontSize: 12 }}>
                        Captain ID: {item.captain_id}
                      </p>
                    </div>

                    <strong style={{
                      color: item.status === "checked_in"
                        ? "#15803d"
                        : "#64748b"
                    }}>
                      {item.status === "checked_in"
                        ? "CHECKED IN"
                        : "CHECKED OUT"}
                    </strong>
                  </div>


                  <p>
                    <strong>Date:</strong> {item.attendance_date}
                  </p>

                  <p>
                    <strong>Check In:</strong>{" "}
                    {item.check_in_at
                      ? new Date(item.check_in_at).toLocaleString("en-IN")
                      : "—"}
                  </p>

                  <p>
                    <strong>Check Out:</strong>{" "}
                    {item.check_out_at
                      ? new Date(item.check_out_at).toLocaleString("en-IN")
                      : "—"}
                  </p>

                  <p>
                    <strong>Check-in Location:</strong>{" "}
                    {item.check_in_latitude ?? "—"},{" "}
                    {item.check_in_longitude ?? "—"}
                  </p>

                  <p>
                    <strong>Check-out Location:</strong>{" "}
                    {item.check_out_latitude ?? "—"},{" "}
                    {item.check_out_longitude ?? "—"}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )
                  {active === "fraud-alerts" && (
          <section className="content-card">
            <div className="section-title">
              <div>
                <h2>Fraud Alert Management</h2>
                <p>Monitor suspicious customer, captain and ride activity.</p>
              </div>
              <button
                type="button"
                className="outline-button"
                onClick={loadFraudAlerts}
                disabled={fraudAlertsLoading}
              >
                {fraudAlertsLoading ? "Loading..." : "Refresh"}
              </button>
                            <button
                type="button"
                className="outline-button"
                onClick={exportFraudAlertsCSV}
                disabled={fraudAlertsLoading || fraudAlerts.length === 0}
              >
                Export CSV
              </button>
                            <button
                type="button"
                className="outline-button"
                onClick={async () => {
                  if (!("Notification" in window)) {
                    window.alert("This browser does not support notifications.");
                    return;
                  }

                  const permission = await Notification.requestPermission();

                  if (permission === "granted") {
                    window.alert("ZYVORA notifications enabled successfully.");
                  } else {
                    window.alert("Notification permission was not granted.");
                  }
                }}
              >
                {!("Notification" in window)
                  ? "Notifications Unsupported"
                  : Notification.permission === "granted"
                    ? "Notifications Enabled"
                    : "Enable Notifications"}
              </button>
            </div>
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
              gap: 12,
              marginTop: 20,
              marginBottom: 20
            }}>
              {[
                { label: "Total Alerts", value: fraudAlertSummary.total },
                { label: "Critical", value: fraudAlertSummary.critical },
                { label: "High", value: fraudAlertSummary.high },
                { label: "Open", value: fraudAlertSummary.open },
                { label: "Resolved", value: fraudAlertSummary.resolved }
              ].map((item) => (
                <div
                  key={item.label}
                  style={{
                    padding: 16,
                    border: "1px solid #dbe3ed",
                    borderRadius: 10,
                    background: "#f8fafc"
                  }}
                >
                  <div style={{ fontSize: 13, color: "#64748b" }}>
                    {item.label}
                  </div>
                  <div style={{
                    fontSize: 26,
                    fontWeight: 800,
                    marginTop: 6
                  }}>
                    {item.value}
                  </div>
                </div>
              ))}
            </div>
                        {fraudAlertSummary.critical > 0 && (
              <div style={{
                marginTop: 16,
                marginBottom: 16,
                padding: 16,
                border: "1px solid #dc2626",
                borderRadius: 10,
                background: "#fef2f2",
                color: "#991b1b"
              }}>
                <strong>⚠ Critical Fraud Alert Notification</strong>
                <p style={{ marginBottom: 0 }}>
                  There are {fraudAlertSummary.critical} critical fraud
                  alerts requiring Admin attention.
                </p>
              </div>
            )}
            <div style={{ marginTop: 16 }}>
              <label>Alert Status</label>
              <select
                value={fraudAlertFilter}
                onChange={(e) => setFraudAlertFilter(e.target.value)}
              >
                <option value="open">Open</option>
                <option value="reviewing">Reviewing</option>
                <option value="resolved">Resolved</option>
                <option value="false_positive">False Positive</option>
                <option value="all">All Alerts</option>
              </select>
            </div>
            <div style={{ marginTop: 16 }}>
              <label>Alert Severity</label>
              <select
                value={fraudSeverityFilter}
                onChange={(e) => setFraudSeverityFilter(e.target.value)}
              >
                <option value="all">All Severities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
                        <div style={{ marginTop: 16 }}>
              <label>Search Fraud Alerts</label>
              <input
                type="text"
                value={fraudAlertSearch}
                onChange={(e) => setFraudAlertSearch(e.target.value)}
                placeholder="Name, mobile, alert ID, subject ID..."
              />
            </div>
                        <div style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 12,
              marginTop: 16
            }}>
              <div>
                <label>From Date</label>
                <input
                  type="date"
                  value={fraudDateFrom}
                  onChange={(e) => setFraudDateFrom(e.target.value)}
                />
              </div>

              <div>
                <label>To Date</label>
                <input
                  type="date"
                  value={fraudDateTo}
                  onChange={(e) => setFraudDateTo(e.target.value)}
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setFraudDateFrom("");
                  setFraudDateTo("");
                }}
              >
                Clear Dates
              </button>
            </div>
            {fraudAlertsError && (
              <p style={{ color: "#dc2626" }}>{fraudAlertsError}</p>
            )}

            {fraudAlertsLoading && <p>Loading fraud alerts...</p>}

            {!fraudAlertsLoading && fraudAlerts.length === 0 && (
              <p>No fraud alerts found for this filter.</p>
            )}

            <div style={{ display: "grid", gap: 14, marginTop: 16 }}>
                                          {fraudAlerts
                                .filter((alert) => {
                  const matchesSeverity =
                    fraudSeverityFilter === "all" ||
                    alert.severity === fraudSeverityFilter;

                  const search = fraudAlertSearch.trim().toLowerCase();

                  const matchesSearch =
                    !search ||
                    [
                      alert.id,
                      alert.alert_type,
                      alert.subject_id,
                      alert.subject_name,
                      alert.subject_phone,
                      alert.ride_id,
                      alert.description
                    ]
                      .filter(Boolean)
                      .some((value) =>
                        String(value).toLowerCase().includes(search)
                      );

                  const alertDate = alert.created_at
                    ? new Date(alert.created_at).toISOString().slice(0, 10)
                    : "";

                  const matchesFromDate =
                    !fraudDateFrom || alertDate >= fraudDateFrom;

                  const matchesToDate =
                    !fraudDateTo || alertDate <= fraudDateTo;

                  return (
                    matchesSeverity &&
                    matchesSearch &&
                    matchesFromDate &&
                    matchesToDate
                  );
                })
                .map((alert) => (
                <div
                  key={alert.id}
                  style={{
                    border: "1px solid #dbe3ed",
                    borderRadius: 12,
                    padding: 16,
                    background: "#ffffff"
                  }}
                >
                  <div className="section-title">
                    <strong>{alert.alert_type}</strong>
                    <strong style={{
                      color: ["high", "critical"].includes(alert.severity)
                        ? "#dc2626"
                        : "#b45309"
                    }}>
                      {String(alert.severity || "").toUpperCase()}
                    </strong>
                  </div>

                                    <p><strong>Type:</strong> {alert.subject_type}</p>
                  <p><strong>Name:</strong> {alert.subject_name || "Name unavailable"}</p>
                  <p><strong>Mobile:</strong> {alert.subject_phone || "Phone unavailable"}</p>
                  <p><strong>Subject ID:</strong> {alert.subject_id || "—"}</p>
                  <p><strong>Ride ID:</strong> {alert.ride_id || "—"}</p>
                                    {alert.ride_details && (
                    <div style={{
                      marginTop: 12,
                      padding: 12,
                      borderRadius: 8,
                      background: "#eff6ff"
                    }}>
                      <strong>Ride Details</strong>
                      <p>Ride Type: {alert.ride_details.ride_type || "—"}</p>
                      <p>Status: {alert.ride_details.status || "—"}</p>
                      <p>Pickup: {alert.ride_details.pickup_address || "—"}</p>
                      <p>Drop: {alert.ride_details.drop_address || "—"}</p>
                      <p>Customer: {alert.ride_customer?.full_name || "—"}</p>
                      <p>Customer Mobile: {alert.ride_customer?.phone || "—"}</p>
                    </div>
                  )}

                  {alert.related_captain && (
                    <div style={{
                      marginTop: 12,
                      padding: 12,
                      borderRadius: 8,
                      background: "#ecfdf5"
                    }}>
                      <strong>Related Captain Details</strong>
                      <p>Name: {alert.related_captain.full_name || "—"}</p>
                      <p>Mobile: {alert.related_captain.phone || "—"}</p>
                      <p>Vehicle: {alert.captain_details?.vehicle_type || "—"}</p>
                      <p>Vehicle Number: {alert.captain_details?.vehicle_number || "—"}</p>
                      <p>Verification: {alert.captain_details?.verification_status || "—"}</p>
                      <p>Online: {alert.captain_details?.is_online ? "Yes" : "No"}</p>
                    </div>
                  )}
                  <p><strong>Description:</strong> {alert.description || "—"}</p>
                                    <div style={{ marginTop: 10 }}>
                    <strong>Evidence:</strong>
                    <pre style={{
                      whiteSpace: "pre-wrap",
                      overflowWrap: "anywhere",
                      background: "#f8fafc",
                      padding: 10,
                      borderRadius: 8,
                      fontSize: 12
                    }}>
                      {JSON.stringify(alert.evidence || {}, null, 2)}
                    </pre>
                  </div>
                  <p><strong>Created:</strong> {new Date(alert.created_at).toLocaleString("en-IN")}</p>
                  <p><strong>Status:</strong> {alert.status}</p>

                  <div style={buttonRowStyle}>
                    {alert.status === "open" && (
                      <button
                        type="button"
                        className="outline-button"
                        disabled={updatingFraudAlert === alert.id}
                        onClick={() => updateFraudAlertStatus(alert.id, "reviewing")}
                      >
                        Mark Reviewing
                      </button>
                    )}

                    {alert.status !== "resolved" && (
                      <button
                        type="button"
                        className="outline-button"
                        disabled={updatingFraudAlert === alert.id}
                        onClick={() => updateFraudAlertStatus(alert.id, "resolved")}
                      >
                        Resolve
                      </button>
                    )}

                    {alert.status !== "false_positive" && (
                      <button
                        type="button"
                        className="outline-button"
                        disabled={updatingFraudAlert === alert.id}
                        onClick={() => updateFraudAlertStatus(alert.id, "false_positive")}
                      >
                        False Positive
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
                {active === "settings" && (
          <section className="content-card">
            <div className="section-title">
              <div>
                <h2>ZYVORA Platform Settings</h2>
                <p>Manage app identity, support contact and maintenance controls.</p>
              </div>
            </div>

            {platformSettingsLoading && <p>Loading platform settings...</p>}

            {platformSettingsError && (
              <p style={{ color: "red" }}>{platformSettingsError}</p>
            )}

            {platformSettingsSuccess && (
              <p style={{ color: "green" }}>{platformSettingsSuccess}</p>
            )}

            {!platformSettingsLoading && (
              <>
                <div style={{ display: "grid", gap: 14, marginTop: 18 }}>
                  <div>
                    <label>App Display Name</label>
                    <input
                      type="text"
                      value={platformSettings.app_name}
                      onChange={(e) => setPlatformSettings((prev) => ({
                        ...prev, app_name: e.target.value
                      }))}
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label>Customer Support Phone</label>
                    <input
                      type="tel"
                      value={platformSettings.support_phone}
                      onChange={(e) => setPlatformSettings((prev) => ({
                        ...prev, support_phone: e.target.value
                      }))}
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label>Customer Support Email</label>
                    <input
                      type="email"
                      value={platformSettings.support_email}
                      onChange={(e) => setPlatformSettings((prev) => ({
                        ...prev, support_email: e.target.value
                      }))}
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label>Maintenance Message</label>
                    <textarea
                      rows={3}
                      value={platformSettings.maintenance_message}
                      onChange={(e) => setPlatformSettings((prev) => ({
                        ...prev, maintenance_message: e.target.value
                      }))}
                      style={{ ...inputStyle, minHeight: 90 }}
                    />
                  </div>

                  <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <input
                      type="checkbox"
                      checked={platformSettings.maintenance_mode}
                      onChange={(e) => setPlatformSettings((prev) => ({
                        ...prev, maintenance_mode: e.target.checked
                      }))}
                    />
                    Enable Maintenance Mode
                  </label>
                </div>

                <button
                  className="primary-button"
                  onClick={savePlatformSettings}
                  disabled={platformSettingsSaving}
                  style={{ marginTop: 20 }}
                >
                  {platformSettingsSaving ? "Saving..." : "Save Platform Settings"}
                </button>
              </>
            )}
          </section>
        )}
                {![
          "overview",
          "customers",
          "captains",
          "rides",
          "fares",
          "commission",
          "commission-ledger",
          "financial-reports",
          "payments",
          "support",
          "withdrawals",
          "promos",
          "notifications",
          "service-areas",
          "attendance",
          "fraud-alerts",
          "settings"
        ].includes(active) && (
          <section className="content-card page-placeholder">
            <div className="empty-icon">{current?.icon}</div>
            <h2>{current?.label}</h2>
            <p>
              This management section is not connected yet.
              Its real database functions will be added next.
            </p>
            <button className="outline-button" onClick={() => setActive("overview")}>
              Back to Overview
            </button>
          </section>
        )}
          <section className="content-card page-placeholder">
            <div className="empty-icon">{current?.icon}</div>
            <h2>{current?.label}</h2>
            <p>
              This management section is not connected yet.
              Its real database functions will be added next.
            </p>
            <button className="outline-button" onClick={() => setActive("overview")}>
              Back to Overview
            </button>
          </section>
        )}


        <footer className="footer">
          ZYVORA Admin · Every Ride. Every Journey.
        </footer>
      </main>
    </div>
  );
}
export default function App() {
  const match = window.location.pathname.match(
    /^\/track\/([a-f0-9]{64})\/?$/i
  );

  if (match) {
    return <PublicRideTracker token={match[1]} />;
  }

  return <AdminApp />;
}
const centerStyle = {
  minHeight: "100vh",
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
  alignItems: "center",
  fontFamily: "Arial, sans-serif",
  color: "#172033"
};

const loginPageStyle = {
  minHeight: "100vh",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  padding: 20,
  boxSizing: "border-box",
  background: "linear-gradient(135deg, #101827, #172d49)",
  fontFamily: "Arial, sans-serif"
};

const loginCardStyle = {
  width: "100%",
  maxWidth: 420,
  boxSizing: "border-box",
  padding: 30,
  borderRadius: 18,
  background: "#ffffff",
  boxShadow: "0 20px 60px rgba(0,0,0,0.25)"
};

const logoStyle = {
  width: 62,
  height: 62,
  borderRadius: 16,
  display: "grid",
  placeItems: "center",
  background: "linear-gradient(145deg, #252525, #050505)",
  color: "#F5D27A",
  border: "2px solid #D4AF37",
  fontSize: 34,
  fontWeight: 900,
  boxShadow: "0 0 15px rgba(212, 175, 55, 0.4)",
  textShadow: "0 0 8px rgba(255, 215, 120, 0.7)"
};

const labelStyle = {
  display: "block",
  marginTop: 18,
  marginBottom: 7,
  fontSize: 13,
  fontWeight: 700,
  color: "#334155"
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "13px 14px",
  border: "1px solid #cbd5e1",
  borderRadius: 9,
  fontSize: 15,
  outline: "none"
};

const loginButtonStyle = {
  width: "100%",
  marginTop: 22,
  padding: 14,
  border: 0,
  borderRadius: 9,
  background: "#172d49",
  color: "#ffffff",
  fontSize: 16,
  fontWeight: 700,
  cursor: "pointer"
};

const errorStyle = {
  marginTop: 15,
  padding: 11,
  borderRadius: 8,
  background: "#fee2e2",
  color: "#991b1b",
  fontSize: 13
};

const warningStyle = {
  marginTop: 15,
  padding: 11,
  borderRadius: 8,
  background: "#fef3c7",
  color: "#92400e",
  fontSize: 13
};

const tableStyle = {
  width: "100%",
  borderCollapse: "collapse",
  textAlign: "left",
  fontSize: 13
};

const cellStyle = {
  padding: "12px 10px",
  borderBottom: "1px solid #e2e8f0",
  whiteSpace: "nowrap"
};

const detailCardStyle = {
  marginTop: 22,
  padding: 20,
  border: "1px solid #dbe3ed",
  borderRadius: 12,
  background: "#f8fafc",
  overflowWrap: "anywhere"
};

const summaryGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
  gap: 12,
  margin: "18px 0"
};

const summaryCardStyle = {
  display: "flex",
  flexDirection: "column",
  gap: 6,
  padding: 16,
  borderRadius: 12,
  background: "#f1f5f9",
  color: "#334155"
};

const approveButtonStyle = {
  padding: "10px 13px",
  border: 0,
  borderRadius: 8,
  background: "#15803d",
  color: "#ffffff",
  fontWeight: 700,
  cursor: "pointer"
};

const rejectButtonStyle = {
  padding: "10px 13px",
  border: 0,
  borderRadius: 8,
  background: "#dc2626",
  color: "#ffffff",
  fontWeight: 700,
  cursor: "pointer"
};

const sectionTitleStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  flexWrap: "wrap",
  gap: 12
};

const documentCardStyle = {
  padding: 15,
  marginTop: 12,
  border: "1px solid #dbe3ed",
  borderRadius: 10,
  background: "#ffffff"
};

const documentLinkStyle = {
  display: "inline-block",
  marginTop: 8,
  marginBottom: 8,
  color: "#0369a1",
  fontWeight: 700,
  textDecoration: "underline"
};

const buttonRowStyle = {
  display: "flex",
  flexWrap: "wrap",
  gap: 10,
  marginTop: 12
};
