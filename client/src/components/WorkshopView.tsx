import React, { useState, useEffect } from 'react';
import { 
  Wrench, Cpu, AlertCircle, CheckCircle, Zap, 
  Binary, FileText, ArrowRight, Shield, Save, Check, RefreshCw
} from 'lucide-react';
import { WorkshopWorkOrder, WorkshopState } from '../types/index.js';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.js';

interface WorkshopViewProps {
  onOpenCheckIn: () => void;
  onOpenBoardview: (motherboardCode: string) => void;
  onOpenAutoQuote: (order: WorkshopWorkOrder) => void;
}

export const WorkshopView: React.FC<WorkshopViewProps> = ({ onOpenCheckIn, onOpenBoardview, onOpenAutoQuote }) => {
  const toast = useToast();
  const [orders, setOrders] = useState<WorkshopWorkOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<WorkshopWorkOrder | null>(null);
  const [loading, setLoading] = useState(true);

  // Bench Diagnostic Form State
  const [rail19v, setRail19v] = useState<string>('19.48V (CORRECTO)');
  const [rail3v, setRail3v] = useState<string>('0.18V (CORTO A TIERRA - 2.8 Ohms)');
  const [rail5v, setRail5v] = useState<string>('0.00V (INHIBIDO)');
  const [railCpu, setRailCpu] = useState<string>('0.00V');
  const [diagnosticSummary, setDiagnosticSummary] = useState<string>('');
  const [repairAction, setRepairAction] = useState<string>('');
  const [currentState, setCurrentState] = useState<WorkshopState>('DIAGNOSING');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const data = await api.getWorkshopOrders();
      setOrders(data);
      if (data.length > 0) {
        selectOrder(data[0]);
      }
    } catch (e) {
      console.error('Error loading workshop orders:', e);
    } finally {
      setLoading(false);
    }
  };

  const selectOrder = (order: WorkshopWorkOrder) => {
    setSelectedOrder(order);
    setRail19v(order.powerRails?.['+19.5V_DCIN'] || '19.5V OK');
    setRail3v(order.powerRails?.['+3VALWP'] || '0.18V (CORTO)');
    setRail5v(order.powerRails?.['+5VALWP'] || '0V');
    setRailCpu(order.powerRails?.['+VCC_CORE'] || '0V');
    setDiagnosticSummary(order.diagnosticSummary || '');
    setRepairAction(order.repairActionTaken || '');
    setCurrentState(order.currentState);
  };

  const handleSaveDiagnostics = async () => {
    if (!selectedOrder) return;
    setIsSaving(true);
    try {
      const updated = await api.updateDiagnostics(selectedOrder.id, {
        powerRails: {
          '+19.5V_DCIN': rail19v,
          '+3VALWP': rail3v,
          '+5VALWP': rail5v,
          '+VCC_CORE': railCpu
        },
        diagnosticSummary,
        repairActionTaken: repairAction,
        currentState
      });
      setSelectedOrder(updated);
      setOrders(prev => prev.map(o => o.id === updated.id ? updated : o));
      toast.success('Mediciones y diagnóstico guardados en la bitácora técnica.', 'Diagnóstico Guardado');
    } catch (err: any) {
      toast.error(err.message || 'Error al guardar diagnóstico.', 'Error');
    } finally {
      setIsSaving(false);
    }
  };

  const stateBadges: Record<WorkshopState, { label: string; color: string }> = {
    INTAKE_PENDING_TRIAGE: { label: 'Recepción / Triage', color: 'bg-gray-100 text-gray-700 border-gray-300' },
    DIAGNOSING: { label: 'En Diagnóstico de Rieles', color: 'bg-[#f3eef1] text-[#714B67] border-[#714B67]/25' },
    WAITING_QUOTE_APPROVAL: { label: 'Esperando Aprobación Presupuesto', color: 'bg-amber-500/20 text-amber-600 border-amber-500/30' },
    WAITING_PARTS: { label: 'Esperando Repuestos', color: 'bg-rose-500/20 text-rose-600 border-rose-500/30' },
    IN_REPAIR: { label: 'En Reparación de Microelectrónica', color: 'bg-[#f3eef1] text-[#714B67] border-[#714B67]/25' },
    QUALITY_TESTING: { label: 'Control de Calidad & Estrés', color: 'bg-[#f3eef1] text-[#714B67] border-[#714B67]/25' },
    READY_FOR_PICKUP: { label: 'Listo para Entrega', color: 'bg-emerald-500/20 text-emerald-600 border-emerald-500/30' },
    DELIVERED: { label: 'Entregado con Garantía', color: 'bg-gray-200 text-gray-800 border-gray-300' }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-gray-200 p-5 rounded-md">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-md bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600">
            <Wrench className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Laboratorio de Microelectrónica & Reparaciones</h1>
            <p className="text-xs text-gray-500">
              Banco de diagnóstico asistido por IA, osciloscopio digital y visor de esquemáticos.
            </p>
          </div>
        </div>

        <button
          onClick={onOpenCheckIn}
          className="flex items-center space-x-2 bg-[#714B67] text-white px-4 py-2.5 rounded-md font-bold text-xs shadow-sm"
        >
          <Wrench className="w-4 h-4" />
          <span>Ingresar Nuevo Equipo (Check-in)</span>
        </button>
      </div>

      {/* Main Grid: Orders List & Active Bench */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Col: Order Queue */}
        <div className="bg-white border border-gray-200 rounded-md p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-gray-200 pb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Cola de Banco ({orders.length})
            </span>
            <button onClick={loadOrders} className="text-gray-500 hover:text-gray-900">
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2.5 max-h-[600px] overflow-y-auto">
            {orders.map((ord) => {
              const isSelected = selectedOrder?.id === ord.id;
              const badge = stateBadges[ord.currentState] || stateBadges.INTAKE_PENDING_TRIAGE;
              return (
                <div
                  key={ord.id}
                  onClick={() => selectOrder(ord)}
                  className={`p-3.5 rounded-md border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-gray-100/90 border-[#714B67] shadow-md'
                      : 'bg-white/60 border-gray-200 hover:bg-gray-100/40'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-mono font-bold text-[#714B67]">{ord.orderNumber}</span>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${badge.color}`}>
                      {badge.label}
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold text-gray-900 truncate">
                    {ord.assetBrand} {ord.assetModel}
                  </h4>
                  <p className="text-xs text-gray-500 line-clamp-1 mt-0.5">{ord.initialSymptoms}</p>
                  <div className="flex items-center justify-between text-[11px] text-gray-500 font-mono pt-2 border-t border-gray-200 mt-2">
                    <span>Placa: <strong className="text-[#714B67]">{ord.motherboardCode || 'LA-D871P'}</strong></span>
                    <span>Cliente: {ord.customerName}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 2 Cols: Technician Workbench */}
        {selectedOrder ? (
          <div className="lg:col-span-2 bg-white border border-gray-200 rounded-md p-6 space-y-6 shadow-sm">
            {/* Bench Header & Quick Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-200 pb-4">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-mono font-semibold text-[#714B67] px-2 py-0.5 rounded bg-[#f3eef1] border border-[#714B67]/25">
                    {selectedOrder.orderNumber}
                  </span>
                  <h2 className="text-lg font-semibold text-gray-900">
                    {selectedOrder.assetBrand} {selectedOrder.assetModel}
                  </h2>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Cliente: <strong className="text-gray-800">{selectedOrder.customerName}</strong> ({selectedOrder.customerPhone}) • S/N: {selectedOrder.assetSerial || 'N/A'}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => onOpenBoardview(selectedOrder.motherboardCode || selectedOrder.motherboardModel || 'LA-D871P')}
                  className="flex items-center space-x-1.5 px-3 py-2 bg-[#f3eef1] hover:bg-[#f3eef1] text-[#714B67] border border-[#714B67]/25 rounded-md text-xs font-bold transition-all"
                >
                  <Binary className="w-4 h-4" />
                  <span>Ver Boardview CAD</span>
                </button>
                <button
                  onClick={() => onOpenAutoQuote(selectedOrder)}
                  className="flex items-center space-x-1.5 px-3.5 py-2 bg-[#5d3d55] hover:bg-[#714B67] text-gray-900 rounded-md text-xs font-bold transition-all shadow-md"
                >
                  <FileText className="w-4 h-4" />
                  <span>Generar Cotización</span>
                </button>
              </div>
            </div>

            {/* Diagnostic Voltage Rails Form */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center space-x-2">
                  <Zap className="w-4 h-4 text-amber-600" />
                  <span>Medición de Rieles de Poder (Always-On / Standby)</span>
                </h3>
                <span className="text-[11px] font-mono text-[#714B67]">Placa: {selectedOrder.motherboardModel || 'LA-D871P'}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-white p-3 rounded-md border border-gray-200 space-y-1">
                  <label className="text-[11px] font-mono font-bold text-gray-500">+19.5V DC-IN (Entrada)</label>
                  <input
                    type="text"
                    value={rail19v}
                    onChange={(e) => setRail19v(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-emerald-600 font-mono font-bold"
                  />
                </div>

                <div className="bg-white p-3 rounded-md border border-rose-200 space-y-1">
                  <label className="text-[11px] font-mono font-bold text-rose-600">+3.3VALWP (Step-Down 3.3V)</label>
                  <input
                    type="text"
                    value={rail3v}
                    onChange={(e) => setRail3v(e.target.value)}
                    className="w-full bg-white border border-rose-800/50 rounded-lg px-2.5 py-1.5 text-xs text-rose-600 font-mono font-bold"
                  />
                </div>

                <div className="bg-white p-3 rounded-md border border-gray-200 space-y-1">
                  <label className="text-[11px] font-mono font-bold text-gray-500">+5VALWP (Step-Down 5.0V)</label>
                  <input
                    type="text"
                    value={rail5v}
                    onChange={(e) => setRail5v(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-800 font-mono font-bold"
                  />
                </div>

                <div className="bg-white p-3 rounded-md border border-gray-200 space-y-1">
                  <label className="text-[11px] font-mono font-bold text-gray-500">+VCC_CORE (Alimentación CPU)</label>
                  <input
                    type="text"
                    value={railCpu}
                    onChange={(e) => setRailCpu(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-800 font-mono font-bold"
                  />
                </div>
              </div>
            </div>

            {/* Diagnostic Summary & Repair Action */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Resumen del Diagnóstico Técnico
                </label>
                <textarea
                  rows={3}
                  value={diagnosticSummary}
                  onChange={(e) => setDiagnosticSummary(e.target.value)}
                  placeholder="Explica la causa raíz encontrada en el laboratorio..."
                  className="w-full bg-white border border-gray-200 rounded-md p-3 text-xs text-gray-800 focus:outline-none focus:border-[#714B67]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Acción de Reparación Realizada
                </label>
                <textarea
                  rows={3}
                  value={repairAction}
                  onChange={(e) => setRepairAction(e.target.value)}
                  placeholder="Componentes sustituidos (ej. PC412), limpieza ultrasónica, thermal paste..."
                  className="w-full bg-white border border-gray-200 rounded-md p-3 text-xs text-gray-800 focus:outline-none focus:border-[#714B67]"
                />
              </div>
            </div>

            {/* Stage Selector & Save Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-gray-200">
              <div className="flex items-center space-x-2">
                <label className="text-xs font-bold text-gray-500">Estado de la Orden:</label>
                <select
                  value={currentState}
                  onChange={(e) => setCurrentState(e.target.value as WorkshopState)}
                  className="bg-white border border-gray-300 text-gray-900 text-xs font-semibold rounded-md px-3 py-2 focus:outline-none focus:border-[#714B67]"
                >
                  <option value="INTAKE_PENDING_TRIAGE">1. Recepción & Triage</option>
                  <option value="DIAGNOSING">2. En Diagnóstico de Rieles</option>
                  <option value="WAITING_QUOTE_APPROVAL">3. Esperando Aprobación Presupuesto</option>
                  <option value="IN_REPAIR">4. En Reparación de Microelectrónica</option>
                  <option value="QUALITY_TESTING">5. Control de Calidad & Estrés</option>
                  <option value="READY_FOR_PICKUP">6. Listo para Entrega</option>
                  <option value="DELIVERED">7. Entregado con Garantía</option>
                </select>
              </div>

              <button
                onClick={handleSaveDiagnostics}
                disabled={isSaving}
                className="flex items-center space-x-2 bg-[#714B67] text-white px-5 py-2.5 rounded-md font-bold text-xs transition-all shadow-md"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Guardando...' : 'Guardar en Bitácora'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-2 bg-white border border-gray-200 rounded-md p-12 text-center text-gray-500">
            Selecciona una orden de la lista para ver el banco de trabajo.
          </div>
        )}
      </div>
    </div>
  );
};
