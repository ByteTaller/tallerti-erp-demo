import React, { useState, useRef, useEffect } from 'react';
import { 
  FileText, Wrench, Binary, Boxes, ReceiptText, Sparkles, 
  Settings, RefreshCw, MessageSquare, Globe, Laptop, HelpCircle,
  PlusCircle, Download, CheckCircle2, ChevronDown, Users
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.js';
import { useToast } from '../../context/ToastContext.js';
import { UserRole } from '../../types/index.js';

interface WindowsMenuBarProps {
  currentView: string;
  onSelectView: (view: string) => void;
  onOpenCheckIn: () => void;
  onOpenWhatsApp: () => void;
  onOpenAI: () => void;
  onOpenSettings: () => void;
  onToggleWindowedMode: () => void;
}

export const WindowsMenuBar: React.FC<WindowsMenuBarProps> = ({
  currentView,
  onSelectView,
  onOpenCheckIn,
  onOpenWhatsApp,
  onOpenAI,
  onOpenSettings,
  onToggleWindowedMode
}) => {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const menuBarRef = useRef<HTMLDivElement>(null);

  // Close menus on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuBarRef.current && !menuBarRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleRefresh = () => {
    showToast('info', 'Actualizando datos de la vista activa...');
  };

  const handleExportBackup = () => {
    showToast('success', 'Generando respaldo cifrado de la base de datos SQLite...');
  };

  const handleAbout = () => {
    showToast('info', 'ByteTaller ERP Desktop Shell v1.2.0 (WinUI 3 Fluent / x64)');
  };

  return (
    <div ref={menuBarRef} className="bg-[var(--bg-menubar)] border-b border-[var(--border-win)] select-none text-xs font-windows">
      {/* 1. Classic Windows Menu Row (Archivo, Editar, Ver, Taller, etc.) */}
      <div className="h-[28px] flex items-center px-2 space-x-1">
        {/* Menu: Archivo */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === 'archivo' ? null : 'archivo')}
            className={`px-2.5 py-1 rounded text-gray-700 hover:text-white hover:bg-gray-100 transition-colors ${
              openMenu === 'archivo' ? 'bg-[#f3eef1] text-gray-900' : ''
            }`}
          >
            Archivo
          </button>
          {openMenu === 'archivo' && (
            <div className="absolute left-0 top-full mt-0.5 w-64 bg-white border border-gray-300 rounded-md shadow-sm py-1 z-50 text-[12px] backdrop-blur-xl">
              <button
                onClick={() => { onOpenCheckIn(); setOpenMenu(null); }}
                className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#714B67] hover:text-white text-gray-800 transition-colors text-left"
              >
                <span className="flex items-center space-x-2">
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Nuevo Check-In Taller</span>
                </span>
                <kbd className="text-[10px] text-gray-500 font-mono">Ctrl+I</kbd>
              </button>
              <button
                onClick={() => { onSelectView('tickets'); onOpenCheckIn(); setOpenMenu(null); }}
                className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#714B67] hover:text-white text-gray-800 transition-colors text-left"
              >
                <span className="flex items-center space-x-2">
                  <FileText className="w-3.5 h-3.5" />
                  <span>Crear Ticket de Soporte</span>
                </span>
                <kbd className="text-[10px] text-gray-500 font-mono">Ctrl+N</kbd>
              </button>
              <div className="my-1 border-t border-gray-200" />
              <button
                onClick={() => { handleExportBackup(); setOpenMenu(null); }}
                className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-gray-100 text-gray-700 transition-colors text-left"
              >
                <span className="flex items-center space-x-2">
                  <Download className="w-3.5 h-3.5" />
                  <span>Exportar Respaldo SQLite</span>
                </span>
                <span className="text-[10px] text-gray-500">.db.wal</span>
              </button>
              <div className="my-1 border-t border-gray-200" />
              <button
                onClick={() => { onSelectView('users'); setOpenMenu(null); }}
                className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-gray-100 text-gray-700 transition-colors text-left"
              >
                <span className="flex items-center space-x-2">
                  <Users className="w-3.5 h-3.5 text-[#714B67]" />
                  <span>Administración de Usuarios</span>
                </span>
                <span className="text-[10px] text-gray-500 font-mono">RBAC</span>
              </button>
              <button
                onClick={() => { onOpenSettings(); setOpenMenu(null); }}
                className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-gray-100 text-gray-700 transition-colors text-left"
              >
                <span className="flex items-center space-x-2">
                  <Settings className="w-3.5 h-3.5" />
                  <span>Configuración General</span>
                </span>
                <kbd className="text-[10px] text-gray-500 font-mono">Ctrl+,</kbd>
              </button>
            </div>
          )}
        </div>

        {/* Menu: Editar */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === 'editar' ? null : 'editar')}
            className={`px-2.5 py-1 rounded text-gray-700 hover:text-white hover:bg-gray-100 transition-colors ${
              openMenu === 'editar' ? 'bg-[#f3eef1] text-gray-900' : ''
            }`}
          >
            Editar
          </button>
          {openMenu === 'editar' && (
            <div className="absolute left-0 top-full mt-0.5 w-60 bg-white border border-gray-300 rounded-md shadow-sm py-1 z-50 text-[12px]">
              <button
                onClick={() => { onOpenSettings(); setOpenMenu(null); }}
                className="w-full px-3 py-1.5 flex items-center space-x-2 hover:bg-[#714B67] hover:text-white text-gray-800"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Personalizar Temas & Paletas</span>
              </button>
              <button
                onClick={() => { onSelectView('inventory'); setOpenMenu(null); }}
                className="w-full px-3 py-1.5 flex items-center space-x-2 hover:bg-gray-100 text-gray-700"
              >
                <Boxes className="w-3.5 h-3.5" />
                <span>Ajustar Stock de Repuestos</span>
              </button>
            </div>
          )}
        </div>

        {/* Menu: Ver */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === 'ver' ? null : 'ver')}
            className={`px-2.5 py-1 rounded text-gray-700 hover:text-white hover:bg-gray-100 transition-colors ${
              openMenu === 'ver' ? 'bg-[#f3eef1] text-gray-900' : ''
            }`}
          >
            Ver
          </button>
          {openMenu === 'ver' && (
            <div className="absolute left-0 top-full mt-0.5 w-64 bg-white border border-gray-300 rounded-md shadow-sm py-1 z-50 text-[12px]">
              <button
                onClick={() => { handleRefresh(); setOpenMenu(null); }}
                className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-gray-100 text-gray-800"
              >
                <span className="flex items-center space-x-2">
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Recargar Vista Activa</span>
                </span>
                <kbd className="text-[10px] text-gray-500 font-mono">F5</kbd>
              </button>
              <button
                onClick={() => { onToggleWindowedMode(); setOpenMenu(null); }}
                className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-gray-100 text-gray-800"
              >
                <span className="flex items-center space-x-2">
                  <Laptop className="w-3.5 h-3.5" />
                  <span>Alternar Modo Ventana / Pantalla</span>
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Menu: Taller & Laboratorio */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === 'taller' ? null : 'taller')}
            className={`px-2.5 py-1 rounded text-gray-700 hover:text-white hover:bg-gray-100 transition-colors ${
              openMenu === 'taller' ? 'bg-[#f3eef1] text-gray-900' : ''
            }`}
          >
            Taller & Laboratorio
          </button>
          {openMenu === 'taller' && (
            <div className="absolute left-0 top-full mt-0.5 w-64 bg-white border border-gray-300 rounded-md shadow-sm py-1 z-50 text-[12px]">
              <button
                onClick={() => { onSelectView('workshop'); setOpenMenu(null); }}
                className="w-full px-3 py-1.5 flex items-center space-x-2 hover:bg-[#714B67] hover:text-white text-gray-800"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Cola de Diagnóstico & Reparación</span>
              </button>
              <button
                onClick={() => { onSelectView('schematics'); setOpenMenu(null); }}
                className="w-full px-3 py-1.5 flex items-center space-x-2 hover:bg-[#714B67] hover:text-white text-gray-800"
              >
                <Binary className="w-3.5 h-3.5" />
                <span>Visor CAD de Esquemas y Boardview</span>
              </button>
              <button
                onClick={() => { onSelectView('inventory'); setOpenMenu(null); }}
                className="w-full px-3 py-1.5 flex items-center space-x-2 hover:bg-[#714B67] hover:text-white text-gray-800"
              >
                <Boxes className="w-3.5 h-3.5" />
                <span>Almacén de Integrados & Mosfets</span>
              </button>
              <button
                onClick={() => { onSelectView('billing'); setOpenMenu(null); }}
                className="w-full px-3 py-1.5 flex items-center space-x-2 hover:bg-[#714B67] hover:text-white text-gray-800"
              >
                <ReceiptText className="w-3.5 h-3.5" />
                <span>Generador de Cotizaciones Técnicas</span>
              </button>
            </div>
          )}
        </div>

        {/* Menu: Ayuda */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === 'ayuda' ? null : 'ayuda')}
            className={`px-2.5 py-1 rounded text-gray-700 hover:text-white hover:bg-gray-100 transition-colors ${
              openMenu === 'ayuda' ? 'bg-[#f3eef1] text-gray-900' : ''
            }`}
          >
            Ayuda
          </button>
          {openMenu === 'ayuda' && (
            <div className="absolute left-0 top-full mt-0.5 w-60 bg-white border border-gray-300 rounded-md shadow-sm py-1 z-50 text-[12px]">
              <button
                onClick={() => { handleAbout(); setOpenMenu(null); }}
                className="w-full px-3 py-1.5 flex items-center space-x-2 hover:bg-gray-100 text-gray-700"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Acerca de ByteTaller ERP Desktop</span>
              </button>
              <a
                href="https://www.bytetaller.com"
                target="_blank"
                rel="noreferrer"
                className="w-full px-3 py-1.5 flex items-center space-x-2 hover:bg-gray-100 text-gray-700 block"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Sitio Web www.bytetaller.com</span>
              </a>
            </div>
          )}
        </div>
      </div>

      {/* 2. Windows 11 CommandBar / Desktop Ribbon Row */}
      <div className="h-[38px] bg-white border-t border-gray-200 px-3 flex items-center justify-between">
        {/* Left Action Buttons */}
        <div className="flex items-center space-x-2">
          <button
            onClick={onOpenCheckIn}
            className="h-[28px] px-3 rounded bg-[#714B67] hover:opacity-95 text-white font-medium flex items-center space-x-1.5 shadow-sm transition-all"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Nuevo Check-In</span>
          </button>

          <button
            onClick={onOpenAI}
            className="h-[28px] px-2.5 rounded bg-[#f3eef1] hover:bg-[#f3eef1] text-[#714B67] border border-[#714B67]/25 font-medium flex items-center space-x-1.5 transition-all"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#714B67]" />
            <span>Asistente del taller</span>
          </button>

          <button
            onClick={onOpenWhatsApp}
            className="h-[28px] px-2.5 rounded bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-600 border border-emerald-500/30 font-medium flex items-center space-x-1.5 transition-all"
          >
            <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
            <span>WhatsApp Bot</span>
          </button>

          <div className="h-4 border-r border-gray-200 mx-1" />

          <button
            onClick={() => onSelectView('workshop')}
            className={`h-[28px] px-2.5 rounded text-xs transition-colors flex items-center space-x-1.5${
              currentView === 'workshop'
                ? 'bg-gray-100 text-[#714B67] font-semibold border border-[#714B67]/25'
                : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100/60'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Taller</span>
          </button>

          <button
            onClick={() => onSelectView('schematics')}
            className={`h-[28px] px-2.5 rounded text-xs transition-colors flex items-center space-x-1.5${
              currentView === 'schematics'
                ? 'bg-gray-100 text-[#714B67] font-semibold border border-[#714B67]/25'
                : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100/60'
            }`}
          >
            <Binary className="w-3.5 h-3.5" />
            <span>Boardview</span>
          </button>

          <button
            onClick={() => onSelectView('billing')}
            className={`h-[28px] px-2.5 rounded text-xs transition-colors flex items-center space-x-1.5${
              currentView === 'billing'
                ? 'bg-gray-100 text-[#714B67] font-semibold border border-[#714B67]/25'
                : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100/60'
            }`}
          >
            <ReceiptText className="w-3.5 h-3.5" />
            <span>Cotizaciones</span>
          </button>
        </div>

        {/* Right Session / Role Selector */}
        <div className="flex items-center space-x-3">
          <span className="text-[11px] text-gray-700">{user?.fullName || ''} · {user?.role || ''}</span><button onClick={logout} className="text-[11px] text-gray-500 hover:text-gray-900">Salir</button>

          <button
            onClick={onOpenSettings}
            className="h-[28px] px-2 rounded hover:bg-gray-100 text-gray-500 hover:text-gray-900 transition-colors flex items-center space-x-1"
            title="Configuración de la Empresa y Temas"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
