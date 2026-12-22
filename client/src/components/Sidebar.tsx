import React, { useState } from 'react';
import { 
  LayoutDashboard, Ticket, Wrench, Binary, 
  Boxes, ReceiptText, Repeat, Users, MessageSquare, 
  Globe, ShieldCheck, Settings, Menu, PanelLeftClose, PanelLeftOpen
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext.js';

interface SidebarProps {
  currentView: string;
  onSelectView: (view: string) => void;
  unreadTickets?: number;
  workshopQueue?: number;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  currentView, 
  onSelectView, 
  unreadTickets = 2, 
  workshopQueue = 1,
  isCollapsed = false,
  onToggleCollapse
}) => {
  const { settings } = useSettings();

  const sections = [
    {
      title: 'OPERACIONES TI',
      items: [
        { id: 'dashboard', label: 'Dashboard General', icon: LayoutDashboard, badge: null },
        { id: 'tickets', label: 'Mesa de Tickets & FSM', icon: Ticket, badge: unreadTickets },
      ]
    },
    {
      title: 'LABORATORIO & CAD',
      items: [
        { id: 'workshop', label: 'Taller & Microelectrónica', icon: Wrench, badge: workshopQueue, badgeColor: 'bg-amber-500/20 text-amber-300 border border-amber-500/30' },
        { id: 'schematics', label: 'Esquemas & Boardview CAD', icon: Binary, badge: 'CAD' },
        { id: 'inventory', label: 'Inventario & Repuestos / ICs', icon: Boxes, badge: null },
      ]
    },
    {
      title: 'GESTIÓN COMERCIAL',
      items: [
        { id: 'billing', label: 'Cotizaciones & Facturación', icon: ReceiptText, badge: null },
        { id: 'subscriptions', label: 'Suscripciones & Contratos', icon: Repeat, badge: 'MRR' },
        { id: 'crm', label: 'CRM Ventas & Pipeline', icon: Users, badge: 'CRM' },
        { id: 'customers', label: 'Directorio Clientes', icon: Users, badge: null },
      ]
    },
    {
      title: 'HERRAMIENTAS & SISTEMA',
      items: [
        { id: 'whatsapp', label: 'Simulador WhatsApp Gateway', icon: MessageSquare, badge: 'Bot' },
        { id: 'portal', label: 'Portal Clientes (Tracking)', icon: Globe, badge: 'Live' },
        { id: 'users', label: 'Usuarios & Accesos', icon: ShieldCheck, badge: 'RBAC' },
        { id: 'settings', label: 'Configuración & Temas', icon: Settings, badge: 'Temas', badgeColor: 'bg-brand-gradient text-white' },
      ]
    }
  ];

  return (
    <aside 
      className={`${
        isCollapsed ? 'w-14' : 'w-60'
      } bg-[var(--bg-sidebar)] border-r border-[var(--border-win)] flex flex-col justify-between shrink-0 select-none transition-all duration-200 ease-in-out relative z-20 font-windows text-xs`}
    >
      {/* Top Header & Collapse Toggle */}
      <div className="h-[48px] px-3 flex items-center justify-between border-b border-[var(--border-win)]">
        {!isCollapsed ? (
          <div 
            onClick={() => onSelectView('dashboard')}
            className="flex items-center space-x-2.5 cursor-pointer truncate flex-1 min-w-0"
          >
            {settings.logoUrl ? (
              <img 
                src={settings.logoUrl} 
                alt="Logo" 
                className="h-7 w-auto max-w-[80px] object-contain rounded shrink-0 drop-shadow-sm" 
                onError={(e) => {
                  (e.currentTarget as HTMLElement).style.display = 'none';
                  const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                  if (fallback) fallback.style.display = 'flex';
                }}
              />
            ) : null}
            <div 
              className="w-7 h-7 rounded bg-brand-gradient flex items-center justify-center text-[10px] font-black text-white shrink-0 shadow-sm"
              style={{ display: settings.logoUrl ? 'none' : 'flex' }}
            >
              BT
            </div>
            <div className="truncate">
              <span className="font-bold text-slate-200 tracking-wide block truncate">
                {settings.companyName || 'ByteTaller'}
              </span>
            </div>
          </div>
        ) : (
          <div className="w-full flex justify-center py-1">
            {settings.logoUrl ? (
              <img 
                src={settings.logoUrl} 
                alt="Logo" 
                className="w-7 h-7 object-contain rounded shrink-0 drop-shadow-sm" 
                onError={(e) => {
                  (e.currentTarget as HTMLElement).style.display = 'none';
                  const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                  if (fallback) fallback.style.display = 'flex';
                }}
              />
            ) : null}
            <div 
              className="w-7 h-7 rounded bg-brand-gradient flex items-center justify-center text-[10px] font-black text-white shrink-0 shadow-sm"
              style={{ display: settings.logoUrl ? 'none' : 'flex' }}
            >
              BT
            </div>
          </div>
        )}

        {onToggleCollapse && !isCollapsed && (
          <button
            onClick={onToggleCollapse}
            className="p-1.5 rounded hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
            title="Colapsar panel de navegación (Ctrl + B)"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* When collapsed, toggle button at top */}
      {onToggleCollapse && isCollapsed && (
        <div className="py-2 flex justify-center border-b border-[var(--border-win)]">
          <button
            onClick={onToggleCollapse}
            className="p-1.5 rounded hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
            title="Expandir panel de navegación (Ctrl + B)"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto py-2 px-2 space-y-3">
        {sections.map((sec, secIdx) => (
          <div key={secIdx}>
            {!isCollapsed && (
              <div className="px-2.5 pb-1 text-[10px] font-bold text-slate-500 tracking-wider">
                {sec.title}
              </div>
            )}

            <nav className="space-y-0.5">
              {sec.items.map((item) => {
                const Icon = item.icon;
                const isActive = currentView === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onSelectView(item.id)}
                    title={isCollapsed ? item.label : undefined}
                    className={`w-full relative flex items-center ${
                      isCollapsed ? 'justify-center px-0' : 'justify-between px-2.5'
                    } py-2 rounded-md text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-white/10 text-white font-semibold'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-white/5'
                    }`}
                  >
                    {/* Windows 11 Fluent Active Indicator */}
                    {isActive && <div className="fluent-pill" />}

                    <div className="flex items-center space-x-2.5 truncate">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                      {!isCollapsed && <span className="truncate">{item.label}</span>}
                    </div>

                    {!isCollapsed && item.badge !== null && (
                      <span className={`text-[9px] font-semibold px-1.5 py-0.2 rounded shrink-0 ml-1 ${
                        item.badgeColor || (isActive ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-400 border border-slate-700/60')
                      }`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        ))}
      </div>

      {/* Footer System Info */}
      {!isCollapsed ? (
        <div className="p-2 border-t border-[var(--border-win)] bg-slate-950/40">
          <div className="p-2 rounded bg-slate-900/60 border border-slate-800/80 flex items-center justify-between text-[10px]">
            <span className="text-slate-400 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-400" />
              <span>Soporte remoto</span>
            </span>
            <span className="text-emerald-400 font-mono font-bold">CONFIGURABLE</span>
          </div>
        </div>
      ) : (
        <div className="p-2 border-t border-[var(--border-win)] flex justify-center">
          <span className="w-2 h-2 rounded-full bg-emerald-400" title="RustDesk Servidor Conectado" />
        </div>
      )}
    </aside>
  );
};
