import React, { useState, useEffect } from 'react';
import { 
  Binary, Search, BookOpen, FileText, CheckCircle2, 
  Cpu, ArrowRight, Layers, ShieldCheck, Plus
} from 'lucide-react';
import { MotherboardModel, HardwareFault } from '../types/index.js';
import { api } from '../services/api.js';

interface SchematicsKBProps {
  onOpenBoardview: (code: string) => void;
}

export const SchematicsKBView: React.FC<SchematicsKBProps> = ({ onOpenBoardview }) => {
  const [motherboards, setMotherboards] = useState<MotherboardModel[]>([]);
  const [faults, setFaults] = useState<HardwareFault[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedMb, setSelectedMb] = useState<MotherboardModel | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [mbList, faultList] = await Promise.all([
        api.getMotherboards(),
        api.getFaults()
      ]);
      setMotherboards(mbList);
      setFaults(faultList);
      if (mbList.length > 0) setSelectedMb(mbList[0]);
    } catch (e) {
      console.error('Error loading schematics KB:', e);
    }
  };

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    try {
      const data = await api.getFaults(query);
      setFaults(data);
    } catch (e) {
      console.error('Search error:', e);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-gray-200 p-5 rounded-md">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-md bg-[#f3eef1] border border-[#714B67]/25 flex items-center justify-center text-[#714B67]">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Base de Conocimiento de Hardware & Fallas</h1>
            <p className="text-xs text-gray-500">
              Repositorio de esquemas electrónicos, boardviews CAD y soluciones verificadas por ingenieros de microelectrónica.
            </p>
          </div>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 absolute left-3 top-3 text-gray-500" />
          <input
            type="text"
            placeholder="Buscar por placa, síntoma o integrado (PU401)..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full bg-white border border-gray-200 rounded-md pl-9 pr-3 py-2 text-xs text-gray-900 placeholder-slate-500 focus:outline-none focus:border-[#714B67]"
          />
        </div>
      </div>

      {/* Motherboard Models Carousel / Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {motherboards.map((mb) => {
          const isSelected = selectedMb?.id === mb.id;
          return (
            <div
              key={mb.id}
              onClick={() => setSelectedMb(mb)}
              className={`p-5 rounded-md border cursor-pointer transition-all space-y-3${
                isSelected
                  ? 'bg-gray-100/90 border-[#714B67] shadow-sm'
                  : 'bg-white border-gray-200 hover:bg-gray-100/50'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-semibold text-[#714B67] px-2 py-0.5 rounded bg-[#f3eef1] border border-[#714B67]/25">
                  {mb.codeName}
                </span>
                <span className="text-xs text-gray-500 font-semibold">{mb.brand}</span>
              </div>

              <div>
                <h3 className="text-base font-bold text-gray-900">{mb.compatibleModels}</h3>
                <p className="text-xs text-gray-500 mt-1">
                  {mb.boardviewElements?.length || 0} componentes en Boardview • {mb.faultCount || 0} fallas documentadas
                </p>
              </div>

              <div className="pt-2 border-t border-gray-200 flex items-center justify-between">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenBoardview(mb.codeName);
                  }}
                  className="text-xs font-bold text-[#714B67] hover:text-[#714B67] flex items-center space-x-1"
                >
                  <Binary className="w-3.5 h-3.5" />
                  <span>Abrir en Visor CAD</span>
                </button>
                <ArrowRight className="w-4 h-4 text-gray-500" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Verified Common Faults Repository */}
      <div className="bg-white border border-gray-200 rounded-md p-6 space-y-4 shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-200 pb-3">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <h2 className="text-base font-bold text-gray-900">Casos de Reparación & Fallas Verificadas</h2>
          </div>
          <span className="text-xs font-mono text-gray-500 font-bold">{faults.length} soluciones registradas</span>
        </div>

        <div className="space-y-4">
          {faults.map((f) => (
            <div
              key={f.id}
              className="p-5 bg-white/60 border border-gray-200 rounded-md space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-mono font-bold text-[#714B67] bg-[#f3eef1] px-2 py-0.5 rounded border border-[#714B67]/25">
                    {f.motherboardCode || 'Placa Base'}
                  </span>
                  <h3 className="text-sm font-bold text-gray-900">{f.symptomTitle}</h3>
                </div>
                <span className="text-[11px] text-emerald-600 font-mono">Verificado por: {f.verifiedBy}</span>
              </div>

              <p className="text-xs text-gray-700 leading-relaxed">
                <strong>Síntoma:</strong> {f.symptomDescription}
              </p>

              <div className="bg-white p-3 rounded-lg border border-gray-200 space-y-1 text-xs">
                <span className="text-[11px] font-bold text-amber-600 uppercase tracking-wider">
                  Componentes Dañados Frecuentes:
                </span>
                <p className="font-mono text-[#714B67] font-bold">{f.faultyComponents}</p>
              </div>

              <div className="bg-white p-3.5 rounded-lg border border-gray-200 space-y-1.5 text-xs text-gray-700">
                <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">
                  Procedimiento de Solución Paso a Paso:
                </span>
                <p className="whitespace-pre-line leading-relaxed font-mono text-[11px] text-gray-800">
                  {f.solutionSteps}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
