import React, { useState } from "react";
import { 
  FileText, 
  Plus, 
  Search, 
  Filter, 
  Eye, 
  Trash2, 
  Printer, 
  Sparkles, 
  X, 
  CheckCircle, 
  FileSpreadsheet, 
  Calendar,
  DollarSign,
  PlusCircle,
  MinusCircle,
  AlertCircle
} from "lucide-react";
import { Quote, Product, Client, QuoteItem, QuoteStatus } from "../../types";

interface QuotationManagerProps {
  quotes: Quote[];
  products: Product[];
  clients: Client[];
  onAddQuote: (quote: Omit<Quote, "id" | "quoteNumber">) => Promise<void>;
  onUpdateQuote: (id: string, quote: Partial<Quote>) => Promise<void>;
}

export default function QuotationManager({
  quotes,
  products,
  clients,
  onAddQuote,
  onUpdateQuote
}: QuotationManagerProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  // Modals and form state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isDirectSale, setIsDirectSale] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [activeQuote, setActiveQuote] = useState<Quote | null>(null);

  // Form Fields State
  const [clientId, setClientId] = useState("");
  const [clientNameInput, setClientNameInput] = useState("");
  const [validDays, setValidDays] = useState(30);
  const [quoteItems, setQuoteItems] = useState<Omit<QuoteItem, "totalPrice">[]>([]);
  const [discount, setDiscount] = useState<number>(0);
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<QuoteStatus>("Draft");

  // AI Parser Text
  const [aiInputText, setAiInputText] = useState("");
  const [aiParsing, setAiParsing] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiSuccessMessage, setAiSuccessMessage] = useState("");

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "ETB",
      minimumFractionDigits: 0,
    }).format(val);
  };

  // Run Search/Filter for quotes
  const filteredQuotes = quotes.filter(q => {
    const matchesSearch = q.quoteNumber.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          q.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (q.notes && q.notes.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = statusFilter === "All" || q.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Calculate prices for the currently drafted items (prices are VAT inclusive)
  const grossTotal = quoteItems.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  const total = Math.max(0, grossTotal - discount);
  const taxRate = 15; // Ethiopian standard 15% VAT contained in price
  const taxAmount = total > 0 ? (total * 15) / 115 : 0;
  const subtotal = total - taxAmount; // Net total excluding VAT

  // Open Create Form
  const handleOpenCreate = () => {
    const firstClient = clients[0];
    setClientId(firstClient?.id || "custom");
    setClientNameInput(firstClient?.companyName || "");
    setValidDays(30);
    setQuoteItems([]);
    setDiscount(0);
    setNotes("Standard 30-day corporate credit terms. Thank you for doing business with Hags Flora.");
    setStatus("Draft");
    setAiInputText("");
    setAiError("");
    setAiSuccessMessage("");
    setIsDirectSale(false);
    setIsCreateOpen(true);
  };

  const handleOpenDirectSale = () => {
    const firstClient = clients[0];
    setClientId(firstClient?.id || "custom");
    setClientNameInput(firstClient?.companyName || "");
    setValidDays(30);
    setQuoteItems([]);
    setDiscount(0);
    setNotes("Direct Customer Sale & Stock Dispatch Invoice. Completed successfully.");
    setStatus("Accepted"); // Force Accepted status for direct sale
    setAiInputText("");
    setAiError("");
    setAiSuccessMessage("");
    setIsDirectSale(true);
    setIsCreateOpen(true);
  };

  // Handle Add Item to currently building quote
  const handleAddProductToQuote = (productId: string) => {
    const prod = products.find(p => p.id === productId);
    if (!prod) return;

    // Check if product is already in the items
    const exists = quoteItems.find(item => item.productId === productId);
    if (exists) {
      setQuoteItems(quoteItems.map(item => 
        item.productId === productId 
          ? { ...item, quantity: item.quantity + 50 } 
          : item
      ));
    } else {
      setQuoteItems([
        ...quoteItems,
        {
          productId: prod.id,
          productName: prod.name,
          sku: prod.sku,
          quantity: 100, // default quantity
          unitPrice: prod.price
        }
      ]);
    }
  };

  const handleUpdateItemQty = (productId: string, qty: number) => {
    setQuoteItems(quoteItems.map(item => 
      item.productId === productId 
        ? { ...item, quantity: Math.max(1, qty) } 
        : item
    ));
  };

  const handleUpdateItemPrice = (productId: string, price: number) => {
    setQuoteItems(quoteItems.map(item => 
      item.productId === productId 
        ? { ...item, unitPrice: Math.max(0, price) } 
        : item
    ));
  };

  const handleRemoveItem = (productId: string) => {
    setQuoteItems(quoteItems.filter(item => item.productId !== productId));
  };

  // Submit Draft
  const handleSaveQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientNameInput.trim()) {
      alert("Please specify a target client hotel.");
      return;
    }
    if (quoteItems.length === 0) {
      alert("Please add at least one hospitality supply item to the quotation.");
      return;
    }

    // Try to match with existing client
    const matchedClient = clients.find(c => c.id === clientId || c.companyName.toLowerCase() === clientNameInput.trim().toLowerCase());
    const finalClientId = matchedClient ? matchedClient.id : "custom";
    const finalClientName = matchedClient ? matchedClient.companyName : clientNameInput.trim();

    // Check stock availability if status is Accepted (Deduct stock immediately)
    if (status === "Accepted") {
      for (const item of quoteItems) {
        const product = products.find(p => p.id === item.productId);
        if (!product) {
          alert(`Product "${item.productName}" was not found in the catalog directory.`);
          return;
        }
        if (item.quantity > product.quantity) {
          alert(`Sales Transaction Blocked:\n\nInsufficient stock for "${item.productName}".\nRequested quantity: ${item.quantity} ${product.unit}\nAvailable in stock: ${product.quantity} ${product.unit}\n\nPlease adjust the transaction quantity or restock the product.`);
          return;
        }
      }
    }

    // Format final items
    const finalItems: QuoteItem[] = quoteItems.map(item => ({
      ...item,
      totalPrice: item.quantity * item.unitPrice
    }));

    const date = new Date().toISOString();
    const validUntil = new Date(Date.now() + validDays * 24 * 60 * 60 * 1000).toISOString();

    await onAddQuote({
      clientId: finalClientId,
      clientName: finalClientName,
      status,
      date,
      validUntil,
      items: finalItems,
      subtotal,
      discount,
      taxRate,
      taxAmount,
      total,
      notes,
      createdBy: "Lead Sales Coordinator"
    });

    setIsCreateOpen(false);
  };

  // AI-Assisted Quote Parser (Calls /api/gemini/assist on backend)
  const handleAIParseRequest = async () => {
    if (!aiInputText.trim()) {
      setAiError("Please paste a request text first (e.g. an email, invoice notes, or purchase request).");
      return;
    }

    setAiParsing(true);
    setAiError("");
    setAiSuccessMessage("");

    try {
      const token = localStorage.getItem("hags_flora_session_token");
      const response = await fetch("/api/gemini/assist", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token || ""}`
        },
        body: JSON.stringify({
          prompt: aiInputText,
          type: "quotation"
        })
      });

      const data = await response.json();

      if (response.ok && data) {
        // Pre-fill fields
        if (data.clientId) {
          setClientId(data.clientId);
          const matched = clients.find(c => c.id === data.clientId);
          if (matched) setClientNameInput(matched.companyName);
        } else if (data.clientName) {
          setClientNameInput(data.clientName);
          // Find matching client by name
          const match = clients.find(c => c.companyName.toLowerCase().includes(data.clientName.toLowerCase()));
          if (match) {
            setClientId(match.id);
            setClientNameInput(match.companyName);
          } else {
            setClientId("custom");
          }
        }

        if (data.notes) {
          setNotes(data.notes);
        }

        if (data.items && Array.isArray(data.items)) {
          // Map to building items
          const parsedItems = data.items.map((item: any) => {
            // Find registered product if exists
            const matchedProduct = products.find(p => p.sku === item.sku || p.name.toLowerCase().includes(item.productName.toLowerCase()));
            return {
              productId: matchedProduct ? matchedProduct.id : `new-${Date.now()}-${item.sku}`,
              productName: item.productName,
              sku: item.sku || "HF-NEW",
              quantity: item.quantity || 100,
              unitPrice: item.unitPrice || 50
            };
          });

          setQuoteItems(parsedItems);
          setAiSuccessMessage(`Successfully matched ${parsedItems.length} products to inventory! Please review before saving.`);
        } else {
          setAiError("AI generated response but no products could be parsed correctly.");
        }
      } else {
        setAiError(data.error || "Failed to process text. Ensure your Gemini API Key is configured.");
      }
    } catch (err) {
      setAiError("Connection error while calling Gemini AI assistant. Please try again.");
    } finally {
      setAiParsing(false);
    }
  };

  // Update Status of an existing Quote
  const handleUpdateStatus = async (quoteId: string, newStatus: QuoteStatus) => {
    if (newStatus === "Accepted") {
      const quote = quotes.find(q => q.id === quoteId);
      if (quote) {
        for (const item of quote.items) {
          const product = products.find(p => p.id === item.productId || p.sku === item.sku);
          if (!product) {
            alert(`Product "${item.productName}" was not found in the catalog.`);
            return;
          }
          if (item.quantity > product.quantity) {
            alert(`Transition Blocked:\n\nInsufficient stock for "${item.productName}".\nRequested quantity: ${item.quantity} ${product.unit}\nAvailable in stock: ${product.quantity} ${product.unit}\n\nPlease restock or edit the quotation before accepting.`);
            return;
          }
        }
      }
    }
    await onUpdateQuote(quoteId, { status: newStatus });
  };

  // Open Receipt Print Preview Document
  const handleOpenPreview = (quote: Quote) => {
    setActiveQuote(quote);
    setIsPreviewOpen(true);
  };

  return (
    <div id="quotations-view-root" className="space-y-8 animate-in fade-in duration-200">
      
      {/* Header Panel */}
      <div id="quotation-header" className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-serif text-natural-dark tracking-tight">Quotation & Sales Portal</h2>
          <p className="text-xs text-natural-muted">Draft corporate quotations, log direct customer sales, print invoices, and use Gemini AI automation.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            id="new-quote-launcher-btn"
            onClick={handleOpenCreate}
            className="px-5 py-2.5 bg-natural-accent hover:opacity-90 text-white rounded-full text-xs font-semibold flex items-center gap-2 shadow-sm cursor-pointer transition-all"
          >
            <Plus className="h-4 w-4" /> Create Sales Quotation
          </button>
          
          <button
            id="direct-sale-launcher-btn"
            onClick={handleOpenDirectSale}
            className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-full text-xs font-semibold flex items-center gap-2 shadow-sm cursor-pointer transition-all"
          >
            <Plus className="h-4 w-4" /> Log Direct Sale / Invoice
          </button>
        </div>
      </div>

      {/* Main Filter and Search Bar */}
      <div id="quotation-filters" className="bg-white p-5 rounded-[32px] border border-natural-border shadow-sm flex flex-col md:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-4 top-3.5 h-4 w-4 text-natural-muted" />
          <input
            type="text"
            placeholder="Search quotations by quote reference, hotel name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 text-xs bg-natural-light/50 border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
          <Filter className="h-4 w-4 text-natural-muted shrink-0" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full md:w-44 px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark cursor-pointer"
          >
            <option value="All">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Sent">Sent</option>
            <option value="Accepted">Accepted</option>
            <option value="Declined">Declined</option>
          </select>
        </div>
      </div>

      {/* Quotation Table/Cards List */}
      <div id="quotation-table-container" className="bg-white rounded-[32px] border border-natural-border shadow-sm overflow-hidden">
        {/* Desktop View: Table */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-natural-light/75 border-b border-natural-border text-[10px] font-bold text-natural-muted uppercase tracking-wider">
                <th className="p-4 pl-6">Quote Number</th>
                <th className="p-4">Client Hotel</th>
                <th className="p-4">Date</th>
                <th className="p-4">Validity</th>
                <th className="p-4 text-right">Total Offer</th>
                <th className="p-4 text-center">Status</th>
                <th className="p-4 pr-6 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-natural-border-light text-xs">
              {filteredQuotes.map((q) => (
                <tr key={q.id} id={`quote-row-${q.id}`} className="hover:bg-natural-light/40 transition-colors">
                  <td className="p-4 pl-6 font-mono font-bold text-natural-dark">
                    {q.quoteNumber}
                  </td>
                  <td className="p-4 font-serif font-bold text-natural-dark">
                    {q.clientName}
                  </td>
                  <td className="p-4 text-natural-muted">
                    {new Date(q.date).toLocaleDateString()}
                  </td>
                  <td className="p-4 text-natural-muted">
                    {new Date(q.validUntil).toLocaleDateString()}
                  </td>
                  <td className="p-4 text-right font-mono font-bold text-natural-dark">
                    {formatCurrency(q.total)}
                  </td>
                  <td className="p-4 text-center">
                    <span className={`inline-flex px-3 py-1 rounded-full text-[10px] font-bold ${
                      q.status === 'Accepted' ? 'bg-natural-light text-natural-accent border border-natural-border' :
                      q.status === 'Sent' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                      q.status === 'Declined' ? 'bg-red-50 text-red-600 border border-red-200' :
                      'bg-slate-50 text-slate-500 border border-slate-200'
                    }`}>
                      {q.status}
                    </span>
                  </td>
                  <td className="p-4 pr-6">
                    <div className="flex items-center justify-center gap-2">
                      {/* Quick Print/View Formal Receipt */}
                      <button
                        id={`print-quote-btn-${q.id}`}
                        onClick={() => handleOpenPreview(q)}
                        className="px-4 py-2 border border-natural-border hover:bg-natural-light text-natural-dark hover:text-natural-accent rounded-full flex items-center gap-1.5 cursor-pointer transition font-semibold text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" /> View Receipt
                      </button>

                      {/* Status quick transitions */}
                      <select
                        id={`change-status-${q.id}`}
                        value={q.status}
                        onChange={(e) => handleUpdateStatus(q.id, e.target.value as QuoteStatus)}
                        className="px-2 py-1.5 text-[11px] border border-natural-border rounded-xl bg-white text-natural-dark focus:outline-none cursor-pointer"
                      >
                        <option value="Draft">Draft</option>
                        <option value="Sent">Sent</option>
                        <option value="Accepted">✓ Accept</option>
                        <option value="Declined">✗ Decline</option>
                      </select>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredQuotes.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center p-12 text-natural-muted font-serif italic text-sm">
                    No quotations registered matching filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile View: Cards */}
        <div className="block sm:hidden divide-y divide-natural-border-light">
          {filteredQuotes.map((q) => (
            <div key={q.id} className="p-4 space-y-3 hover:bg-natural-light/20 transition-colors">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-natural-dark text-xs bg-natural-light border border-natural-border px-2 py-0.5 rounded-lg">
                  {q.quoteNumber}
                </span>
                <span className={`inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold ${
                  q.status === 'Accepted' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                  q.status === 'Sent' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                  q.status === 'Declined' ? 'bg-red-50 text-red-600 border border-red-200' :
                  'bg-slate-50 text-slate-500 border border-slate-200'
                }`}>
                  {q.status}
                </span>
              </div>

              <div>
                <h4 className="font-serif font-bold text-sm text-natural-dark">{q.clientName}</h4>
                <div className="flex items-center gap-4 text-[10px] text-natural-muted mt-1">
                  <span>Issued: {new Date(q.date).toLocaleDateString()}</span>
                  <span>Valid: {new Date(q.validUntil).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-natural-border-light">
                <div>
                  <span className="text-[9px] text-natural-muted block uppercase font-bold tracking-wider leading-none">Total Offer</span>
                  <span className="font-mono font-bold text-natural-dark text-xs mt-0.5 block">{formatCurrency(q.total)}</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleOpenPreview(q)}
                    className="p-1.5 border border-natural-border hover:bg-natural-light text-natural-dark rounded-xl transition cursor-pointer"
                    title="View Receipt"
                  >
                    <Eye className="h-4 w-4" />
                  </button>

                  <select
                    value={q.status}
                    onChange={(e) => handleUpdateStatus(q.id, e.target.value as QuoteStatus)}
                    className="px-2 py-1 text-[11px] border border-natural-border rounded-xl bg-white text-natural-dark focus:outline-none cursor-pointer"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Sent">Sent</option>
                    <option value="Accepted">✓ Accept</option>
                    <option value="Declined">✗ Decline</option>
                  </select>
                </div>
              </div>
            </div>
          ))}

          {filteredQuotes.length === 0 && (
            <div className="text-center p-12 text-natural-muted font-serif italic text-xs">
              No quotations registered matching filters.
            </div>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* 1. Modal Dialog: Create / Draft Quote */}
      {/* ======================================================== */}
      {isCreateOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] w-full max-w-5xl h-[90vh] overflow-hidden shadow-2xl border border-natural-border animate-in fade-in zoom-in-95 duration-150 flex flex-col">
            
            {/* Header */}
            <div className="p-6 bg-natural-primary text-white flex items-center justify-between shrink-0">
              <div className="space-y-1">
                <h3 className="font-serif text-lg text-natural-sand">
                  {isDirectSale ? "Log Direct Customer Sale & Invoice" : "Draft Corporate Sales Quotation"}
                </h3>
                <p className="text-[10px] text-natural-muted uppercase tracking-wider">
                  {isDirectSale 
                    ? "Log direct sale to deduct from inventory immediately and generate invoice receipt." 
                    : "Specify client details, supply list, and credit parameters."}
                </p>
              </div>
              <button onClick={() => setIsCreateOpen(false)} className="text-natural-sand hover:text-white cursor-pointer p-1.5 rounded-xl hover:bg-natural-hover">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Split Grid Content: AI Assistant vs Form builder */}
            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Left Side: AI smart parse assist bento (4 cols) */}
              <div className="lg:col-span-4 bg-natural-light/80 p-5 rounded-[24px] border border-natural-border flex flex-col justify-between h-fit gap-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="p-1 rounded bg-natural-accent text-white">
                      <Sparkles className="h-4 w-4" />
                    </div>
                    <h4 className="text-xs font-bold text-natural-dark uppercase tracking-wider">AI Quote Draft Assistant</h4>
                  </div>
                  <p className="text-[11px] text-natural-muted leading-relaxed">
                    Paste raw customer procurement emails or verbal specifications here. Our server-side Gemini will parse the text and map items to existing products.
                  </p>
                  
                  <textarea
                    rows={8}
                    placeholder="Example: 'Hi, Helen from Hilton Hotel here. We need 300 bath towels and 500 slippers quickly, standard pricing...'"
                    value={aiInputText}
                    onChange={(e) => setAiInputText(e.target.value)}
                    className="w-full p-3 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent placeholder-natural-muted text-natural-dark leading-relaxed font-mono"
                  />

                  {aiError && (
                    <div className="p-3 bg-red-50 border border-red-100 rounded-xl flex items-start gap-2 text-[10px] text-red-700 leading-relaxed">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-500" />
                      <span>{aiError}</span>
                    </div>
                  )}

                  {aiSuccessMessage && (
                    <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-[10px] text-emerald-800 leading-relaxed">
                      {aiSuccessMessage}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleAIParseRequest}
                  disabled={aiParsing}
                  className="w-full py-2.5 bg-natural-accent hover:opacity-90 disabled:opacity-50 text-white text-xs font-bold rounded-full flex items-center justify-center gap-2 transition shadow-sm cursor-pointer shrink-0"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {aiParsing ? "AI Extraction Running..." : "Extract Products via AI"}
                </button>
              </div>

              {/* Right Side: Primary Form Builder (8 cols) */}
              <form onSubmit={handleSaveQuote} className="lg:col-span-8 space-y-6">
                
                {/* Section 1: Client and dates */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-natural-light/60 p-4 rounded-2xl border border-natural-border-light">
                  <div>
                    <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Target Client Hotel (Select or Type Custom)</label>
                    <input
                      type="text"
                      list="client-hotels-datalist"
                      required
                      value={clientNameInput}
                      placeholder="e.g. Hilton Addis Ababa"
                      onChange={(e) => {
                        const val = e.target.value;
                        setClientNameInput(val);
                        const match = clients.find(c => c.companyName.toLowerCase() === val.toLowerCase());
                        if (match) {
                          setClientId(match.id);
                        } else {
                          setClientId("custom");
                        }
                      }}
                      className="w-full px-3 py-2 text-xs border border-natural-border rounded-xl bg-white focus:outline-none focus:border-natural-accent text-natural-dark font-medium"
                    />
                    <datalist id="client-hotels-datalist">
                      {clients.map(c => (
                        <option key={c.id} value={c.companyName} />
                      ))}
                    </datalist>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Validity (Days)</label>
                    <input
                      type="number"
                      min="5"
                      max="180"
                      required
                      value={validDays}
                      onChange={(e) => setValidDays(Number(e.target.value))}
                      className="w-full px-2.5 py-2 text-xs border border-natural-border rounded-xl focus:outline-none font-mono text-natural-dark"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Initial Status</label>
                    {isDirectSale ? (
                      <div className="px-2.5 py-2 text-xs border border-emerald-200 bg-emerald-50 text-emerald-800 font-bold rounded-xl flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                        Accepted (Immediate Sale)
                      </div>
                    ) : (
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value as QuoteStatus)}
                        className="w-full px-2.5 py-2 text-xs border border-natural-border rounded-xl bg-white focus:outline-none text-natural-dark cursor-pointer"
                      >
                        <option value="Draft">Draft</option>
                        <option value="Sent">Sent</option>
                        <option value="Accepted">Accepted (reserve stock)</option>
                      </select>
                    )}
                  </div>
                </div>

                {/* Section 2: Catalog Quick Adder */}
                <div className="space-y-2">
                  <span className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider">Quick Add products from Catalog</span>
                  <div className="flex flex-wrap gap-2.5 p-3.5 bg-natural-light/50 rounded-2xl border border-natural-border-light">
                    {(() => {
                      const standardCategories = ["Guest Amenities", "Kitchen Care", "Linens", "Housekeeping", "Laundry", "Cleaning Chemicals"];
                      return standardCategories.map(cat => {
                        const catProducts = products.filter(p => p.category === cat);
                        if (catProducts.length === 0) return null;
                        return (
                          <CategoryDropdown 
                            key={cat} 
                            category={cat} 
                            products={catProducts} 
                            onAdd={handleAddProductToQuote} 
                          />
                        );
                      });
                    })()}
                  </div>
                </div>

                {/* Section 3: Added Items Table */}
                <div className="space-y-2">
                  <span className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider">Selected quotation Items</span>
                  <div className="border border-natural-border rounded-2xl overflow-hidden shadow-sm bg-white">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="bg-natural-light/70 border-b border-natural-border text-[10px] font-bold text-natural-muted uppercase tracking-wider">
                          <th className="p-3 pl-4">Product Details</th>
                          <th className="p-3 text-center" style={{ width: "130px" }}>Quantity</th>
                          <th className="p-3 text-right" style={{ width: "130px" }}>Unit Price (ETB)</th>
                          <th className="p-3 text-right" style={{ width: "120px" }}>Total (ETB)</th>
                          <th className="p-3 text-center" style={{ width: "40px" }}></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-natural-border-light text-xs">
                        {quoteItems.map((item) => {
                          const product = products.find(p => p.id === item.productId || p.sku === item.sku);
                          const isOverStock = product && item.quantity > product.quantity;
                          return (
                            <tr key={item.productId} className={`hover:bg-natural-light/20 transition-all ${isOverStock ? 'bg-red-50/50' : ''}`}>
                              <td className="p-3 pl-4">
                                <span className="text-[10px] font-mono font-bold text-natural-muted bg-natural-light border border-natural-border px-1.5 py-0.5 rounded-lg">
                                  {item.sku}
                                </span>
                                <div className="font-bold text-natural-dark mt-1.5">{item.productName}</div>
                                {product && (
                                  <div className="text-[10px] text-natural-muted mt-1">
                                    Current Catalog Stock: <strong className={product.quantity <= product.minStock ? 'text-red-600 font-bold' : 'text-natural-dark'}>{product.quantity} {product.unit}</strong> available
                                  </div>
                                )}
                              </td>
                              <td className="p-3">
                                <input
                                  type="number"
                                  min="1"
                                  required
                                  value={item.quantity}
                                  onChange={(e) => handleUpdateItemQty(item.productId, parseInt(e.target.value) || 0)}
                                  className={`w-full px-2.5 py-1 text-center bg-white border rounded-xl font-mono text-natural-dark focus:outline-none transition-all ${
                                    isOverStock ? 'border-red-500 ring-1 ring-red-500' : 'border-natural-border focus:border-natural-accent'
                                  }`}
                                />
                                {isOverStock && (
                                  <span className="text-[9px] text-red-600 font-bold block mt-1 text-center">
                                    ⚠️ Exceeds Stock ({product.quantity} left)
                                  </span>
                                )}
                              </td>
                              <td className="p-3">
                                <input
                                  type="number"
                                  min="0"
                                  step="0.1"
                                  required
                                  value={item.unitPrice}
                                  onChange={(e) => handleUpdateItemPrice(item.productId, parseFloat(e.target.value) || 0)}
                                  className="w-full px-2.5 py-1 text-right bg-white border border-natural-border rounded-xl font-mono text-natural-dark focus:outline-none focus:border-natural-accent"
                                />
                              </td>
                              <td className="p-3 text-right font-mono font-bold text-natural-dark">
                                {formatCurrency(item.quantity * item.unitPrice)}
                              </td>
                              <td className="p-3 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveItem(item.productId)}
                                  className="text-natural-muted hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}

                        {quoteItems.length === 0 && (
                          <tr>
                            <td colSpan={5} className="text-center p-8 text-natural-muted font-serif italic text-xs">
                              No items selected yet. Click quick tags above or parse an email via AI to draft.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Section 4: Terms and Pricing Summary */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Notes / Special terms */}
                  <div>
                    <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1.5">Quotation Notes / Terms</label>
                    <textarea
                      rows={4}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full p-3 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent leading-relaxed text-natural-dark"
                    />
                  </div>

                  {/* Calculations breakdown */}
                  <div className="bg-natural-light/50 p-5 rounded-2xl border border-natural-border-light text-xs space-y-3">
                    <div className="flex justify-between">
                      <span className="text-natural-muted font-medium">Gross Total (VAT Incl.)</span>
                      <span className="font-mono font-bold text-natural-dark">{formatCurrency(grossTotal)}</span>
                    </div>

                    <div className="flex items-center justify-between gap-4">
                      <span className="text-natural-muted font-medium shrink-0">Flat Discount (ETB)</span>
                      <input
                        type="number"
                        min="0"
                        value={discount || ""}
                        onChange={(e) => setDiscount(Math.max(0, parseFloat(e.target.value) || 0))}
                        className="w-32 px-2.5 py-1 text-right border border-natural-border rounded-xl bg-white font-mono text-natural-dark"
                      />
                    </div>

                    <div className="pt-2 border-t border-natural-border-light space-y-1.5 text-[11px]">
                      <div className="flex justify-between text-natural-muted">
                        <span>Net Subtotal (Excl. VAT)</span>
                        <span className="font-mono font-semibold">{formatCurrency(subtotal)}</span>
                      </div>
                      <div className="flex justify-between text-natural-muted">
                        <span>Included VAT (15%)</span>
                        <span className="font-mono font-semibold">{formatCurrency(taxAmount)}</span>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-natural-border flex justify-between items-baseline">
                      <div>
                        <span className="text-natural-dark font-bold text-xs uppercase tracking-wider block">Grand Total</span>
                        <span className="text-[9px] text-natural-muted">VAT Inclusive Price</span>
                      </div>
                      <span className="font-mono font-extrabold text-base text-natural-accent">{formatCurrency(total)}</span>
                    </div>
                  </div>
                </div>

                {/* Actions Footer */}
                <div className="flex justify-end gap-3 pt-6 border-t border-natural-border shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsCreateOpen(false)}
                    className="px-5 py-2.5 border border-natural-border text-natural-dark rounded-full text-xs font-semibold hover:bg-natural-light transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-natural-accent hover:opacity-90 text-white rounded-full text-xs font-bold transition shadow-sm cursor-pointer"
                  >
                    {isDirectSale ? "✓ Complete Direct Sale & Dispatch" : "Finalize & Create Quotation"}
                  </button>
                </div>

              </form>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. Modal Dialog: Corporate Print Preview Receipt */}
      {/* ======================================================== */}
      {isPreviewOpen && activeQuote && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-[20px] sm:rounded-[32px] w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-natural-border animate-in fade-in zoom-in-95 duration-150 my-2 sm:my-8">
            
            {/* Action Bar */}
            <div className="p-3.5 sm:p-4 bg-natural-primary text-white flex items-center justify-between print:hidden shrink-0">
              <span className="text-[10px] font-bold font-mono text-natural-sand tracking-widest uppercase truncate max-w-[200px] sm:max-w-none">
                Corporate Quotation Preview
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 sm:px-4 py-1.5 sm:py-2 bg-natural-accent hover:opacity-90 text-white rounded-full text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-sm"
                >
                  <Printer className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Print / PDF Export</span><span className="sm:hidden">Print</span>
                </button>
                <button onClick={() => setIsPreviewOpen(false)} className="text-natural-sand hover:text-white cursor-pointer p-1.5 hover:bg-natural-hover rounded-xl">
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
                  <span className="text-xl sm:text-2xl font-serif tracking-widest uppercase text-natural-muted italic block">QUOTATION</span>
                  <span className="font-mono text-xs font-bold text-natural-accent bg-natural-light border border-natural-border px-2.5 py-1 rounded-lg inline-block sm:block mt-2 sm:ml-auto">
                    {activeQuote.quoteNumber}
                  </span>
                  <div className="text-[10px] sm:text-[11px] text-natural-muted space-y-0.5 mt-2 sm:mt-4">
                    <p>Date: <strong>{new Date(activeQuote.date).toLocaleDateString()}</strong></p>
                    <p>Valid Until: <strong>{new Date(activeQuote.validUntil).toLocaleDateString()}</strong></p>
                  </div>
                </div>
              </div>

              {/* Client block */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-8 text-xs">
                <div className="bg-natural-light p-3.5 sm:p-4 rounded-2xl border border-natural-border-light space-y-1">
                  <span className="text-[9px] font-bold text-natural-muted uppercase tracking-wider">Prepared For Client:</span>
                  <p className="font-serif font-bold text-natural-primary text-sm">{activeQuote.clientName}</p>
                  <p className="text-natural-muted">Corporate Procurement Department</p>
                  <p className="text-natural-muted font-mono text-[10px] opacity-70">Ref ID: {activeQuote.clientId}</p>
                </div>
                <div className="bg-natural-light p-3.5 sm:p-4 rounded-2xl border border-natural-border-light space-y-1">
                  <span className="text-[9px] font-bold text-natural-muted uppercase tracking-wider">Payment Terms:</span>
                  <p className="font-bold text-natural-primary">Bank Transfer / Corporate Credit</p>
                  <p className="text-natural-muted">Subject to standard delivery timeline.</p>
                  <p className="text-natural-muted text-[10px] opacity-70 font-mono">Currency: Ethiopian Birr (ETB)</p>
                </div>
              </div>

              {/* Items list */}
              <div className="space-y-2">
                <div className="overflow-x-auto -mx-2 px-2">
                  <table className="w-full text-left text-xs border-collapse min-w-[500px] sm:min-w-0">
                    <thead>
                      <tr className="bg-natural-primary text-white text-[9px] font-bold uppercase tracking-wider">
                        <th className="p-2.5 sm:p-3 pl-3 sm:pl-4 rounded-l-xl">SKU</th>
                        <th className="p-2.5 sm:p-3">Specification</th>
                        <th className="p-2.5 sm:p-3 text-center" style={{ width: "70px" }}>Qty</th>
                        <th className="p-2.5 sm:p-3 text-right" style={{ width: "110px" }}>Unit Price</th>
                        <th className="p-2.5 sm:p-3 text-right pr-3 sm:pr-4 rounded-r-xl" style={{ width: "110px" }}>Total (ETB)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-natural-border-light">
                      {activeQuote.items.map((item, idx) => (
                        <tr key={idx} className="hover:bg-natural-light/20">
                          <td className="p-2.5 sm:p-3 pl-3 sm:pl-4 font-mono font-bold text-natural-muted">{item.sku}</td>
                          <td className="p-2.5 sm:p-3 font-serif font-medium text-natural-dark">{item.productName}</td>
                          <td className="p-2.5 sm:p-3 text-center font-mono text-natural-dark">{item.quantity}</td>
                          <td className="p-2.5 sm:p-3 text-right font-mono text-natural-dark">{formatCurrency(item.unitPrice)}</td>
                          <td className="p-2.5 sm:p-3 text-right pr-3 sm:pr-4 font-mono font-bold text-natural-dark">{formatCurrency(item.totalPrice)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Bottom calculations */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 pt-4 border-t border-natural-border-light">
                <div className="md:col-span-7 space-y-2">
                  <span className="text-[9px] font-bold text-natural-muted uppercase tracking-wider">Special Terms & Conditions:</span>
                  <p className="text-xs text-natural-muted leading-relaxed bg-natural-light/60 p-3 sm:p-4 rounded-2xl border border-natural-border-light">
                    {activeQuote.notes || "No special conditions noted."}
                  </p>
                </div>

                <div className="md:col-span-5 text-xs space-y-2.5 bg-natural-light/30 p-3.5 sm:p-0 rounded-2xl sm:rounded-none border sm:border-0 border-natural-border-light">
                  <div className="flex justify-between">
                    <span className="text-natural-muted">Subtotal:</span>
                    <span className="font-mono font-bold text-natural-dark">{formatCurrency(activeQuote.subtotal)}</span>
                  </div>
                  {activeQuote.discount > 0 && (
                    <div className="flex justify-between text-red-600">
                      <span>Discount deduction:</span>
                      <span className="font-mono font-bold">-{formatCurrency(activeQuote.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-natural-muted">VAT ({activeQuote.taxRate}%):</span>
                    <span className="font-mono font-bold text-natural-dark">{formatCurrency(activeQuote.taxAmount)}</span>
                  </div>
                  <div className="pt-2.5 border-t border-natural-border flex justify-between items-baseline text-sm font-bold text-natural-dark">
                    <span className="font-bold uppercase tracking-wider text-xs">Grand Total:</span>
                    <span className="font-mono text-base sm:text-lg font-bold text-natural-accent">{formatCurrency(activeQuote.total)}</span>
                  </div>
                </div>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 sm:gap-12 pt-8 sm:pt-16 border-t border-natural-border-light text-xs">
                <div className="text-center space-y-3">
                  <div className="border-b border-natural-border w-40 sm:w-48 mx-auto h-8"></div>
                  <span className="text-[9px] font-bold text-natural-muted uppercase tracking-wider">Authorized Signature</span>
                </div>
                <div className="text-center space-y-3">
                  <div className="border-b border-natural-border w-40 sm:w-48 mx-auto h-8"></div>
                  <span className="text-[9px] font-bold text-natural-muted uppercase tracking-wider">Customer Approval & Stamp</span>
                </div>
              </div>

            </div>

            {/* Footer */}
            <div className="p-3 sm:p-4 bg-natural-light/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-center text-[10px] text-natural-muted border-t border-natural-border-light print:hidden shrink-0">
              <span className="leading-tight">Receipt generated by HAGS FLORA ERP in Ethiopian Birr (ETB).</span>
              <button
                onClick={() => setIsPreviewOpen(false)}
                className="w-full sm:w-auto px-5 py-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-full text-xs font-semibold transition cursor-pointer"
              >
                Close / Return to Quotations
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

function CategoryDropdown({ 
  category, 
  products, 
  onAdd 
}: { 
  category: string; 
  products: Product[]; 
  onAdd: (id: string) => void; 
  key?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative inline-block text-left w-full sm:w-auto">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full sm:w-48 px-3 py-1.5 bg-white border border-natural-border hover:border-natural-accent text-natural-dark hover:text-natural-accent rounded-xl text-[11px] font-semibold flex items-center justify-between gap-1 transition cursor-pointer"
      >
        <span className="truncate">{category}</span>
        <div className="flex items-center gap-1 shrink-0">
          <span className="text-[9px] bg-natural-light px-1.5 py-0.2 rounded-full text-natural-muted font-bold">
            {products.length}
          </span>
          <svg className={`w-3 h-3 text-natural-muted transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          <div className="absolute left-0 mt-1 w-64 bg-white border border-natural-border rounded-xl shadow-lg z-20 py-1 max-h-56 overflow-y-auto animate-in fade-in slide-in-from-top-1 duration-100">
            {products.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onAdd(p.id);
                  setIsOpen(false);
                }}
                className="w-full text-left px-3 py-1.5 text-[11px] hover:bg-natural-light/60 transition-colors flex flex-col gap-0.5 border-b border-natural-light last:border-b-0 cursor-pointer"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-mono font-bold text-[9px] px-1 py-0.2 bg-natural-light border border-natural-border rounded text-natural-dark">
                    {p.sku}
                  </span>
                  <span className={`text-[9px] font-bold ${p.quantity <= p.minStock ? 'text-red-500' : 'text-natural-muted'}`}>
                    {p.quantity} left
                  </span>
                </div>
                <div className="text-natural-dark font-medium truncate w-full">{p.name}</div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
