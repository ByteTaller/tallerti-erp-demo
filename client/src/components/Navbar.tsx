import React from 'react';
import { useAuth } from '../context/AuthContext.js';
import { useSettings } from '../context/SettingsContext.js';
import { 
  Cpu, Wrench, Shield, MessageSquare, 
  UserCheck, Bell, Activity, Sparkles, Settings, Palette
} from 'lucide-react';
import { UserRole } from '../types/index.js';

interface NavbarProps {
  currentView: string;
  onOpenCheckIn: () => void;
  onOpenWhatsApp: () => void;
  onOpenAI: () => void;
  onOpenSettings: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ 
  currentView, 
  onOpenCheckIn, 
  onOpenWhatsApp, 
  onOpenAI,
  onOpenSettings 
}) => {
  const { user, logout } = useAuth();
  const { settings } = useSettings();

  const roleLabels: Record<UserRole, { label: string; color: string }> = {
    ADMIN: { label: 'Admin Master', color: 'bg-rose-500/20 text-rose-300 border-rose-500/30' },
    WORKSHOP_TECH: { label: 'Técnico Microelectrónica', color: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30' },
    FIELD_TECH: { label: 'Técnico Campo (FSM)', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' },
    DISPATCHER: { label: 'Mesa / Dispatcher', color: 'bg-amber-500/20 text-amber-300 border-amber-500/30' },
    BILLING: { label: 'Finanzas & Billing', color: 'bg-purple-500/20 text-purple-300 border-purple-500/30' },
    CLIENT: { label: 'Portal Cliente', color: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
  };

  return (
    <header className="h-16 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 flex items-center justify-between px-6 sticky top-0 z-30 shadow-md">
      {/* Brand & System Indicators */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-3">
          {settings.logoUrl ? (
            <img 
              src={settings.logoUrl} 
              alt={settings.companyName} 
              className="w-9 h-9 object-contain rounded-xl border border-slate-700 p-0.5 bg-slate-950 shrink-0" 
            />
          ) : (
            <div className="w-9 h-9 rounded-xl bg-brand-gradient p-0.5 shadow-lg glow-brand shrink-0 flex items-center justify-center text-white">
              <span className="font-brand font-black text-lg text-white">BT</span>
            </div>
          )}

          <div>
            <div className="flex items-center space-x-2">
              <span className="font-black text-base text-white font-brand tracking-wide">
                {settings.companyName}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-mono font-bold">
                ERP Pro
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block truncate max-w-xs">
              {settings.companySubtitle || 'Service Desk • Laboratorio Microelectrónica'}
            </p>
          </div>
        </div>

        <div className="hidden lg:flex items-center space-x-2 pl-4 border-l border-slate-800">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="text-[11px] font-medium text-emerald-400 font-mono">En Línea (WebSockets)</span>
        </div>
      </div>

      {/* Center/Right Actions */}
      <div className="flex items-center space-x-2.5">
        {/* Quick Check-in Button */}
        <button
          onClick={onOpenCheckIn}
          className="flex items-center space-x-1.5 bg-brand-gradient hover:opacity-95 text-white px-3 py-1.5 rounded-xl font-bold text-xs transition-all shadow-md glow-brand hover:scale-[1.02]"
        >
          <Wrench className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Check-In Taller</span>
        </button>

        {/* WhatsApp Simulator Trigger */}
        <button
          onClick={onOpenWhatsApp}
          className="flex items-center space-x-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 px-3 py-1.5 rounded-xl font-bold text-xs transition-all"
          title="Simular WhatsApp Bot"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">WhatsApp Bot</span>
        </button>

        {/* Asistente del taller Trigger */}
        <button
          onClick={onOpenAI}
          className="flex items-center space-x-1.5 bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 px-3 py-1.5 rounded-xl font-bold text-xs transition-all"
        >
          <Sparkles className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
          <span className="hidden xl:inline">Asistente del taller</span>
        </button>

        {/* Settings & Palettes Button */}
        <button
          onClick={onOpenSettings}
          className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl font-bold text-xs border transition-all ${
            currentView === 'settings'
              ? 'bg-brand-gradient text-white shadow-md glow-brand'
              : 'bg-slate-800/80 hover:bg-slate-800 text-slate-200 border-slate-700'
          }`}
          title="Configuración de la Empresa y Paletas"
        >
          <Palette className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden sm:inline">Temas & Ajustes</span>
        </button>

        <span className="text-[11px] text-slate-300">{user?.role || ''}</span>

        {/* User Avatar */}
        <div className="flex items-center space-x-2 pl-1">
          <img
            src={user?.avatarUrl || ''}
            alt={user?.fullName || 'Usuario'}
            className="w-8 h-8 rounded-full ring-2 ring-slate-700 object-cover"
          />
          <div className="hidden xl:block text-left">
            <p className="text-xs font-bold text-slate-200 leading-tight truncate max-w-[120px]">{user?.fullName || 'Usuario'}</p>
            <span className={`text-[9px] px-1.5 py-0.2 rounded border font-semibold ${roleLabels[user?.role || 'ADMIN'].color}`}>
              {roleLabels[user?.role || 'ADMIN'].label}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
