import React from 'react';
import { useSettings } from '../../context/SettingsContext.js';
import { Search, Minus, Square, Copy, X, Sun, Moon, Maximize2, Minimize2 } from 'lucide-react';

interface WindowsTitleBarProps {
  activeViewTitle: string;
  isMaximized: boolean;
  isWindowedMode: boolean;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onToggleWindowedMode: () => void;
  onClose: () => void;
  onOpenSearch: () => void;
}

export const WindowsTitleBar: React.FC<WindowsTitleBarProps> = ({
  activeViewTitle,
  isMaximized,
  isWindowedMode,
  onMinimize,
  onToggleMaximize,
  onToggleWindowedMode,
  onClose,
  onOpenSearch,
}) => {
  const { settings, setThemeMode } = useSettings();

  const toggleTheme = () => {
    setThemeMode(settings.themeMode === 'dark' ? 'light' : 'dark');
  };

  return (
    <header className="h-[36px] bg-[var(--bg-titlebar)] border-b border-[var(--border-win)] flex items-center justify-between px-3 select-none shrink-0 z-40 text-xs font-windows tracking-normal">
      {/* Window Brand & Title */}
      <div className="flex items-center space-x-2.5 min-w-0">
        {settings.logoUrl ? (
          <img
            src={settings.logoUrl}
            alt="ByteTaller Logo"
            className="h-5 w-auto max-w-[80px] object-contain rounded shrink-0 drop-shadow-sm"
            onError={(e) => {
              (e.currentTarget as HTMLElement).style.display = 'none';
              const fallback = e.currentTarget.nextElementSibling as HTMLElement;
              if (fallback) fallback.style.display = 'flex';
            }}
          />
        ) : null}
        <div 
          className="w-4 h-4 rounded bg-brand-gradient flex items-center justify-center text-[9px] font-black text-white shrink-0"
          style={{ display: settings.logoUrl ? 'none' : 'flex' }}
        >
          BT
        </div>

        <div className="flex items-center space-x-1.5 truncate">
          <span className="font-semibold text-slate-200 truncate">
            {settings.companyName || 'ByteTaller'}
          </span>
          <span className="text-slate-500 text-[11px]">-</span>
          <span className="text-slate-400 font-normal text-[11px] truncate">
            {activeViewTitle}
          </span>
          <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800/80 text-emerald-400 border border-slate-700/60 font-mono">
            Desktop App
          </span>
        </div>
      </div>

      {/* Windows 11 Global Search / Command Bar */}
      <div className="flex-1 max-w-md mx-4 hidden md:flex items-center justify-center">
        <button
          onClick={onOpenSearch}
          type="button"
          className="w-full max-w-sm h-[26px] bg-slate-900/80 hover:bg-slate-800/90 border border-slate-700/60 hover:border-slate-600 rounded-md px-2.5 flex items-center justify-between text-[11px] text-slate-400 hover:text-slate-200 transition-all shadow-inner group"
          title="Buscar comandos, módulos o números de orden (Ctrl + K)"
        >
          <div className="flex items-center space-x-2 truncate">
            <Search className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-400 transition-colors" />
            <span className="truncate">Buscar en ByteTaller ERP (tickets, taller, repuestos)...</span>
          </div>
          <kbd className="hidden sm:inline-flex items-center text-[10px] bg-slate-800 border border-slate-700 px-1.5 py-0.5 rounded text-slate-300 font-mono">
            Ctrl + K
          </kbd>
        </button>
      </div>

      {/* Right Tool Buttons & Windows 11 Caption Controls */}
      <div className="flex items-center -mr-3">
        {/* Theme quick toggle */}
        <button
          onClick={toggleTheme}
          className="h-[34px] px-2.5 text-slate-400 hover:text-slate-100 hover:bg-white/5 transition-colors flex items-center justify-center"
          title={settings.themeMode === 'dark' ? 'Cambiar a Modo Claro de Windows' : 'Cambiar a Modo Oscuro'}
        >
          {settings.themeMode === 'dark' ? (
            <Sun className="w-3.5 h-3.5 text-amber-400" />
          ) : (
            <Moon className="w-3.5 h-3.5 text-indigo-500" />
          )}
        </button>

        {/* Windowed frame toggle button */}
        <button
          onClick={onToggleWindowedMode}
          className="h-[34px] px-2.5 text-slate-400 hover:text-slate-100 hover:bg-white/5 transition-colors flex items-center justify-center"
          title={isWindowedMode ? 'Expandir a Pantalla Completa' : 'Modo Marco de Ventana Flotante'}
        >
          {isWindowedMode ? (
            <Maximize2 className="w-3.5 h-3.5" />
          ) : (
            <Minimize2 className="w-3.5 h-3.5" />
          )}
        </button>

        {/* Caption Button: Minimize */}
        <button
          onClick={onMinimize}
          className="win-caption-btn"
          title="Minimizar"
          aria-label="Minimizar"
        >
          <Minus className="w-3.5 h-3.5 stroke-[1.5]" />
        </button>

        {/* Caption Button: Maximize / Restore */}
        <button
          onClick={onToggleMaximize}
          className="win-caption-btn"
          title={isMaximized ? 'Restaurar tamaño' : 'Maximizar'}
          aria-label={isMaximized ? 'Restaurar' : 'Maximizar'}
        >
          {isMaximized ? (
            <Copy className="w-3 h-3 stroke-[1.5] rotate-180" />
          ) : (
            <Square className="w-3 h-3 stroke-[1.5]" />
          )}
        </button>

        {/* Caption Button: Close */}
        <button
          onClick={onClose}
          className="win-caption-btn win-close-btn"
          title="Cerrar aplicación (Alt + F4)"
          aria-label="Cerrar"
        >
          <X className="w-4 h-4 stroke-[1.5]" />
        </button>
      </div>
    </header>
  );
};
