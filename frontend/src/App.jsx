import AdminDashboard from "./AdminDashboard";
import { useCallback, useEffect, useState } from "react";
import Dashboard from "./Dashboard";
import AuthPage from "./AuthPage";

const API_URL = "http://127.0.0.1:8000";
const TOKEN_KEY = "siteguard_access_token";

export default function App() {
  const [token, setToken] = useState(
    () => sessionStorage.getItem(TOKEN_KEY)
  );
  const [profile, setProfile] = useState(null);
  const [checkingSession, setCheckingSession] = useState(
    () => Boolean(sessionStorage.getItem(TOKEN_KEY))
  );

  const handleLogin = useCallback((accessToken, userProfile) => {
    sessionStorage.setItem(TOKEN_KEY, accessToken);
    setToken(accessToken);
    setProfile(userProfile);
    setCheckingSession(false);
  }, []);

  const handleLogout = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setProfile(null);
    setCheckingSession(false);
  }, []);

  // Verify a previously saved token when the app opens or reloads.
  useEffect(() => {
    if (!token) {
      setCheckingSession(false);
      return;
    }

    let cancelled = false;

    async function verifySession() {
      try {
        const response = await fetch(`${API_URL}/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Session expired");
        }

        const user = await response.json();

        if (!cancelled) {
          setProfile(user);
        }
      } catch {
        if (!cancelled) {
          sessionStorage.removeItem(TOKEN_KEY);
          setToken(null);
          setProfile(null);
        }
      } finally {
        if (!cancelled) {
          setCheckingSession(false);
        }
      }
    }

    setCheckingSession(true);
    verifySession();

    return () => {
      cancelled = true;
    };
  }, [token]);

  if (checkingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        Verifying your SiteGuard AI session...
      </main>
    );
  }

  if (!token || !profile) {
    return <AuthPage onLogin={handleLogin} />;
  }

  return (
    profile.role === "admin" ? (
  <AdminDashboard
    user={profile}
    onLogout={handleLogout}
  />
) : (
  <Dashboard
    user={profile}
    onLogout={handleLogout}
  />
)
  );
}
