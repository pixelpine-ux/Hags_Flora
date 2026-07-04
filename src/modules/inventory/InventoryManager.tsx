import React, { useState } from "react";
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
  RotateCcw
} from "lucide-react";
import { Product, ProductUnit, Supplier } from "../../types";

interface InventoryManagerProps {
  products: Product[];
  suppliers: Supplier[];
  onAddProduct: (product: Omit<Product, "id" | "createdAt">) => Promise<void>;
  onUpdateProduct: (id: string, product: Partial<Product>) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onAdjustStock: (productId: string, change: number, reason: string) => Promise<void>;
}

export default function InventoryManager({
  products,
  suppliers,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onAdjustStock
}: InventoryManagerProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [stockFilter, setStockFilter] = useState<"All" | "Low">("All");
  
  // Modals state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isAdjustOpen, setIsAdjustOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);

  // Delete confirmation state
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);

  // Form Fields State
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Towels");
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
  const standardCategories = ["Towels", "Bed Linen", "Guest Amenities", "Slippers", "Bathroom Accessories", "Cleaning Chemicals", "Housekeeping Equipment", "Disposable Supplies", "Restaurant Supplies", "Kitchen Equipment"];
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
    setCategory("Towels");
    setDescription("");
    setPrice(100);
    setCost(60);
    setQuantity(200);
    setMinStock(50);
    setUnit("pcs");
    setSupplierId(suppliers[0]?.id || "");
    setLocation("Warehouse A");
    setIsAddOpen(true);
  };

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
      const response = await fetch("/api/gemini/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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

  const renderProductCard = (prod: Product) => {
    const isLowStock = prod.quantity <= prod.minStock;
    return (
      <div 
        key={prod.id} 
        id={`product-card-${prod.id}`}
        className={`bg-white rounded-[32px] border transition-all hover:shadow-md relative overflow-hidden flex flex-col justify-between ${
          isLowStock ? 'border-red-200 shadow-sm shadow-red-500/5' : 'border-natural-border shadow-sm'
        }`}
      >
        {/* Product Card Top Accent */}
        {isLowStock && (
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-red-500" />
        )}

        <div className="p-6 flex-1 space-y-4">
          {/* SKU and Category Tags */}
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 bg-natural-light border border-natural-border text-natural-dark rounded-lg">
              {prod.sku}
            </span>
            <span className="text-[10px] font-bold text-natural-accent bg-natural-light/80 px-3 py-1 rounded-full border border-natural-border-light">
              {prod.category}
            </span>
          </div>

          {/* Name & Description */}
          <div className="space-y-1.5">
            <h3 className="font-serif text-base text-natural-dark font-medium line-clamp-1">{prod.name}</h3>
            <p className="text-xs text-natural-muted line-clamp-2 min-h-[32px] leading-relaxed">{prod.description || "No description provided."}</p>
          </div>

          {/* KPI Metrics inside Card */}
          <div className="grid grid-cols-2 gap-4 bg-natural-light/60 p-4 rounded-2xl border border-natural-border-light">
            <div>
              <span className="text-[9px] text-natural-muted block uppercase font-bold tracking-wider">Stock Volume</span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className={`text-lg font-extrabold ${isLowStock ? 'text-red-500' : 'text-natural-dark'}`}>
                  {prod.quantity}
                </span>
                <span className="text-[10px] text-natural-muted font-mono">{prod.unit}</span>
              </div>
            </div>
            <div>
              <span className="text-[9px] text-natural-muted block uppercase font-bold tracking-wider">Unit Price</span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-lg font-extrabold text-natural-dark font-mono">
                  {prod.price}
                </span>
                <span className="text-[10px] text-natural-muted font-mono">ETB</span>
              </div>
            </div>
          </div>

          {/* Details Footer tags */}
          <div className="flex flex-wrap gap-2 text-[10px]">
            <span className="bg-natural-light px-2.5 py-1 rounded-xl border border-natural-border-light text-natural-muted">
              Loc: <strong className="text-natural-dark">{prod.location}</strong>
            </span>
            <span className="bg-natural-light px-2.5 py-1 rounded-xl border border-natural-border-light text-natural-muted truncate max-w-[150px]">
              Vendor: <strong className="text-natural-dark">{getSupplierName(prod.supplierId)}</strong>
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="p-4 bg-natural-light/50 border-t border-natural-border-light flex items-center justify-between gap-2 rounded-b-[32px]">
          <button
            id={`adjust-stock-launcher-${prod.id}`}
            onClick={() => handleOpenAdjust(prod)}
            className="px-4 py-2 bg-natural-primary hover:bg-natural-hover text-white font-semibold text-xs rounded-full transition flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <ArrowUpDown className="h-3.5 w-3.5" /> Adjust Stock
          </button>
          
          <div className="flex items-center gap-1">
            <button
              id={`edit-item-launcher-${prod.id}`}
              onClick={() => handleOpenEdit(prod)}
              className="p-2 hover:bg-natural-light text-natural-muted hover:text-natural-dark rounded-xl transition cursor-pointer"
              title="Edit Item Details"
            >
              <Edit className="h-4 w-4" />
            </button>
            <button
              id={`delete-item-btn-${prod.id}`}
              onClick={() => {
                setProductToDelete(prod);
                setIsDeleteConfirmOpen(true);
              }}
              className="p-2 hover:bg-red-50 text-natural-muted hover:text-red-600 rounded-xl transition cursor-pointer"
              title="Delete Item"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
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
        
        <button
          id="add-item-launcher-btn"
          onClick={handleOpenAdd}
          className="px-5 py-2.5 bg-natural-accent hover:opacity-90 text-white rounded-full text-xs font-semibold flex items-center gap-2 shadow-sm cursor-pointer self-start md:self-auto transition-all"
        >
          <Plus className="h-4 w-4" /> Register New Product
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div id="search-filter-panel" className="bg-white p-5 rounded-[32px] border border-natural-border shadow-sm flex flex-col md:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-4 top-3 h-4 w-4 text-natural-muted" />
          <input
            type="text"
            placeholder="Search by SKU, item name, or description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 text-xs bg-natural-light/50 border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark"
          />
        </div>

        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto shrink-0">
          {/* Category Filter */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Filter className="h-4 w-4 text-natural-muted shrink-0" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full sm:w-48 px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark cursor-pointer"
            >
              {categories.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Stock state toggle */}
          <div className="flex border border-natural-border rounded-xl overflow-hidden shrink-0 w-full sm:w-auto bg-white p-0.5">
            <button
              onClick={() => setStockFilter("All")}
              className={`flex-1 sm:flex-none px-4 py-2 text-xs font-medium transition-colors rounded-lg cursor-pointer ${
                stockFilter === "All" 
                  ? "bg-natural-primary text-white" 
                  : "bg-white text-natural-muted hover:text-natural-dark"
              }`}
            >
              All Stock
            </button>
            <button
              onClick={() => setStockFilter("Low")}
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

      {/* Main Catalog - Grouped or Flat */}
      {filteredProducts.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-[32px] border border-natural-border shadow-sm space-y-4">
          <div className="h-12 w-12 bg-natural-light text-natural-muted rounded-full flex items-center justify-center mx-auto">
            <Search className="h-6 w-6" />
          </div>
          <h4 className="font-serif text-lg text-natural-dark">No products found</h4>
          <p className="text-xs text-natural-muted">Try checking your search terms or filters for safety.</p>
          <button 
            onClick={() => { setSearchTerm(""); setSelectedCategory("All"); setStockFilter("All"); }}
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
            return (
              <div key={cat} className="space-y-5 border-t border-natural-border-light pt-6 first:border-none first:pt-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                    <h3 className="font-serif text-lg font-bold text-natural-dark tracking-tight">{cat}</h3>
                    <span className="px-2.5 py-0.5 bg-natural-light border border-natural-border text-natural-muted rounded-full text-[10px] font-bold">
                      {catProducts.length} {catProducts.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {catProducts.map(prod => renderProductCard(prod))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div id="catalog-card-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredProducts.map(prod => renderProductCard(prod))}
        </div>
      )}

      {/* ======================================================== */}
      {/* 1. Modal Dialog: Add / Register New Product */}
      {/* ======================================================== */}
      {isAddOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] w-full max-w-2xl overflow-hidden shadow-2xl border border-natural-border animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 border-b border-natural-border flex items-center justify-between bg-natural-primary text-white">
              <div className="space-y-1">
                <h3 className="font-serif text-lg text-natural-sand">Register New Product SKU</h3>
                <p className="text-[10px] text-natural-muted uppercase tracking-wider">Introduce new line of hotel towels, amenities or supplies.</p>
              </div>
              <button onClick={() => setIsAddOpen(false)} className="text-natural-sand hover:text-white cursor-pointer p-1.5 rounded-xl hover:bg-natural-hover">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={submitAdd} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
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
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Unit Selling Price (ETB)</label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={price || ""}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent font-mono text-natural-dark"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Unit Manufacturing Cost (ETB)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={cost || ""}
                    onChange={(e) => setCost(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent font-mono text-natural-dark"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Initial Stock Volume</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={quantity || ""}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent font-mono text-natural-dark"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Warning Threshold Limit (Safety Stock)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={minStock || ""}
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
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] w-full max-w-2xl overflow-hidden shadow-2xl border border-natural-border animate-in fade-in zoom-in-95 duration-150">
            <div className="p-6 border-b border-natural-border flex items-center justify-between bg-natural-primary text-white">
              <div className="space-y-1">
                <h3 className="font-serif text-lg text-natural-sand">Edit Product: {activeProduct.sku}</h3>
                <p className="text-[10px] text-natural-muted uppercase tracking-wider">Update specifications or pricing margins.</p>
              </div>
              <button onClick={() => setIsEditOpen(false)} className="text-natural-sand hover:text-white cursor-pointer p-1.5 rounded-xl hover:bg-natural-hover">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={submitEdit} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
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
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Selling Price (ETB)</label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent font-mono text-natural-dark"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Unit Cost (ETB)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={cost}
                    onChange={(e) => setCost(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent font-mono text-natural-dark"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Stock Quantity</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent font-mono text-natural-dark"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Safety stock Limit</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={minStock}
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

    </div>
  );
}
