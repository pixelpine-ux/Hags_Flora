import React, { useState } from "react";
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  FileText, 
  History, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownRight,
  Printer,
  X,
  Sparkles,
  Info
} from "lucide-react";
import { Quote, StockLog, Product } from "../types";

interface CalendarReportsViewProps {
  quotes: Quote[];
  logs: StockLog[];
  products: Product[];
}

export default function CalendarReportsView({ quotes, logs, products }: CalendarReportsViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
  const [isMonthlyReportOpen, setIsMonthlyReportOpen] = useState(false);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Navigation handlers
  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDate(today);
  };

  // Calendar logic
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay(); // 0 for Sunday
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const monthNames = [
    "January", "February", "March", "April", "May", "June", 
    "July", "August", "September", "October", "November", "December"
  ];

  // Helper to check if dates are the same calendar day
  const isSameDay = (d1: Date, d2: Date) => {
    return d1.getFullYear() === d2.getFullYear() &&
           d1.getMonth() === d2.getMonth() &&
           d1.getDate() === d2.getDate();
  };

  // Get data for a specific date
  const getDayData = (date: Date) => {
    const dayQuotes = quotes.filter(q => isSameDay(new Date(q.date), date));
    const dayLogs = logs.filter(l => isSameDay(new Date(l.timestamp), date));
    
    const acceptedVal = dayQuotes
      .filter(q => q.status === "Accepted")
      .reduce((sum, q) => sum + q.total, 0);

    const pendingVal = dayQuotes
      .filter(q => q.status === "Draft" || q.status === "Sent")
      .reduce((sum, q) => sum + q.total, 0);

    return {
      quotes: dayQuotes,
      logs: dayLogs,
      acceptedValue: acceptedVal,
      pendingValue: pendingVal,
      hasActivity: dayQuotes.length > 0 || dayLogs.length > 0
    };
  };

  // Monthly stats aggregation
  const getMonthlyStats = () => {
    const monthQuotes = quotes.filter(q => {
      const qDate = new Date(q.date);
      return qDate.getFullYear() === year && qDate.getMonth() === month;
    });

    const monthLogs = logs.filter(l => {
      const lDate = new Date(l.timestamp);
      return lDate.getFullYear() === year && lDate.getMonth() === month;
    });

    const acceptedTotal = monthQuotes
      .filter(q => q.status === "Accepted")
      .reduce((sum, q) => sum + q.total, 0);

    const pendingTotal = monthQuotes
      .filter(q => q.status === "Draft" || q.status === "Sent")
      .reduce((sum, q) => sum + q.total, 0);

    const stockIn = monthLogs
      .filter(l => l.change > 0)
      .reduce((sum, l) => sum + l.change, 0);

    const stockOut = monthLogs
      .filter(l => l.change < 0)
      .reduce((sum, l) => sum + Math.abs(l.change), 0);

    return {
      quotesCount: monthQuotes.length,
      acceptedTotal,
      pendingTotal,
      stockIn,
      stockOut,
      logsCount: monthLogs.length
    };
  };

  const monthlyStats = getMonthlyStats();

  // Generate calendar grid array
  const calendarCells: { date: Date; isCurrentMonth: boolean }[] = [];

  // Previous month padding days
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    calendarCells.push({
      date: new Date(year, month - 1, daysInPrevMonth - i),
      isCurrentMonth: false
    });
  }

  // Current month days
  for (let i = 1; i <= daysInMonth; i++) {
    calendarCells.push({
      date: new Date(year, month, i),
      isCurrentMonth: true
    });
  }

  // Next month padding days
  const totalCells = 42; // standard 6 rows
  const nextMonthPadding = totalCells - calendarCells.length;
  for (let i = 1; i <= nextMonthPadding; i++) {
    calendarCells.push({
      date: new Date(year, month + 1, i),
      isCurrentMonth: false
    });
  }

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "ETB",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(val);
  };

  const selectedDayData = selectedDate ? getDayData(selectedDate) : { quotes: [], logs: [], acceptedValue: 0, pendingValue: 0, hasActivity: false };

  const getSelectedDaySoldItems = () => {
    if (!selectedDate) return [];
    const dayAcceptedQuotes = quotes.filter(q => 
      isSameDay(new Date(q.date), selectedDate) && q.status === "Accepted"
    );
    const itemsMap: Record<string, { productName: string; sku: string; quantity: number; unitPrice: number; total: number }> = {};
    dayAcceptedQuotes.forEach(q => {
      q.items.forEach(item => {
        const key = item.productId || item.sku || item.productName;
        if (!itemsMap[key]) {
          itemsMap[key] = {
            productName: item.productName,
            sku: item.sku || "",
            quantity: 0,
            unitPrice: item.unitPrice,
            total: 0
          };
        }
        itemsMap[key].quantity += item.quantity;
        itemsMap[key].total += item.totalPrice;
      });
    });
    return Object.values(itemsMap);
  };

  const currentMonthQuotes = quotes.filter(q => {
    const qDate = new Date(q.date);
    return qDate.getFullYear() === year && qDate.getMonth() === month;
  });

  const acceptedMonthQuotes = currentMonthQuotes.filter(q => q.status === "Accepted");

  const getMonthlyItemsSold = () => {
    const itemsMap: Record<string, { 
      productId: string; 
      productName: string; 
      sku: string; 
      quantity: number; 
      revenue: number; 
      avgPrice: number;
      cost: number;
      profit: number;
    }> = {};

    acceptedMonthQuotes.forEach(q => {
      q.items.forEach(item => {
        const key = item.productId || item.sku || item.productName;
        const matchingProduct = products.find(p => p.id === item.productId || p.sku === item.sku);
        const itemCost = matchingProduct ? matchingProduct.cost : 0;

        if (!itemsMap[key]) {
          itemsMap[key] = {
            productId: item.productId,
            productName: item.productName,
            sku: item.sku || "",
            quantity: 0,
            revenue: 0,
            avgPrice: item.unitPrice,
            cost: itemCost,
            profit: 0
          };
        }
        itemsMap[key].quantity += item.quantity;
        itemsMap[key].revenue += item.totalPrice;
        itemsMap[key].avgPrice = item.unitPrice; // Use latest or average
        itemsMap[key].profit = itemsMap[key].revenue - (itemsMap[key].quantity * itemsMap[key].cost);
      });
    });

    return Object.values(itemsMap);
  };

  const monthlyItemsSold = getMonthlyItemsSold();
  const totalMonthlyRevenue = acceptedMonthQuotes.reduce((sum, q) => sum + q.total, 0);
  const totalMonthlyTax = acceptedMonthQuotes.reduce((sum, q) => sum + q.taxAmount, 0);
  const totalMonthlySubtotal = acceptedMonthQuotes.reduce((sum, q) => sum + q.subtotal, 0);
  const totalMonthlyCost = monthlyItemsSold.reduce((sum, item) => sum + (item.quantity * item.cost), 0);
  const totalMonthlyProfit = totalMonthlyRevenue - totalMonthlyCost;
  const totalMonthlyUnitsSold = monthlyItemsSold.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div id="calendar-reports-root" className="space-y-8 animate-in fade-in duration-200">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-serif text-natural-dark tracking-tight">Calendar-Based Activity Ledger</h2>
          <p className="text-xs text-natural-muted">Verify daily Quotation flows and stock movements relative to dates and calendars.</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsMonthlyReportOpen(true)}
            className="px-4 py-2 bg-natural-primary hover:bg-natural-hover text-white text-xs font-semibold rounded-full cursor-pointer transition-colors flex items-center gap-1.5"
          >
            <Printer className="h-3.5 w-3.5" /> Monthly Sales Ledger
          </button>
          <button
            onClick={handleToday}
            className="px-4 py-2 bg-white border border-natural-border hover:bg-natural-light text-natural-dark text-xs font-semibold rounded-full cursor-pointer transition-colors"
          >
            Go to Today
          </button>
        </div>
      </div>

      {/* Monthly Summary Bento Board */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 bg-white p-6 rounded-[32px] border border-natural-border shadow-sm">
        <div className="space-y-1">
          <span className="text-[10px] text-natural-muted uppercase font-bold tracking-wider block">Month Revenue (Accepted)</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-extrabold text-natural-accent font-mono">
              {formatCurrency(monthlyStats.acceptedTotal)}
            </span>
          </div>
          <span className="text-[9px] text-emerald-600 font-bold block">✓ Legally Binding Dispatches</span>
        </div>

        <div className="space-y-1 border-t md:border-t-0 md:border-l border-natural-border-light pt-3 md:pt-0 md:pl-6">
          <span className="text-[10px] text-natural-muted uppercase font-bold tracking-wider block">Pipeline Offers (Draft/Sent)</span>
          <span className="text-xl font-extrabold text-natural-dark font-mono block">
            {formatCurrency(monthlyStats.pendingTotal)}
          </span>
          <span className="text-[9px] text-natural-muted font-mono">{monthlyStats.quotesCount} active quotes</span>
        </div>

        <div className="space-y-1 border-t md:border-t-0 md:border-l border-natural-border-light pt-3 md:pt-0 md:pl-6">
          <span className="text-[10px] text-natural-muted uppercase font-bold tracking-wider block">Monthly Stock Inward</span>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="text-lg font-extrabold text-emerald-600 font-mono">+{monthlyStats.stockIn}</span>
            <span className="text-[10px] text-natural-muted">items</span>
          </div>
          <span className="text-[9px] text-natural-muted block">Restocks & receipts</span>
        </div>

        <div className="space-y-1 border-t md:border-t-0 md:border-l border-natural-border-light pt-3 md:pt-0 md:pl-6">
          <span className="text-[10px] text-natural-muted uppercase font-bold tracking-wider block">Monthly Dispatched Stock</span>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="text-lg font-extrabold text-red-500 font-mono">-{monthlyStats.stockOut}</span>
            <span className="text-[10px] text-natural-muted">items</span>
          </div>
          <span className="text-[9px] text-natural-muted block">Outward deliveries</span>
        </div>
      </div>

      {/* Main Grid: Calendar left, Selected day detail panel right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Calendar Core (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-[32px] border border-natural-border shadow-sm p-6 space-y-6">
          
          {/* Calendar Controller Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarIcon className="h-5 w-5 text-natural-accent" />
              <h3 className="font-serif font-bold text-lg text-natural-dark">
                {monthNames[month]} {year}
              </h3>
            </div>

            <div className="flex items-center gap-1 bg-natural-light p-1 rounded-xl border border-natural-border-light">
              <button
                onClick={handlePrevMonth}
                className="p-1.5 hover:bg-white text-natural-dark rounded-lg transition-colors cursor-pointer"
                title="Previous Month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={handleNextMonth}
                className="p-1.5 hover:bg-white text-natural-dark rounded-lg transition-colors cursor-pointer"
                title="Next Month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 text-center text-[10px] font-bold text-natural-muted uppercase tracking-wider border-b border-natural-border-light pb-2">
            <div>Sun</div>
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div>Fri</div>
            <div>Sat</div>
          </div>

          {/* Day Cells Grid */}
          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell, idx) => {
              const { quotes: dayQ, logs: dayL, acceptedValue, pendingValue } = getDayData(cell.date);
              const isSelected = selectedDate && isSameDay(cell.date, selectedDate);
              const isTodayDate = isSameDay(cell.date, new Date());
              const hasActivity = dayQ.length > 0 || dayL.length > 0;

              return (
                <button
                  key={idx}
                  onClick={() => setSelectedDate(cell.date)}
                  className={`min-h-[48px] sm:min-h-[76px] p-1.5 sm:p-2 rounded-xl sm:rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer group hover:border-natural-accent hover:shadow-sm ${
                    !cell.isCurrentMonth 
                      ? "bg-natural-light/20 border-transparent text-natural-muted/50" 
                      : isSelected
                      ? "bg-natural-primary/5 border-natural-primary text-natural-dark ring-2 ring-natural-primary/10"
                      : isTodayDate
                      ? "bg-natural-accent/5 border-natural-accent/30 text-natural-dark font-bold"
                      : "bg-white border-natural-border-light text-natural-dark"
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className={`text-[10px] sm:text-xs font-mono font-bold px-1 sm:px-1.5 py-0.5 rounded-md ${
                      isTodayDate ? "bg-natural-accent text-white" : isSelected ? "bg-natural-primary text-white" : "text-natural-dark"
                    }`}>
                      {cell.date.getDate()}
                    </span>

                    {/* Minimalist dot indicator */}
                    {hasActivity && (
                      <span className="flex h-1.5 w-1.5 rounded-full bg-natural-accent shrink-0"></span>
                    )}
                  </div>

                  {/* Cell stats overview */}
                  <div className="hidden sm:block w-full space-y-0.5 mt-2">
                    {acceptedValue > 0 && (
                      <div className="text-[8px] font-mono font-black text-natural-accent truncate leading-none">
                        +{formatCurrency(acceptedValue)}
                      </div>
                    )}
                    {pendingValue > 0 && (
                      <div className="text-[8px] font-mono text-amber-600 truncate leading-none">
                        ? {formatCurrency(pendingValue)}
                      </div>
                    )}
                    {dayL.length > 0 && (
                      <div className="text-[8px] text-natural-muted truncate leading-none flex items-center gap-0.5">
                        <History className="h-2 w-2 inline shrink-0" /> {dayL.length} logs
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-4 text-[10px] text-natural-muted font-mono pt-2 border-t border-natural-border-light">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded bg-natural-accent/15 border border-natural-accent block shrink-0"></span> Today
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded bg-natural-primary/5 border border-natural-primary block shrink-0"></span> Selected Date
            </span>
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-natural-accent block shrink-0 animate-pulse"></span> Contains Recorded Activity
            </span>
          </div>

        </div>

        {/* Selected Day Details Panel (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div id="print-area" className="bg-white rounded-[32px] border border-natural-border shadow-sm p-6 flex flex-col h-full min-h-[480px]">
            
            {/* Print Only Header */}
            <div className="hidden print:block border-b border-natural-border pb-6 mb-4">
              <h1 className="text-xl font-serif text-natural-primary">Hags Flora PLC</h1>
              <p className="text-[9px] uppercase tracking-wider text-natural-muted font-bold">ERP Daily Activity Report & Audit Log</p>
              <div className="text-[10px] text-natural-muted mt-2 space-y-0.5">
                <p>Auditor: <strong>Mastewal Abebe</strong> (Senior Sales Architect)</p>
                <p>Generated: {new Date().toLocaleString("en-US", { dateStyle: 'medium', timeStyle: 'short' })}</p>
                <p>TIN: 1000760922570</p>
              </div>
            </div>

            {/* Header detail */}
            <div className="border-b border-natural-border-light pb-4 flex items-center justify-between">
              <div>
                <span className="text-[9px] uppercase tracking-wider text-natural-accent font-bold">Activity Report for</span>
                <h3 className="font-serif font-bold text-base text-natural-dark mt-0.5">
                  {selectedDate ? selectedDate.toLocaleDateString("en-US", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : "Select a day"}
                </h3>
              </div>
              
              {selectedDate && selectedDayData.hasActivity && (
                <button
                  onClick={() => window.print()}
                  className="p-2 hover:bg-natural-light text-natural-muted hover:text-natural-accent rounded-xl transition cursor-pointer print:hidden"
                  title="Print Daily Summary"
                >
                  <Printer className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Content list scroll */}
            <div className="flex-1 overflow-y-auto py-4 space-y-6 pr-1">
              
              {/* Quotes Section */}
              <div className="space-y-3">
                <h4 className="text-[10px] uppercase font-bold tracking-wider text-natural-muted flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-natural-accent shrink-0" />
                  Quotations Generated ({selectedDayData.quotes.length})
                </h4>

                <div className="space-y-2">
                  {selectedDayData.quotes.map(q => (
                    <div key={q.id} className="p-3.5 bg-natural-light/40 border border-natural-border-light rounded-2xl text-xs space-y-2 hover:bg-natural-light/65 transition-colors">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-serif font-bold text-natural-dark">{q.clientName}</p>
                          <span className="text-[10px] text-natural-muted font-mono font-bold mt-0.5 block">{q.quoteNumber}</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                          q.status === 'Accepted' ? 'bg-natural-accent/10 text-natural-accent' :
                          q.status === 'Sent' ? 'bg-amber-100 text-amber-800' :
                          'bg-slate-100 text-slate-600'
                        }`}>
                          {q.status}
                        </span>
                      </div>

                      <div className="flex justify-between items-baseline pt-1 border-t border-dashed border-natural-border-light">
                        <span className="text-[10px] text-natural-muted">Grand Total Offer:</span>
                        <strong className="text-natural-dark font-mono font-extrabold">{formatCurrency(q.total)}</strong>
                      </div>
                    </div>
                  ))}

                  {selectedDayData.quotes.length === 0 && (
                    <p className="text-[11px] text-natural-muted italic font-serif p-4 bg-natural-light/20 border border-dashed border-natural-border-light rounded-2xl text-center">
                      No corporate quotes written on this day.
                    </p>
                  )}
                </div>
              </div>

              {/* Daily Sales / Products Sold Section */}
              <div className="space-y-3">
                <h4 className="text-[10px] uppercase font-bold tracking-wider text-natural-muted flex items-center gap-1.5">
                  <TrendingUp className="h-3.5 w-3.5 text-natural-accent shrink-0" />
                  Realized Items Sold ({getSelectedDaySoldItems().length})
                </h4>

                <div className="space-y-2">
                  {getSelectedDaySoldItems().map((item, idx) => (
                    <div key={idx} className="p-3 bg-natural-light/30 border border-natural-border-light rounded-2xl text-xs flex justify-between items-center hover:bg-natural-light/50 transition-colors">
                      <div>
                        <p className="font-serif font-bold text-natural-dark">{item.productName}</p>
                        <span className="text-[10px] text-natural-muted font-mono block mt-0.5">
                          SKU: {item.sku || "—"} • {item.quantity} units @ {formatCurrency(item.unitPrice)}
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <strong className="text-natural-accent font-mono font-extrabold">{formatCurrency(item.total)}</strong>
                        <span className="block text-[8px] text-natural-muted uppercase font-bold tracking-wide mt-0.5">Revenue</span>
                      </div>
                    </div>
                  ))}

                  {getSelectedDaySoldItems().length === 0 && (
                    <p className="text-[11px] text-natural-muted italic font-serif p-4 bg-natural-light/20 border border-dashed border-natural-border-light rounded-2xl text-center">
                      No products officially sold/accepted on this day.
                    </p>
                  )}
                </div>
              </div>

              {/* Logs Section */}
              <div className="space-y-3">
                <h4 className="text-[10px] uppercase font-bold tracking-wider text-natural-muted flex items-center gap-1.5">
                  <History className="h-3.5 w-3.5 text-natural-accent shrink-0" />
                  Stock Movement Audits ({selectedDayData.logs.length})
                </h4>

                <div className="space-y-2">
                  {selectedDayData.logs.map(log => {
                    const isPositive = log.change > 0;
                    return (
                      <div key={log.id} className="p-3.5 bg-white border border-natural-border-light rounded-2xl text-xs flex items-center justify-between gap-3 hover:bg-natural-light/20 transition-colors">
                        <div className="flex items-start gap-2 min-w-0">
                          <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                            isPositive ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-red-50 text-red-500 border-red-100'
                          }`}>
                            {isPositive ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                          </span>
                          <div className="min-w-0">
                            <h5 className="font-bold text-natural-dark truncate leading-snug">{log.productName}</h5>
                            <p className="text-[10px] text-natural-muted truncate mt-0.5">{log.reason}</p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className={`font-mono font-black ${isPositive ? 'text-emerald-600' : 'text-red-500'}`}>
                            {isPositive ? `+${log.change}` : log.change}
                          </span>
                          <span className="block text-[8px] text-natural-muted uppercase font-bold tracking-wide mt-0.5">{log.type}</span>
                        </div>
                      </div>
                    );
                  })}

                  {selectedDayData.logs.length === 0 && (
                    <p className="text-[11px] text-natural-muted italic font-serif p-4 bg-natural-light/20 border border-dashed border-natural-border-light rounded-2xl text-center">
                      No stock adjustments written on this day.
                    </p>
                  )}
                </div>
              </div>

            </div>

            {/* Quick summary signature */}
            <div className="bg-natural-light/45 p-4 rounded-2xl border border-natural-border-light text-[10px] text-natural-muted flex items-start gap-2 mt-4 shrink-0">
              <Info className="h-4 w-4 text-natural-accent shrink-0 mt-0.5" />
              <p className="leading-normal">
                This daily calendar report generates an auditable snapshot of Hags Flora business flows in Addis Ababa. All timestamp references are tracked in East Africa Time (EAT).
              </p>
            </div>

          </div>
        </div>

      </div>

      {/* Corporate Print Preview: Monthly Sales & Revenue Ledger */}
      {isMonthlyReportOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-[20px] sm:rounded-[32px] w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-natural-border animate-in fade-in zoom-in-95 duration-150 my-2 sm:my-8">
            
            {/* Action Bar */}
            <div className="p-3.5 sm:p-4 bg-natural-primary text-white flex items-center justify-between print:hidden shrink-0">
              <span className="text-[10px] font-bold font-mono text-natural-sand tracking-widest uppercase truncate max-w-[200px] sm:max-w-none">
                Official Monthly Sales Ledger
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 sm:px-4 py-1.5 sm:py-2 bg-natural-accent hover:opacity-90 text-white rounded-full text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-sm"
                >
                  <Printer className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Print / PDF Export</span><span className="sm:hidden">Print</span>
                </button>
                <button 
                  onClick={() => setIsMonthlyReportOpen(false)} 
                  className="text-natural-sand hover:text-white cursor-pointer p-1.5 hover:bg-natural-hover rounded-xl transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Print Area */}
            <div id="print-area" className="p-4 sm:p-10 space-y-6 sm:space-y-8 bg-white text-natural-dark font-sans print:p-0 overflow-y-auto flex-1">
              
              {/* Header block */}
              <div className="flex flex-col sm:flex-row sm:justify-between items-start gap-4 border-b border-natural-border-light pb-4 sm:pb-6">
                <div>
                  <h1 className="text-xl sm:text-2xl font-serif italic text-natural-primary tracking-tight">Hags Flora</h1>
                  <p className="text-[9px] text-natural-muted font-bold tracking-[0.2em] uppercase mt-1">Hotel Amenities & Hospitality Supplies PLC</p>
                  
                  <div className="text-[10px] text-natural-muted space-y-0.5 mt-2 sm:mt-4 leading-relaxed">
                    <p>Bole Sub City, Woreda 03, Addis Ababa, Ethiopia</p>
                    <p>Phone: +251-11-661-0011 | Email: sales@hagsflora.com</p>
                    <p>TIN: 1000760922570</p>
                  </div>
                </div>

                <div className="text-left sm:text-right w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-natural-border-light">
                  <span className="text-xl sm:text-2xl font-serif tracking-widest uppercase text-natural-muted italic block">SALES LEDGER</span>
                  <div className="text-[10px] sm:text-[11px] text-natural-muted space-y-1 mt-2 sm:mt-4">
                    <p>Period: <strong>{monthNames[month]} {year}</strong></p>
                    <p>Generated: <strong>{new Date().toLocaleString()}</strong></p>
                    <p>Document: <strong>HF-SL-{year}-{String(month + 1).padStart(2, '0')}</strong></p>
                  </div>
                </div>
              </div>

              {/* Summary Stats Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4 text-xs">
                <div className="bg-natural-light p-3 sm:p-4 rounded-2xl border border-natural-border-light text-center">
                  <span className="text-[8px] sm:text-[9px] font-bold text-natural-muted uppercase tracking-wider block">Gross Sales Revenue</span>
                  <p className="font-mono text-sm sm:text-lg font-bold text-natural-accent mt-1 truncate">{formatCurrency(totalMonthlyRevenue)}</p>
                </div>
                <div className="bg-natural-light p-3 sm:p-4 rounded-2xl border border-natural-border-light text-center">
                  <span className="text-[8px] sm:text-[9px] font-bold text-natural-muted uppercase tracking-wider block">Sales VAT (15%)</span>
                  <p className="font-mono text-sm sm:text-lg font-bold text-natural-primary mt-1 truncate">{formatCurrency(totalMonthlyTax)}</p>
                </div>
                <div className="bg-natural-light p-3 sm:p-4 rounded-2xl border border-natural-border-light text-center">
                  <span className="text-[8px] sm:text-[9px] font-bold text-natural-muted uppercase tracking-wider block">Total Items Sold</span>
                  <p className="font-mono text-sm sm:text-lg font-bold text-natural-primary mt-1">
                    {totalMonthlyUnitsSold} <span className="text-[9px] sm:text-[10px] font-sans font-medium text-natural-muted">units</span>
                  </p>
                </div>
                <div className="bg-natural-light p-3 sm:p-4 rounded-2xl border border-natural-border-light text-center">
                  <span className="text-[8px] sm:text-[9px] font-bold text-natural-muted uppercase tracking-wider block">Realized Margin</span>
                  <p className={`font-mono text-sm sm:text-lg font-bold mt-1 truncate ${totalMonthlyProfit >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                    {formatCurrency(totalMonthlyProfit)}
                  </p>
                </div>
              </div>

              {/* Section 1: Realized Product Sales Breakdown */}
              <div className="space-y-3">
                <div className="border-b border-natural-border-light pb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-natural-primary flex items-center gap-1.5">
                    <TrendingUp className="h-4 w-4 text-natural-accent shrink-0" />
                    1. Realized Product Sales Breakdown (Accepted Quotes)
                  </h3>
                </div>
                <div className="overflow-x-auto -mx-2 px-2">
                  <table className="w-full text-left text-[11px] border-collapse min-w-[600px] sm:min-w-0">
                    <thead>
                      <tr className="bg-natural-primary text-white text-[9px] font-bold uppercase tracking-wider">
                        <th className="p-2.5 pl-3 rounded-l-xl">SKU</th>
                        <th className="p-2.5">Product Name</th>
                        <th className="p-2.5 text-center">Units Sold</th>
                        <th className="p-2.5 text-right">Unit Cost</th>
                        <th className="p-2.5 text-right">Avg Price</th>
                        <th className="p-2.5 text-right">Total Revenue</th>
                        <th className="p-2.5 text-right pr-3 rounded-r-xl">Est. Margin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-natural-border-light">
                      {monthlyItemsSold.map((item, idx) => (
                        <tr key={idx} className="hover:bg-natural-light/20">
                          <td className="p-2.5 pl-3 font-mono font-bold text-natural-muted">{item.sku || "—"}</td>
                          <td className="p-2.5 font-serif font-medium text-natural-dark">{item.productName}</td>
                          <td className="p-2.5 text-center font-mono font-bold">{item.quantity}</td>
                          <td className="p-2.5 text-right font-mono text-natural-muted">{formatCurrency(item.cost)}</td>
                          <td className="p-2.5 text-right font-mono text-natural-muted">{formatCurrency(item.avgPrice)}</td>
                          <td className="p-2.5 text-right font-mono font-bold text-natural-dark">{formatCurrency(item.revenue)}</td>
                          <td className={`p-2.5 text-right pr-3 font-mono font-bold ${item.profit >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                            {formatCurrency(item.profit)}
                          </td>
                        </tr>
                      ))}
                      {monthlyItemsSold.length === 0 && (
                        <tr>
                          <td colSpan={7} className="p-6 text-center text-natural-muted italic font-serif">
                            No corporate products officially sold this month.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Section 2: Chronological Quotations Sales Ledger */}
              <div className="space-y-3">
                <div className="border-b border-natural-border-light pb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-natural-primary flex items-center gap-1.5">
                    <FileText className="h-4 w-4 text-natural-accent shrink-0" />
                    2. Chronological Sales Transaction Registry
                  </h3>
                </div>
                <div className="overflow-x-auto -mx-2 px-2">
                  <table className="w-full text-left text-[11px] border-collapse min-w-[550px] sm:min-w-0">
                    <thead>
                      <tr className="bg-natural-primary text-white text-[9px] font-bold uppercase tracking-wider">
                        <th className="p-2.5 pl-3 rounded-l-xl">Date</th>
                        <th className="p-2.5">Client Name</th>
                        <th className="p-2.5 font-mono">Invoice / Quote #</th>
                        <th className="p-2.5 text-right">Subtotal</th>
                        <th className="p-2.5 text-right">VAT (15%)</th>
                        <th className="p-2.5 text-right pr-3 rounded-r-xl">Grand Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-natural-border-light">
                      {acceptedMonthQuotes.map((q, idx) => (
                        <tr key={idx} className="hover:bg-natural-light/20">
                          <td className="p-2.5 pl-3 text-natural-muted">{new Date(q.date).toLocaleDateString()}</td>
                          <td className="p-2.5 font-serif font-medium text-natural-dark">{q.clientName}</td>
                          <td className="p-2.5 font-mono font-bold text-natural-accent">{q.quoteNumber}</td>
                          <td className="p-2.5 text-right font-mono text-natural-muted">{formatCurrency(q.subtotal)}</td>
                          <td className="p-2.5 text-right font-mono text-natural-muted">{formatCurrency(q.taxAmount)}</td>
                          <td className="p-2.5 text-right pr-3 font-mono font-bold text-natural-dark">{formatCurrency(q.total)}</td>
                        </tr>
                      ))}
                      {acceptedMonthQuotes.length === 0 && (
                        <tr>
                          <td colSpan={6} className="p-6 text-center text-natural-muted italic font-serif">
                            No accepted transaction invoices processed this month.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 sm:gap-12 pt-8 sm:pt-16 border-t border-natural-border-light text-xs">
                <div className="text-center space-y-3">
                  <div className="border-b border-natural-border w-40 sm:w-48 mx-auto h-8"></div>
                  <span className="text-[9px] font-bold text-natural-muted uppercase tracking-wider">ERP Auditor / Officer</span>
                </div>
                <div className="text-center space-y-3">
                  <div className="border-b border-natural-border w-40 sm:w-48 mx-auto h-8"></div>
                  <span className="text-[9px] font-bold text-natural-muted uppercase tracking-wider">Sales Director & Stamp</span>
                </div>
              </div>

            </div>

            {/* Footer */}
            <div className="p-3 sm:p-4 bg-natural-light/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-center text-[10px] text-natural-muted border-t border-natural-border-light print:hidden shrink-0">
              <span className="leading-tight">Monthly Sales Ledger in Ethiopian Birr (ETB).</span>
              <button
                onClick={() => setIsMonthlyReportOpen(false)}
                className="w-full sm:w-auto px-5 py-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-full text-xs font-semibold transition cursor-pointer"
              >
                Close / Return to Activity Ledger
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
