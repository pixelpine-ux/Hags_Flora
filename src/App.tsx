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

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [dismissedNotifications, setDismissedNotifications] = useState<string[]>([]);

  // Fetch all core datasets
  const fetchAllData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [pRes, cRes, sRes, qRes, lRes, statRes] = await Promise.all([
        fetch("/api/products"),
        fetch("/api/clients"),
        fetch("/api/suppliers"),
        fetch("/api/quotes"),
        fetch("/api/stock-logs"),
        fetch("/api/dashboard-stats")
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
    try {
      const res = await fetch("/api/dashboard-stats");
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
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prod)
      });
      if (!res.ok) throw new Error("Could not register product SKU.");
      
      await fetchAllData();
    } catch (e: any) {
      alert(e.message || "Operation failed.");
    }
  };

  const handleUpdateProduct = async (id: string, prod: Partial<Product>) => {
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prod)
      });
      if (!res.ok) throw new Error("Could not update product details.");
      
      await fetchAllData();
    } catch (e: any) {
      alert(e.message || "Operation failed.");
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "DELETE"
      });
      if (!res.ok) throw new Error("Could not delete product SKU from directory.");
      
      await fetchAllData();
    } catch (e: any) {
      alert(e.message || "Operation failed.");
    }
  };

  const handleAdjustStock = async (productId: string, change: number, reason: string) => {
    try {
      const res = await fetch("/api/products/stock-adjust", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
    try {
      const res = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
    try {
      const res = await fetch(`/api/quotes/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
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
    try {
      const res = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(client)
      });
      if (!res.ok) throw new Error("Could not register client hotel.");
      
      await fetchAllData();
    } catch (e: any) {
      alert(e.message || "Operation failed.");
    }
  };

  const handleAddSupplier = async (supplier: Omit<Supplier, "id">) => {
    try {
      const res = await fetch("/api/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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

  if (!isAuthenticated) {
    return <PasscodeGate onSuccess={() => setIsAuthenticated(true)} />;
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
      />

      {/* Main Panel */}
      <div id="main-content-layout" className="flex-1 flex flex-col h-screen overflow-hidden">
        
        {/* Header Bar */}
        <header id="main-header" className="h-20 bg-white/60 backdrop-blur-sm border-b border-natural-border flex items-center justify-between px-4 sm:px-8 shrink-0">
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Mobile Sidebar Hamburger Toggle */}
            <button
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden p-2 hover:bg-natural-light text-natural-muted hover:text-natural-accent rounded-xl transition cursor-pointer"
              title="Open Menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-natural-accent shrink-0" />
              <h1 className="text-base sm:text-lg font-serif text-natural-dark tracking-tight">
                Hags Flora ERP
              </h1>
            </div>
            <span className="hidden sm:inline-block h-4 w-px bg-natural-border"></span>
            <span className="hidden sm:inline-block text-[11px] font-mono text-natural-muted">
              Addis Ababa Time: {new Date().toLocaleDateString("en-US", { weekday: 'short', month: 'short', day: 'numeric' })}
            </span>
          </div>

          <div className="flex items-center gap-4">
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
                <div 
                  id="notifications-popover"
                  className="absolute right-0 mt-3 w-80 bg-white border border-natural-border rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-3 duration-200"
                >
                  <div className="p-4 bg-natural-light/70 border-b border-natural-border flex items-center justify-between">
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
                            <div className="flex-1 min-w-0 pr-4">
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
                              className="absolute top-3 right-3 text-natural-muted hover:text-red-500 hover:bg-red-50 p-1 rounded-md transition opacity-0 group-hover:opacity-100 cursor-pointer"
                              title="Dismiss Alert"
                            >
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
              )}
            </div>

            <span className="h-6 w-px bg-natural-border"></span>

            {/* Profile */}
            <div 
              onClick={() => setIsProfileOpen(true)}
              className="flex items-center gap-2.5 hover:bg-natural-light/50 px-3 py-1.5 rounded-2xl cursor-pointer transition select-none"
              title="View your Security Profile"
            >
              <div className="h-8 w-8 rounded-full bg-natural-accent flex items-center justify-center text-white font-bold text-xs shadow-inner">
                MA
              </div>
              <div className="hidden md:block text-left">
                <p className="text-xs font-bold text-natural-dark">Mastewal Abebe</p>
                <p className="text-[10px] text-natural-muted font-semibold tracking-wider uppercase">Senior Sales Architect</p>
              </div>
            </div>

            <span className="h-6 w-px bg-natural-border"></span>

            {/* Quick Lock/Logout Button */}
            <button 
              onClick={() => {
                localStorage.removeItem("hags_flora_authenticated");
                setIsAuthenticated(false);
              }}
              className="p-1.5 hover:bg-red-50 text-natural-muted hover:text-red-600 rounded-xl transition cursor-pointer"
              title="Lock Terminal (Sign Out)"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Content View Area */}
        <main id="main-view-stage" className="flex-1 overflow-y-auto p-8">
          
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
                <div className="h-16 w-16 rounded-full bg-natural-accent flex items-center justify-center text-white font-bold text-2xl shadow-md border-2 border-white/20">
                  MA
                </div>
                <div>
                  <span className="px-2 py-0.5 bg-natural-accent/30 text-white text-[10px] font-bold rounded-full uppercase tracking-wider">
                    System Administrator
                  </span>
                  <h3 className="text-xl font-serif font-bold text-white mt-1">Mastewal Abebe</h3>
                  <p className="text-xs text-natural-muted font-medium mt-0.5">Hags Flora PLC Lead Officer</p>
                </div>
              </div>
            </div>

            {/* Modal Body / Information Grid */}
            <div className="p-8 space-y-6">
              <h4 className="text-[10px] uppercase font-bold tracking-wider text-natural-accent border-b border-natural-border pb-2">
                Corporate Credentials & Clearance
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6 text-xs">
                <div>
                  <span className="text-natural-muted block mb-0.5 text-[10px] uppercase font-bold">Full Name</span>
                  <strong className="text-natural-dark">Mastewal Abebe</strong>
                </div>

                <div>
                  <span className="text-natural-muted block mb-0.5 text-[10px] uppercase font-bold">Email Address</span>
                  <strong className="text-natural-dark font-mono">iammastewal@gmail.com</strong>
                </div>

                <div>
                  <span className="text-natural-muted block mb-0.5 text-[10px] uppercase font-bold">Role & Scope</span>
                  <strong className="text-natural-dark">Senior Sales Architect & Custodian</strong>
                </div>

                <div>
                  <span className="text-natural-muted block mb-0.5 text-[10px] uppercase font-bold">Corporate TIN</span>
                  <strong className="text-natural-dark font-mono">1000760922570</strong>
                </div>

                <div>
                  <span className="text-natural-muted block mb-0.5 text-[10px] uppercase font-bold">Office Address</span>
                  <strong className="text-natural-dark">Bole Sub City, Addis Ababa, Ethiopia</strong>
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
                  Your current session is cryptographically secured. You have full authorized privileges to commit changes to the inventory, issue binding hotel quotes, and audit stock levels.
                </p>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="bg-natural-light/30 border-t border-natural-border px-8 py-4 flex justify-between items-center">
              <button 
                type="button"
                onClick={() => {
                  localStorage.removeItem("hags_flora_authenticated");
                  setIsAuthenticated(false);
                  setIsProfileOpen(false);
                }}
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
        </div>
      )}

    </div>
  );
}
