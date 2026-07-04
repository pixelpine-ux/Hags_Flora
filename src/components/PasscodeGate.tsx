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
  Sparkles
} from "lucide-react";
import Logo from "./Logo";

interface PasscodeGateProps {
  onSuccess: () => void;
}

export default function PasscodeGate({ onSuccess }: PasscodeGateProps) {
  const [passcode, setPasscode] = useState("");
  const [showPasscode, setShowPasscode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLockedOut, setIsLockedOut] = useState(false);
  const [attemptsLeft, setAttemptsLeft] = useState(5);
  const [shake, setShake] = useState(false);
  const [time, setTime] = useState("");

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

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLockedOut) return;

    const trimmed = passcode.trim().toUpperCase();
    // Accept HAGS2026, 2026, or FLORA
    if (trimmed === "HAGS2026" || trimmed === "2026" || trimmed === "FLORA") {
      setError(null);
      localStorage.setItem("hags_flora_authenticated", "true");
      onSuccess();
    } else {
      setShake(true);
      setTimeout(() => setShake(false), 500);
      
      const nextAttempts = attemptsLeft - 1;
      setAttemptsLeft(nextAttempts);
      setPasscode("");

      if (nextAttempts <= 0) {
        setIsLockedOut(true);
        setError("Too many failed attempts. Security lock engaged for 30 seconds.");
        setTimeout(() => {
          setIsLockedOut(false);
          setAttemptsLeft(5);
          setError(null);
        }, 30000);
      } else {
        setError(`Incorrect passcode. ${nextAttempts} attempts remaining.`);
      }
    }
  };

  const handleKeyPress = (num: string) => {
    if (isLockedOut) return;
    setError(null);
    if (passcode.length < 8) {
      setPasscode(prev => prev + num);
    }
  };

  const handleClear = () => {
    if (isLockedOut) return;
    setPasscode("");
    setError(null);
  };

  return (
    <div id="passcode-gate-container" className="min-h-screen bg-natural-bg flex flex-col items-center justify-between p-6 sm:p-12 relative overflow-hidden select-none">
      
      {/* Absolute Decorative Grid Background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#E6E4DD_1px,transparent_1px),linear-gradient(to_bottom,#E6E4DD_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-30 pointer-events-none"></div>

      {/* Header bar of the lock screen */}
      <header className="w-full max-w-6xl flex justify-between items-center z-10 shrink-0">
        <div className="flex items-center gap-1.5 text-natural-accent font-semibold text-xs tracking-wider uppercase">
          <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
          Secure Server Node Online
        </div>
        <div className="flex items-center gap-2 text-xs font-mono font-bold text-natural-dark bg-white border border-natural-border px-3.5 py-1.5 rounded-full shadow-sm">
          <Clock className="w-3.5 h-3.5 text-natural-accent" />
          <span>{time || "12:00:00 PM"}</span>
        </div>
      </header>

      {/* Main Lock Form Card */}
      <div className="w-full max-w-md my-auto z-10">
        <div className={`bg-white rounded-[32px] border border-natural-border p-8 shadow-2xl space-y-8 transition-transform duration-300 ${shake ? 'animate-bounce' : ''}`}>
          
          {/* Logo Section */}
          <div className="flex flex-col items-center text-center space-y-4">
            <Logo size="lg" showText={false} />
            <div className="space-y-1">
              <h2 className="font-serif text-2xl font-bold tracking-tight text-natural-dark">
                Hags Flora Trading
              </h2>
              <p className="text-[10px] uppercase font-extrabold text-natural-accent tracking-[0.2em] leading-none">
                Hotel Amenities & Supplies
              </p>
            </div>
            <span className="h-0.5 w-16 bg-natural-border rounded-full block"></span>
          </div>

          {/* Secure Information Header */}
          <div className="text-center space-y-2">
            <h3 className="text-xs font-bold text-natural-accent uppercase tracking-wider flex items-center justify-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-natural-muted" /> Protected ERP Workspace
            </h3>
            <p className="text-[11px] text-natural-muted leading-relaxed max-w-xs mx-auto">
              This terminal is configured with Shared Access passcode controls. Log in to manage orders, products, and clients.
            </p>
          </div>

          {/* Passcode Form Input */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <input
                id="passcode-input-field"
                type={showPasscode ? "text" : "password"}
                placeholder="••••••••"
                value={passcode}
                onChange={(e) => {
                  setError(null);
                  setPasscode(e.target.value);
                }}
                disabled={isLockedOut}
                maxLength={12}
                autoFocus
                className={`w-full px-5 py-4 bg-natural-light border rounded-2xl text-center font-mono text-lg tracking-[0.25em] font-bold text-natural-dark focus:outline-none transition-all placeholder:text-natural-sand ${
                  error ? 'border-red-500 text-red-700 focus:ring-1 focus:ring-red-500' : 'border-natural-border focus:border-natural-accent'
                }`}
              />
              
              {/* Toggle show/hide button */}
              <button
                type="button"
                onClick={() => setShowPasscode(!showPasscode)}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-1.5 text-natural-muted hover:text-natural-dark transition cursor-pointer"
                title={showPasscode ? "Hide Passcode" : "Show Passcode"}
              >
                {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Error Message */}
            {error && (
              <div className="flex items-start gap-2 text-[10px] font-bold text-red-600 bg-red-50/70 border border-red-100 p-3 rounded-xl">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Quick Access Guide Badge / Hint */}
            <div className="p-3 bg-natural-light border border-natural-border-light rounded-2xl flex items-center justify-between text-[11px]">
              <span className="text-natural-muted font-semibold">Demo Passcode:</span>
              <code className="bg-natural-sand/20 border border-natural-border text-natural-dark font-mono font-bold px-2 py-0.5 rounded-lg select-all">
                HAGS2026
              </code>
            </div>

            {/* Submit Action */}
            <button
              type="submit"
              id="submit-passcode-btn"
              disabled={isLockedOut || passcode.length === 0}
              className="w-full py-3.5 bg-natural-primary hover:bg-natural-hover disabled:bg-natural-sand disabled:cursor-not-allowed text-white rounded-2xl text-xs font-extrabold uppercase tracking-widest transition flex items-center justify-center gap-2 shadow-md cursor-pointer"
            >
              Verify Credentials <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Numeric On-Screen Keypad for touchscreens/tablets */}
          <div className="grid grid-cols-3 gap-2">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => handleKeyPress(num)}
                disabled={isLockedOut}
                className="py-2.5 bg-natural-light hover:bg-natural-border-light border border-natural-border-light rounded-xl font-mono text-sm font-bold text-natural-dark transition active:scale-95 cursor-pointer"
              >
                {num}
              </button>
            ))}
            <button
              type="button"
              onClick={handleClear}
              disabled={isLockedOut}
              className="py-2.5 bg-red-50 hover:bg-red-100/70 border border-red-100 rounded-xl text-[10px] font-bold text-red-700 transition active:scale-95 cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => handleKeyPress("0")}
              disabled={isLockedOut}
              className="py-2.5 bg-natural-light hover:bg-natural-border-light border border-natural-border-light rounded-xl font-mono text-sm font-bold text-natural-dark transition active:scale-95 cursor-pointer"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => handleSubmit()}
              disabled={isLockedOut || passcode.length === 0}
              className="py-2.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-100 rounded-xl text-[10px] font-bold text-emerald-800 transition active:scale-95 cursor-pointer"
            >
              Enter
            </button>
          </div>

          {/* Personalization Info Card */}
          <div className="pt-2 border-t border-natural-border-light flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-natural-accent flex items-center justify-center text-xs text-white font-bold shadow-inner">
              MA
            </div>
            <div className="flex-1 min-w-0 text-left">
              <p className="text-[11px] font-bold text-natural-dark leading-tight">Mastewal Abebe</p>
              <p className="text-[9px] text-natural-muted font-medium">Senior Sales Architect & Custodian</p>
            </div>
            <div className="p-1.5 bg-natural-light border border-natural-border-light rounded-lg">
              <UserCheck className="w-3.5 h-3.5 text-natural-accent" />
            </div>
          </div>

        </div>
      </div>

      {/* Footer bar */}
      <footer className="w-full max-w-6xl text-center z-10 shrink-0">
        <p className="text-[10px] text-natural-muted font-mono tracking-wide">
          Hags Flora Trading PLC • Bole Sub City, Addis Ababa, Ethiopia • TIN: 1000760922570
        </p>
      </footer>

    </div>
  );
}
