
import { useEffect, useState } from "react";
import "./AdminDashboard.css";

const API_URL = "http://127.0.0.1:8000";
const TOKEN_KEY = "access_token";

export default function AdminDashboard({ user, onLogout }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOverview = async () => {
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem(TOKEN_KEY);

      
const fetchOverview = async () => {
  setLoading(true);
  setError("");

  try {
    const token = sessionStorage.getItem(TOKEN_KEY);

    const response = await fetch(`${API_URL}/admin/users`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.detail || "Unable to load dashboard data."
      );
    }

    setData({
      statistics: {
        total_users: result.total_users ?? 0,
      },
      recent_users: result.users ?? [],
    });
  } catch (err) {
    setError(err.message);
  } finally {
    setLoading(false);
  }
};


      if (!response.ok) {
        throw new Error(
          response.status === 403
            ? "Admin access denied."
            : "Unable to load dashboard data."
        );
      }

      const result = await response.json();
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  const stats = [
    {
      label: "Registered Users",
      value: data?.statistics?.total_users ?? 0,
      icon: "👥",
    },
    {
      label: "Total Projects",
      value: data?.statistics?.total_projects ?? 0,
      icon: "🏗️",
    },
    {
      label: "Safety Incidents",
      value: data?.statistics?.total_incidents ?? 0,
      icon: "⚠️",
    },
    {
      label: "PPE Violations",
      value: data?.statistics?.total_violations ?? 0,
      icon: "🦺",
    },
    {
      label: "Safety Alerts",
      value: data?.statistics?.total_alerts ?? 0,
      icon: "🔔",
    },
  ];

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span className="admin-brand-icon">S</span>
          <div>
            <h2>SiteGuard AI</h2>
            <p>Administration</p>
          </div>
        </div>

        <div className="admin-nav-title">MAIN MENU</div>

        <div className="admin-nav-item active">
          <span>▦</span> Overview
        </div>

        <div className="admin-nav-item">
          <span>👥</span> User Management
        </div>

        <div className="admin-nav-item">
          <span>🏗️</span> Project Monitoring
        </div>

        <div className="admin-nav-item">
          <span>⚠️</span> Safety Monitoring
        </div>

        <div className="admin-nav-item">
          <span>📊</span> Analytics
        </div>

        <div className="admin-sidebar-bottom">
          <div className="admin-role">ADMINISTRATOR</div>
          <button className="admin-logout" onClick={onLogout}>
            ↪ Sign Out
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div>
            <h1>Admin Overview</h1>
            <p>Construction Risk Intelligence Platform</p>
          </div>

          <div className="admin-header-right">
            <span className="admin-status">● System Dashboard</span>
            <div className="admin-user">
              <div className="admin-avatar">A</div>
              <div>
                <strong>{user?.email || "Administrator"}</strong>
                <small>Admin</small>
              </div>
            </div>
          </div>
        </header>

        <section className="admin-welcome">
          <div>
            <h2>Welcome, Administrator 👋</h2>
            <p>
              Monitor users, construction projects and platform-wide safety
              performance from one place.
            </p>
          </div>
          <button onClick={fetchOverview} disabled={loading}>
            ↻ {loading ? "Refreshing..." : "Refresh Data"}
          </button>
        </section>

        {error && (
          <div className="admin-error">
            {error}
            <button onClick={fetchOverview}>Retry</button>
          </div>
        )}

        <section className="admin-section">
          <div className="admin-section-heading">
            <div>
              <h2>Platform Statistics</h2>
              <p>Live information retrieved from PostgreSQL</p>
            </div>
          </div>

          <div className="admin-stats-grid">
            {stats.map((item) => (
              <div className="admin-stat-card" key={item.label}>
                <div className="admin-stat-top">
                  <span>{item.label}</span>
                  <span className="admin-stat-icon">{item.icon}</span>
                </div>
                <h3>
                  {loading && !data ? "—" : item.value}
                </h3>
                <small>Current total</small>
              </div>
            ))}
          </div>
        </section>

        <section className="admin-section admin-users-section">
          <div className="admin-section-heading">
            <div>
              <h2>Recently Registered Users</h2>
              <p>Latest accounts registered on SiteGuard AI</p>
            </div>
          </div>

          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>User ID</th>
                  <th>Email Address</th>
                  <th>Role</th>
                  <th>Registration Date</th>
                </tr>
              </thead>

              <tbody>
                {data?.recent_users?.length > 0 ? (
                  data.recent_users.map((item) => (
                    <tr key={item.id}>
                      <td>#{item.id}</td>
                      <td>{item.email}</td>
                      <td>
                        <span
                          className={
                            item.role === "admin"
                              ? "admin-role-badge"
                              : "user-role-badge"
                          }
                        >
                          {item.role}
                        </span>
                      </td>
                      <td>
                        {item.created_at
                          ? new Date(item.created_at).toLocaleDateString()
                          : "—"}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="admin-empty">
                      {loading ? "Loading users..." : "No users found."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="admin-footer">
          SiteGuard AI · Admin Control Panel
        </footer>
      </main>
    </div>
  );
}
