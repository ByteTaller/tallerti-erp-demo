import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, LayoutDashboard, Ticket, Wrench, Binary, Boxes, 
  ReceiptText, Settings, MessageSquare, Globe, PlusCircle, 
  ArrowRight, Sparkles 
} from 'lucide-react';

interface WindowsQuickSearchProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectView: (view: string) => void;
  onOpenCheckIn: () => void;
  onOpenAI: () => void;
}

export const WindowsQuickSearch: React.FC<WindowsQuickSearchProps> = ({
  isOpen,
  onClose,
  onSelectView,
  onOpenCheckIn,
  onOpenAI
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const searchItems = [
    { id: 'dashboard', label: 'Dashboard General', category: 'Navegación', icon: LayoutDashboard, action: () => onSelectView('dashboard') },
    { id: 'tickets', label: 'Mesa de Tickets & FSM', category: 'Navegación', icon: Ticket, action: () => onSelectView('tickets') },
    { id: 'workshop', label: 'Taller & Laboratorio Microelectrónico', category: 'Navegación', icon: Wrench, action: () => onSelectView('workshop') },
    { id: 'schematics', label: 'Visor CAD Esquemas & Boardview', category: 'Navegación', icon: Binary, action: () => onSelectView('schematics') },
    { id: 'inventory', label: 'Inventario & Repuestos / ICs', category: 'Navegación', icon: Boxes, action: () => onSelectView('inventory') },
    { id: 'billing', label: 'Cotizaciones & Facturación', category: 'Navegación', icon: ReceiptText, action: () => onSelectView('billing') },
    { id: 'users', label: 'Administración de Usuarios & Accesos (RBAC)', category: 'Sistema', icon: Settings, action: () => onSelectView('users') },
    { id: 'settings', label: 'Configuración & Temas de Color', category: 'Sistema', icon: Settings, action: () => onSelectView('settings') },
    { id: 'whatsapp', label: 'Simulador Gateway WhatsApp', category: 'Herramientas', icon: MessageSquare, action: () => onSelectView('whatsapp') },
    { id: 'portal', label: 'Portal Público de Clientes', category: 'Herramientas', icon: Globe, action: () => onSelectView('portal') },
    { id: 'checkin', label: 'Nuevo Check-In de Equipo (Recepción)', category: 'Acción Rápida', icon: PlusCircle, action: () => onOpenCheckIn() },
    { id: 'ai', label: 'Consultar Asistente del taller', category: 'Acción Rápida', icon: Sparkles, action: () => onOpenAI() },
  ];

  const filtered = searchItems.filter(item => 
    item.label.toLowerCase().includes(query.toLowerCase()) ||
    item.category.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filtered.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filtered.length) % Math.max(1, filtered.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[selectedIndex]) {
        filtered[selectedIndex].action();
        onClose();
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-black/60 backdrop-blur-md animate-fade-in font-windows text-xs"
      onClick={onClose}
    >
      <div 
        className="w-[540px] bg-slate-900 border border-slate-700/90 rounded-xl shadow-2xl overflow-hidden animate-scale-up"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Header */}
        <div className="p-3 border-b border-slate-800 flex items-center space-x-3 bg-slate-950/80">
          <Search className="w-4 h-4 text-cyan-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Escribe para buscar comandos, módulos o herramientas (o usa flechas)..."
            className="w-full bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
          />
          <kbd className="text-[10px] bg-slate-800 border border-slate-700 px-1.5 py-0.5 rounded text-slate-400 font-mono">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="max-h-72 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-slate-500 text-xs">
              No se encontraron coincidencias para "{query}"
            </div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    item.action();
                    onClose();
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-colors ${
                    isSelected ? 'bg-brand-gradient text-white shadow-md' : 'hover:bg-slate-800/60 text-slate-300'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <Icon className={`w-4 h-4 ${isSelected ? 'text-white' : 'text-slate-400'}`} />
                    <div>
                      <div className="font-semibold text-[13px]">{item.label}</div>
                      <div className={`text-[10px] ${isSelected ? 'text-white/80' : 'text-slate-500'}`}>
                        {item.category}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className={`w-3.5 h-3.5 ${isSelected ? 'opacity-100' : 'opacity-0'}`} />
                </div>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className="h-[32px] bg-slate-950 px-3 flex items-center justify-between border-t border-slate-800 text-[10px] text-slate-500 font-mono">
          <span>Navegar: ↑ ↓ &bull; Seleccionar: ENTER &bull; Salir: ESC</span>
          <span>ByteTaller Windows PowerRun</span>
        </div>
      </div>
    </div>
  );
};
