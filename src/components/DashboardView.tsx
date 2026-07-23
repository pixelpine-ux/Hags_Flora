import React, { useState } from "react";
import { 
  TrendingUp, 
  AlertTriangle, 
  Receipt, 
  CircleDollarSign, 
  ArrowUpRight, 
  ArrowDownRight, 
  Package, 
  ChevronRight,
  Plus
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie
} from "recharts";
import { Product, Quote, StockLog, DashboardStats } from "../types";

interface DashboardViewProps {
  stats: DashboardStats;
  products: Product[];
  quotes: Quote[];
  logs: StockLog[];
  onNavigate: (tab: string) => void;
  onQuickRestock: (productId: string, amount: number) => void;
  onAddProductClick?: () => void;
}

export default function DashboardView({ 
  stats, 
  products, 
  quotes, 
  logs, 
  onNavigate,
  onQuickRestock,
  onAddProductClick
}: DashboardViewProps) {
  const [restockAmount, setRestockAmount] = useState<Record<string, number>>({});

  // 1. Identify low stock items
  const lowStockItems = products.filter(p => p.quantity <= p.minStock);

  // 2. Format Chart Data for Recharts (Status analysis)
  const statusValues = quotes.reduce((acc, q) => {
    acc[q.status] = (acc[q.status] || 0) + q.total;
    return acc;
  }, {} as Record<string, number>);

  const chartData = [
    { name: "Draft", value: statusValues["Draft"] || 0, color: "#A5A58D" },
    { name: "Sent", value: statusValues["Sent"] || 0, color: "#8B8B7A" },
    { name: "Accepted", value: statusValues["Accepted"] || 0, color: "#6B705C" },
    { name: "Declined", value: statusValues["Declined"] || 0, color: "#D4D3C9" },
  ];

  // 3. Category distribution data
  const categoryData = Object.entries(
    products.reduce((acc, p) => {
      acc[p.category] = (acc[p.category] || 0) + p.quantity;
      return acc;
    }, {} as Record<string, number>)
  ).map(([name, value]) => ({ name, value }));

  const COLORS = ["#2C3327", "#C6A15B", "#C06C5F", "#7FA074", "#587E8D", "#7C6885"];

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "ETB",
      minimumFractionDigits: 0,
    }).format(val);
  };

  const handleRestockSubmit = (prodId: string) => {
    const amount = restockAmount[prodId] || 100;
    onQuickRestock(prodId, amount);
    // clear input
    setRestockAmount(prev => ({ ...prev, [prodId]: 0 }));
  };

  return (
    <div id="dashboard-view" className="space-y-6 sm:space-y-8">
      {/* Welcome Banner */}
      <div id="dashboard-banner" className="flex flex-col md:flex-row md:items-center md:justify-between bg-natural-primary p-5 sm:p-8 rounded-[24px] sm:rounded-[32px] border border-natural-hover text-white shadow-sm">
        <div className="space-y-1">
          <span className="text-[10px] font-bold tracking-[0.2em] text-natural-muted uppercase">Hags Flora PLC</span>
          <h2 className="text-xl sm:text-2xl font-serif italic text-natural-sand">Welcome to Flora ERP</h2>
          <p className="text-xs text-natural-muted max-w-lg leading-relaxed">
            Manage your high-end hotel amenity inventory, dispatch stock orders, and draft professional quotes instantly.
          </p>
        </div>
        <div className="mt-4 md:mt-0 flex flex-wrap gap-2.5 sm:gap-3 shrink-0">
          <button 
            id="quick-add-product"
            onClick={onAddProductClick}
            className="px-4 sm:px-5 py-2 sm:py-2.5 bg-white hover:bg-natural-light text-natural-dark rounded-full text-xs font-semibold transition flex items-center gap-1.5 sm:gap-2 cursor-pointer shadow-sm border border-natural-border"
          >
            Add Product <Plus className="h-3.5 w-3.5" />
          </button>
          <button 
            id="quick-new-quote"
            onClick={() => onNavigate("quotations")}
            className="px-4 sm:px-5 py-2 sm:py-2.5 bg-natural-accent hover:opacity-90 text-white rounded-full text-xs font-semibold transition-opacity flex items-center gap-1.5 sm:gap-2 cursor-pointer shadow-sm"
          >
            Create Quotation <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* KPI Stats Cards Grid */}
      <div id="kpi-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        
        {/* KPI 1 */}
        <div className="bg-white p-4 sm:p-6 rounded-[24px] sm:rounded-[32px] shadow-sm border border-natural-border flex flex-col justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-natural-muted font-bold mb-1">Catalog items</p>
            <h3 className="text-xl sm:text-2xl font-serif text-natural-dark">{stats.totalProducts} active</h3>
          </div>
          <div className="mt-4 h-1 w-full bg-natural-light rounded-full overflow-hidden">
            <div className="bg-natural-accent h-full w-3/4"></div>
          </div>
        </div>

        {/* KPI 2 */}
        <div className={`bg-white p-4 sm:p-6 rounded-[24px] sm:rounded-[32px] shadow-sm border flex flex-col justify-between ${stats.lowStockItems > 0 ? 'border-red-200 bg-red-50/5' : 'border-natural-border'}`}>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-red-500 font-bold mb-1">Low Stock alerts</p>
            <h3 className="text-xl sm:text-2xl font-serif text-natural-dark">
              {stats.lowStockItems} {stats.lowStockItems === 1 ? 'item' : 'items'}
            </h3>
          </div>
          {stats.lowStockItems > 0 ? (
            <div className="mt-4 flex gap-1">
              <div className="w-2 h-2 rounded-full bg-red-400"></div>
              <div className="w-2 h-2 rounded-full bg-red-400 opacity-40"></div>
              <div className="w-2 h-2 rounded-full bg-red-400 opacity-20"></div>
            </div>
          ) : (
            <p className="text-[10px] mt-2 text-natural-muted">Inventory healthy</p>
          )}
        </div>

        {/* KPI 3 */}
        <div className="bg-white p-4 sm:p-6 rounded-[24px] sm:rounded-[32px] shadow-sm border border-natural-border flex flex-col justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-natural-accent font-bold mb-1">Accepted sales</p>
            <h3 className="text-lg sm:text-xl font-serif text-natural-dark font-mono truncate">{formatCurrency(stats.quoteValueAccepted)}</h3>
          </div>
          <p className="text-[10px] mt-2 text-natural-muted">Closed pipeline contracts</p>
        </div>

        {/* KPI 4 */}
        <div className="bg-white p-4 sm:p-6 rounded-[24px] sm:rounded-[32px] shadow-sm border border-natural-border flex flex-col justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-natural-muted font-bold mb-1">Pipeline draft value</p>
            <h3 className="text-lg sm:text-xl font-serif text-natural-dark font-mono truncate">{formatCurrency(stats.quoteValuePending)}</h3>
          </div>
          <p className="text-[10px] mt-2 text-natural-muted">Pending corporate review</p>
        </div>

      </div>

      {/* Main Charts & Actionable Bento Grid */}
      <div id="bento-layout-grid" className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Chart 1: Sales Quotation Pipeline */}
        <div className="lg:col-span-2 bg-white p-6 rounded-[32px] border border-natural-border shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-serif text-lg text-natural-dark">Quotation Pipeline Analysis</h3>
              <p className="text-xs text-natural-muted">Total offer values grouped by state</p>
            </div>
            <span className="text-[10px] font-bold bg-natural-light px-3 py-1 rounded-full text-natural-accent">SALES PIPELINE</span>
          </div>
          
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F0EFEA" />
                <XAxis dataKey="name" stroke="#A5A58D" fontSize={11} tickLine={false} />
                <YAxis 
                  stroke="#A5A58D" 
                  fontSize={11} 
                  tickLine={false} 
                  tickFormatter={(val) => val >= 1000 ? `${(val/1000).toFixed(0)}k` : val}
                />
                <Tooltip 
                  formatter={(val: number) => [formatCurrency(val), "Total Offer"]}
                  contentStyle={{ background: "#2C3327", border: "none", borderRadius: "12px", color: "#fff" }}
                />
                <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={50}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Category volume */}
        <div className="bg-white p-6 rounded-[32px] border border-natural-border shadow-sm flex flex-col justify-between">
          <div className="mb-4">
            <h3 className="font-serif text-lg text-natural-dark">Inventory Distribution</h3>
            <p className="text-xs text-natural-muted">Current stock units by category</p>
          </div>

          <div className="h-44 w-full flex items-center justify-center">
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => [`${val} units`, "StockVolume"]} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-xs text-natural-muted">No stock data available</p>
            )}
          </div>

          <div className="space-y-1.5 mt-2 max-h-32 overflow-y-auto pr-1">
            {categoryData.map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></span>
                  <span className="text-natural-dark truncate max-w-[130px] font-medium">{item.name}</span>
                </div>
                <span className="font-mono font-bold text-natural-accent">{item.value} units</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Low Stock Alerts & Actionable Quick Restock List */}
      <div id="alert-ledger-grid" className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Actionable Low Stock Bento */}
        <div className="lg:col-span-2 bg-white p-6 rounded-[32px] border border-natural-border shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif text-lg text-natural-dark flex items-center gap-2">
                Urgent Replenishment List
                {lowStockItems.length > 0 && (
                  <span className="px-2.5 py-0.5 text-[10px] bg-red-100 text-red-700 font-bold rounded-full">
                    {lowStockItems.length}
                  </span>
                )}
              </h3>
              <p className="text-xs text-natural-muted">Products requiring immediate physical restock</p>
            </div>
            <button 
              onClick={() => onNavigate("inventory")}
              className="text-xs text-natural-accent font-semibold flex items-center gap-1 hover:underline cursor-pointer"
            >
              Full Inventory <ChevronRight className="h-3 w-3" />
            </button>
          </div>

          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
            {lowStockItems.length === 0 ? (
              <div className="p-8 text-center bg-natural-light rounded-2xl border border-natural-border-light">
                <span className="text-xs text-natural-muted">All products are healthy and adequately stocked!</span>
              </div>
            ) : (
              lowStockItems.map((prod) => (
                <div key={prod.id} className="p-4 bg-natural-light rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3 border border-natural-border-light hover:border-natural-accent transition-colors">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-natural-muted bg-white border border-natural-border px-1.5 py-0.5 rounded-lg">
                        {prod.sku}
                      </span>
                      <h4 className="text-xs font-bold text-natural-dark">{prod.name}</h4>
                    </div>
                    <div className="flex items-center gap-4 text-[11px] text-natural-muted">
                      <span>Warehouse: <strong>{prod.location}</strong></span>
                      <span>Stock: <strong className="text-red-500">{prod.quantity}</strong> / {prod.minStock} {prod.unit}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      placeholder="Qty"
                      min="1"
                      id={`restock-qty-input-${prod.id}`}
                      value={restockAmount[prod.id] || ""}
                      onChange={(e) => {
                        const val = parseInt(e.target.value) || 0;
                        setRestockAmount(prev => ({ ...prev, [prod.id]: val }));
                      }}
                      className="w-20 px-2 py-1.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent font-mono text-center"
                    />
                    <button
                      id={`quick-restock-btn-${prod.id}`}
                      onClick={() => handleRestockSubmit(prod.id)}
                      className="px-4 py-1.5 bg-natural-accent text-white font-semibold text-xs rounded-full hover:opacity-90 transition-opacity cursor-pointer shrink-0"
                    >
                      Restock
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Ledger Logs Summary */}
        <div className="bg-white p-6 rounded-[32px] border border-natural-border shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif text-lg text-natural-dark">Recent Ledger</h3>
              <p className="text-xs text-natural-muted">Latest stock movements</p>
            </div>
            <button 
              onClick={() => onNavigate("logs")}
              className="text-xs text-natural-accent font-semibold flex items-center gap-1 hover:underline cursor-pointer"
            >
              Audits <ChevronRight className="h-3 w-3" />
            </button>
          </div>

          <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1">
            {logs.slice(0, 5).map((log) => {
              const isPositive = log.change > 0;
              return (
                <div key={log.id} className="flex items-start gap-3 text-xs leading-relaxed border-b border-natural-border-light pb-3 last:border-0 last:pb-0">
                  <span className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
                    isPositive ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-red-50 text-red-600 border-red-100'
                  }`}>
                    {isPositive ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-natural-dark truncate">{log.productName}</p>
                    <p className="text-[11px] text-natural-muted truncate">{log.reason}</p>
                    <span className="text-[10px] text-natural-muted font-mono">
                      {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <span className={`font-mono font-bold shrink-0 ${isPositive ? 'text-emerald-700' : 'text-red-600'}`}>
                    {isPositive ? `+${log.change}` : log.change}
                  </span>
                </div>
              );
            })}

            {logs.length === 0 && (
              <p className="text-xs text-natural-muted text-center py-8">No ledger events recorded.</p>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
