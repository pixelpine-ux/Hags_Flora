import React, { useState, useEffect } from "react";
import { 
  Search, 
  Filter, 
  Plus, 
  AlertTriangle, 
  Sparkles, 
  Trash2, 
  Edit, 
  ArrowUpDown, 
  X,
  History,
  RotateCcw,
  Printer
} from "lucide-react";
import { Product, ProductUnit, Supplier } from "../../types";

interface InventoryManagerProps {
  products: Product[];
  suppliers: Supplier[];
  onAddProduct: (product: Omit<Product, "id" | "createdAt">) => Promise<void>;
  onUpdateProduct: (id: string, product: Partial<Product>) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onAdjustStock: (productId: string, change: number, reason: string) => Promise<void>;
  autoOpenAdd?: boolean;
  onClearAutoOpenAdd?: () => void;
}

export default function InventoryManager({
  products,
  suppliers,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onAdjustStock,
  autoOpenAdd,
  onClearAutoOpenAdd
}: InventoryManagerProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [stockFilter, setStockFilter] = useState<"All" | "Low">("All");
  const [selectedProductId, setSelectedProductId] = useState<string>("all");
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});

  const toggleCategoryCollapse = (catName: string) => {
    setCollapsedCategories(prev => ({ ...prev, [catName]: !prev[catName] }));
  };
  
  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isAdjustOpen, setIsAdjustOpen] = useState(false);
  const [isPrintReportOpen, setIsPrintReportOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);

  // Delete confirmation state
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);

  // Form Fields State
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Guest Amenities");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState(0);
  const [cost, setCost] = useState(0);
  const [quantity, setQuantity] = useState(0);
  const [minStock, setMinStock] = useState(20);
  const [unit, setUnit] = useState<ProductUnit>("pcs");
  const [supplierId, setSupplierId] = useState("");
  const [location, setLocation] = useState("");

  // Adjust Form State
  const [adjustChange, setAdjustChange] = useState<number>(0);
  const [adjustReason, setAdjustReason] = useState("");

  // AI Generation Loading State
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiError, setAiError] = useState("");

  // Distinct Categories from products + standard
  const standardCategories = ["Guest Amenities", "Kitchen Care", "Linens", "Housekeeping", "Laundry", "Cleaning Chemicals"];
  const categories = ["All", ...standardCategories];

  // Map supplier ID to Name
  const getSupplierName = (id: string) => {
    const s = suppliers.find(sup => sup.id === id);
    return s ? s.name : "N/A";
  };

  // Run search & filtering
  const filteredProducts = products.filter((prod) => {
    const matchesSearch = prod.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          prod.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          prod.description.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = selectedCategory === "All" || prod.category === selectedCategory;
    const matchesStock = stockFilter === "All" || (prod.quantity <= prod.minStock);

    return matchesSearch && matchesCategory && matchesStock;
  });

  const handleOpenAdd = () => {
    setSku("");
    setName("");
    setCategory("Guest Amenities");
    setDescription("");
    setPrice(0);
    setCost(0);
    setQuantity(0);
    setMinStock(0);
    setUnit("pcs");
    setSupplierId(suppliers[0]?.id || "");
    setLocation("Warehouse A");
    setIsAddOpen(true);
  };

  useEffect(() => {
    if (autoOpenAdd) {
      handleOpenAdd();
      if (onClearAutoOpenAdd) {
        onClearAutoOpenAdd();
      }
    }
  }, [autoOpenAdd, onClearAutoOpenAdd]);

  const handleOpenEdit = (prod: Product) => {
    setActiveProduct(prod);
    setSku(prod.sku);
    setName(prod.name);
    setCategory(prod.category);
    setDescription(prod.description);
    setPrice(prod.price);
    setCost(prod.cost);
    setQuantity(prod.quantity);
    setMinStock(prod.minStock);
    setUnit(prod.unit);
    setSupplierId(prod.supplierId);
    setLocation(prod.location);
    setIsEditOpen(true);
  };

  const handleOpenAdjust = (prod: Product) => {
    setActiveProduct(prod);
    setAdjustChange(50);
    setAdjustReason("Replenishment shipment receipt");
    setIsAdjustOpen(true);
  };

  const submitAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sku.trim() || !name.trim()) return;
    
    await onAddProduct({
      sku,
      name,
      category,
      description,
      price: Number(price),
      cost: Number(cost),
      quantity: Number(quantity),
      minStock: Number(minStock),
      unit,
      supplierId,
      location
    });
    setIsAddOpen(false);
  };

  const submitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProduct) return;
    
    await onUpdateProduct(activeProduct.id, {
      sku,
      name,
      category,
      description,
      price: Number(price),
      cost: Number(cost),
      quantity: Number(quantity),
      minStock: Number(minStock),
      unit,
      supplierId,
      location
    });
    setIsEditOpen(false);
  };

  const submitAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProduct || adjustChange === 0) return;
    
    const newTotal = activeProduct.quantity + Number(adjustChange);
    if (newTotal < 0) {
      alert("Error: Stock level cannot be adjusted below zero.");
      return;
    }
    
    await onAdjustStock(activeProduct.id, Number(adjustChange), adjustReason);
    setIsAdjustOpen(false);
  };

  // AI Description Copywriting call
  const generateAIDescription = async () => {
    if (!name.trim()) {
      setAiError("Please fill in the Product Name first to provide context for the copywriter.");
      return;
    }
    setAiGenerating(true);
    setAiError("");
    try {
      const token = localStorage.getItem("hags_flora_session_token");
      const response = await fetch("/api/gemini/assist", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token || ""}`
        },
        body: JSON.stringify({ 
          prompt: `Generate an elegant product description for a premium hotel amenity named "${name}" in category "${category}" with unit "${unit}".`,
          type: "description"
        })
      });

      const data = await response.json();
      if (response.ok && data.description) {
        setDescription(data.description);
      } else {
        setAiError(data.error || "Could not generate description. Please check your AI API key.");
      }
    } catch (err: any) {
      setAiError("Connection error while accessing Gemini assistant. Please try again.");
    } finally {
      setAiGenerating(false);
    }
  };

  const renderProductTable = (catProducts: Product[]) => {
    return (
      <div className="bg-white rounded-[24px] border border-natural-border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-natural-light/60 border-b border-natural-border text-[10px] font-bold text-natural-muted uppercase tracking-wider">
                <th className="p-4 pl-6">SKU / Item</th>
                <th className="p-4">Description</th>
                <th className="p-4 text-center">Stock Level</th>
                <th className="p-4 text-right">Unit Price (ETB, VAT Incl.)</th>
                <th className="p-4">Location</th>
                <th className="p-4">Supplier</th>
                <th className="p-4 pr-6 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-natural-border-light text-xs">
              {catProducts.map((prod) => {
                const isLowStock = prod.quantity <= prod.minStock;
                return (
                  <tr key={prod.id} id={`product-row-${prod.id}`} className="hover:bg-natural-light/30 transition-colors">
                    {/* SKU / Name */}
                    <td className="p-4 pl-6">
                      <div className="space-y-1">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 bg-natural-light border border-natural-border text-natural-dark rounded">
                          {prod.sku}
                        </span>
                        <div className="font-serif font-bold text-natural-dark text-sm mt-1">{prod.name}</div>
                      </div>
                    </td>
                    {/* Description */}
                    <td className="p-4 text-natural-muted max-w-[200px] truncate" title={prod.description}>
                      {prod.description || "—"}
                    </td>
                    {/* Stock Level */}
                    <td className="p-4 text-center">
                      <div className="flex flex-col items-center">
                        <span className={`font-mono font-bold text-sm ${isLowStock ? "text-red-600 font-extrabold" : "text-natural-dark"}`}>
                          {prod.quantity} {prod.unit}
                        </span>
                        <span className="text-[9px] text-natural-muted">Min: {prod.minStock}</span>
                        {isLowStock && (
                          <span className="inline-block mt-1 px-1.5 py-0.5 bg-red-50 text-red-600 border border-red-100 rounded text-[8px] font-bold uppercase tracking-tight">
                            Low Stock
                          </span>
                        )}
                      </div>
                    </td>
                    {/* Price */}
                    <td className="p-4 text-right font-mono font-bold text-natural-dark">
                      {prod.price !== undefined && prod.price !== null ? prod.price.toFixed(2) : "0.00"}
                    </td>
                    {/* Location */}
                    <td className="p-4">
                      <span className="px-2 py-1 bg-natural-light border border-natural-border-light text-natural-dark rounded-md text-[10px]">
                        {prod.location || "—"}
                      </span>
                    </td>
                    {/* Supplier */}
                    <td className="p-4 text-natural-dark font-medium max-w-[150px] truncate" title={getSupplierName(prod.supplierId)}>
                      {getSupplierName(prod.supplierId)}
                    </td>
                    {/* Actions */}
                    <td className="p-4 pr-6">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleOpenAdjust(prod)}
                          className="px-2.5 py-1.5 bg-natural-primary hover:bg-natural-hover text-white rounded-md text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                          title="Adjust Stock Level"
                        >
                          <ArrowUpDown className="h-3 w-3" /> Adjust
                        </button>
                        <button
                          onClick={() => handleOpenEdit(prod)}
                          className="p-1.5 hover:bg-natural-light text-natural-muted hover:text-natural-dark rounded-md transition cursor-pointer"
                          title="Edit Item Details"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            setProductToDelete(prod);
                            setIsDeleteConfirmOpen(true);
                          }}
                          className="p-1.5 hover:bg-red-50 text-natural-muted hover:text-red-500 rounded-md transition cursor-pointer"
                          title="Delete Item"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderCategorySection = (catName: string, catProducts: Product[]) => {
    const isCollapsed = collapsedCategories[catName];
    return (
      <div key={catName} className="space-y-4 border-t border-natural-border-light pt-6 first:border-none first:pt-0">
        <div 
          onClick={() => toggleCategoryCollapse(catName)}
          className="flex items-center justify-between p-3.5 bg-natural-light/40 hover:bg-natural-light/80 border border-natural-border-light rounded-2xl cursor-pointer transition-all"
        >
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-natural-accent"></span>
            <h3 className="font-serif text-lg font-bold text-natural-dark tracking-tight">{catName}</h3>
            <span className="px-2 py-0.5 bg-white border border-natural-border text-natural-muted rounded-full text-[10px] font-bold">
              {catProducts.length} {catProducts.length === 1 ? 'item' : 'items'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-natural-muted font-medium">
            <span>{isCollapsed ? "Expand Dropdown" : "Collapse Dropdown"}</span>
            <svg className={`w-4 h-4 transition-transform duration-200 ${isCollapsed ? '' : 'rotate-180'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
        {!isCollapsed && renderProductTable(catProducts)}
      </div>
    );
  };

  return (
    <div id="inventory-manager" className="space-y-8 animate-in fade-in duration-200">
      
      {/* Header Panel */}
      <div id="inventory-header" className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-serif text-natural-dark tracking-tight">Hotel Supply Inventory Catalog</h2>
          <p className="text-xs text-natural-muted">Track raw stock volumes, minimum thresholds, warehouse sections, and suppliers.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          <button
            onClick={() => setIsPrintReportOpen(true)}
            className="px-5 py-2.5 bg-white border border-natural-border hover:bg-natural-border-light text-natural-dark rounded-full text-xs font-semibold flex items-center gap-2 shadow-xs cursor-pointer transition-all"
          >
            <Printer className="h-4 w-4 text-natural-muted" /> Print / PDF Report
          </button>
          
          <button
            id="add-item-launcher-btn"
            onClick={handleOpenAdd}
            className="px-5 py-2.5 bg-natural-accent hover:opacity-90 text-white rounded-full text-xs font-semibold flex items-center gap-2 shadow-sm cursor-pointer transition-all"
          >
            <Plus className="h-4 w-4" /> Register New Product
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div id="search-filter-panel" className="bg-white p-5 rounded-[32px] border border-natural-border shadow-sm flex flex-col md:flex-row items-center gap-4">
        
        {/* Product Select Dropdown Menu */}
        <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
          <select
            id="product-catalog-dropdown"
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
            className="w-full md:w-64 px-3.5 py-2.5 text-xs bg-natural-light/80 border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark font-bold cursor-pointer shadow-xs"
          >
            <option value="all">📦 Select Product Dropdown Menu...</option>
            {standardCategories.map(cat => {
              const catProds = products.filter(p => p.category === cat);
              if (catProds.length === 0) return null;
              return (
                <optgroup key={cat} label={`-- ${cat} --`}>
                  {catProds.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.sku} - {p.name} ({p.quantity} {p.unit})
                    </option>
                  ))}
                </optgroup>
              );
            })}
          </select>
        </div>

        <div className="relative flex-1 w-full">
          <Search className="absolute left-4 top-3 h-4 w-4 text-natural-muted" />
          <input
            type="text"
            placeholder="Search by SKU, item name, or description..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              if (selectedProductId !== "all") setSelectedProductId("all");
            }}
            className="w-full pl-11 pr-4 py-2.5 text-xs bg-natural-light/50 border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark"
          />
        </div>

        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto shrink-0">
          {/* Category Filter */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Filter className="h-4 w-4 text-natural-muted shrink-0" />
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                if (selectedProductId !== "all") setSelectedProductId("all");
              }}
              className="w-full sm:w-44 px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark cursor-pointer"
            >
              {categories.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Stock state toggle */}
          <div className="flex border border-natural-border rounded-xl overflow-hidden shrink-0 w-full sm:w-auto bg-white p-0.5">
            <button
              onClick={() => { setStockFilter("All"); if (selectedProductId !== "all") setSelectedProductId("all"); }}
              className={`flex-1 sm:flex-none px-4 py-2 text-xs font-medium transition-colors rounded-lg cursor-pointer ${
                stockFilter === "All" 
                  ? "bg-natural-primary text-white" 
                  : "bg-white text-natural-muted hover:text-natural-dark"
              }`}
            >
              All Stock
            </button>
            <button
              onClick={() => { setStockFilter("Low"); if (selectedProductId !== "all") setSelectedProductId("all"); }}
              className={`flex-1 sm:flex-none px-4 py-2 text-xs font-medium transition-colors flex items-center justify-center gap-1.5 rounded-lg cursor-pointer ${
                stockFilter === "Low" 
                  ? "bg-red-500 text-white" 
                  : "bg-white text-red-500 hover:bg-red-50/50"
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> Low Stock
            </button>
          </div>
        </div>
      </div>

      {/* Single Product Selected via Dropdown */}
      {selectedProductId !== "all" && (() => {
        const prod = products.find(p => p.id === selectedProductId);
        if (!prod) return null;
        const isLow = prod.quantity <= prod.minStock;
        return (
          <div className="bg-white p-6 sm:p-8 rounded-[32px] border-2 border-natural-accent shadow-md space-y-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-natural-border-light pb-6">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold px-2.5 py-1 bg-natural-light border border-natural-border rounded-lg text-natural-dark">
                    {prod.sku}
                  </span>
                  <span className="px-2.5 py-1 bg-natural-primary text-white rounded-full text-[10px] font-bold">
                    {prod.category}
                  </span>
                  {isLow && (
                    <span className="px-2.5 py-1 bg-red-50 text-red-600 border border-red-200 rounded-full text-[10px] font-bold">
                      ⚠️ Low Stock
                    </span>
                  )}
                </div>
                <h3 className="font-serif text-2xl font-bold text-natural-dark mt-2">{prod.name}</h3>
                <p className="text-xs text-natural-muted leading-relaxed max-w-2xl">{prod.description || "No specific technical description specified."}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setSelectedProductId("all")}
                  className="px-4 py-2 text-xs text-natural-muted hover:text-natural-dark border border-natural-border rounded-full hover:bg-natural-light transition cursor-pointer font-medium"
                >
                  View All Products
                </button>
                <button
                  onClick={() => handleOpenAdjust(prod)}
                  className="px-4 py-2 bg-natural-primary hover:bg-natural-hover text-white rounded-full text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <ArrowUpDown className="h-3.5 w-3.5" /> Adjust Stock
                </button>
                <button
                  onClick={() => handleOpenEdit(prod)}
                  className="p-2 hover:bg-natural-light text-natural-muted hover:text-natural-dark rounded-full transition cursor-pointer border border-natural-border"
                  title="Edit Item Details"
                >
                  <Edit className="h-4 w-4" />
                </button>
                <button
                  onClick={() => {
                    setProductToDelete(prod);
                    setIsDeleteConfirmOpen(true);
                  }}
                  className="p-2 hover:bg-red-50 text-natural-muted hover:text-red-500 rounded-full transition cursor-pointer border border-natural-border"
                  title="Delete Item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div className="bg-natural-light/60 p-4 rounded-2xl border border-natural-border-light">
                <span className="text-[10px] font-bold text-natural-muted uppercase tracking-wider block">Current Stock</span>
                <p className={`font-mono text-xl font-bold mt-1 ${isLow ? 'text-red-600' : 'text-natural-dark'}`}>
                  {prod.quantity} <span className="text-xs font-sans text-natural-muted">{prod.unit}</span>
                </p>
                <span className="text-[9px] text-natural-muted">Min Threshold: {prod.minStock} {prod.unit}</span>
              </div>

              <div className="bg-natural-light/60 p-4 rounded-2xl border border-natural-border-light">
                <span className="text-[10px] font-bold text-natural-muted uppercase tracking-wider block">Selling Price (ETB)</span>
                <p className="font-mono text-xl font-bold text-natural-accent mt-1">
                  {(prod.price || 0).toFixed(2)} <span className="text-xs font-sans text-natural-muted">ETB</span>
                </p>
                <span className="text-[9px] text-natural-muted">VAT Inclusive</span>
              </div>

              <div className="bg-natural-light/60 p-4 rounded-2xl border border-natural-border-light">
                <span className="text-[10px] font-bold text-natural-muted uppercase tracking-wider block">Warehouse Location</span>
                <p className="font-medium text-sm text-natural-dark mt-1 truncate">{prod.location || "Default Warehouse"}</p>
              </div>

              <div className="bg-natural-light/60 p-4 rounded-2xl border border-natural-border-light">
                <span className="text-[10px] font-bold text-natural-muted uppercase tracking-wider block">Primary Supplier</span>
                <p className="font-medium text-sm text-natural-dark mt-1 truncate">{getSupplierName(prod.supplierId)}</p>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Main Catalog - Grouped strictly by category */}
      {selectedProductId === "all" && (filteredProducts.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-[32px] border border-natural-border shadow-sm space-y-4">
          <div className="h-12 w-12 bg-natural-light text-natural-muted rounded-full flex items-center justify-center mx-auto">
            <Search className="h-6 w-6" />
          </div>
          <h4 className="font-serif text-lg text-natural-dark">No products found</h4>
          <p className="text-xs text-natural-muted">Try checking your search terms or filters for safety.</p>
          <button 
            onClick={() => { setSearchTerm(""); setSelectedCategory("All"); setStockFilter("All"); setSelectedProductId("all"); }}
            className="px-4 py-2 bg-natural-light border border-natural-border hover:bg-natural-border-light text-natural-accent text-xs font-semibold rounded-full cursor-pointer transition"
          >
            Reset Filters
          </button>
        </div>
      ) : selectedCategory === "All" ? (
        <div className="space-y-12" id="catalog-grouped-list">
          {standardCategories.map(cat => {
            const catProducts = filteredProducts.filter(p => p.category === cat);
            if (catProducts.length === 0) return null;
            return renderCategorySection(cat, catProducts);
          })}
        </div>
      ) : (
        <div className="space-y-12" id="catalog-grouped-list">
          {renderCategorySection(selectedCategory, filteredProducts)}
        </div>
      ))}

      {/* ======================================================== */}
      {/* 1. Modal Dialog: Add / Register New Product */}
      {/* ======================================================== */}
      {isAddOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-[24px] sm:rounded-[32px] w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-natural-border animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 sm:p-6 border-b border-natural-border flex items-center justify-between bg-natural-primary text-white shrink-0">
              <div className="space-y-1">
                <h3 className="font-serif text-base sm:text-lg text-natural-sand">Register New Product SKU</h3>
                <p className="text-[10px] text-natural-muted uppercase tracking-wider">Introduce new line of hotel towels, amenities or supplies.</p>
              </div>
              <button onClick={() => setIsAddOpen(false)} className="text-natural-sand hover:text-white cursor-pointer p-1.5 rounded-xl hover:bg-natural-hover">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={submitAdd} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">SKU Reference (Unique)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. HF-TWL-008"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent font-mono text-natural-dark"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Product Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark cursor-pointer"
                  >
                    {standardCategories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div className="col-span-1 md:col-span-2">
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Product Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 5-Star Cotton Slippers (Open-Toe)"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark"
                  />
                </div>

                <div className="col-span-1 md:col-span-2 space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider">Product Description</label>
                    <button
                      type="button"
                      onClick={generateAIDescription}
                      disabled={aiGenerating}
                      className="text-[11px] text-natural-accent font-bold flex items-center gap-1 hover:underline cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="h-3.5 w-3.5 animate-spin" style={{ animationDuration: aiGenerating ? '2s' : '0s' }} />
                      {aiGenerating ? "AI Copywriting..." : "AI Generate Description"}
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    placeholder="Enter detailed technical specs, GSM, packaging, bottle size or use the AI generator..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark leading-relaxed"
                  />
                  {aiError && (
                    <p className="text-[10px] text-red-500 mt-1">{aiError}</p>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Unit Selling Price (ETB, VAT Incl.)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={price !== undefined && price !== null ? price : ""}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent font-mono text-natural-dark"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Initial Stock Volume</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={quantity !== undefined && quantity !== null ? quantity : ""}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent font-mono text-natural-dark"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Warning Threshold Limit (Safety Stock)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={minStock !== undefined && minStock !== null ? minStock : ""}
                    onChange={(e) => setMinStock(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent font-mono text-natural-dark"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Inventory Measure Unit</label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as ProductUnit)}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark cursor-pointer"
                  >
                    <option value="pcs">pcs (Pieces)</option>
                    <option value="sets">sets (Complete Set)</option>
                    <option value="boxes">boxes (Large box)</option>
                    <option value="liters">liters (Disinfectants / liquid)</option>
                    <option value="kg">kg (Chemical powder)</option>
                    <option value="rolls">rolls (Disposable linens)</option>
                    <option value="packs">packs (Individual packs)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Warehouse Location Section</label>
                  <input
                    type="text"
                    placeholder="e.g. Warehouse A - Section Row 4"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark"
                  />
                </div>

                <div className="col-span-1 md:col-span-2">
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Primary Supplier</label>
                  <select
                    value={supplierId}
                    onChange={(e) => setSupplierId(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark cursor-pointer"
                  >
                    {suppliers.map(sup => (
                      <option key={sup.id} value={sup.id}>{sup.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t border-natural-border">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-5 py-2.5 border border-natural-border text-natural-dark rounded-full text-xs font-semibold hover:bg-natural-light transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-natural-accent hover:opacity-90 text-white rounded-full text-xs font-semibold transition shadow-sm cursor-pointer"
                >
                  Register Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. Modal Dialog: Edit Product SKU */}
      {/* ======================================================== */}
      {isEditOpen && activeProduct && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-[24px] sm:rounded-[32px] w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-natural-border animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 sm:p-6 border-b border-natural-border flex items-center justify-between bg-natural-primary text-white shrink-0">
              <div className="space-y-1">
                <h3 className="font-serif text-base sm:text-lg text-natural-sand">Edit Product: {activeProduct.sku}</h3>
                <p className="text-[10px] text-natural-muted uppercase tracking-wider">Update specifications or pricing margins.</p>
              </div>
              <button onClick={() => setIsEditOpen(false)} className="text-natural-sand hover:text-white cursor-pointer p-1.5 rounded-xl hover:bg-natural-hover">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={submitEdit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">SKU Reference</label>
                  <input
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent font-mono text-natural-dark"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark cursor-pointer"
                  >
                    {standardCategories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div className="col-span-1 md:col-span-2">
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Product Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark"
                  />
                </div>

                <div className="col-span-1 md:col-span-2 space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider">Description</label>
                    <button
                      type="button"
                      onClick={generateAIDescription}
                      disabled={aiGenerating}
                      className="text-[11px] text-natural-accent font-bold flex items-center gap-1 hover:underline cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="h-3.5 w-3.5 animate-spin" style={{ animationDuration: aiGenerating ? '2s' : '0s' }} />
                      Overwrite via AI writer
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark leading-relaxed"
                  />
                  {aiError && (
                    <p className="text-[10px] text-red-500 mt-1">{aiError}</p>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Selling Price (ETB, VAT Incl.)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={price !== undefined && price !== null ? price : ""}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent font-mono text-natural-dark"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Stock Quantity</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={quantity !== undefined && quantity !== null ? quantity : ""}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent font-mono text-natural-dark"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Safety Stock Limit</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={minStock !== undefined && minStock !== null ? minStock : ""}
                    onChange={(e) => setMinStock(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent font-mono text-natural-dark"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Warehouse Location</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Supplier</label>
                  <select
                    value={supplierId}
                    onChange={(e) => setSupplierId(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark cursor-pointer"
                  >
                    {suppliers.map(sup => (
                      <option key={sup.id} value={sup.id}>{sup.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t border-natural-border">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="px-5 py-2.5 border border-natural-border text-natural-dark rounded-full text-xs font-semibold hover:bg-natural-light transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-natural-accent hover:opacity-90 text-white rounded-full text-xs font-semibold transition shadow-sm cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 3. Modal Dialog: Stock Adjustment Receipt */}
      {/* ======================================================== */}
      {isAdjustOpen && activeProduct && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] w-full max-w-md overflow-hidden shadow-2xl border border-natural-border animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 border-b border-natural-border flex items-center justify-between bg-natural-primary text-white">
              <div className="space-y-1">
                <h3 className="font-serif text-lg text-natural-sand">Stock Adjust: {activeProduct.sku}</h3>
                <p className="text-[10px] text-natural-muted uppercase tracking-wider">Current Qty: {activeProduct.quantity} {activeProduct.unit}</p>
              </div>
              <button onClick={() => setIsAdjustOpen(false)} className="text-natural-sand hover:text-white cursor-pointer p-1.5 rounded-xl hover:bg-natural-hover">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={submitAdjust} className="p-6 space-y-5">
              <div>
                <span className="block text-[10px] text-natural-muted uppercase font-bold tracking-wider">Item Name</span>
                <span className="text-sm font-bold text-natural-dark block mt-1">{activeProduct.name}</span>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1.5">Adjustment quantity Change</label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    required
                    value={adjustChange}
                    onChange={(e) => setAdjustChange(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent font-mono text-center text-sm font-bold text-natural-dark"
                  />
                  <div className="text-xs font-bold text-natural-muted bg-natural-light px-3.5 py-2.5 border border-natural-border-light rounded-xl shrink-0 font-mono">
                    New total: <strong className={activeProduct.quantity + Number(adjustChange) < 0 ? "text-red-500 font-extrabold" : "text-natural-accent"}>{activeProduct.quantity + Number(adjustChange)}</strong>
                  </div>
                </div>
                {activeProduct.quantity + Number(adjustChange) < 0 && (
                  <p className="text-[10px] text-red-500 font-bold mt-2 animate-pulse">
                    ⚠️ Error: Adjusted quantity cannot go below zero (Insufficient stock available).
                  </p>
                )}
                <p className="text-[10px] text-natural-muted mt-2 leading-relaxed">Use negative values for stock write-offs, damaged items, or client hotel dispatches (e.g., -50).</p>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Adjustment Reason / Reference</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Received weekly shipment, Q.C. failure writeoff"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark"
                />
              </div>

              <div className="flex justify-end gap-3 pt-5 border-t border-natural-border">
                <button
                  type="button"
                  onClick={() => setIsAdjustOpen(false)}
                  className="px-5 py-2.5 border border-natural-border text-natural-dark rounded-full text-xs font-semibold hover:bg-natural-light transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjustChange === 0 || activeProduct.quantity + Number(adjustChange) < 0}
                  className="px-5 py-2.5 bg-natural-primary hover:bg-natural-hover text-white rounded-full text-xs font-semibold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Execute Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteConfirmOpen && productToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-natural-primary/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-xl border border-natural-border max-w-md w-full overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="p-6 bg-red-50 text-red-900 border-b border-red-100 flex items-center gap-3">
              <div className="p-2 bg-red-100 text-red-700 rounded-xl">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold">Confirm Deletion</h3>
                <p className="text-[10px] uppercase tracking-wider text-red-600 font-semibold">Irreversible Action</p>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 space-y-4">
              <p className="text-xs text-natural-dark leading-relaxed">
                Are you sure you want to delete <strong className="text-red-700">{productToDelete.name}</strong> from the inventory catalog?
              </p>
              <div className="p-3 bg-natural-light/50 border border-natural-border-light rounded-2xl space-y-1.5 text-[11px] font-mono text-natural-dark">
                <div><span className="text-natural-muted">SKU:</span> {productToDelete.sku}</div>
                <div><span className="text-natural-muted">Category:</span> {productToDelete.category}</div>
                <div><span className="text-natural-muted">Current Stock:</span> {productToDelete.quantity} {productToDelete.unit}</div>
                <div><span className="text-natural-muted">Unit Price:</span> {productToDelete.price} ETB</div>
              </div>
              <p className="text-[10px] text-natural-muted leading-relaxed">
                Deleting this item is permanent. It will instantly clear it from the inventory, save the cache state, and safely remove the document from Google Firestore.
              </p>
            </div>

            {/* Footer Buttons */}
            <div className="p-6 bg-natural-light/30 border-t border-natural-border-light flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsDeleteConfirmOpen(false);
                  setProductToDelete(null);
                }}
                className="px-5 py-2.5 border border-natural-border text-natural-dark rounded-full text-xs font-semibold hover:bg-natural-light transition cursor-pointer"
              >
                Cancel, Keep Item
              </button>
              <button
                type="button"
                id="confirm-delete-action-btn"
                onClick={async () => {
                  const id = productToDelete.id;
                  setIsDeleteConfirmOpen(false);
                  setProductToDelete(null);
                  await onDeleteProduct(id);
                }}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-full text-xs font-semibold transition cursor-pointer shadow-sm shadow-red-200"
              >
                Yes, Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Corporate Print Preview: Inventory Stock Report */}
      {isPrintReportOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-[20px] sm:rounded-[32px] w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-natural-border animate-in fade-in zoom-in-95 duration-150 my-2 sm:my-8">
            
            {/* Action Bar */}
            <div className="p-3.5 sm:p-4 bg-natural-primary text-white flex items-center justify-between print:hidden shrink-0">
              <span className="text-[10px] font-bold font-mono text-natural-sand tracking-widest uppercase truncate max-w-[200px] sm:max-w-none">
                Inventory Stock Status Report
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 sm:px-4 py-1.5 sm:py-2 bg-natural-accent hover:opacity-90 text-white rounded-full text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-sm"
                >
                  <Printer className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Print / PDF Export</span><span className="sm:hidden">Print</span>
                </button>
                <button onClick={() => setIsPrintReportOpen(false)} className="text-natural-sand hover:text-white cursor-pointer p-1.5 hover:bg-natural-hover rounded-xl">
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
                  <span className="text-xl sm:text-2xl font-serif tracking-widest uppercase text-natural-muted italic block">STOCK REPORT</span>
                  <div className="text-[10px] sm:text-[11px] text-natural-muted space-y-1 mt-2 sm:mt-4">
                    <p>Generated: <strong>{new Date().toLocaleString()}</strong></p>
                    <p>Scope: <strong>{selectedCategory === "All" ? "Full Catalog" : selectedCategory}</strong></p>
                    <p>Threshold: <strong>{stockFilter === "All" ? "All Levels" : "Low Stock Only"}</strong></p>
                  </div>
                </div>
              </div>

              {/* Summary Stats Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4 text-xs">
                <div className="bg-natural-light p-3 sm:p-4 rounded-2xl border border-natural-border-light text-center">
                  <span className="text-[8px] sm:text-[9px] font-bold text-natural-muted uppercase tracking-wider block">Total SKU Lines</span>
                  <p className="font-mono text-base sm:text-xl font-bold text-natural-primary mt-1">{filteredProducts.length}</p>
                </div>
                <div className="bg-natural-light p-3 sm:p-4 rounded-2xl border border-natural-border-light text-center">
                  <span className="text-[8px] sm:text-[9px] font-bold text-natural-muted uppercase tracking-wider block">Total Stock Volume</span>
                  <p className="font-mono text-base sm:text-xl font-bold text-natural-primary mt-1">
                    {filteredProducts.reduce((acc, p) => acc + p.quantity, 0)} <span className="text-[9px] sm:text-[10px] font-sans font-medium text-natural-muted">units</span>
                  </p>
                </div>
                <div className="bg-natural-light p-3 sm:p-4 rounded-2xl border border-natural-border-light text-center">
                  <span className="text-[8px] sm:text-[9px] font-bold text-natural-muted uppercase tracking-wider block">Valuation Asset (Cost)</span>
                  <p className="font-mono text-sm sm:text-xl font-bold text-natural-accent mt-1 truncate">
                    {filteredProducts.reduce((acc, p) => acc + (p.quantity * (p.cost || 0)), 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-[9px] sm:text-[10px] font-sans font-medium text-natural-muted">ETB</span>
                  </p>
                </div>
                <div className="bg-natural-light p-3 sm:p-4 rounded-2xl border border-natural-border-light text-center">
                  <span className="text-[8px] sm:text-[9px] font-bold text-natural-muted uppercase tracking-wider block">Low Stock Alerts</span>
                  <p className="font-mono text-base sm:text-xl font-bold text-red-600 mt-1">
                    {filteredProducts.filter(p => p.quantity <= p.minStock).length} <span className="text-[9px] sm:text-[10px] font-sans font-medium text-natural-muted">SKUs</span>
                  </p>
                </div>
              </div>

              {/* Items list */}
              <div className="space-y-2">
                <div className="overflow-x-auto -mx-2 px-2">
                  <table className="w-full text-left text-[11px] border-collapse min-w-[600px] sm:min-w-0">
                    <thead>
                      <tr className="bg-natural-primary text-white text-[9px] font-bold uppercase tracking-wider">
                        <th className="p-2.5 pl-3 rounded-l-xl">SKU</th>
                        <th className="p-2.5">Item Name</th>
                        <th className="p-2.5">Category</th>
                        <th className="p-2.5">Location</th>
                        <th className="p-2.5 text-center">Stock Level</th>
                        <th className="p-2.5 text-right">Unit Cost</th>
                        <th className="p-2.5 text-right pr-3 rounded-r-xl">Asset Value (ETB)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-natural-border-light">
                      {filteredProducts.map((prod, idx) => {
                        const isLowStock = prod.quantity <= prod.minStock;
                        const assetValue = prod.quantity * (prod.cost || 0);
                        return (
                          <tr key={idx} className="hover:bg-natural-light/20">
                            <td className="p-2.5 pl-3 font-mono font-bold text-natural-muted">{prod.sku}</td>
                            <td className="p-2.5 font-serif font-medium text-natural-dark">
                              {prod.name}
                              {isLowStock && <span className="text-red-600 font-bold ml-1" title="Low Stock Warning">*</span>}
                            </td>
                            <td className="p-2.5 text-natural-muted">{prod.category}</td>
                            <td className="p-2.5 text-natural-muted font-mono">{prod.location || "—"}</td>
                            <td className={`p-2.5 text-center font-mono font-bold ${isLowStock ? "text-red-600" : "text-natural-dark"}`}>
                              {prod.quantity} {prod.unit}
                            </td>
                            <td className="p-2.5 text-right font-mono text-natural-muted">{(prod.cost || 0).toFixed(2)}</td>
                            <td className="p-2.5 text-right pr-3 font-mono font-bold text-natural-dark">
                              {assetValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 sm:gap-12 pt-8 sm:pt-16 border-t border-natural-border-light text-xs">
                <div className="text-center space-y-3">
                  <div className="border-b border-natural-border w-40 sm:w-48 mx-auto h-8"></div>
                  <span className="text-[9px] font-bold text-natural-muted uppercase tracking-wider">Inventory Auditor / Officer</span>
                </div>
                <div className="text-center space-y-3">
                  <div className="border-b border-natural-border w-40 sm:w-48 mx-auto h-8"></div>
                  <span className="text-[9px] font-bold text-natural-muted uppercase tracking-wider">Warehouse Manager & Stamp</span>
                </div>
              </div>

            </div>

            {/* Footer */}
            <div className="p-3 sm:p-4 bg-natural-light/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-center text-[10px] text-natural-muted border-t border-natural-border-light print:hidden shrink-0">
              <span className="leading-tight">Report generated by HAGS FLORA ERP. Pricing values in Ethiopian Birr (ETB).</span>
              <button
                onClick={() => setIsPrintReportOpen(false)}
                className="w-full sm:w-auto px-5 py-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-full text-xs font-semibold transition cursor-pointer"
              >
                Close / Return to Inventory
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
