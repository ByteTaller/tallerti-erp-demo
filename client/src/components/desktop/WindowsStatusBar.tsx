import React, { useState, useEffect } from 'react';
import { useSettings } from '../../context/SettingsContext.js';
import { useAuth } from '../../context/AuthContext.js';
import { Database, Activity, ShieldCheck, ZoomIn, ZoomOut } from 'lucide-react';

interface WindowsStatusBarProps {
  zoomLevel: number;
  onZoomChange: (zoom: number) => void;
}

export const WindowsStatusBar: React.FC<WindowsStatusBarProps> = ({ zoomLevel, onZoomChange }) => {
  const { settings } = useSettings();
  const { user } = useAuth();
  const [timeStr, setTimeStr] = useState<string>('');
  const [dateStr, setDateStr] = useState<string>('');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      setDateStr(now.toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' }));
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <footer className="h-[26px] bg-[var(--bg-statusbar)] border-t border-[var(--border-win)] px-3 flex items-center justify-between select-none text-[11px] font-windows text-slate-400 z-30 shrink-0">
      {/* Left Status Indicators */}
      <div className="flex items-center space-x-3">
        <div className="flex items-center space-x-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" />
          <span className="text-slate-200 font-medium">Listo</span>
        </div>

        <span className="text-slate-700">|</span>

        <div className="flex items-center space-x-1 text-slate-400 hover:text-slate-200 transition-colors cursor-default" title="Base de datos SQLite local en modo WAL de alta velocidad">
          <Database className="w-3 h-3 text-cyan-400" />
          <span>SQLite WAL</span>
        </div>

        <span className="text-slate-700">|</span>

        <div className="flex items-center space-x-1 text-slate-400" title="Latencia WebSocket con servidor Express en puerto 4000">
          <Activity className="w-3 h-3 text-emerald-400" />
          <span>WebSocket 12ms</span>
        </div>

        <span className="text-slate-700 hidden sm:inline">|</span>

        <span className="hidden sm:inline text-slate-500">
          {settings.companyName} &bull; {settings.city || 'Bogotá'}
        </span>
      </div>

      {/* Right User, Zoom & Windows Clock */}
      <div className="flex items-center space-x-3">
        {/* Active User */}
        <div className="hidden md:flex items-center space-x-1 text-slate-300">
          <ShieldCheck className="w-3 h-3 text-brand-primary" />
          <span className="font-medium text-slate-200">{user?.fullName || 'Alejandro Ramos'}</span>
          <span className="text-[10px] text-slate-500 font-mono">({user?.role || 'ADMIN'})</span>
        </div>

        <span className="text-slate-700 hidden md:inline">|</span>

        {/* Zoom Controls */}
        <div className="flex items-center space-x-1 text-slate-400">
          <button
            onClick={() => onZoomChange(Math.max(80, zoomLevel - 10))}
            className="hover:text-white transition-colors"
            title="Reducir Zoom"
          >
            <ZoomOut className="w-3 h-3" />
          </button>
          <span className="font-mono text-[10px] w-8 text-center">{zoomLevel}%</span>
          <button
            onClick={() => onZoomChange(Math.min(130, zoomLevel + 10))}
            className="hover:text-white transition-colors"
            title="Aumentar Zoom"
          >
            <ZoomIn className="w-3 h-3" />
          </button>
        </div>

        <span className="text-slate-700">|</span>

        {/* Windows Live Clock */}
        <div className="flex items-center space-x-1.5 text-slate-300 font-mono text-[10px]">
          <span>{timeStr}</span>
          <span className="text-slate-600">&bull;</span>
          <span>{dateStr}</span>
        </div>
      </div>
    </footer>
  );
};
