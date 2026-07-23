import React, { useState, useEffect } from "react";
import { 
  Lock, 
  Eye, 
  EyeOff, 
  Key, 
  ArrowRight, 
  ShieldAlert, 
  UserCheck, 
  Clock,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  Mail,
  User
} from "lucide-react";
import Logo from "./Logo";

interface PasscodeGateProps {
  onSuccess: () => void;
}

export default function PasscodeGate({ onSuccess }: PasscodeGateProps) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  
  // Field values
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [selectedRole, setSelectedRole] = useState("Inventory Officer");
  
  // Controls
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLockedOut, setIsLockedOut] = useState(false);
  const [lockoutTimer, setLockoutTimer] = useState(0);
  const [attemptsLeft, setAttemptsLeft] = useState(5);
  const [shake, setShake] = useState(false);
  const [time, setTime] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionSuccess, setActionSuccess] = useState(false);
  const [timeoutNotice, setTimeoutNotice] = useState<string | null>(null);

  // Check for session timeout notice on mount
  useEffect(() => {
    const notice = sessionStorage.getItem("hags_flora_timeout_notice");
    if (notice) {
      setTimeoutNotice(notice);
      sessionStorage.removeItem("hags_flora_timeout_notice");
    }
  }, []);

  // Keep a digital clock updated
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Countdown timer for security lockout
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isLockedOut && lockoutTimer > 0) {
      interval = setInterval(() => {
        setLockoutTimer((prev) => {
          if (prev <= 1) {
            setIsLockedOut(false);
            setAttemptsLeft(5);
            setError(null);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isLockedOut, lockoutTimer]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLockedOut || isSubmitting) return;

    if (!email.trim() || !password) {
      setError("Please fill in all credentials.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setError("Please enter a valid corporate email address (e.g. name@company.com).");
      setShake(true);
      setTimeout(() => setShake(false), 500);
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password
        })
      });

      const data = await res.json();

      if (res.ok) {
        setActionSuccess(true);
        // Save session token and profile data
        localStorage.setItem("hags_flora_session_token", data.token);
        localStorage.setItem("hags_flora_authenticated", "true");
        
        const profileData = {
          fullName: data.user.fullName,
          email: data.user.email,
          role: data.user.role,
          tin: "1000760922570",
          officeAddress: "Bole Sub City, Addis Ababa, Ethiopia"
        };
        localStorage.setItem("hags_flora_user_profile", JSON.stringify(profileData));
        localStorage.removeItem("hags_flora_user_profile_deleted");

        setTimeout(() => {
          onSuccess();
        }, 1200);
      } else {
        setShake(true);
        setTimeout(() => setShake(false), 500);

        const nextAttempts = attemptsLeft - 1;
        setAttemptsLeft(nextAttempts);

        if (nextAttempts <= 0) {
          setIsLockedOut(true);
          setLockoutTimer(30);
          setError("Security lock engaged. Too many failed attempts. Try again in 30 seconds.");
        } else {
          setError(data.error || `Incorrect login credentials. ${nextAttempts} attempts remaining.`);
        }
      }
    } catch (err) {
      console.error("Login failure:", err);
      setError("Failed to connect to the authentication server. Please check your connection.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!fullName.trim() || !email.trim() || !password) {
      setError("Please fill in all details.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setError("Please enter a valid corporate email address (e.g. name@company.com).");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
          role: selectedRole
        })
      });

      const data = await res.json();

      if (res.ok) {
        setActionSuccess(true);
        // Save session token and profile data
        localStorage.setItem("hags_flora_session_token", data.token);
        localStorage.setItem("hags_flora_authenticated", "true");
        
        const profileData = {
          fullName: data.user.fullName,
          email: data.user.email,
          role: data.user.role,
          tin: "1000760922570",
          officeAddress: "Bole Sub City, Addis Ababa, Ethiopia"
        };
        localStorage.setItem("hags_flora_user_profile", JSON.stringify(profileData));
        localStorage.removeItem("hags_flora_user_profile_deleted");

        setTimeout(() => {
          onSuccess();
        }, 1200);
      } else {
        setError(data.error || "An error occurred during account registration.");
      }
    } catch (err) {
      console.error("Signup failure:", err);
      setError("Failed to connect to the authentication server. Please check your connection.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="passcode-gate-container" className="min-h-screen bg-natural-bg flex flex-col items-center justify-between p-6 sm:p-12 relative overflow-hidden select-none">
      
      {/* Decorative Grid Background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#E6E4DD_1px,transparent_1px),linear-gradient(to_bottom,#E6E4DD_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-30 pointer-events-none"></div>

      {/* Header Bar */}
      <header className="w-full max-w-6xl flex justify-between items-center z-10 shrink-0">
        <div className="flex items-center gap-1.5 text-indigo-600 font-semibold text-xs tracking-wider uppercase">
          <span className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse"></span>
          Secure Server Node Online
        </div>
        <div className="flex items-center gap-2 text-xs font-mono font-bold text-natural-dark bg-white border border-natural-border px-3.5 py-1.5 rounded-full shadow-sm">
          <Clock className="w-3.5 h-3.5 text-indigo-500" />
          <span>{time || "12:00:00 PM"}</span>
        </div>
      </header>

      {/* Main Lock Form Card */}
      <div className="w-full max-w-md my-auto z-10">
        <div className={`bg-white rounded-[32px] border border-natural-border p-8 shadow-2xl space-y-6 transition-transform duration-300 ${shake ? 'scale-95 border-red-200' : ''}`}>
          
          {/* Logo Section */}
          <div className="flex flex-col items-center text-center space-y-4">
            <Logo size="lg" showText={false} />
            <div className="space-y-1">
              <h2 className="font-serif text-2xl font-bold tracking-tight text-natural-dark">
                Hags Flora Trading
              </h2>
              <p className="text-[10px] uppercase font-extrabold text-indigo-600 tracking-[0.2em] leading-none">
                Hotel Amenities & Supplies
              </p>
            </div>
            <span className="h-0.5 w-16 bg-natural-border rounded-full block"></span>
          </div>

          {/* Tab Selector */}
          {!actionSuccess && !isLockedOut && (
            <div className="flex bg-natural-light p-1 rounded-xl border border-natural-sand/50">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                  mode === "login" 
                    ? "bg-white text-indigo-700 shadow-sm border border-natural-border/30" 
                    : "text-natural-muted hover:text-natural-dark"
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                }}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                  mode === "signup" 
                    ? "bg-white text-indigo-700 shadow-sm border border-natural-border/30" 
                    : "text-natural-muted hover:text-natural-dark"
                }`}
              >
                Sign Up
              </button>
            </div>
          )}

          {actionSuccess ? (
            <div className="py-8 px-4 bg-indigo-50/50 border border-indigo-100 rounded-3xl flex flex-col items-center justify-center text-center space-y-4 animate-in fade-in duration-300">
              <CheckCircle2 className="w-12 h-12 text-indigo-500 animate-bounce" />
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-indigo-900 uppercase tracking-wide">Verification Succeeded</h3>
                <p className="text-xs text-indigo-600 font-medium leading-relaxed">
                  Initializing secure session token.<br />Loading Hags Flora ERP Stage...
                </p>
              </div>
            </div>
          ) : isLockedOut ? (
            <div className="py-6 px-4 bg-red-50/70 border border-red-100 rounded-3xl flex flex-col items-center justify-center text-center space-y-4 animate-pulse">
              <ShieldAlert className="w-10 h-10 text-red-600" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-red-700 uppercase tracking-wider">Terminal Temporarily Locked</p>
                <p className="text-xs text-red-600/90 font-medium leading-relaxed">
                  Security lockout engaged due to successive credential errors.
                </p>
              </div>
              <div className="text-3xl font-mono font-black text-red-700 bg-white border border-red-200 px-6 py-2 rounded-xl shadow-sm">
                00:{lockoutTimer < 10 ? `0${lockoutTimer}` : lockoutTimer}
              </div>
            </div>
          ) : mode === "login" ? (
            /* LOGIN MODE */
            <div className="space-y-4">
              <div className="text-center space-y-1.5">
                <h3 className="text-xs font-bold text-indigo-800 uppercase tracking-wider flex items-center justify-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-natural-muted" /> Protected ERP Workspace
                </h3>
                <p className="text-[11px] text-natural-muted leading-relaxed max-w-xs mx-auto">
                  Sign in to authorize your role and access product listings, pricing quotes, and stock ledgers.
                </p>
              </div>

              {timeoutNotice && (
                <div className="flex items-start gap-2.5 text-xs text-amber-900 bg-amber-50 border border-amber-200 p-3 rounded-2xl text-left leading-relaxed animate-in fade-in duration-200">
                  <Clock className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                  <div>
                    <p className="font-bold text-[10px] uppercase tracking-wider text-amber-800">Session Timed Out (60s)</p>
                    <p className="text-[10px] text-amber-700/90 mt-0.5">{timeoutNotice}</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleLogin} noValidate className="space-y-3.5">
                <div className="space-y-3">
                  {/* Email Input */}
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-natural-sand">
                      <Mail className="w-4 h-4" />
                    </span>
                    <input
                      id="login-email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      required
                      placeholder="Corporate Email Address"
                      value={email}
                      onChange={(e) => {
                        setError(null);
                        setEmail(e.target.value);
                      }}
                      className="w-full pl-11 pr-4 py-3 bg-natural-light border border-natural-border rounded-xl text-left font-sans text-xs font-semibold text-natural-dark focus:outline-none focus:border-indigo-500 placeholder:text-natural-sand transition"
                    />
                  </div>

                  {/* Password Input */}
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-natural-sand">
                      <Lock className="w-4 h-4" />
                    </span>
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      placeholder="Secure Passcode"
                      value={password}
                      onChange={(e) => {
                        setError(null);
                        setPassword(e.target.value);
                      }}
                      className="w-full pl-11 pr-12 py-3 bg-natural-light border border-natural-border rounded-xl text-left font-sans text-xs font-semibold text-natural-dark focus:outline-none focus:border-indigo-500 placeholder:text-natural-sand transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 p-1.5 text-natural-muted hover:text-natural-dark transition cursor-pointer"
                      title={showPassword ? "Hide Password" : "Show Password"}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="flex items-start gap-2 text-[10px] font-bold text-red-600 bg-red-50/70 border border-red-100 p-3 rounded-xl text-left leading-relaxed">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-natural-sand disabled:cursor-not-allowed text-white rounded-2xl text-xs font-extrabold uppercase tracking-widest transition flex items-center justify-center gap-2 shadow-md cursor-pointer mt-2"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Verifying Credentials...
                    </>
                  ) : (
                    <>
                      Verify Credentials <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </div>
          ) : (
            /* SIGNUP MODE */
            <div className="space-y-4">
              <div className="text-center space-y-1.5">
                <h3 className="text-xs font-bold text-indigo-800 uppercase tracking-wider flex items-center justify-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-500" /> Account Registration
                </h3>
                <p className="text-[11px] text-natural-muted leading-relaxed max-w-xs mx-auto">
                  Create your corporate profile below. Select your primary role assignment to configure your access scope.
                </p>
              </div>

              <form onSubmit={handleSignup} noValidate className="space-y-3.5">
                <div className="space-y-3">
                  {/* Full Name */}
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-natural-sand">
                      <User className="w-4 h-4" />
                    </span>
                    <input
                      id="signup-fullname"
                      name="fullname"
                      type="text"
                      autoComplete="name"
                      required
                      placeholder="Full Name"
                      value={fullName}
                      onChange={(e) => {
                        setError(null);
                        setFullName(e.target.value);
                      }}
                      className="w-full pl-11 pr-4 py-3 bg-natural-light border border-natural-border rounded-xl text-left font-sans text-xs font-semibold text-natural-dark focus:outline-none focus:border-indigo-500 placeholder:text-natural-sand transition"
                    />
                  </div>

                  {/* Email */}
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-natural-sand">
                      <Mail className="w-4 h-4" />
                    </span>
                    <input
                      id="signup-email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      required
                      placeholder="Corporate Email Address"
                      value={email}
                      onChange={(e) => {
                        setError(null);
                        setEmail(e.target.value);
                      }}
                      className="w-full pl-11 pr-4 py-3 bg-natural-light border border-natural-border rounded-xl text-left font-sans text-xs font-semibold text-natural-dark focus:outline-none focus:border-indigo-500 placeholder:text-natural-sand transition"
                    />
                  </div>

                  {/* Password */}
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-natural-sand">
                      <Lock className="w-4 h-4" />
                    </span>
                    <input
                      id="signup-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      placeholder="Secure Password (6+ chars)"
                      value={password}
                      onChange={(e) => {
                        setError(null);
                        setPassword(e.target.value);
                      }}
                      className="w-full pl-11 pr-12 py-3 bg-natural-light border border-natural-border rounded-xl text-left font-sans text-xs font-semibold text-natural-dark focus:outline-none focus:border-indigo-500 placeholder:text-natural-sand transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 p-1.5 text-natural-muted hover:text-natural-dark transition"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Role Dropdown (with requested roles removed!) */}
                  <div className="text-left space-y-1 pt-1">
                    <label className="block text-[9px] font-extrabold text-indigo-800 uppercase tracking-wider px-1">
                      Assign Workspace Role
                    </label>
                    <select
                      value={selectedRole}
                      onChange={(e) => setSelectedRole(e.target.value)}
                      className="w-full px-4 py-3 bg-white border border-natural-border rounded-xl text-xs font-bold text-natural-dark focus:outline-none focus:border-indigo-500 cursor-pointer shadow-sm"
                    >
                      <option value="System Administrator">System Administrator</option>
                      <option value="Inventory Officer">Inventory Officer</option>
                      <option value="Sales Manager">Sales Manager</option>
                    </select>
                  </div>
                </div>

                {error && (
                  <div className="flex items-start gap-2 text-[10px] font-bold text-red-600 bg-red-50/70 border border-red-100 p-3 rounded-xl text-left leading-relaxed">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-natural-sand disabled:cursor-not-allowed text-white rounded-2xl text-xs font-extrabold uppercase tracking-widest transition flex items-center justify-center gap-2 shadow-md cursor-pointer mt-2"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Registering Profile...
                    </>
                  ) : (
                    <>
                      Create ERP Account <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Security Disclaimer */}
      <footer className="w-full text-center text-[10px] text-natural-muted leading-relaxed font-medium z-10 shrink-0">
        Secure Node Session Encrypted via TLS 1.3 • Google Firestore cloud datastore backed
      </footer>
    </div>
  );
}
