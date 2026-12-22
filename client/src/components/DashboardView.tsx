import React, { useEffect, useState } from 'react';
import { 
  Ticket, Wrench, Repeat, TrendingUp, AlertTriangle, 
  Clock, CheckCircle, ArrowUpRight, Shield, Cpu,
  MessageSquare, User, Sparkles, Binary
} from 'lucide-react';
import { api } from '../services/api.js';

interface DashboardProps {
  onNavigate: (view: string) => void;
  onOpenCheckIn: () => void;
  onOpenAI: () => void;
}

export const DashboardView: React.FC<DashboardProps> = ({ onNavigate, onOpenCheckIn, onOpenAI }) => {
  const [tickets, setTickets] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [subs, setSubs] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [tData, oData, sData, iData] = await Promise.all([
        api.getTickets(),
        api.getWorkshopOrders(),
        api.getSubscriptions(),
        api.getInventoryItems()
      ]);
      setTickets(tData);
      setOrders(oData);
      setSubs(sData);
      setInventory(iData);
    } catch (e) {
      console.error('Error loading dashboard data:', e);
    } finally {
      setLoading(false);
    }
  };

  const activeTickets = tickets.filter(t => t.status !== 'RESOLVED' && t.status !== 'CLOSED');
  const workshopActive = orders.filter(o => o.currentState !== 'DELIVERED');
  const mrrTotal = subs.reduce((sum, s) => sum + (s.status === 'ACTIVE' ? s.monthlyFee : 0), 0);
  const lowStockItems = inventory.filter(i => (i.totalStock || 0) <= i.minStockAlert);

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-md border border-gray-200 shadow-sm relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-[#f3eef1] rounded-full blur-3xl pointer-events-none"></div>
        <div className="space-y-1 z-10">
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-semibold text-gray-900 tracking-tight">Centro de Control Operativo</h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#f3eef1] text-[#714B67] font-mono font-bold border border-[#714B67]/25">
              Live Realtime
            </span>
          </div>
          <p className="text-sm text-gray-500">
            Monitoreo unificado de Service Desk L1-L3, taller de microelectrónica, FSM y facturación de suscripciones.
          </p>
        </div>

        <div className="flex items-center space-x-3 z-10">
          <button
            onClick={onOpenCheckIn}
            className="flex items-center space-x-2 bg-[#714B67] text-white px-4 py-2.5 rounded-md font-semibold text-sm transition-all shadow-sm"
          >
            <Wrench className="w-4 h-4" />
            <span>Nuevo Check-in</span>
          </button>
          <button
            onClick={onOpenAI}
            className="flex items-center space-x-2 bg-[#f3eef1] hover:bg-[#f3eef1] text-[#714B67] border border-[#714B67]/25 px-4 py-2.5 rounded-md font-semibold text-sm transition-all"
          >
            <Sparkles className="w-4 h-4 text-[#714B67]" />
            <span>Asistente del taller</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Card 1: Tickets Activos */}
        <div 
          onClick={() => onNavigate('tickets')}
          className="bg-white border border-gray-200 hover:border-[#714B67]/25 p-5 rounded-md cursor-pointer transition-all shadow-sm group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Tickets Activos</span>
            <div className="w-10 h-10 rounded-md bg-[#f3eef1] border border-[#714B67]/25 flex items-center justify-center text-[#714B67] group-hover:bg-[#714B67] group-hover:text-white transition-all">
              <Ticket className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline space-x-2">
            <span className="text-3xl font-semibold text-gray-900 font-mono">{activeTickets.length}</span>
            <span className="text-xs text-emerald-600 font-semibold flex items-center">
              <CheckCircle className="w-3.5 h-3.5 mr-1" /> 100% SLA OK
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-500">
            {tickets.filter(t => t.serviceMode === 'REMOTE').length} Remotos • {tickets.filter(t => t.serviceMode === 'WORKSHOP').length} En Taller
          </p>
        </div>

        {/* Card 2: Equipos en Taller */}
        <div 
          onClick={() => onNavigate('workshop')}
          className="bg-white border border-gray-200 hover:border-amber-500/50 p-5 rounded-md cursor-pointer transition-all shadow-sm group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">En Laboratorio</span>
            <div className="w-10 h-10 rounded-md bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 group-hover:bg-amber-500 group-hover:text-white transition-all">
              <Wrench className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline space-x-2">
            <span className="text-3xl font-semibold text-gray-900 font-mono">{workshopActive.length}</span>
            <span className="text-xs text-amber-600 font-semibold">Microelectrónica</span>
          </div>
          <p className="mt-1 text-xs text-gray-500">
            1 en diagnóstico • 0 en espera de piezas
          </p>
        </div>

        {/* Card 3: MRR Suscripciones */}
        <div 
          onClick={() => onNavigate('subscriptions')}
          className="bg-white border border-gray-200 hover:border-emerald-500/50 p-5 rounded-md cursor-pointer transition-all shadow-sm group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">MRR Suscripciones</span>
            <div className="w-10 h-10 rounded-md bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 group-hover:bg-emerald-500 group-hover:text-white transition-all">
              <Repeat className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline space-x-2">
            <span className="text-3xl font-semibold text-emerald-600 font-mono">${mrrTotal.toFixed(0)}</span>
            <span className="text-xs text-gray-500 font-medium">USD / mes</span>
          </div>
          <p className="mt-1 text-xs text-gray-500">
            {subs.filter(s => s.status === 'ACTIVE').length} clientes corporativos activos
          </p>
        </div>

        {/* Card 4: Alertas de Stock */}
        <div 
          onClick={() => onNavigate('inventory')}
          className="bg-white border border-gray-200 hover:border-rose-500/50 p-5 rounded-md cursor-pointer transition-all shadow-sm group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Repuestos Críticos</span>
            <div className="w-10 h-10 rounded-md bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-600 group-hover:bg-rose-500 group-hover:text-white transition-all">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline space-x-2">
            <span className="text-3xl font-semibold text-gray-900 font-mono">{lowStockItems.length}</span>
            <span className="text-xs text-emerald-600 font-semibold">Stock Normal</span>
          </div>
          <p className="mt-1 text-xs text-gray-500">
            {inventory.length} SKUs en inventario multi-almacén
          </p>
        </div>
      </div>

      {/* Main Content Grid: Recent Work Orders & Fast Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Active Workshop Pipeline */}
        <div className="lg:col-span-2 bg-white border border-gray-200 p-6 rounded-md space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Cpu className="w-5 h-5 text-[#714B67]" />
              <h2 className="font-bold text-lg text-gray-900">Cola de Reparación en Laboratorio</h2>
            </div>
            <button
              onClick={() => onNavigate('workshop')}
              className="text-xs font-semibold text-[#714B67] hover:text-[#714B67] flex items-center space-x-1"
            >
              <span>Ver Banco de Pruebas</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3">
            {orders.map((ord) => (
              <div
                key={ord.id}
                onClick={() => onNavigate('workshop')}
                className="p-4 bg-white/60 hover:bg-gray-100/60 border border-gray-200 rounded-md cursor-pointer transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-mono font-bold text-[#714B67] px-2 py-0.5 rounded bg-[#f3eef1] border border-[#714B67]/25">
                      {ord.orderNumber}
                    </span>
                    <span className="text-sm font-semibold text-gray-900">
                      {ord.assetBrand} {ord.assetModel}
                    </span>
                    {ord.motherboardCode && (
                      <span className="text-[11px] font-mono text-[#714B67] bg-[#f3eef1] px-1.5 py-0.5 rounded border border-[#714B67]/25">
                        {ord.motherboardCode}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 line-clamp-1">{ord.initialSymptoms}</p>
                  <div className="flex items-center space-x-3 text-[11px] text-gray-500 pt-1">
                    <span>Cliente: <strong className="text-gray-700">{ord.customerName}</strong></span>
                    <span>Técnico: <strong className="text-gray-700">{ord.technicianName || 'Asignado a Carlos Mendoza'}</strong></span>
                  </div>
                </div>

                <div className="flex flex-col items-end shrink-0 space-y-1">
                  <span className="text-xs px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-600 border border-amber-500/30 font-semibold">
                    {ord.currentState}
                  </span>
                  <span className="text-[11px] text-gray-500 font-mono">
                    Token: {ord.trackingToken.substring(0, 10)}...
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right 1 Col: Quick Tools & RAG Knowledge Hub */}
        <div className="space-y-5">
          {/* Boardview Quick Launcher */}
          <div className="bg-white border border-gray-200 p-5 rounded-md space-y-3 shadow-sm">
            <div className="flex items-center space-x-2">
              <Binary className="w-5 h-5 text-[#714B67]" />
              <h3 className="font-bold text-sm text-gray-900">Visor Interactivo de Boardview</h3>
            </div>
            <p className="text-xs text-gray-500 leading-relaxed">
              Explora visualmente los pines, rieles de voltaje y componentes de placas comunes como <strong>LA-D871P</strong>, <strong>NM-A311</strong> y <strong>820-00165</strong>.
            </p>
            <button
              onClick={() => onNavigate('schematics')}
              className="w-full py-2 bg-white border border-gray-300 hover:bg-gray-50 text-gray-800 rounded-md font-semibold text-xs transition-all shadow-md flex items-center justify-center space-x-1.5"
            >
              <span>Abrir Visor CAD / Boardview</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          {/* WhatsApp Bot Status & Demo */}
          <div className="bg-white border border-gray-200 p-5 rounded-md space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <MessageSquare className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-sm text-gray-900">WhatsApp Business Bot</h3>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-600 font-bold">
                Evolution API
              </span>
            </div>
            <p className="text-xs text-gray-500 leading-relaxed">
              Atención 24/7 con menú interactivo para tracking de equipos, cotizaciones y auto-triage asistido por IA.
            </p>
            <button
              onClick={() => onNavigate('whatsapp')}
              className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-md font-semibold text-xs transition-all shadow-md flex items-center justify-center space-x-1.5"
            >
              <span>Abrir Simulador de WhatsApp</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
