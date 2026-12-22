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
    ADMIN: { label: 'Admin Master', color: 'bg-rose-500/20 text-rose-600 border-rose-500/30' },
    WORKSHOP_TECH: { label: 'Técnico Microelectrónica', color: 'bg-[#f3eef1] text-[#714B67] border-[#714B67]/25' },
    FIELD_TECH: { label: 'Técnico Campo (FSM)', color: 'bg-emerald-500/20 text-emerald-600 border-emerald-500/30' },
    DISPATCHER: { label: 'Mesa / Dispatcher', color: 'bg-amber-500/20 text-amber-600 border-amber-500/30' },
    BILLING: { label: 'Finanzas & Billing', color: 'bg-[#f3eef1] text-[#714B67] border-[#714B67]/25' },
    CLIENT: { label: 'Portal Cliente', color: 'bg-[#f3eef1] text-[#714B67] border-[#714B67]/25' },
  };

  return (
    <header className="h-16 bg-white backdrop-blur-md border-b border-gray-200 flex items-center justify-between px-6 sticky top-0 z-30 shadow-md">
      {/* Brand & System Indicators */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-3">
          {settings.logoUrl ? (
            <img 
              src={settings.logoUrl} 
              alt={settings.companyName} 
              className="w-9 h-9 object-contain rounded-md border border-gray-300 p-0.5 bg-white shrink-0" 
            />
          ) : (
            <div className="w-9 h-9 rounded-md bg-white p-0.5 shadow-sm shrink-0 flex items-center justify-center text-white">
              <span className="font-brand font-semibold text-lg text-gray-900">BT</span>
            </div>
          )}

          <div>
            <div className="flex items-center space-x-2">
              <span className="font-semibold text-base text-gray-900 font-brand tracking-wide">
                {settings.companyName}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-600 border border-emerald-500/30 font-mono font-bold">
                ERP Pro
              </span>
            </div>
            <p className="text-[11px] text-gray-500 hidden sm:block truncate max-w-xs">
              {settings.companySubtitle || 'Service Desk • Laboratorio Microelectrónica'}
            </p>
          </div>
        </div>

        <div className="hidden lg:flex items-center space-x-2 pl-4 border-l border-gray-200">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="text-[11px] font-medium text-emerald-600 font-mono">En Línea (WebSockets)</span>
        </div>
      </div>

      {/* Center/Right Actions */}
      <div className="flex items-center space-x-2.5">
        {/* Quick Check-in Button */}
        <button
          onClick={onOpenCheckIn}
          className="flex items-center space-x-1.5 bg-[#714B67] hover:opacity-95 text-white px-3 py-1.5 rounded-md font-bold text-xs transition-all shadow-md "
        >
          <Wrench className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Check-In Taller</span>
        </button>

        {/* WhatsApp Simulator Trigger */}
        <button
          onClick={onOpenWhatsApp}
          className="flex items-center space-x-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-600 border border-emerald-500/30 px-3 py-1.5 rounded-md font-bold text-xs transition-all"
          title="Simular WhatsApp Bot"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">WhatsApp Bot</span>
        </button>

        {/* Asistente del taller Trigger */}
        <button
          onClick={onOpenAI}
          className="flex items-center space-x-1.5 bg-[#f3eef1] hover:bg-[#f3eef1] text-[#714B67] border border-[#714B67]/25 px-3 py-1.5 rounded-md font-bold text-xs transition-all"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#714B67] animate-pulse" />
          <span className="hidden xl:inline">Asistente del taller</span>
        </button>

        {/* Settings & Palettes Button */}
        <button
          onClick={onOpenSettings}
          className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md font-bold text-xs border transition-all ${
            currentView === 'settings'
              ? 'bg-[#714B67] text-white shadow-md'
              : 'bg-gray-100/80 hover:bg-gray-100 text-gray-800 border-gray-300'
          }`}
          title="Configuración de la Empresa y Paletas"
        >
          <Palette className="w-3.5 h-3.5 text-[#714B67]" />
          <span className="hidden sm:inline">Temas & Ajustes</span>
        </button>

        <span className="text-[11px] text-gray-700">{user?.role || ''}</span>

        {/* User Avatar */}
        <div className="flex items-center space-x-2 pl-1">
          <img
            src={user?.avatarUrl || ''}
            alt={user?.fullName || 'Usuario'}
            className="w-8 h-8 rounded-full ring-2 ring-gray-300 object-cover"
          />
          <div className="hidden xl:block text-left">
            <p className="text-xs font-bold text-gray-800 leading-tight truncate max-w-[120px]">{user?.fullName || 'Usuario'}</p>
            <span className={`text-[9px] px-1.5 py-0.2 rounded border font-semibold ${roleLabels[user?.role || 'ADMIN'].color}`}>
              {roleLabels[user?.role || 'ADMIN'].label}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
