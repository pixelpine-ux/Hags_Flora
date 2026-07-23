import React, { useState } from "react";
import { Truck, Plus, Search, Mail, Phone, Users, X } from "lucide-react";
import { Supplier } from "../types";

interface SuppliersViewProps {
  suppliers: Supplier[];
  onAddSupplier: (supplier: Omit<Supplier, "id">) => Promise<void>;
}

export default function SuppliersView({ suppliers, onAddSupplier }: SuppliersViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const filtered = suppliers.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.contactPerson.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    await onAddSupplier({
      name,
      contactPerson,
      email,
      phone
    });

    // Reset
    setName("");
    setContactPerson("");
    setEmail("");
    setPhone("");
    setIsOpen(false);
  };

  return (
    <div id="suppliers-view-root" className="space-y-8 animate-in fade-in duration-200">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-serif text-natural-dark tracking-tight">Supply Partners Registry</h2>
          <p className="text-xs text-natural-muted">Track raw ingredient producers, custom embroidery suppliers, and botanical manufacturers.</p>
        </div>
        
        <button
          id="add-supplier-launcher"
          onClick={() => setIsOpen(true)}
          className="px-5 py-2.5 bg-natural-accent hover:opacity-90 text-white rounded-full text-xs font-semibold flex items-center gap-2 shadow-sm cursor-pointer self-start md:self-auto transition-all"
        >
          <Plus className="h-4 w-4" /> Add Supplier Partner
        </button>
      </div>

      {/* Search */}
      <div className="bg-white p-5 rounded-[32px] border border-natural-border shadow-sm">
        <div className="relative w-full">
          <Search className="absolute left-4 top-3.5 h-4 w-4 text-natural-muted" />
          <input
            type="text"
            placeholder="Search vendor factory name, sales agent, contact phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 text-xs bg-natural-light/50 border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark"
          />
        </div>
      </div>

      {/* Grid List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filtered.map((s) => (
          <div key={s.id} className="bg-white rounded-[32px] border border-natural-border p-6 shadow-sm space-y-4 hover:shadow-md transition-all">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl bg-natural-light border border-natural-border text-natural-accent flex items-center justify-center shrink-0">
                <Truck className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-serif font-bold text-natural-dark line-clamp-1 leading-snug">{s.name}</h3>
                <span className="text-[10px] text-natural-muted font-mono">Supplier ID: {s.id}</span>
              </div>
            </div>

            <div className="space-y-2.5 text-xs text-natural-muted">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-natural-muted/70" />
                <span>Contact Agent: <strong className="text-natural-dark">{s.contactPerson}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-natural-muted/70" />
                <span className="truncate text-natural-dark font-mono">{s.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-natural-muted/70" />
                <span className="text-natural-dark font-mono">{s.phone}</span>
              </div>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="col-span-full text-center py-16 bg-white rounded-[32px] border border-natural-border text-natural-muted font-serif italic text-sm shadow-sm">
            No supply partners found matching filter.
          </div>
        )}
      </div>

      {/* Modal Dialog */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-[24px] sm:rounded-[32px] w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-natural-border animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 sm:p-6 bg-natural-primary text-white flex items-center justify-between border-b border-natural-hover shrink-0">
              <div className="space-y-1">
                <h3 className="font-serif text-base sm:text-lg text-natural-sand">Register Supplier Factory</h3>
                <p className="text-[10px] text-natural-muted uppercase tracking-wider">Onboard vendor factories for raw materials or bulk imports.</p>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-natural-sand hover:text-white cursor-pointer p-1.5 rounded-xl hover:bg-natural-hover">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Company/Factory Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Nile Cotton and Textile Mills"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Primary Account Agent</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Almaz Tesfaye"
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Business Email</label>
                <input
                  type="email"
                  placeholder="e.g. sales@niletextiles.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Phone Number</label>
                <input
                  type="text"
                  placeholder="e.g. +251-11-320-XXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark font-mono"
                />
              </div>

              <div className="flex justify-end gap-3 pt-5 border-t border-natural-border">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-5 py-2.5 border border-natural-border text-natural-dark rounded-full text-xs font-semibold hover:bg-natural-light transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-natural-accent hover:opacity-90 text-white rounded-full text-xs font-semibold transition cursor-pointer shadow-sm"
                >
                  Onboard Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
