import React, { useState, useEffect } from 'react';
import { 
  Users, Laptop, Building2, User, Phone, 
  Mail, MapPin, Search, Shield, Plus, ArrowRight
} from 'lucide-react';
import { Customer, CustomerAsset } from '../types/index.js';
import { api } from '../services/api.js';

export const CustomersView: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<any | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      const data = await api.getCustomers();
      setCustomers(data);
      if (data.length > 0) {
        loadCustomerDetail(data[0].id);
      }
    } catch (e) {
      console.error('Error loading customers:', e);
    }
  };

  const loadCustomerDetail = async (id: string) => {
    try {
      const detail = await api.getCustomerById(id);
      setSelectedCustomer(detail);
    } catch (e) {
      console.error('Error loading customer detail:', e);
    }
  };

  const filtered = customers.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.phone.includes(searchQuery) ||
    (c.taxId && c.taxId.includes(searchQuery))
  );

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 p-5 rounded-2xl">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Directorio CRM de Clientes & Parque de Equipos</h1>
            <p className="text-xs text-slate-400">
              Gestión de clientes corporativos e individuales con trazabilidad de números de serie y códigos de placa.
            </p>
          </div>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nombre, ID fiscal o teléfono..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Main Grid: Customer List + Assets Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 1 Col: Customer List */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3 max-h-[650px] overflow-y-auto">
          {filtered.map((c) => {
            const isSelected = selectedCustomer?.id === c.id;
            return (
              <div
                key={c.id}
                onClick={() => loadCustomerDetail(c.id)}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-slate-800 border-blue-500 shadow-md'
                    : 'bg-slate-950/60 border-slate-800 hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    {c.accountType === 'COMPANY' ? <Building2 className="w-3.5 h-3.5 text-purple-400" /> : <User className="w-3.5 h-3.5 text-cyan-400" />}
                    {c.name}
                  </span>
                  <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                    {c.accountType}
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-mono">{c.phone}</p>
                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-800/60 mt-2">
                  <span>{c.assetCount || 0} equipos</span>
                  <span>{c.ticketCount || 0} tickets</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right 2 Cols: Customer Profile & Assets */}
        {selectedCustomer ? (
          <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-6 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <span className="text-xs font-mono text-purple-400 font-bold">{selectedCustomer.taxId || 'ID: ' + selectedCustomer.id}</span>
                <h2 className="text-xl font-black text-white">{selectedCustomer.name}</h2>
                <div className="flex flex-wrap gap-4 text-xs text-slate-400 mt-1">
                  <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-emerald-400" /> {selectedCustomer.phone}</span>
                  <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5 text-cyan-400" /> {selectedCustomer.email}</span>
                </div>
              </div>
            </div>

            {/* Assets / Devices of this Customer */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-2">
                <Laptop className="w-4 h-4 text-cyan-400" />
                <span>Equipos Registrados ({selectedCustomer.assets?.length || 0})</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {selectedCustomer.assets?.map((a: any) => (
                  <div key={a.id} className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-white">{a.brand} {a.model}</h4>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 font-bold border border-purple-500/20">
                        {a.motherboardCode || 'PLACA N/A'}
                      </span>
                    </div>

                    <p className="text-slate-400 font-mono">S/N: <strong className="text-slate-300">{a.serialNumber || 'N/A'}</strong></p>

                    <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800/80 space-y-1 font-mono text-[11px] text-slate-300">
                      <div>CPU: {a.specs?.cpu || 'No especificado'}</div>
                      <div>RAM / Disco: {a.specs?.ram || '8GB'} • {a.specs?.storage || 'SSD'}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
