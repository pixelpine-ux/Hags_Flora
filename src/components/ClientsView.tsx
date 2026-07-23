import React, { useState } from "react";
import { Users, Plus, Search, Building2, Mail, Phone, MapPin, X } from "lucide-react";
import { Client } from "../types";

interface ClientsViewProps {
  clients: Client[];
  onAddClient: (client: Omit<Client, "id">) => Promise<void>;
}

export default function ClientsView({ clients, onAddClient }: ClientsViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  // Form state
  const [companyName, setCompanyName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [tin, setTin] = useState("");

  const filtered = clients.filter(c => 
    c.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.contactPerson.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.tin && c.tin.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !tin.trim()) return;

    await onAddClient({
      companyName,
      contactPerson,
      email,
      phone,
      address,
      tin
    });

    // Reset
    setCompanyName("");
    setContactPerson("");
    setEmail("");
    setPhone("");
    setAddress("");
    setTin("");
    setIsOpen(false);
  };

  return (
    <div id="clients-view-root" className="space-y-8 animate-in fade-in duration-200">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-serif text-natural-dark tracking-tight">Client Hotels Registry</h2>
          <p className="text-xs text-natural-muted">Manage corporate guest lodging clients, procurement managers, and delivery endpoints.</p>
        </div>
        
        <button
          id="add-client-launcher"
          onClick={() => setIsOpen(true)}
          className="px-5 py-2.5 bg-natural-accent hover:opacity-90 text-white rounded-full text-xs font-semibold flex items-center gap-2 shadow-sm cursor-pointer self-start md:self-auto transition-all"
        >
          <Plus className="h-4 w-4" /> Add Hotel Client
        </button>
      </div>

      {/* Search */}
      <div className="bg-white p-5 rounded-[32px] border border-natural-border shadow-sm">
        <div className="relative w-full">
          <Search className="absolute left-4 top-3.5 h-4 w-4 text-natural-muted" />
          <input
            type="text"
            placeholder="Search hotel name, procurement officer, or contact email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 text-xs bg-natural-light/50 border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark"
          />
        </div>
      </div>

      {/* Grid List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filtered.map((c) => (
          <div key={c.id} className="bg-white rounded-[32px] border border-natural-border p-6 shadow-sm space-y-4 hover:shadow-md transition-all">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl bg-natural-light border border-natural-border text-natural-accent flex items-center justify-center shrink-0">
                <Building2 className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-serif font-bold text-natural-dark line-clamp-1 leading-snug">{c.companyName}</h3>
                <span className="text-[10px] text-natural-muted font-mono">Client ID: {c.id}</span>
              </div>
            </div>

            <div className="space-y-2.5 text-xs text-natural-muted">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-natural-muted/70" />
                <span>Officer: <strong className="text-natural-dark">{c.contactPerson}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-bold uppercase tracking-wider bg-natural-sand/30 px-1.5 py-0.5 rounded text-natural-dark">TIN</span>
                <span className="text-natural-dark font-mono">{c.tin || "N/A"}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-natural-muted/70" />
                <span className="truncate text-natural-dark font-mono">{c.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-natural-muted/70" />
                <span className="text-natural-dark font-mono">{c.phone}</span>
              </div>
              <div className="flex items-start gap-2 pt-3 border-t border-natural-border-light">
                <MapPin className="h-4 w-4 text-natural-muted/70 shrink-0 mt-0.5" />
                <span className="text-[11px] text-natural-muted leading-relaxed line-clamp-2">{c.address}</span>
              </div>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="col-span-full text-center py-16 bg-white rounded-[32px] border border-natural-border text-natural-muted font-serif italic text-sm shadow-sm">
            No registered clients found matching filter.
          </div>
        )}
      </div>

      {/* Modal Dialog */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-[24px] sm:rounded-[32px] w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-natural-border animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 sm:p-6 bg-natural-primary text-white flex items-center justify-between border-b border-natural-hover shrink-0">
              <div className="space-y-1">
                <h3 className="font-serif text-base sm:text-lg text-natural-sand">Register Client Hotel</h3>
                <p className="text-[10px] text-natural-muted uppercase tracking-wider">Add corporate hotel properties for streamlined pricing and logistics.</p>
              </div>
              <button onClick={() => setIsOpen(false)} className="text-natural-sand hover:text-white cursor-pointer p-1.5 rounded-xl hover:bg-natural-hover">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Hotel/Company Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sheraton Addis Luxury Collection"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Corporate TIN</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 1000760922570"
                  value={tin}
                  onChange={(e) => setTin(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Procurement contact Person</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Helen Solomon"
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Official Email</label>
                <input
                  type="email"
                  placeholder="e.g. purchasing@hotel.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Phone Number</label>
                <input
                  type="text"
                  placeholder="e.g. +251-11-551-XXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent text-natural-dark font-mono"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-natural-muted uppercase tracking-wider mb-1">Physical Address</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Menelik II Ave, Addis Ababa, Ethiopia"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs bg-white border border-natural-border rounded-xl focus:outline-none focus:border-natural-accent leading-relaxed text-natural-dark"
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
                  Register Hotel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
