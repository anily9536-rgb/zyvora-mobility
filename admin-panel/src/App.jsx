
import React, { useState } from "react";

const menuItems = [
  { id: "overview", label: "Overview", icon: "▦" },
  { id: "customers", label: "Customers", icon: "♙" },
  { id: "captains", label: "Captains", icon: "♧" },
  { id: "rides", label: "All Rides", icon: "↗" },
  { id: "payments", label: "Payments", icon: "₹" },
  { id: "support", label: "Support", icon: "?" },
  { id: "settings", label: "Settings", icon: "⚙" }
];

const stats = [
  { label: "Total Customers", value: "0", note: "Registered customers", icon: "♙" },
  { label: "Total Captains", value: "0", note: "Registered captains", icon: "♧" },
  { label: "Total Rides", value: "0", note: "All bookings", icon: "↗" },
  { label: "Total Revenue", value: "₹0", note: "Platform revenue", icon: "₹" }
];

export default function App() {
  const [active, setActive] = useState("overview");

  const current = menuItems.find((item) => item.id === active);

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
            <span>ZYVORA Admin</span>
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
              Dashboard Preview
            </span>
            <div className="top-avatar">A</div>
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

            <section className="stats-grid">
              {stats.map((stat) => (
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
                  <p>Latest ride activity will appear here.</p>
                </div>
                <button
                  className="outline-button"
                  onClick={() => setActive("rides")}
                >
                  View All
                </button>
              </div>

              <div className="empty-state">
                <div className="empty-icon">↗</div>
                <h3>No rides yet</h3>
                <p>Ride bookings will appear here when the platform is connected.</p>
              </div>
            </section>
          </>
        ) : (
          <section className="content-card page-placeholder">
            <div className="empty-icon">{current?.icon}</div>
            <h2>{current?.label}</h2>
            <p>
              This section is being prepared. Its data and management
              functions will be connected to the ZYVORA backend.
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
