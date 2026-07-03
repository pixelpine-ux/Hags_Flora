import React, { useState, useEffect } from "react";
import { 
  Building2, 
  User, 
  Bell, 
  RefreshCw, 
  AlertCircle,
  Sparkles
} from "lucide-react";
import Sidebar from "./components/Sidebar";
import DashboardView from "./components/DashboardView";
import InventoryManager from "./modules/inventory/InventoryManager";
import QuotationManager from "./modules/quotation/QuotationManager";
import ClientsView from "./components/ClientsView";
import SuppliersView from "./components/SuppliersView";
import StockLogsView from "./components/StockLogsView";
import CalendarReportsView from "./components/CalendarReportsView";

import { 
  Product, 
  Client, 
  Supplier, 
  Quote, 
  StockLog, 
  DashboardStats 
} from "./types";

export default function App() {
  const [currentTab, setCurrentTab] = useState("dashboard");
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
    fetchAllData();
  }, []);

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
      if (!res.ok) throw new Error("Could not execute stock movement.");
      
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
      if (!res.ok) throw new Error("Could not write corporate quotation.");
      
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
      if (!res.ok) throw new Error("Could not transition quotation status.");
      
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

  const handleResetData = async () => {
    try {
      const res = await fetch("/api/reset", {
        method: "POST"
      });
      if (!res.ok) throw new Error("Could not reset database.");
      alert("ERP Database has been successfully reset to standard demo seeds.");
      await fetchAllData();
      setCurrentTab("dashboard");
    } catch (e: any) {
      alert(e.message || "Reset failed.");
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

  return (
    <div id="app-root-layout" className="flex h-screen bg-natural-bg overflow-hidden font-sans text-natural-dark animate-in fade-in duration-200">
      
      {/* Sidebar Navigation */}
      <Sidebar 
        currentTab={currentTab} 
        setCurrentTab={setCurrentTab} 
        lowStockCount={lowStockCount} 
        onResetData={handleResetData}
      />

      {/* Main Panel */}
      <div id="main-content-layout" className="flex-1 flex flex-col h-screen overflow-hidden">
        
        {/* Header Bar */}
        <header id="main-header" className="h-20 bg-white/60 backdrop-blur-sm border-b border-natural-border flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-natural-accent shrink-0" />
              <h1 className="text-lg font-serif text-natural-dark tracking-tight">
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
              <span className="p-1.5 text-natural-muted hover:bg-natural-light hover:text-natural-accent rounded-xl block cursor-pointer">
                <Bell className="h-4 w-4" />
              </span>
              {lowStockCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full animate-bounce"></span>
              )}
            </div>

            <span className="h-6 w-px bg-natural-border"></span>

            {/* Profile */}
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-full bg-natural-accent flex items-center justify-center text-white font-bold text-xs shadow-inner">
                MA
              </div>
              <div className="hidden md:block text-left">
                <p className="text-xs font-bold text-natural-dark">Mastewal Abebe</p>
                <p className="text-[10px] text-natural-muted font-semibold tracking-wider uppercase">Senior Sales Architect</p>
              </div>
            </div>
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

    </div>
  );
}
