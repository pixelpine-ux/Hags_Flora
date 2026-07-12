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
  X
} from "lucide-react";
import Logo from "./Logo";

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  lowStockCount: number;
  onShowUserInfo: () => void;
  isOpenOnMobile?: boolean;
  onClose?: () => void;
  profile: any;
}

export default function Sidebar({ 
  currentTab, 
  setCurrentTab, 
  lowStockCount, 
  onShowUserInfo,
  isOpenOnMobile = false,
  onClose,
  profile
}: SidebarProps) {
  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "inventory", label: "Inventory", icon: Package, badge: lowStockCount > 0 ? lowStockCount : undefined },
    { id: "quotations", label: "Quotation Portal", icon: FileText },
    { id: "clients", label: "Client Hotels", icon: Users },
    { id: "suppliers", label: "Suppliers", icon: Truck },
    { id: "logs", label: "Stock Ledger", icon: History },
    { id: "calendar", label: "Calendar Reports", icon: Calendar },
  ];

  const handleTabSelect = (tabId: string) => {
    setCurrentTab(tabId);
    if (onClose) {
      onClose();
    }
  };

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {isOpenOnMobile && (
        <div 
          id="sidebar-mobile-backdrop"
          onClick={onClose}
          className="lg:hidden fixed inset-0 z-40 bg-natural-primary/50 backdrop-blur-sm transition-opacity duration-300"
        />
      )}

      <aside 
        id="sidebar-container" 
        className={`fixed inset-y-0 left-0 z-40 lg:z-30 w-64 bg-natural-primary flex flex-col h-screen shrink-0 border-r border-natural-hover transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
          isOpenOnMobile ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div id="sidebar-header" className="p-6 border-b border-natural-hover/30 mb-4 shrink-0 flex items-center justify-between">
          <Logo showText={true} size="md" darkBg={true} />
          {/* Mobile Close Button */}
          {onClose && (
            <button
              onClick={onClose}
              className="lg:hidden p-1.5 hover:bg-natural-hover text-natural-muted hover:text-white rounded-xl transition cursor-pointer"
              title="Close Menu"
            >
              <X className="h-5 w-5" />
            </button>
          )}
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
                onClick={() => handleTabSelect(item.id)}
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

        {/* User Session Info (Clickable for User profile details) */}
        <div 
          onClick={onShowUserInfo}
          className="p-6 border-t border-natural-hover mt-auto hover:bg-natural-hover/50 cursor-pointer transition-colors"
          title="View User Details & Security Profile"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-natural-accent flex items-center justify-center text-xs text-white font-bold shrink-0 uppercase">
              {profile ? profile.fullName.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2) : "SP"}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">{profile ? profile.fullName : "Set Up Profile"}</p>
              <p className="text-[10px] text-natural-muted truncate">{profile ? profile.role : "Administrator"}</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
