import React, { useState } from "react";
import { History, Search, ArrowUpRight, ArrowDownRight, RotateCcw } from "lucide-react";
import { StockLog } from "../types";

interface StockLogsViewProps {
  logs: StockLog[];
}

export default function StockLogsView({ logs }: StockLogsViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");

  const filtered = logs.filter(log => {
    const matchesSearch = log.productName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          log.reason.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = typeFilter === "All" || log.type === typeFilter;
    return matchesSearch && matchesType;
  });

  return (
    <div id="stock-logs-view-root" className="space-y-8 animate-in fade-in duration-200">
      
      {/* Header */}
      <div>
        <h2 className="text-2xl font-serif text-natural-dark tracking-tight">Stock Movement Audit Ledger</h2>
        <p className="text-xs text-natural-muted">Verifiable trace ledger recording every entry, exit, sample distribution, or manual write-off.</p>
      </div>

      {/* Filters */}
      <div className="bg-white p-5 rounded-[32px] border border-natural-border shadow-sm flex flex-col md:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-4 top-3.5 h-4 w-4 text-natural-muted" />
          <input
            type="text"
            placeholder="Search logs by item name, reference reason..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 text-xs bg-natural-light/50 border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark"
          />
        </div>

        <div className="flex border border-natural-border rounded-xl overflow-hidden shrink-0 w-full md:w-auto bg-white p-0.5">
          <button
            onClick={() => setTypeFilter("All")}
            className={`px-4 py-2 text-xs font-medium transition-colors cursor-pointer rounded-lg ${
              typeFilter === "All" 
                ? "bg-natural-primary text-white" 
                : "text-natural-muted hover:text-natural-dark"
            }`}
          >
            All Logs
          </button>
          <button
            onClick={() => setTypeFilter("IN")}
            className={`px-4 py-2 text-xs font-medium transition-colors cursor-pointer rounded-lg ${
              typeFilter === "IN" 
                ? "bg-natural-accent text-white" 
                : "text-natural-muted hover:text-natural-dark"
            }`}
          >
            Inward Stock (IN)
          </button>
          <button
            onClick={() => setTypeFilter("OUT")}
            className={`px-4 py-2 text-xs font-medium transition-colors cursor-pointer rounded-lg ${
              typeFilter === "OUT" 
                ? "bg-red-500 text-white" 
                : "text-red-500 hover:bg-red-50/50"
            }`}
          >
            Dispatch (OUT)
          </button>
        </div>
      </div>

      {/* List Ledger */}
      <div className="bg-white rounded-[32px] border border-natural-border shadow-sm overflow-hidden">
        <div className="p-4 px-6 bg-natural-light/75 border-b border-natural-border flex items-center justify-between">
          <span className="text-[10px] font-bold text-natural-muted uppercase tracking-wider">Audit trail entries</span>
          <span className="text-xs text-natural-muted font-mono">Total {filtered.length} entries</span>
        </div>

        <div className="divide-y divide-natural-border-light">
          {filtered.map((log) => {
            const isPositive = log.change > 0;
            return (
              <div key={log.id} className="p-4 px-6 flex items-center justify-between gap-4 hover:bg-natural-light/35 transition-colors">
                <div className="flex items-start gap-3">
                  <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                    isPositive 
                      ? 'bg-natural-light text-natural-accent border-natural-border-light' 
                      : 'bg-red-50 text-red-500 border-red-100'
                  }`}>
                    {isPositive ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                  </span>

                  <div>
                    <h4 className="text-xs font-serif font-bold text-natural-dark leading-snug">{log.productName}</h4>
                    <p className="text-[11px] text-natural-muted mt-0.5">{log.reason}</p>
                    <div className="flex items-center gap-2 text-[10px] text-natural-muted mt-1 font-mono">
                      <span>Ref ID: <strong>{log.id}</strong></span>
                      <span>•</span>
                      <span>{new Date(log.timestamp).toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className={`text-sm font-mono font-black ${isPositive ? 'text-natural-accent' : 'text-red-500'}`}>
                    {isPositive ? `+${log.change}` : log.change}
                  </span>
                  <span className="block text-[10px] text-natural-muted font-medium uppercase mt-0.5 font-mono">
                    {log.type}
                  </span>
                </div>
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="p-16 text-center text-natural-muted font-serif italic text-sm">
              No stock movement log records match filters.
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
