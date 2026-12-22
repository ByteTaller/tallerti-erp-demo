import React, { useState, useEffect } from 'react';
import { 
  Binary, Search, ZoomIn, ZoomOut, RotateCcw, 
  Layers, AlertCircle, CheckCircle, Cpu, Zap, ArrowRight, Shield
} from 'lucide-react';
import { BoardviewElement, MotherboardModel } from '../types/index.js';
import { api } from '../services/api.js';

interface BoardviewViewerProps {
  initialCode?: string;
  onDiagnoseComponent?: (componentName: string, rail: string) => void;
}

export const BoardviewViewer: React.FC<BoardviewViewerProps> = ({ initialCode = 'LA-D871P', onDiagnoseComponent }) => {
  const [motherboards, setMotherboards] = useState<MotherboardModel[]>([]);
  const [selectedMb, setSelectedMb] = useState<MotherboardModel | null>(null);
  const [selectedComponent, setSelectedComponent] = useState<BoardviewElement | null>(null);
  const [zoom, setZoom] = useState<number>(1.2);
  const [filterType, setFilterType] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    loadMotherboards();
  }, []);

  const loadMotherboards = async () => {
    try {
      const data = await api.getMotherboards();
      setMotherboards(data);
      const found = data.find(m => m.codeName.toUpperCase() === initialCode.toUpperCase()) || data[0];
      if (found) {
        setSelectedMb(found);
        if (found.boardviewElements && found.boardviewElements.length > 0) {
          // Default select the famous PC412 or PU401
          const cap = found.boardviewElements.find(e => e.id === 'PC412') || found.boardviewElements[0];
          setSelectedComponent(cap);
        }
      }
    } catch (e) {
      console.error('Error loading motherboards:', e);
    }
  };

  const handleSelectMb = async (code: string) => {
    try {
      const mb = await api.getMotherboardByCode(code);
      setSelectedMb(mb);
      setSelectedComponent(mb.boardviewElements?.[0] || null);
    } catch (e: any) {
      console.error('Error selecting motherboard:', e);
    }
  };

  const elements = selectedMb?.boardviewElements || [];

  const filteredElements = elements.filter(e => {
    const matchesFilter = filterType === 'ALL' || e.type === filterType;
    const matchesSearch = searchQuery === '' || 
      e.id.toLowerCase().includes(searchQuery.toLowerCase()) || 
      e.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.voltage.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const getTypeColor = (type: string, isSelected: boolean) => {
    if (isSelected) return 'fill-cyan-400 stroke-white stroke-2 shadow-lg shadow-cyan-400';
    switch (type) {
      case 'IC': return 'fill-purple-600/80 stroke-purple-400 hover:fill-purple-500';
      case 'MOSFET': return 'fill-blue-600/80 stroke-blue-400 hover:fill-blue-500';
      case 'COIL': return 'fill-amber-600/80 stroke-amber-400 hover:fill-amber-500';
      case 'CAPACITOR': return 'fill-rose-600/80 stroke-rose-400 hover:fill-rose-500';
      case 'RESISTOR': return 'fill-emerald-600/80 stroke-emerald-400 hover:fill-emerald-500';
      case 'CONNECTOR': return 'fill-slate-600/80 stroke-slate-400 hover:fill-slate-500';
      case 'BGA': return 'fill-indigo-900/90 stroke-indigo-400 hover:fill-indigo-800';
      default: return 'fill-slate-700 stroke-slate-500';
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Selector Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 p-5 rounded-2xl">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
            <Binary className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white flex items-center space-x-2">
              <span>Visor CAD Boardview & Esquemáticos</span>
              <span className="text-xs bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded border border-purple-500/30 font-mono">
                Visor de placas ByteTaller
              </span>
            </h1>
            <p className="text-xs text-slate-400">
              Explorador interactivo de pistas, pines y rieles de alimentación para laboratorio de microelectrónica.
            </p>
          </div>
        </div>

        {/* Motherboard Selector */}
        <div className="flex items-center space-x-3">
          <label className="text-xs font-semibold text-slate-400">Placa Base:</label>
          <select
            value={selectedMb?.codeName || ''}
            onChange={(e) => handleSelectMb(e.target.value)}
            className="bg-slate-800 border border-slate-700 text-white text-sm font-mono font-bold rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500"
          >
            {motherboards.map(mb => (
              <option key={mb.id} value={mb.codeName}>
                {mb.codeName} - {mb.brand} ({mb.compatibleModels})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Boardview Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left 3 Cols: Interactive Motherboard Canvas */}
        <div className="lg:col-span-3 bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col relative overflow-hidden shadow-2xl min-h-[550px]">
          {/* Controls Bar */}
          <div className="flex items-center justify-between z-10 pb-3 border-b border-slate-900">
            <div className="flex items-center space-x-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar componente (PU401, PC412, +3V)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 w-64"
                />
              </div>

              {/* Filter Pills */}
              <div className="hidden sm:flex items-center space-x-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
                {['ALL', 'IC', 'MOSFET', 'COIL', 'CAPACITOR'].map(f => (
                  <button
                    key={f}
                    onClick={() => setFilterType(f)}
                    className={`text-[10px] font-bold px-2 py-1 rounded transition-all ${
                      filterType === f ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Zoom Controls */}
            <div className="flex items-center space-x-1.5">
              <button
                onClick={() => setZoom(prev => Math.max(0.6, prev - 0.2))}
                className="p-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-lg border border-slate-800"
                title="Alejar"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono text-slate-400 px-1">{(zoom * 100).toFixed(0)}%</span>
              <button
                onClick={() => setZoom(prev => Math.min(2.5, prev + 0.2))}
                className="p-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-lg border border-slate-800"
                title="Acercar"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                onClick={() => setZoom(1.2)}
                className="p-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-lg border border-slate-800"
                title="Resetear vista"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* SVG Boardview PCB Canvas */}
          <div className="flex-1 flex items-center justify-center p-4 bg-[#0a0f1d] rounded-xl my-2 overflow-auto border border-slate-900">
            <svg
              viewBox="0 0 520 320"
              className="transition-transform duration-200"
              style={{
                width: `${520 * zoom}px`,
                height: `${320 * zoom}px`,
                minWidth: '500px'
              }}
            >
              {/* PCB Substrate Grid & Frame */}
              <rect x="15" y="15" width="490" height="290" rx="12" fill="#0d1829" stroke="#1e293b" strokeWidth="2" />
              
              {/* Ground Planes & Traces */}
              <path d="M 45 45 L 95 45 L 135 45 L 175 45 L 260 130" stroke="#0ea5e9" strokeWidth="1" strokeDasharray="3,3" opacity="0.3" fill="none" />
              <path d="M 110 145 L 160 145 L 200 145 L 260 230" stroke="#a855f7" strokeWidth="1" strokeDasharray="3,3" opacity="0.4" fill="none" />
              
              {/* Motherboard Text Code on Silkscreen */}
              <text x="35" y="290" fill="#475569" fontSize="14" fontWeight="bold" fontFamily="monospace">
                {selectedMb?.codeName || 'LA-D871P'} REV 1.0 (TOP SIDE)
              </text>
              <text x="350" y="40" fill="#334155" fontSize="11" fontWeight="bold" fontFamily="monospace">
                FABRICADO POR {selectedMb?.brand.toUpperCase()}
              </text>

              {/* Render Boardview Components */}
              {filteredElements.map((elem) => {
                const isSelected = selectedComponent?.id === elem.id;
                const isShort = elem.id === 'PC412';
                return (
                  <g 
                    key={elem.id} 
                    className="cursor-pointer"
                    onClick={() => setSelectedComponent(elem)}
                  >
                    <rect
                      x={elem.x}
                      y={elem.y}
                      width={elem.width}
                      height={elem.height}
                      rx="3"
                      className={`transition-all duration-150 ${getTypeColor(elem.type, isSelected)}`}
                    />
                    {isShort && (
                      <circle cx={elem.x + elem.width / 2} cy={elem.y + elem.height / 2} r="4" fill="#f43f5e" className="animate-ping" />
                    )}
                    <text
                      x={elem.x + elem.width / 2}
                      y={elem.y + elem.height / 2 + 3}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="9"
                      fontWeight="bold"
                      fontFamily="monospace"
                      pointerEvents="none"
                    >
                      {elem.id}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Quick Legend Bar */}
          <div className="flex flex-wrap items-center gap-3 pt-2 text-[11px] text-slate-400">
            <span className="font-semibold text-slate-300">Leyenda:</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-purple-500"></span> Integrado (IC)</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-blue-500"></span> MOSFET</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-amber-500"></span> Bobina (Coil)</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-rose-500"></span> Capacitor (Cap)</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500"></span> Resistor</span>
          </div>
        </div>

        {/* Right 1 Col: Component Inspector & Diagnostics */}
        <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between space-y-4 shadow-xl">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Inspector de Componente</span>
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300">
                {selectedComponent?.type || 'N/A'}
              </span>
            </div>

            {selectedComponent ? (
              <div className="space-y-3 text-sm">
                <div>
                  <h3 className="font-mono font-black text-lg text-white">{selectedComponent.name}</h3>
                  <p className="text-xs text-slate-400">Identificador: <strong className="text-cyan-400">{selectedComponent.id}</strong></p>
                </div>

                <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2 font-mono text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Riel de Voltaje:</span>
                    <strong className="text-purple-300">{selectedComponent.voltage}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Escala de Diodos:</span>
                    <strong className="text-emerald-400">{selectedComponent.diodeDrop || '0.450V'}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Número de Pines:</span>
                    <strong className="text-slate-200">{selectedComponent.pins} pines</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Ubicación Cara:</span>
                    <strong className="text-slate-200">{selectedComponent.side}</strong>
                  </div>
                </div>

                {/* Specific Warning for Common Defect Components (like PC412) */}
                {selectedComponent.id === 'PC412' && (
                  <div className="bg-rose-500/10 border border-rose-500/30 p-3 rounded-xl space-y-1.5">
                    <div className="flex items-center space-x-1.5 text-rose-400 font-bold text-xs">
                      <AlertCircle className="w-4 h-4" />
                      <span>Falla Típica Detectada en LA-D871P</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-snug">
                      Este capacitor cerámico de 10uF 25V entra en cortocircuito tras picos de tensión, tumbando la línea <strong>+3VALWP</strong> a 0.2V y bloqueando el encendido.
                    </p>
                  </div>
                )}

                {/* Reference Power Rails for this Model */}
                <div className="space-y-2 pt-2">
                  <h4 className="text-xs font-bold uppercase text-slate-400">Rieles de Poder de Referencia</h4>
                  <div className="max-h-36 overflow-y-auto space-y-1 text-xs font-mono">
                    {Object.entries(selectedMb?.powerRailsReference || {}).map(([rail, info]) => (
                      <div key={rail} className="p-2 bg-slate-950/60 rounded border border-slate-800/80 flex justify-between">
                        <span className="text-cyan-300">{rail}:</span>
                        <span className="text-slate-300">{info.expectedVolts}V (Coil: {info.coil || 'N/A'})</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400">Selecciona un componente en la placa para ver sus pines y mediciones.</p>
            )}
          </div>

          {selectedComponent && (
            <button
              onClick={() => onDiagnoseComponent?.(selectedComponent.id, selectedComponent.voltage)}
              className="w-full py-2.5 bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white rounded-xl font-bold text-xs transition-all shadow-lg shadow-purple-600/20 flex items-center justify-center space-x-2"
            >
              <Zap className="w-4 h-4" />
              <span>Enviar a Diagnóstico IA</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
