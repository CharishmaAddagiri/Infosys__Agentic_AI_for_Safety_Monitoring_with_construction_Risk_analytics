
import { useState } from "react";

const API = "http://127.0.0.1:8000";

const features = [
  { icon: "camera", title: "AI Hazard Detection", lines: ["Real-time object", "detection with YOLO"] },
  { icon: "chart", title: "Risk Analytics", lines: ["Identify, assess", "and prioritize risks"] },
  { icon: "shield", title: "Safety Compliance", lines: ["Monitor PPE and", "safety violations"] },
  { icon: "users", title: "Site Intelligence", lines: ["Data-driven insights", "for better decisions"] },
];

function Icon({ name, size = 25 }) {
  const common = {
    width: size, height: size, viewBox: "0 0 24 24", fill: "none",
    stroke: "currentColor", strokeWidth: 1.8,
    strokeLinecap: "round", strokeLinejoin: "round",
    "aria-hidden": true,
  };

  const paths = {
    camera: <><path d="M14 4h-4L8 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-4z"/><circle cx="12" cy="13" r="3"/><path d="M19 3v4m-2-2h4"/></>,
    chart: <><path d="M4 20V13h4v7M10 20V8h4v12M16 20V4h4v16M2 20h20"/></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></>,
    users: <><circle cx="9" cy="8" r="4"/><path d="M2 21v-2a7 7 0 0 1 14 0v2z"/><path d="M16 4a4 4 0 0 1 0 8m2 3a6 6 0 0 1 4 6h-3"/></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
    eye: <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></>,
    eyeOff: <><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a16 16 0 0 1-3.2 4.1M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7"/></>,
    person: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
    people: <><circle cx="9" cy="8" r="4"/><path d="M2 21v-2a7 7 0 0 1 14 0v2M16 4a4 4 0 0 1 0 8m2 3a6 6 0 0 1 4 6"/></>,
    arrow: <><path d="M5 12h14m-7-7 7 7-7 7"/></>,
    helmet: <><path d="M3 14a9 9 0 0 1 18 0v2H3z"/><path d="M12 5v9m-9 2h18M7 17v2a5 5 0 0 0 10 0v-2"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
  };

  return <svg {...common}>{paths[name] || paths.shield}</svg>;
}

function GoogleMark() {
  return <svg viewBox="0 0 48 48" width="23" height="23" aria-hidden="true">
    <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z"/>
    <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z"/>
    <path fill="#FBBC05" d="M12.6 27.7a12 12 0 0 1 0-7.4V15H5.8a20 20 0 0 0 0 18Z"/>
    <path fill="#EA4335" d="M24 11.9c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 5.8 29.5 4 24 4A20 20 0 0 0 5.8 15l6.8 5.3c1.6-4.8 6.1-8.4 11.4-8.4Z"/>
  </svg>;
}

export default function AuthPage({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const isRegister = mode === "register";

  function changeMode(next) {
    setMode(next);
    setNotice(null);
    setPassword("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setNotice(null);
    const cleanEmail = email.trim().toLowerCase();

    if (password.length < 8) {
      setNotice({ type: "error", text: "Use at least 8 characters for your password." });
      return;
    }

    setBusy(true);

    try {
      if (isRegister) {
        const response = await fetch(`${API}/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: cleanEmail, password }),
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(typeof data.detail === "string" ? data.detail : "Account creation failed.");
        }

        setMode("login");
        setPassword("");
        setNotice({ type: "success", text: "Account created successfully. Please sign in." });
        return;
      }

      const form = new URLSearchParams();
      form.set("username", cleanEmail);
      form.set("password", password);

      const response = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(typeof data.detail === "string" ? data.detail : "Incorrect email or password.");
      }

      const meResponse = await fetch(`${API}/auth/me`, {
        headers: { Authorization: `Bearer ${data.access_token}` },
      });
      const profile = await meResponse.json();

      if (!meResponse.ok) throw new Error("Unable to verify your session.");

      // Keep the verified session available to the dashboard profile.
      localStorage.setItem("access_token", data.access_token);
      localStorage.setItem("user", JSON.stringify(profile));
      onLogin(data.access_token, profile);
    } catch (error) {
      setNotice({
        type: "error",
        text: error.message || "Could not connect to the server. Check that FastAPI is running.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid h-dvh min-h-0 grid-cols-1 overflow-hidden bg-[#10233d] text-white lg:grid-cols-[60.3%_39.7%]">
      {/* LEFT: Construction hero */}
      <section className="relative isolate flex h-dvh min-h-0 flex-col overflow-hidden px-6 pb-3 pt-5 sm:px-10 lg:px-[5%] lg:pb-4 lg:pt-[5.5%]">
        <div
          className="absolute inset-0 -z-20 bg-cover bg-center"
          style={{
  backgroundImage: "url('/siteguard-background.png')",
  backgroundSize: "cover",
  backgroundPosition: "center center",
  backgroundRepeat: "no-repeat",
}}
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#07162b]/80 via-[#0a1a30]/40 to-[#09182c]/25" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#020b17] via-transparent to-[#102744]/30" />

        <header className="flex items-center gap-5">
          <div className="text-emerald-400">
            <svg viewBox="0 0 72 82" className="h-[82px] w-[72px]" fill="none" stroke="currentColor" strokeWidth="4.5">
              <path d="M36 3 66 14v24c0 19-13 31-30 40C19 69 6 57 6 38V14Z"/>
              <path d="M18 36a18 18 0 0 1 36 0v9H18zM15 45h42M27 21l-3 12m21-12 3 12M20 49a16 16 0 0 0 32 0"/>
            </svg>
          </div>
          <div>
            <h1 className="whitespace-nowrap text-3xl font-bold tracking-tight sm:text-5xl">
              SiteGuard <span className="text-emerald-400">AI</span>
            </h1>
            <p className="mt-2 text-sm text-blue-100 sm:text-xl">
              Construction Risk Intelligence Platform
            </p>
          </div>
        </header>

        <div className="mt-5 h-[5px] w-20 shrink-0 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-500" />

        <div className="mt-4 max-w-[540px] shrink-0">
          <h2 className="text-[clamp(1.65rem,2.9vw,2.75rem)] font-bold leading-[1.18] tracking-tight">
            Safer Sites.
            <br />
            Smarter Decisions.
            <br />
            <span className="text-emerald-400">A Safer Tomorrow.</span>
          </h2>
          <p className="mt-3 max-w-[440px] text-sm leading-6 text-blue-100 sm:text-base sm:leading-6">
            AI-powered risk detection, real-time monitoring and actionable
            insights for safer, more efficient construction sites.
          </p>
        </div>

        {/* Detection-style annotations */}
        <div className="pointer-events-none absolute right-[5%] top-[31%] hidden md:block">
          <div className="rounded border border-emerald-400 bg-emerald-400/15 px-3 py-2 text-sm font-semibold text-emerald-300 shadow-lg">
            <span className="mr-2">✓</span>PPE Detected
          </div>
          <div className="ml-5 h-36 w-28 border-2 border-emerald-400/80" />
        </div>

        <div className="pointer-events-none absolute right-[2%] top-[42%] hidden md:block">
          <div className="rounded border border-red-400/70 bg-red-950/70 px-3 py-2 text-sm font-semibold text-red-400">
            ⚠ No Helmet
          </div>
          <div className="ml-5 h-20 w-14 border-2 border-red-400/80" />
        </div>

        {/* Four feature cards */}
        <div className="mt-auto grid shrink-0 grid-cols-2 gap-2 pt-3 xl:grid-cols-4">
          {features.map((feature) => (
            <article
              key={feature.title}
              className="min-h-0 rounded-xl border border-emerald-400/20 bg-[#061722]/80 p-3 shadow-xl backdrop-blur-md sm:p-4"
            >
              <div className="mb-2 text-emerald-400">
                <Icon name={feature.icon} size={31} />
              </div>
              <h3 className="text-sm font-bold leading-5 sm:text-base">{feature.title}</h3>
              <p className="mt-1 text-xs leading-4 text-blue-200 sm:text-sm sm:leading-5">
                {feature.lines.map((line) => <span key={line} className="block">{line}</span>)}
              </p>
            </article>
          ))}
        </div>

        {/* Bottom statistics */}
        <div className="mt-3 grid shrink-0 grid-cols-1 gap-2 sm:grid-cols-3">
          {[
            { icon: "helmet", title: "12+", caption: "Hazard Categories" },
            { icon: "chart", title: "Real-time", caption: "Risk Analysis" },
            { icon: "shield", title: "Safer", caption: "Construction Sites" },
          ].map((item) => (
            <div key={item.title} className="flex items-center gap-3 rounded-xl border border-blue-300/15 bg-[#091728]/85 px-3 py-2.5 sm:px-4 sm:py-3">
              <span className="text-emerald-400"><Icon name={item.icon} size={37} /></span>
              <div>
                <p className="text-lg font-bold">{item.title}</p>
                <p className="text-sm text-blue-200">{item.caption}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* RIGHT: Authentication */}
      <section className="flex h-dvh min-h-0 items-center justify-center overflow-hidden bg-gradient-to-br from-[#192f4e] to-[#0d1c32] px-3 py-2 sm:px-5 lg:px-[6%]">
        <div className="w-full max-w-[550px] rounded-[22px] border border-blue-300/10 bg-[#071427]/80 p-3 shadow-2xl shadow-black/30 sm:p-4 lg:p-4">
          <div className="grid grid-cols-2 rounded-xl border border-white/5 bg-[#12223c] p-1">
            <button type="button" onClick={() => changeMode("login")}
              className={`flex items-center justify-center gap-2 rounded-lg border-b-2 px-2 py-3 text-sm font-semibold sm:text-base ${!isRegister ? "border-blue-500 bg-[#1b3455] text-white shadow-[0_8px_25px_-16px_#3b82f6]" : "border-transparent text-blue-200 hover:bg-white/5"}`}>
              <Icon name="person" /> Sign In
            </button>
            <button type="button" onClick={() => changeMode("register")}
              className={`flex items-center justify-center gap-3 rounded-lg border-b-2 px-2 py-5 text-sm font-semibold sm:text-base ${isRegister ? "border-blue-500 bg-[#1b3455] text-white" : "border-transparent text-blue-200 hover:bg-white/5"}`}>
              <Icon name="people" /> Create Account
            </button>
          </div>

          <div className="px-1 pb-1 pt-4 sm:px-3 sm:pt-5">
            <h2 className="text-[clamp(1.4rem,2vw,2.1rem)] font-bold leading-tight">
              {isRegister ? "Create your " : "Welcome to "}
              <span className="text-emerald-400">SiteGuard AI</span>
            </h2>
            <p className="mt-2 text-sm leading-5 text-blue-200 sm:text-base sm:leading-6">
              {isRegister
                ? "Create an account to access your construction safety dashboard."
                : "Sign in to access your construction safety dashboard."}
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-3">
              <div>
                <label htmlFor="sg-email" className="mb-1.5 block text-sm font-medium sm:text-base">Email Address</label>
                <div className="flex items-center gap-4 rounded-xl border border-[#385071] bg-[#17263d] px-4 transition focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-400/15">
                  <span className="text-blue-200"><Icon name="mail" /></span>
                  <input id="sg-email" type="email" autoComplete="email" required maxLength={255}
                    value={email} onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none placeholder:text-blue-200/75 sm:text-base" />
                </div>
              </div>

              <div>
                <label htmlFor="sg-password" className="mb-2 block text-sm font-medium sm:text-base">Password</label>
                <div className="flex items-center gap-4 rounded-xl border border-[#385071] bg-[#17263d] px-4 transition focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-400/15">
                  <span className="text-blue-200"><Icon name="lock" /></span>
                  <input id="sg-password" type={showPassword ? "text" : "password"}
                    autoComplete={isRegister ? "new-password" : "current-password"}
                    required minLength={8} maxLength={128} value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isRegister ? "Create a password" : "Enter your password"}
                    className="min-w-0 flex-1 bg-transparent py-[17px] text-base outline-none placeholder:text-blue-200/75" />
                  <button type="button" aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((value) => !value)} className="text-blue-200 hover:text-white">
                    <Icon name={showPassword ? "eyeOff" : "eye"} />
                  </button>
                </div>
              </div>

              {!isRegister && (
                <>
                  <div className="flex justify-end">
                    <button type="button" onClick={() => setNotice({ type: "info", text: "Password recovery has not been configured yet." })}
                      className="text-sm text-sky-400 underline underline-offset-2 hover:text-sky-300">
                      Forgot password?
                    </button>
                  </div>
                  <label className="flex cursor-pointer items-center gap-3 text-sm text-blue-100">
                    <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)}
                      className="h-5 w-5 rounded accent-emerald-400" />
                    Remember me
                  </label>
                </>
              )}

              {notice && <div role="status" aria-live="polite"
                className={`rounded-lg border p-3 text-sm ${notice.type === "error" ? "border-red-400/30 bg-red-950/50 text-red-200" : notice.type === "success" ? "border-emerald-400/30 bg-emerald-950/40 text-emerald-200" : "border-sky-400/30 bg-sky-950/40 text-sky-200"}`}>
                {notice.text}
              </div>}

              <button type="submit" disabled={busy}
                className="flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-[#2de5b0] to-[#00c9a5] px-4 py-3.5 text-base font-bold text-[#03251f] shadow-lg shadow-emerald-950/30 transition hover:brightness-110 disabled:opacity-60">
                {busy ? "Please wait..." : isRegister ? "Create Account" : "Sign In"}
                {!busy && <Icon name="arrow" size={24} />}
              </button>
            </form>

            <div className="my-4 flex items-center gap-4 text-blue-200">
              <div className="h-px flex-1 bg-slate-500/60" />
              <span className="text-sm">OR</span>
              <div className="h-px flex-1 bg-slate-500/60" />
            </div>

            <button type="button"
              onClick={() => setNotice({ type: "info", text: "Google sign-in is a design preview. Google OAuth has not been configured." })}
              className="flex w-full items-center justify-center gap-3 rounded-xl border border-sky-300 bg-[#081525]/80 px-4 py-3 font-medium text-blue-50 transition hover:bg-[#142843]">
              <GoogleMark /> Continue with Google
            </button>

            <p className="mt-4 text-center text-sm leading-5 text-blue-200 sm:text-base">
              {isRegister ? "Already have an account?" : "Don’t have an account?"}{" "}
              <button type="button" onClick={() => changeMode(isRegister ? "login" : "register")}
                className="font-semibold text-emerald-400 hover:text-emerald-300">
                {isRegister ? "Sign In" : "Create Account"}
              </button>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
