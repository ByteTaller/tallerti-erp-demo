import React, { useState, useEffect } from 'react';
import { 
  Ticket as TicketIcon, Search, Plus, Filter, 
  Clock, Shield, Radio, Wrench, MessageSquare, 
  Send, ExternalLink, UserCheck, AlertTriangle, CheckCircle2
} from 'lucide-react';
import { Ticket, TicketStatus, ServiceMode } from '../types/index.js';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.js';

interface TicketsViewProps {
  onOpenNewTicket?: () => void;
  onOpenWorkshop?: (ticket: Ticket) => void;
}

export const TicketsView: React.FC<TicketsViewProps> = ({ onOpenNewTicket, onOpenWorkshop }) => {
  const toast = useToast();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [filterMode, setFilterMode] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [newMessage, setNewMessage] = useState<string>('');
  const [isInternalNote, setIsInternalNote] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    loadTickets();
  }, []);

  const loadTickets = async () => {
    try {
      const data = await api.getTickets();
      setTickets(data);
      if (data.length > 0 && !selectedTicket) {
        loadTicketDetails(data[0].id);
      }
    } catch (e) {
      console.error('Error loading tickets:', e);
    } finally {
      setLoading(false);
    }
  };

  const loadTicketDetails = async (id: string) => {
    try {
      const details = await api.getTicketById(id);
      setSelectedTicket(details);
    } catch (e) {
      console.error('Error loading ticket details:', e);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !newMessage.trim()) return;

    try {
      await api.sendTicketMessage(selectedTicket.id, newMessage, isInternalNote);
      setNewMessage('');
      loadTicketDetails(selectedTicket.id);
      toast.success('Mensaje agregado a la bitácora del ticket.', 'Mensaje Enviado');
    } catch (err: any) {
      toast.error(err.message || 'Error al enviar mensaje.', 'Error de Mensaje');
    }
  };

  const handleStatusChange = async (newStatus: TicketStatus) => {
    if (!selectedTicket) return;
    try {
      const updated = await api.updateTicketStatus(selectedTicket.id, newStatus, `Estado actualizado a ${newStatus}`);
      setSelectedTicket(updated);
      setTickets(prev => prev.map(t => t.id === updated.id ? updated : t));
      toast.success(`Ticket actualizado a estado ${newStatus}.`, 'Estado Actualizado');
    } catch (err: any) {
      toast.error(err.message || 'Error al cambiar estado.', 'Error');
    }
  };

  const filteredTickets = tickets.filter(t => {
    const matchesMode = filterMode === 'ALL' || t.serviceMode === filterMode;
    const matchesSearch = searchQuery === '' || 
      t.ticketNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.customerName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesMode && matchesSearch;
  });

  const modeBadges: Record<ServiceMode, { label: string; color: string; icon: any }> = {
    REMOTE: { label: 'Soporte Remoto', color: 'bg-blue-500/20 text-blue-300 border-blue-500/30', icon: Radio },
    ON_SITE: { label: 'Visita Campo (FSM)', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30', icon: Shield },
    WORKSHOP: { label: 'Taller Laboratorio', color: 'bg-amber-500/20 text-amber-300 border-amber-500/30', icon: Wrench },
  };

  const priorityColors: Record<string, string> = {
    CRITICAL: 'text-rose-400 bg-rose-500/20 border-rose-500/30 font-black',
    HIGH: 'text-amber-400 bg-amber-500/20 border-amber-500/30 font-bold',
    MEDIUM: 'text-cyan-400 bg-cyan-500/20 border-cyan-500/30 font-medium',
    LOW: 'text-slate-400 bg-slate-800 border-slate-700'
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 p-5 rounded-2xl">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <TicketIcon className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Mesa de Ayuda & Service Desk Omnicanal</h1>
            <p className="text-xs text-slate-400">
              Gestión centralizada de incidencias remotas (RustDesk), visitas en campo (FSM) e ingresos a taller.
            </p>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center space-x-1.5 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
          {[
            { id: 'ALL', label: 'Todos' },
            { id: 'REMOTE', label: 'Remoto' },
            { id: 'WORKSHOP', label: 'Taller' },
            { id: 'ON_SITE', label: 'Campo' }
          ].map(f => (
            <button
              key={f.id}
              onClick={() => setFilterMode(f.id)}
              className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${
                filterMode === f.id ? 'bg-cyan-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Ticket List + Ticket Details with Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 1 Col: Tickets List */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-3 flex flex-col max-h-[700px]">
          {/* Search bar */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por ticket, cliente o falla..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="space-y-2 overflow-y-auto flex-1 pr-1">
            {filteredTickets.map((t) => {
              const isSelected = selectedTicket?.id === t.id;
              const mode = modeBadges[t.serviceMode] || modeBadges.REMOTE;
              const ModeIcon = mode.icon;

              return (
                <div
                  key={t.id}
                  onClick={() => loadTicketDetails(t.id)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-slate-800 border-cyan-500 shadow-md shadow-cyan-500/10'
                      : 'bg-slate-950/60 border-slate-800/80 hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-mono font-bold text-cyan-400">{t.ticketNumber}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full border ${priorityColors[t.priority]}`}>
                      {t.priority}
                    </span>
                  </div>

                  <h4 className="text-sm font-semibold text-white line-clamp-1">{t.title}</h4>
                  <p className="text-xs text-slate-400 mt-0.5">{t.customerName}</p>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 mt-2 text-[11px]">
                    <span className={`flex items-center space-x-1 px-1.5 py-0.5 rounded border text-[10px] font-semibold ${mode.color}`}>
                      <ModeIcon className="w-3 h-3" />
                      <span>{mode.label}</span>
                    </span>
                    <span className="text-slate-400 font-mono">{t.status}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 2 Cols: Ticket Workspace & Conversation */}
        {selectedTicket ? (
          <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-6 flex flex-col justify-between shadow-xl">
            <div className="space-y-5">
              {/* Ticket Top Meta */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-mono font-black text-cyan-400 px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/20">
                      {selectedTicket.ticketNumber}
                    </span>
                    <h2 className="text-lg font-bold text-white">{selectedTicket.title}</h2>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Cliente: <strong className="text-slate-200">{selectedTicket.customerName}</strong> ({selectedTicket.customerPhone}) • Equipo: {selectedTicket.assetBrand} {selectedTicket.assetModel || 'Hardware General'}
                  </p>
                </div>

                {/* Status Dropdown */}
                <select
                  value={selectedTicket.status}
                  onChange={(e) => handleStatusChange(e.target.value as TicketStatus)}
                  className="bg-slate-950 border border-slate-700 text-white text-xs font-bold rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500"
                >
                  <option value="OPEN">Abierto (Open)</option>
                  <option value="IN_PROGRESS">En Progreso</option>
                  <option value="WAITING_CLIENT">Esperando Cliente</option>
                  <option value="IN_WORKSHOP">En Taller Laboratorio</option>
                  <option value="SCHEDULED">Cita Programada</option>
                  <option value="RESOLVED">Resuelto</option>
                  <option value="CLOSED">Cerrado</option>
                </select>
              </div>

              {/* Remote Session / RustDesk Card if REMOTE mode */}
              {selectedTicket.serviceMode === 'REMOTE' && selectedTicket.remoteSessionCode && (
                <div className="p-4 bg-blue-950/40 border border-blue-800/40 rounded-xl flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2 text-xs font-bold text-blue-400">
                      <Radio className="w-4 h-4 animate-pulse" />
                      <span>Sesión de Soporte Remoto RustDesk</span>
                    </div>
                    <p className="text-xs text-slate-300">
                      Código de Conexión Rápida: <strong className="font-mono text-white text-sm bg-slate-950 px-2 py-0.5 rounded border border-blue-900">{selectedTicket.remoteSessionCode}</strong>
                    </p>
                  </div>

                  <a
                    href={selectedTicket.remoteSessionUrl || '#'}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                  >
                    <span>Lanzar RustDesk</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              {/* AI Triage Card */}
              {selectedTicket.aiClassification && (
                <div className="p-3.5 bg-purple-950/30 border border-purple-800/30 rounded-xl space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-purple-300 font-bold">
                    <span>Clasificación Inteligente IA (Triage):</span>
                    <span className="font-mono">{selectedTicket.aiClassification.category || 'GENERAL_TI'}</span>
                  </div>
                  <p className="text-slate-300">
                    {selectedTicket.aiClassification.likelyRootCause || 'Diagnóstico preliminar procesado por modelo RAG.'}
                  </p>
                </div>
              )}

              {/* Conversation Log */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Bitácora de Comunicación & Mensajes
                </h4>
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3 max-h-64 overflow-y-auto">
                  {selectedTicket.messages?.map((msg) => (
                    <div
                      key={msg.id}
                      className={`p-3 rounded-xl text-xs space-y-1 ${
                        msg.isInternal
                          ? 'bg-amber-500/10 border border-amber-500/20 text-amber-200'
                          : msg.senderType === 'CUSTOMER'
                          ? 'bg-slate-900 border border-slate-800 text-slate-200'
                          : 'bg-cyan-950/40 border border-cyan-800/30 text-cyan-200'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] opacity-70">
                        <strong>{msg.isInternal ? '🔒 NOTA INTERNA DE TÉCNICO' : msg.senderType}</strong>
                        <span>{new Date(msg.createdAt).toLocaleTimeString()}</span>
                      </div>
                      <p className="whitespace-pre-line leading-relaxed">{msg.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Message Input Box */}
            <form onSubmit={handleSendMessage} className="space-y-2 pt-3 border-t border-slate-800">
              <div className="flex items-center space-x-2">
                <label className="flex items-center space-x-1.5 text-xs text-amber-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isInternalNote}
                    onChange={(e) => setIsInternalNote(e.target.checked)}
                    className="rounded text-amber-500"
                  />
                  <span>Nota Interna (No visible para el cliente)</span>
                </label>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  placeholder="Escribe una respuesta al cliente o nota técnica..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="submit"
                  className="flex items-center space-x-1.5 px-4 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold text-xs transition-all shadow-md shadow-cyan-600/20"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Enviar</span>
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-2xl p-12 text-center text-slate-500">
            Selecciona un ticket para ver los detalles y el historial de mensajes.
          </div>
        )}
      </div>
    </div>
  );
};
