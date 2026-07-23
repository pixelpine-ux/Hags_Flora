import React, { useState, useEffect } from "react";
import { 
  Building2, 
  User, 
  Bell, 
  RefreshCw, 
  AlertCircle,
  Sparkles,
  LogOut,
  Menu
} from "lucide-react";
import Sidebar from "./components/Sidebar";
import DashboardView from "./components/DashboardView";
import InventoryManager from "./modules/inventory/InventoryManager";
import QuotationManager from "./modules/quotation/QuotationManager";
import ClientsView from "./components/ClientsView";
import SuppliersView from "./components/SuppliersView";
import StockLogsView from "./components/StockLogsView";
import CalendarReportsView from "./components/CalendarReportsView";
import PasscodeGate from "./components/PasscodeGate";

import { 
  Product, 
  Client, 
  Supplier, 
  Quote, 
  StockLog, 
  DashboardStats 
} from "./types";

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem("hags_flora_authenticated") === "true";
  });
  const [currentTab, setCurrentTab] = useState("dashboard");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Core ERP State
  const [products, setProducts] = useState<Product[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [logs, setLogs] = useState<StockLog[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalProducts: 0,
    lowStockItems: 0,
    totalQuotes: 0,
    quoteValueAccepted: 0,
    quoteValuePending: 0
  });

  interface UserProfile {
    fullName: string;
    email: string;
    role: string;
    tin: string;
    officeAddress: string;
  }

  const DEFAULT_PROFILE: UserProfile = {
    fullName: "Mastewal Abebe",
    email: "iammastewal@gmail.com",
    role: "Senior Sales Architect & Custodian",
    tin: "1000760922570",
    officeAddress: "Bole Sub City, Addis Ababa, Ethiopia"
  };

  const [profile, setProfile] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem("hags_flora_user_profile");
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { return null; }
    }
    const deleted = localStorage.getItem("hags_flora_user_profile_deleted");
    if (deleted === "true") {
      return null;
    }
    return null; // Don't default if not logged in yet
  });

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState<UserProfile>({
    fullName: "",
    email: "",
    role: "",
    tin: "1000760922570",
    officeAddress: "Bole Sub City, Addis Ababa, Ethiopia"
  });

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [dismissedNotifications, setDismissedNotifications] = useState<string[]>([]);
  const [autoOpenAddProduct, setAutoOpenAddProduct] = useState(false);

  // Verify session on mount
  useEffect(() => {
    const verifySession = async () => {
      const token = localStorage.getItem("hags_flora_session_token");
      if (!token) {
        setIsAuthenticated(false);
        setLoading(false);
        return;
      }

      // 60-Second session timeout check on initial app startup/re-open
      const lastActiveStr = localStorage.getItem("hags_flora_last_active_time");
      if (lastActiveStr) {
        const lastActive = parseInt(lastActiveStr, 10);
        if (!isNaN(lastActive) && Date.now() - lastActive >= 60000) {
          localStorage.removeItem("hags_flora_session_token");
          localStorage.removeItem("hags_flora_user_profile");
          localStorage.removeItem("hags_flora_authenticated");
          localStorage.removeItem("hags_flora_last_active_time");
          sessionStorage.setItem("hags_flora_timeout_notice", "Your session timed out after 60 seconds of background pause or inactivity. Please log in again.");
          setIsAuthenticated(false);
          setLoading(false);
          return;
        }
      }

      try {
        const res = await fetch("/api/auth/verify", {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          }
        });

        if (res.ok) {
          const data = await res.json();
          const updatedProfile = {
            fullName: data.user.fullName,
            email: data.user.email,
            role: data.user.role,
            tin: "1000760922570",
            officeAddress: "Bole Sub City, Addis Ababa, Ethiopia"
          };
          localStorage.setItem("hags_flora_user_profile", JSON.stringify(updatedProfile));
          localStorage.setItem("hags_flora_authenticated", "true");
          localStorage.setItem("hags_flora_last_active_time", Date.now().toString());
          setProfile(updatedProfile);
          setIsAuthenticated(true);
        } else {
          localStorage.removeItem("hags_flora_session_token");
          localStorage.removeItem("hags_flora_user_profile");
          localStorage.removeItem("hags_flora_authenticated");
          localStorage.removeItem("hags_flora_last_active_time");
          setIsAuthenticated(false);
        }
      } catch (err) {
        console.error("Session verification failed:", err);
      } finally {
        setLoading(false);
      }
    };

    verifySession();
  }, []);

  // Fetch all core datasets
  const fetchAllData = async () => {
    setLoading(true);
    setError(null);
    const token = localStorage.getItem("hags_flora_session_token");
    const headers = {
      "Authorization": `Bearer ${token || ""}`
    };

    try {
      const [pRes, cRes, sRes, qRes, lRes, statRes] = await Promise.all([
        fetch("/api/products", { headers }),
        fetch("/api/clients", { headers }),
        fetch("/api/suppliers", { headers }),
        fetch("/api/quotes", { headers }),
        fetch("/api/stock-logs", { headers }),
        fetch("/api/dashboard-stats", { headers })
      ]);

      if (!pRes.ok || !cRes.ok || !sRes.ok || !qRes.ok || !lRes.ok || !statRes.ok) {
        throw new Error("Failed to synchronize with Hags Flora ERP database server.");
      }

      const pData = await pRes.json();
      const cData = await cRes.json();
      const sData = await sRes.json();
      const qData = await qRes.json();
      const lData = await lRes.json();
      const statData = await statRes.json();

      setProducts(pData);
      setClients(cData);
      setSuppliers(sData);
      setQuotes(qData);
      setLogs(lData);
      setStats(statData);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected synchronization error occurred.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchAllData();
    }
  }, [isAuthenticated]);

  // Sync Stats helper
  const syncStats = async () => {
    const token = localStorage.getItem("hags_flora_session_token");
    try {
      const res = await fetch("/api/dashboard-stats", {
        headers: {
          "Authorization": `Bearer ${token || ""}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (e) {
      console.error("Failed to update stats summary", e);
    }
  };

  // ----------------------------------------------------
  // ERP Actions
  // ----------------------------------------------------

  const handleAddProduct = async (prod: Omit<Product, "id" | "createdAt">) => {
    const token = localStorage.getItem("hags_flora_session_token");
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token || ""}`
        },
        body: JSON.stringify(prod)
      });
      if (!res.ok) throw new Error("Could not register product SKU.");
      
      await fetchAllData();
    } catch (e: any) {
      alert(e.message || "Operation failed.");
    }
  };

  const handleUpdateProduct = async (id: string, prod: Partial<Product>) => {
    const token = localStorage.getItem("hags_flora_session_token");
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token || ""}`
        },
        body: JSON.stringify(prod)
      });
      if (!res.ok) throw new Error("Could not update product details.");
      
      await fetchAllData();
    } catch (e: any) {
      alert(e.message || "Operation failed.");
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const token = localStorage.getItem("hags_flora_session_token");
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token || ""}`
        }
      });
      if (!res.ok) throw new Error("Could not delete product SKU from directory.");
      
      await fetchAllData();
    } catch (e: any) {
      alert(e.message || "Operation failed.");
    }
  };

  const handleAdjustStock = async (productId: string, change: number, reason: string) => {
    const token = localStorage.getItem("hags_flora_session_token");
    try {
      const res = await fetch("/api/products/stock-adjust", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token || ""}`
        },
        body: JSON.stringify({ productId, change, reason })
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Could not execute stock movement.");
      }
      
      await fetchAllData();
    } catch (e: any) {
      alert(e.message || "Operation failed.");
    }
  };

  const handleAddQuote = async (quote: Omit<Quote, "id" | "quoteNumber">) => {
    const token = localStorage.getItem("hags_flora_session_token");
    try {
      const res = await fetch("/api/quotes", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token || ""}`
        },
        body: JSON.stringify(quote)
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Could not write corporate quotation.");
      }
      
      await fetchAllData();
    } catch (e: any) {
      alert(e.message || "Operation failed.");
    }
  };

  const handleUpdateQuote = async (id: string, quote: Partial<Quote>) => {
    const token = localStorage.getItem("hags_flora_session_token");
    try {
      const res = await fetch(`/api/quotes/${id}`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token || ""}`
        },
        body: JSON.stringify(quote)
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Could not transition quotation status.");
      }
      
      await fetchAllData();
    } catch (e: any) {
      alert(e.message || "Operation failed.");
    }
  };

  const handleAddClient = async (client: Omit<Client, "id">) => {
    const token = localStorage.getItem("hags_flora_session_token");
    try {
      const res = await fetch("/api/clients", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token || ""}`
        },
        body: JSON.stringify(client)
      });
      if (!res.ok) throw new Error("Could not register client hotel.");
      
      await fetchAllData();
    } catch (e: any) {
      alert(e.message || "Operation failed.");
    }
  };

  const handleAddSupplier = async (supplier: Omit<Supplier, "id">) => {
    const token = localStorage.getItem("hags_flora_session_token");
    try {
      const res = await fetch("/api/suppliers", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token || ""}`
        },
        body: JSON.stringify(supplier)
      });
      if (!res.ok) throw new Error("Could not onboard vendor supplier.");
      
      await fetchAllData();
    } catch (e: any) {
      alert(e.message || "Operation failed.");
    }
  };

  // ----------------------------------------------------
  // Dynamic Views router
  // ----------------------------------------------------
  const renderView = () => {
    switch (currentTab) {
      case "dashboard":
        return (
          <DashboardView
            stats={stats}
            products={products}
            quotes={quotes}
            logs={logs}
            onNavigate={(tab) => setCurrentTab(tab)}
            onQuickRestock={(productId, amount) => {
              handleAdjustStock(productId, amount, "Quick restock from Dashboard");
            }}
            onAddProductClick={() => {
              setAutoOpenAddProduct(true);
              setCurrentTab("inventory");
            }}
          />
        );
      case "inventory":
        return (
          <InventoryManager
            products={products}
            suppliers={suppliers}
            onAddProduct={handleAddProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
            onAdjustStock={handleAdjustStock}
            autoOpenAdd={autoOpenAddProduct}
            onClearAutoOpenAdd={() => setAutoOpenAddProduct(false)}
          />
        );
      case "quotations":
        return (
          <QuotationManager
            quotes={quotes}
            products={products}
            clients={clients}
            onAddQuote={handleAddQuote}
            onUpdateQuote={handleUpdateQuote}
          />
        );
      case "clients":
        return (
          <ClientsView
            clients={clients}
            onAddClient={handleAddClient}
          />
        );
      case "suppliers":
        return (
          <SuppliersView
            suppliers={suppliers}
            onAddSupplier={handleAddSupplier}
          />
        );
      case "logs":
        return (
          <StockLogsView
            logs={logs}
          />
        );
      case "calendar":
        return (
          <CalendarReportsView
            quotes={quotes}
            logs={logs}
            products={products}
          />
        );
      default:
        return <div className="text-sm p-8 text-slate-400">View under active construction.</div>;
    }
  };

  // Determine low stock count for sidebar notification badge
  const lowStockCount = products.filter(p => p.quantity <= p.minStock).length;

  // Dynamic notification items based on active system states
  const systemNotifications = [
    ...products.filter(p => p.quantity <= p.minStock).map(p => ({
      id: `low-stock-${p.id}`,
      type: "warning",
      title: "Low Stock Alert",
      message: `${p.name} is critically low (${p.quantity} ${p.unit} remaining).`,
      timestamp: "Immediate Action Required"
    })),
    ...quotes.filter(q => q.status === "Draft" || q.status === "Sent").slice(0, 3).map(q => ({
      id: `pending-quote-${q.id}`,
      type: "info",
      title: "Active Quotation",
      message: `Quote #${q.quoteNumber} for ${q.clientName} is awaiting client acceptance.`,
      timestamp: `Valid until ${new Date(q.validUntil).toLocaleDateString()}`
    })),
    ...logs.slice(0, 3).map(l => ({
      id: `recent-log-${l.id}`,
      type: "success",
      title: "Stock Adjustment",
      message: `${l.change > 0 ? 'Received' : 'Dispatched'} ${Math.abs(l.change)} units of ${l.productName}.`,
      timestamp: new Date(l.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }))
  ].filter(n => !dismissedNotifications.includes(n.id));

  const handleAuthSuccess = () => {
    localStorage.setItem("hags_flora_last_active_time", Date.now().toString());
    const saved = localStorage.getItem("hags_flora_user_profile");
    if (saved) {
      try {
        setProfile(JSON.parse(saved));
      } catch (e) {
        setProfile(null);
      }
    } else {
      const deleted = localStorage.getItem("hags_flora_user_profile_deleted");
      if (deleted === "true") {
        setProfile(null);
      } else {
        setProfile(null);
      }
    }
    setIsAuthenticated(true);
  };

  const handleLogout = async (reason?: string) => {
    const token = localStorage.getItem("hags_flora_session_token");
    if (token) {
      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
          }
        });
      } catch (err) {
        console.error("Logout request error:", err);
      }
    }
    localStorage.removeItem("hags_flora_session_token");
    localStorage.removeItem("hags_flora_user_profile");
    localStorage.removeItem("hags_flora_authenticated");
    localStorage.removeItem("hags_flora_last_active_time");
    if (reason) {
      sessionStorage.setItem("hags_flora_timeout_notice", reason);
    }
    setIsAuthenticated(false);
    setIsProfileOpen(false);
  };

  // 60-Second Inactivity & App Background Session Timeout Monitor
  useEffect(() => {
    if (!isAuthenticated) return;

    const TIMEOUT_MS = 60000; // 60 seconds

    const updateLastActive = () => {
      localStorage.setItem("hags_flora_last_active_time", Date.now().toString());
    };

    updateLastActive();

    let throttleTimer: NodeJS.Timeout | null = null;
    const handleUserActivity = () => {
      if (!throttleTimer) {
        updateLastActive();
        throttleTimer = setTimeout(() => {
          throttleTimer = null;
        }, 1000);
      }
    };

    const activityEvents = ["pointerdown", "keydown", "touchstart", "scroll", "mousemove"];
    activityEvents.forEach(evt => {
      window.addEventListener(evt, handleUserActivity, { passive: true });
    });

    const checkSessionTimeout = () => {
      const lastActiveStr = localStorage.getItem("hags_flora_last_active_time");
      if (!lastActiveStr) return;
      const lastActive = parseInt(lastActiveStr, 10);
      if (isNaN(lastActive)) return;

      if (Date.now() - lastActive >= TIMEOUT_MS) {
        handleLogout("Your session timed out after 60 seconds of background pause or inactivity. Please log in again.");
      }
    };

    // Periodically verify session timeout every second
    const interval = setInterval(checkSessionTimeout, 1000);

    // Re-verify immediately when coming back from background / switching tabs
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        checkSessionTimeout();
      } else {
        updateLastActive();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("focus", handleVisibilityOrFocus);
    window.addEventListener("pagehide", updateLastActive);

    return () => {
      activityEvents.forEach(evt => {
        window.removeEventListener(evt, handleUserActivity);
      });
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      window.removeEventListener("pagehide", updateLastActive);
      clearInterval(interval);
      if (throttleTimer) clearTimeout(throttleTimer);
    };
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return <PasscodeGate onSuccess={handleAuthSuccess} />;
  }

  return (
    <div id="app-root-layout" className="flex h-screen bg-natural-bg overflow-hidden font-sans text-natural-dark animate-in fade-in duration-200">
      
      {/* Sidebar Navigation */}
      <Sidebar 
        currentTab={currentTab} 
        setCurrentTab={setCurrentTab} 
        lowStockCount={lowStockCount} 
        onShowUserInfo={() => setIsProfileOpen(true)}
        isOpenOnMobile={isMobileSidebarOpen}
        onClose={() => setIsMobileSidebarOpen(false)}
        profile={profile}
      />

      {/* Main Panel */}
      <div id="main-content-layout" className="flex-1 flex flex-col h-screen overflow-hidden">
        
        {/* Header Bar */}
        <header id="main-header" className="h-16 sm:h-20 bg-white/60 backdrop-blur-sm border-b border-natural-border flex items-center justify-between px-3 sm:px-8 shrink-0">
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Mobile Sidebar Hamburger Toggle */}
            <button
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden p-1.5 sm:p-2 hover:bg-natural-light text-natural-muted hover:text-natural-accent rounded-xl transition cursor-pointer"
              title="Open Menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Building2 className="h-4 w-4 sm:h-5 sm:w-5 text-natural-accent shrink-0" />
              <h1 className="text-sm sm:text-lg font-serif text-natural-dark tracking-tight">
                Hags Flora ERP
              </h1>
            </div>
            <span className="hidden sm:inline-block h-4 w-px bg-natural-border"></span>
            <span className="hidden sm:inline-block text-[11px] font-mono text-natural-muted">
              Addis Ababa Time: {new Date().toLocaleDateString("en-US", { weekday: 'short', month: 'short', day: 'numeric' })}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            {/* Sync trigger */}
            <button 
              id="refresh-sync-btn"
              onClick={fetchAllData}
              disabled={loading}
              className="p-1.5 hover:bg-natural-light text-natural-muted hover:text-natural-accent rounded-xl transition cursor-pointer"
              title="Sync with Server"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-natural-accent' : ''}`} />
            </button>

            {/* Notification indicators */}
            <div className="relative">
              <button 
                id="notification-bell-btn"
                onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                className="p-1.5 text-natural-muted hover:bg-natural-light hover:text-natural-accent rounded-xl block cursor-pointer relative"
                title="System Notifications"
              >
                <Bell className="h-4 w-4" />
                {systemNotifications.length > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-rose-500 rounded-full animate-bounce"></span>
                )}
              </button>

              {/* Notification Popover Dropdown */}
              {isNotificationsOpen && (
                <>
                  {/* Fixed Backdrop for touch dismissal outside popover */}
                  <div 
                    className="fixed inset-0 z-40 bg-black/10 sm:bg-transparent" 
                    onClick={() => setIsNotificationsOpen(false)} 
                  />
                  <div 
                    id="notifications-popover"
                    className="fixed sm:absolute top-16 sm:top-auto right-3 sm:right-0 mt-0 sm:mt-3 w-[calc(100vw-1.5rem)] sm:w-80 max-w-sm bg-white border border-natural-border rounded-2xl shadow-2xl sm:shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-3 duration-200"
                  >
                    <div className="p-3.5 sm:p-4 bg-natural-light/70 border-b border-natural-border flex items-center justify-between">
                      <span className="text-xs font-bold text-natural-dark uppercase tracking-wider">System Alerts</span>
                      <span className="text-[10px] bg-natural-accent/15 text-natural-accent px-2 py-0.5 rounded-full font-bold">
                        {systemNotifications.length} Active
                      </span>
                    </div>

                    <div className="max-h-72 overflow-y-auto divide-y divide-natural-border-light">
                      {systemNotifications.length > 0 ? (
                        systemNotifications.map(item => {
                          let iconBg = "bg-amber-50 text-amber-600 border-amber-100";
                          if (item.type === "success") iconBg = "bg-emerald-50 text-emerald-600 border-emerald-100";
                          if (item.type === "info") iconBg = "bg-blue-50 text-blue-600 border-blue-100";

                          return (
                            <div key={item.id} className="p-3.5 hover:bg-natural-light/35 transition flex items-start gap-3 relative group text-left">
                              <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border text-[10px] ${iconBg}`}>
                                {item.type === "warning" ? "⚠️" : item.type === "success" ? "✓" : "ℹ"}
                              </span>
                              <div className="flex-1 min-w-0 pr-6">
                                <h5 className="text-[11px] font-bold text-natural-dark leading-tight">{item.title}</h5>
                                <p className="text-[10px] text-natural-muted mt-0.5 leading-relaxed">{item.message}</p>
                                <span className="text-[9px] text-natural-accent/80 font-semibold block mt-1 font-mono uppercase tracking-tight">{item.timestamp}</span>
                              </div>
                              
                              {/* Dismiss button */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDismissedNotifications(prev => [...prev, item.id]);
                                }}
                                className="absolute top-3 right-2.5 text-natural-muted hover:text-red-500 hover:bg-red-50 p-1.5 rounded-md transition opacity-100 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                                title="Dismiss Alert"
                              >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/>
                                </svg>
                              </button>
                            </div>
                          );
                        })
                      ) : (
                        <div className="p-8 text-center text-natural-muted font-serif italic text-xs">
                          All clear! No current pending system alerts.
                        </div>
                      )}
                    </div>

                    {systemNotifications.length > 0 && (
                      <div className="bg-natural-light/40 p-2.5 border-t border-natural-border text-center">
                        <button 
                          onClick={() => {
                            setDismissedNotifications(prev => [
                              ...prev, 
                              ...systemNotifications.map(n => n.id)
                            ]);
                          }}
                          className="text-[10px] text-natural-accent hover:underline font-bold tracking-wider uppercase cursor-pointer"
                        >
                          Clear All Notifications
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <span className="h-6 w-px bg-natural-border"></span>

            {/* Profile */}
            <div 
              onClick={() => {
                if (!profile) {
                  setProfileForm({
                    fullName: "",
                    email: "",
                    role: "",
                    tin: "",
                    officeAddress: ""
                  });
                  setIsEditingProfile(true);
                } else {
                  setIsEditingProfile(false);
                }
                setIsProfileOpen(true);
              }}
              className="flex items-center gap-2.5 hover:bg-natural-light/50 px-3 py-1.5 rounded-2xl cursor-pointer transition select-none"
              title="View your Security Profile"
            >
              <div className="h-8 w-8 rounded-full bg-natural-accent flex items-center justify-center text-white font-bold text-xs shadow-inner uppercase">
                {profile ? profile.fullName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) : "SP"}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-xs font-bold text-natural-dark truncate max-w-[120px]">{profile ? profile.fullName : "Set Up Profile"}</p>
                <p className="text-[10px] text-natural-muted font-semibold tracking-wider uppercase truncate max-w-[120px]">{profile ? profile.role : "Administrator"}</p>
              </div>
            </div>

            <span className="h-6 w-px bg-natural-border"></span>

            {/* Quick Lock/Logout Button */}
            <button 
              onClick={handleLogout}
              className="p-1.5 hover:bg-red-50 text-natural-muted hover:text-red-600 rounded-xl transition cursor-pointer"
              title="Lock Terminal (Sign Out)"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Content View Area */}
        <main id="main-view-stage" className="flex-1 overflow-y-auto p-3 sm:p-6 lg:p-8">
          
          {loading && products.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center gap-3">
              <RefreshCw className="h-8 w-8 text-natural-accent animate-spin" />
              <p className="text-xs text-natural-muted font-semibold uppercase tracking-wider">Synchronizing ERP Ledger State...</p>
            </div>
          ) : error ? (
            <div className="max-w-md mx-auto mt-20 p-6 bg-red-50 border border-red-200 rounded-[32px] text-center space-y-4">
              <div className="h-12 w-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
                <AlertCircle className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-serif font-bold text-slate-800">ERP Sync Failure</h3>
              <p className="text-xs text-slate-500 leading-relaxed">{error}</p>
              <button 
                onClick={fetchAllData}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-full text-xs font-bold transition cursor-pointer"
              >
                Retry Synch
              </button>
            </div>
          ) : (
            <div className="max-w-7xl mx-auto animate-in fade-in duration-200">
              {renderView()}
            </div>
          )}

        </main>
      </div>

      {/* User Info Details & Security Profile Modal */}
      {isProfileOpen && (
        <div id="user-profile-modal" className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-[32px] border border-natural-border shadow-2xl max-w-lg w-full overflow-hidden animate-in zoom-in-95 duration-200">
            
            {/* Modal Header banner */}
            <div className="bg-natural-primary p-8 text-white relative">
              <button 
                onClick={() => setIsProfileOpen(false)}
                className="absolute top-6 right-6 text-white/70 hover:text-white p-1 hover:bg-white/10 rounded-xl transition cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/>
                </svg>
              </button>

              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-full bg-natural-accent flex items-center justify-center text-white font-bold text-2xl shadow-md border-2 border-white/20 uppercase">
                  {profile ? profile.fullName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) : "SP"}
                </div>
                <div>
                  <span className="px-2 py-0.5 bg-natural-accent/30 text-white text-[10px] font-bold rounded-full uppercase tracking-wider">
                    {profile ? "System Profile" : "Unconfigured Profile"}
                  </span>
                  <h3 className="text-xl font-serif font-bold text-white mt-1">
                    {profile ? profile.fullName : "Set Up Profile"}
                  </h3>
                  <p className="text-xs text-natural-muted font-medium mt-0.5">
                    {profile ? profile.role : "Define your ERP workspace role"}
                  </p>
                </div>
              </div>
            </div>

            {/* Modal Body / Information Grid or Form */}
            {profile === null || isEditingProfile ? (
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!profileForm.fullName.trim() || !profileForm.email.trim() || !profileForm.role.trim() || !profileForm.tin.trim() || !profileForm.officeAddress.trim()) {
                    alert("All fields, including Corporate TIN, are required to configure your profile.");
                    return;
                  }
                  localStorage.setItem("hags_flora_user_profile", JSON.stringify(profileForm));
                  localStorage.setItem("hags_flora_user_profile_deleted", "false");
                  setProfile(profileForm);
                  setIsEditingProfile(false);
                }}
                className="p-8 space-y-4"
              >
                <h4 className="text-[10px] uppercase font-bold tracking-wider text-natural-accent border-b border-natural-border pb-2">
                  Configure Admin / Representative Credentials
                </h4>

                <div className="space-y-3.5 text-xs text-natural-dark">
                  <div>
                    <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Full Name</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. Mastewal Abebe"
                      value={profileForm.fullName}
                      onChange={(e) => setProfileForm(prev => ({ ...prev, fullName: e.target.value }))}
                      className="w-full px-3 py-2 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Email Address</label>
                    <input 
                      type="email" 
                      required
                      placeholder="e.g. info@hagsflora.com"
                      value={profileForm.email}
                      onChange={(e) => setProfileForm(prev => ({ ...prev, email: e.target.value }))}
                      className="w-full px-3 py-2 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Role / Scope Description</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. Senior Sales Architect & Custodian"
                      value={profileForm.role}
                      onChange={(e) => setProfileForm(prev => ({ ...prev, role: e.target.value }))}
                      className="w-full px-3 py-2 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Corporate TIN</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. 1000760922570"
                      value={profileForm.tin}
                      onChange={(e) => setProfileForm(prev => ({ ...prev, tin: e.target.value }))}
                      className="w-full px-3 py-2 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Office / Physical Address</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. Bole Sub City, Addis Ababa, Ethiopia"
                      value={profileForm.officeAddress}
                      onChange={(e) => setProfileForm(prev => ({ ...prev, officeAddress: e.target.value }))}
                      className="w-full px-3 py-2 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-natural-border">
                  {profile !== null && (
                    <button
                      type="button"
                      onClick={() => setIsEditingProfile(false)}
                      className="px-4 py-2 border border-natural-border text-natural-dark text-xs font-bold rounded-full transition hover:bg-natural-light"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    className="px-5 py-2 bg-natural-accent text-white text-xs font-bold rounded-full transition hover:opacity-90"
                  >
                    Save Profile
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-8 space-y-6">
                <h4 className="text-[10px] uppercase font-bold tracking-wider text-natural-accent border-b border-natural-border pb-2 flex justify-between items-center">
                  <span>Corporate Credentials & Clearance</span>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => {
                        setProfileForm(profile);
                        setIsEditingProfile(true);
                      }}
                      className="text-[9px] bg-natural-light border border-natural-border text-natural-dark px-2 py-1 rounded-md hover:bg-natural-border-light transition font-bold"
                    >
                      Edit Profile
                    </button>
                    <button 
                      onClick={async () => {
                        if (confirm("Are you sure you want to permanently delete your user profile and all identity data? This will clear all personal records from the database and sign you out.")) {
                          const token = localStorage.getItem("hags_flora_session_token");
                          if (token) {
                            try {
                              await fetch("/api/auth/delete-profile", {
                                method: "POST",
                                headers: { 
                                  "Content-Type": "application/json",
                                  "Authorization": `Bearer ${token}`
                                }
                              });
                            } catch (err) {
                              console.error("Backend delete profile error:", err);
                            }
                          }

                          localStorage.removeItem("hags_flora_user_profile");
                          localStorage.setItem("hags_flora_user_profile_deleted", "true");
                          localStorage.removeItem("hags_flora_session_token");
                          localStorage.removeItem("hags_flora_authenticated");
                          
                          setProfile(null);
                          setProfileForm({
                            fullName: "",
                            email: "",
                            role: "",
                            tin: "1000760922570",
                            officeAddress: "Bole Sub City, Addis Ababa, Ethiopia"
                          });
                          setIsAuthenticated(false);
                          setIsProfileOpen(false);
                        }
                      }}
                      className="text-[9px] bg-red-50 border border-red-100 text-red-700 px-2 py-1 rounded-md hover:bg-red-100 transition font-bold"
                    >
                      Remove Profile
                    </button>
                  </div>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6 text-xs">
                  <div>
                    <span className="text-natural-muted block mb-0.5 text-[10px] uppercase font-bold">Full Name</span>
                    <strong className="text-natural-dark">{profile.fullName}</strong>
                  </div>

                  <div>
                    <span className="text-natural-muted block mb-0.5 text-[10px] uppercase font-bold">Email Address</span>
                    <strong className="text-natural-dark font-mono">{profile.email}</strong>
                  </div>

                  <div>
                    <span className="text-natural-muted block mb-0.5 text-[10px] uppercase font-bold">Role & Scope</span>
                    <strong className="text-natural-dark">{profile.role}</strong>
                  </div>

                  <div>
                    <span className="text-natural-muted block mb-0.5 text-[10px] uppercase font-bold">Corporate TIN</span>
                    <strong className="text-natural-dark font-mono">{profile.tin}</strong>
                  </div>

                  <div>
                    <span className="text-natural-muted block mb-0.5 text-[10px] uppercase font-bold">Office Address</span>
                    <strong className="text-natural-dark">{profile.officeAddress}</strong>
                  </div>

                  <div>
                    <span className="text-natural-muted block mb-0.5 text-[10px] uppercase font-bold">Database Persistence</span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <strong className="text-natural-dark font-serif">Google Firestore Cloud</strong>
                    </div>
                  </div>
                </div>

                {/* Status footer inside card */}
                <div className="bg-natural-light/50 p-4 rounded-2xl border border-natural-border flex gap-3 text-[11px] text-natural-muted leading-relaxed">
                  <svg className="w-5 h-5 text-natural-accent shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
                  </svg>
                  <p>
                    Your current session is secured. You have authorized privileges to commit changes to the inventory, issue hotel quotes, and audit stock levels.
                  </p>
                </div>

                {/* Modal Actions */}
                <div className="bg-natural-light/30 border-t border-natural-border px-0 pt-4 flex justify-between items-center">
                  <button 
                    type="button"
                    onClick={handleLogout}
                    className="px-5 py-2.5 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold rounded-full transition cursor-pointer flex items-center gap-1.5 border border-red-200"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Sign Out of Workspace
                  </button>
                  <button 
                    onClick={() => setIsProfileOpen(false)}
                    className="px-5 py-2.5 bg-natural-primary hover:bg-natural-hover text-white text-xs font-bold rounded-full transition cursor-pointer"
                  >
                    Close Profile
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
}
