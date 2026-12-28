
import React, { useEffect, useState } from "react";
import { supabase } from "./supabase";

const menuItems = [
  { id: "overview", label: "Overview", icon: "▦" },
  { id: "customers", label: "Customers", icon: "♙" },
  { id: "captains", label: "Captains", icon: "♧" },
  { id: "rides", label: "All Rides", icon: "↗" },
  { id: "payments", label: "Payments", icon: "₹" },
  { id: "support", label: "Support", icon: "?" },
  { id: "settings", label: "Settings", icon: "⚙" }
];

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

export default function App() {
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
        if (activeEffect) {
          verifyAdmin(newSession);
        }
      }, 0);
    });

    return () => {
      activeEffect = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session) return;

    let cancelled = false;

    async function loadDashboard() {
      setDashboardLoading(true);
      setDashboardError("");

      const [customers, captains, rides, payments, recent] =
        await Promise.all([
          supabase
            .from("profiles")
            .select("id", { count: "exact", head: true })
            .eq("role", "customer"),

          supabase
            .from("captain_profiles")
            .select("id", { count: "exact", head: true }),

          supabase
            .from("rides")
            .select("id", { count: "exact", head: true }),

          supabase
            .from("payments")
            .select("amount")
            .eq("payment_status", "paid"),

          supabase
            .from("rides")
            .select(
              "id, ride_type, pickup_address, drop_address, status, estimated_fare, final_fare, requested_at"
            )
            .order("requested_at", { ascending: false })
            .limit(5)
        ]);

      if (cancelled) return;

      const failed = [
        customers,
        captains,
        rides,
        payments,
        recent
      ].find((result) => result.error);

      if (failed) {
        setDashboardError(failed.error.message);
        setDashboardLoading(false);
        return;
      }

      const revenue = (payments.data || []).reduce(
        (total, payment) => total + Number(payment.amount || 0),
        0
      );

      setDashboardStats([
        {
          ...initialStats[0],
          value: String(customers.count ?? 0)
        },
        {
          ...initialStats[1],
          value: String(captains.count ?? 0)
        },
        {
          ...initialStats[2],
          value: String(rides.count ?? 0)
        },
        {
          ...initialStats[3],
          value: money(revenue)
        }
      ]);

      setRecentRides(recent.data || []);
      setDashboardLoading(false);
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [session]);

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

    if (!allowed) {
      setPassword("");
    }

    setLoading(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setSession(null);
    setPassword("");
    setActive("overview");
    setRecentRides([]);
    setDashboardStats(initialStats);
  }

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
          <p style={{ color: "#64748b", marginTop: 0 }}>
            ADMIN PANEL
          </p>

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
            style={{
              ...loginButtonStyle,
              opacity: !isConfigured || loading ? 0.6 : 1
            }}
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
              className={`menu-item ${
                active === item.id ? "active" : ""
              }`}
              onClick={() => setActive(item.id)}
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

            <button
              className="outline-button"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </header>

        {active === "overview" ? (
          <>
            <section className="welcome-section">
              <div>
                <h2>Welcome to ZYVORA</h2>
                <p>Every Ride. Every Journey.</p>
              </div>
              <div className="welcome-symbol">Z</div>
            </section>

            {dashboardLoading && (
              <p>Loading live dashboard data...</p>
            )}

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
                          <td style={cellStyle}>{ride.ride_type}</td>
                          <td style={cellStyle}>{ride.pickup_address}</td>
                          <td style={cellStyle}>{ride.drop_address}</td>
                          <td style={cellStyle}>{ride.status}</td>
                          <td style={cellStyle}>
                            {money(ride.final_fare ?? ride.estimated_fare)}
                          </td>
                          <td style={cellStyle}>
                            {dateTime(ride.requested_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        ) : (
          <section className="content-card page-placeholder">
            <div className="empty-icon">{current?.icon}</div>
            <h2>{current?.label}</h2>
            <p>
              This management section is not connected yet.
              Its real database functions will be added next.
            </p>

            <button
              className="outline-button"
              onClick={() => setActive("overview")}
            >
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
  width: 54,
  height: 54,
  borderRadius: 15,
  display: "grid",
  placeItems: "center",
  background: "#172d49",
  color: "#ffffff",
  fontSize: 30,
  fontWeight: 800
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
