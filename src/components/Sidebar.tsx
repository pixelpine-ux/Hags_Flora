import React from "react";
import { 
  LayoutDashboard, 
  Package, 
  FileText, 
  Users, 
  Truck, 
  History, 
  Sparkles,
  ChevronRight,
  Building2,
  Calendar,
  RotateCcw
} from "lucide-react";
import Logo from "./Logo";

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  lowStockCount: number;
  onResetData?: () => Promise<void>;
}

export default function Sidebar({ currentTab, setCurrentTab, lowStockCount, onResetData }: SidebarProps) {
  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "inventory", label: "Inventory", icon: Package, badge: lowStockCount > 0 ? lowStockCount : undefined },
    { id: "quotations", label: "Quotation Portal", icon: FileText },
    { id: "clients", label: "Client Hotels", icon: Users },
    { id: "suppliers", label: "Suppliers", icon: Truck },
    { id: "logs", label: "Stock Ledger", icon: History },
    { id: "calendar", label: "Calendar Reports", icon: Calendar },
  ];

  return (
    <aside id="sidebar-container" className="w-64 bg-natural-primary flex flex-col h-screen shrink-0 border-r border-natural-hover">
      {/* Brand Header */}
      <div id="sidebar-header" className="p-6 border-b border-natural-hover/30 mb-4 shrink-0">
        <Logo showText={true} size="md" darkBg={true} />
      </div>

      {/* Navigation */}
      <nav id="sidebar-nav" className="flex-1 px-4 space-y-1 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              id={`sidebar-tab-${item.id}`}
              onClick={() => setCurrentTab(item.id)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all duration-150 cursor-pointer group ${
                isActive
                  ? "bg-natural-hover text-white"
                  : "text-natural-muted hover:bg-natural-hover hover:text-white"
              }`}
            >
              <div className="flex items-center gap-3">
                {/* Custom dot icon matching Design HTML */}
                <div className={`w-2 h-2 rounded-full shrink-0 ${isActive ? "bg-natural-muted" : "border border-natural-muted"}`}></div>
                <span>{item.label}</span>
              </div>
              
              {item.badge !== undefined && (
                <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
                  isActive ? "bg-white text-natural-primary" : "bg-red-500 text-white"
                }`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Reset demo db container */}
      {onResetData && (
        <div className="px-4 pb-2">
          <button
            onClick={async () => {
              if (confirm("Are you sure you want to reset all Hags Flora ERP ledger data? This will restore all inventories, quotations, logs, clients, and suppliers to the clean default seed database.")) {
                await onResetData();
              }
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-red-500/10 border border-red-500/20 text-red-300 hover:bg-red-500/25 hover:text-white rounded-xl text-xs font-semibold cursor-pointer transition-all"
            title="Reset ERP Database to original seeds"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            <span>Reset Demo Database</span>
          </button>
        </div>
      )}

      {/* AI Assistant Quick Indicator / Settings */}
      <div className="px-4 py-3">
        <div className="p-3.5 bg-natural-hover/50 border border-natural-muted/20 rounded-xl flex items-center gap-3">
          <Sparkles className="h-4 w-4 text-natural-muted animate-pulse shrink-0" />
          <div className="min-w-0">
            <h4 className="text-[11px] font-bold text-white tracking-wide uppercase">AI Assist Enabled</h4>
            <p className="text-[9px] text-natural-muted truncate">Server-side Gemini proxy online</p>
          </div>
        </div>
      </div>

      {/* User Session Info */}
      <div className="p-6 border-t border-natural-hover mt-auto">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-natural-accent flex items-center justify-center text-xs text-white font-bold shrink-0">
            MA
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">Mastewal Abebe</p>
            <p className="text-[10px] text-natural-muted truncate">Senior Sales Architect</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
