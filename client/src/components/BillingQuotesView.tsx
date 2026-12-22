import React, { useState, useEffect } from 'react';
import { 
  ReceiptText, FileText, CheckCircle2, DollarSign, 
  Send, Plus, ExternalLink, RefreshCw, Printer, Check,
  Trash2, X, AlertCircle, Copy, MessageSquare, ShieldCheck,
  Calendar, UserCheck, ChevronRight
} from 'lucide-react';
import { Quote, Customer } from '../types/index.js';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.js';
import { useSettings } from '../context/SettingsContext.js';

interface NewQuoteLine {
  itemType: 'LABOR' | 'PART' | 'SERVICE';
  description: string;
  quantity: number;
  unitPrice: number;
}

export const BillingQuotesView: React.FC = () => {
  const toast = useToast();
  const { settings, formatCurrency } = useSettings();

  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [activeTab, setActiveTab] = useState<'QUOTES' | 'INVOICES'>('QUOTES');
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [filterSearch, setFilterSearch] = useState<string>('');

  // Modal Crear Cotización
  const [isNewQuoteOpen, setIsNewQuoteOpen] = useState<boolean>(false);
  const [newCustomerId, setNewCustomerId] = useState<string>('');
  const [newLines, setNewLines] = useState<NewQuoteLine[]>([
    { itemType: 'LABOR', description: 'Diagnóstico y reparación de placa base microelectrónica', quantity: 1, unitPrice: 45.00 },
    { itemType: 'PART', description: 'Reemplazo de componente SMD / Integrado regulador', quantity: 1, unitPrice: 15.00 },
  ]);
  const [newNotes, setNewNotes] = useState<string>('Reparación con garantía técnica de 90 días certificada por el laboratorio ByteTaller.');
  const [validityDays, setValidityDays] = useState<number>(settings.quoteValidityDays || 15);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    loadBillingData();
    loadCustomers();
  }, []);

  const loadBillingData = async () => {
    setLoading(true);
    try {
      const [qData, iData] = await Promise.all([
        api.getQuotes().catch(err => {
          console.warn('Error cargando cotizaciones:', err);
          return [];
        }),
        api.getInvoices().catch(err => {
          console.warn('Error cargando facturas:', err);
          return [];
        })
      ]);
      const validQuotes = Array.isArray(qData) ? qData : [];
      const validInvoices = Array.isArray(iData) ? iData : [];
      setQuotes(validQuotes);
      setInvoices(validInvoices);
      if (validQuotes.length > 0 && !selectedQuote) {
        setSelectedQuote(validQuotes[0]);
      }
    } catch (e: any) {
      console.error('Error loading billing data:', e);
      toast.error('No se pudieron sincronizar los datos de facturación.', 'Error de Carga');
    } finally {
      setLoading(false);
    }
  };

  const loadCustomers = async () => {
    try {
      const cData = await api.getCustomers();
      if (Array.isArray(cData)) {
        setCustomers(cData);
        if (cData.length > 0 && !newCustomerId) {
          setNewCustomerId(cData[0].id);
        }
      }
    } catch (err) {
      console.warn('Could not load customers for quote creator:', err);
    }
  };

  const handleApproveQuote = async (token: string) => {
    try {
      await api.approveQuoteByToken(token);
      toast.success('Presupuesto aprobado con éxito. Se ha generado la factura electrónica y avanzado la orden en taller.', 'Cotización Aprobada');
      await loadBillingData();
      if (selectedQuote) {
        setSelectedQuote(prev => prev ? { ...prev, status: 'APPROVED' } : null);
      }
    } catch (err: any) {
      toast.error(err.message || 'Error al aprobar presupuesto.', 'Error');
    }
  };

  const handleCopyApprovalLink = (token: string) => {
    const url = `${window.location.origin}/quote/${token}`;
    navigator.clipboard.writeText(url);
    toast.info('Enlace de aprobación copiado al portapapeles.', 'Enlace Copiado');
  };

  const handleSendWhatsApp = (q: Quote) => {
    const totalFormatted = formatCurrency(q.totalAmount ?? (q as any).total_amount ?? 0);
    const msg = `Hola ${q.customerName}, le compartimos la cotización ${q.quoteNumber} de ${settings.companyName} por un total de ${totalFormatted}. Puede revisarla y aprobarla en 1-clic aquí: ${window.location.origin}/quote/${q.approvalToken}`;
    navigator.clipboard.writeText(msg);
    toast.success('Mensaje formateado para WhatsApp copiado al portapapeles.', 'Listo para Enviar');
  };

  const handleAddLine = () => {
    setNewLines(prev => [...prev, { itemType: 'PART', description: '', quantity: 1, unitPrice: 0 }]);
  };

  const handleRemoveLine = (idx: number) => {
    setNewLines(prev => prev.filter((_, i) => i !== idx));
  };

  const handleUpdateLine = (idx: number, field: keyof NewQuoteLine, val: any) => {
    setNewLines(prev => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [field]: val };
      return copy;
    });
  };

  const modalSubtotal = newLines.reduce((sum, line) => sum + (line.quantity * (line.unitPrice || 0)), 0);
  const taxRatePercent = (settings.defaultTaxRate || 19) / 100;
  const modalTaxAmount = modalSubtotal * taxRatePercent;
  const modalTotal = modalSubtotal + modalTaxAmount;

  const handleCreateQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomerId) {
      toast.warning('Debes seleccionar un cliente.', 'Dato Requerido');
      return;
    }
    if (newLines.length === 0 || newLines.some(l => !l.description.trim())) {
      toast.warning('Ingresa la descripción para todos los ítems.', 'Ítems Incompletos');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await api.createQuote({
        customerId: newCustomerId,
        items: newLines.map(l => ({
          itemType: l.itemType,
          description: l.description,
          quantity: Number(l.quantity),
          unitPrice: Number(l.unitPrice)
        })),
        taxRate: taxRatePercent,
        validUntilDays: Number(validityDays),
        notes: newNotes
      });

      toast.success(`Cotización ${created.quoteNumber || 'creada'} generada exitosamente.`, 'Presupuesto Creado');
      setIsNewQuoteOpen(false);
      await loadBillingData();
      setSelectedQuote(created);
    } catch (err: any) {
      toast.error(err.message || 'Error al generar la cotización.', 'Error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredQuotes = quotes.filter(q => 
    (q.quoteNumber || '').toLowerCase().includes(filterSearch.toLowerCase()) ||
    (q.customerName || '').toLowerCase().includes(filterSearch.toLowerCase())
  );

  const statusColors: Record<string, string> = {
    SENT: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
    APPROVED: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    DRAFT: 'bg-slate-800 text-slate-300 border-slate-700',
    REJECTED: 'bg-rose-500/20 text-rose-300 border-rose-500/30'
  };

  const statusLabels: Record<string, string> = {
    SENT: 'Enviada / Pendiente',
    APPROVED: 'Aprobada',
    DRAFT: 'Borrador',
    REJECTED: 'Rechazada'
  };

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6 font-windows select-text">
      {/* Header & Main Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/95 border border-[var(--border-win)] p-5 rounded-2xl shadow-xl backdrop-blur-md">
        <div className="flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-xl bg-brand-gradient flex items-center justify-center text-white shadow-md glow-brand shrink-0">
            <ReceiptText className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold text-white font-brand tracking-wide">
                Cotizaciones, Presupuestos & Facturación
              </h1>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-mono font-bold">
                Módulo Activo
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Generador de presupuestos dinámicos, cálculo de impuestos, aprobación en 1-clic y emisión de facturas electrónicas.
            </p>
          </div>
        </div>

        {/* Right Action Buttons & Tab Switcher */}
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setIsNewQuoteOpen(true)}
            className="h-[34px] px-4 rounded-lg bg-brand-gradient hover:opacity-95 text-white text-xs font-semibold shadow-md glow-brand flex items-center space-x-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Nueva Cotización</span>
          </button>

          <button
            onClick={loadBillingData}
            className="h-[34px] w-[34px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/60 flex items-center justify-center transition-colors"
            title="Recargar datos de facturación"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-cyan-400' : ''}`} />
          </button>

          {/* Tab switch */}
          <div className="flex items-center p-1 rounded-lg bg-slate-950 border border-slate-800 text-xs">
            <button
              onClick={() => setActiveTab('QUOTES')}
              className={`px-3 py-1.5 rounded-md font-semibold transition-all ${
                activeTab === 'QUOTES' ? 'bg-brand-gradient text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Presupuestos ({quotes.length})
            </button>
            <button
              onClick={() => setActiveTab('INVOICES')}
              className={`px-3 py-1.5 rounded-md font-semibold transition-all ${
                activeTab === 'INVOICES' ? 'bg-brand-gradient text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Facturas ({invoices.length})
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {activeTab === 'QUOTES' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Quotes List Panel */}
          <div className="bg-slate-900/90 border border-[var(--border-win)] rounded-2xl p-4 space-y-3 flex flex-col max-h-[750px] shadow-lg">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Catálogo de Presupuestos
              </span>
              <span className="text-[11px] text-slate-500 font-mono">
                {filteredQuotes.length} registros
              </span>
            </div>

            {/* Filter Input */}
            <input
              type="text"
              value={filterSearch}
              onChange={(e) => setFilterSearch(e.target.value)}
              placeholder="Buscar por cliente o código QTE-..."
              className="w-full bg-slate-950/80 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />

            {/* Quotes Items Scroll List */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {filteredQuotes.length === 0 ? (
                <div className="p-8 text-center space-y-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-800/80 mx-auto flex items-center justify-center text-slate-500">
                    <ReceiptText className="w-6 h-6" />
                  </div>
                  <p className="text-xs text-slate-400">
                    {quotes.length === 0 
                      ? 'No hay cotizaciones registradas actualmente.' 
                      : 'No se encontraron cotizaciones con ese criterio.'}
                  </p>
                  <button
                    onClick={() => setIsNewQuoteOpen(true)}
                    className="px-3 py-1.5 rounded-lg bg-brand-gradient text-white text-xs font-semibold shadow-md inline-flex items-center space-x-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Crear Primera Cotización</span>
                  </button>
                </div>
              ) : (
                filteredQuotes.map((q) => {
                  const isSelected = selectedQuote?.id === q.id;
                  const total = Number(q.totalAmount ?? (q as any).total_amount ?? 0);
                  return (
                    <div
                      key={q.id}
                      onClick={() => setSelectedQuote(q)}
                      className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-slate-800/95 border-cyan-500 shadow-md ring-1 ring-cyan-500/30'
                          : 'bg-slate-950/60 border-slate-800 hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-mono font-bold text-cyan-400">
                          {q.quoteNumber || (q as any).quote_number}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusColors[q.status] || 'bg-slate-800'}`}>
                          {statusLabels[q.status] || q.status}
                        </span>
                      </div>
                      <h4 className="text-xs font-semibold text-white truncate">
                        {q.customerName || (q as any).customer_name || 'Cliente'}
                      </h4>
                      <div className="flex items-center justify-between text-[11px] pt-2 border-t border-slate-800/70 mt-2">
                        <span className="text-slate-400 font-mono">
                          Vence: {q.validUntil || (q as any).valid_until || '15 días'}
                        </span>
                        <span className="text-emerald-400 font-black font-mono text-xs">
                          {formatCurrency(total)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Quote Document Interactive Preview */}
          <div className="lg:col-span-2">
            {selectedQuote ? (
              <div className="bg-slate-900/95 border border-[var(--border-win)] rounded-2xl p-6 space-y-6 shadow-xl flex flex-col justify-between backdrop-blur-md">
                <div className="space-y-6">
                  {/* Document Header with Company Branding */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-800 pb-5">
                    <div className="flex items-start space-x-3.5">
                      {settings.logoUrl ? (
                        <img 
                          src={settings.logoUrl} 
                          alt={settings.companyName} 
                          className="w-12 h-12 object-contain rounded-xl border border-slate-700 p-1 bg-slate-950 shrink-0" 
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-brand-gradient flex items-center justify-center text-white text-lg font-black shrink-0 shadow-lg glow-brand">
                          BT
                        </div>
                      )}
                      <div>
                        <h2 className="text-lg font-bold text-white font-brand tracking-wide">
                          {settings.companyName}
                        </h2>
                        <p className="text-[11px] text-slate-400">
                          NIT: {settings.taxId || '901.458.129-4'} &bull; Tel: {settings.phone || '+57 300 123 4567'}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {settings.address || 'Calle 100 #15-30, Oficina 602'} &bull; {settings.city || 'Bogotá'}
                        </p>
                      </div>
                    </div>

                    <div className="sm:text-right">
                      <div className="text-xs font-mono font-bold text-cyan-400">
                        {selectedQuote.quoteNumber || (selectedQuote as any).quote_number}
                      </div>
                      <h3 className="text-base font-black text-white">
                        Presupuesto de Servicio Técnico
                      </h3>
                      <div className="mt-1">
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${statusColors[selectedQuote.status] || 'bg-slate-800'}`}>
                          {statusLabels[selectedQuote.status] || selectedQuote.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Customer Information & Quick Action Toolbar */}
                  <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">
                        Cliente Titular
                      </span>
                      <div className="font-semibold text-sm text-white">
                        {selectedQuote.customerName || (selectedQuote as any).customer_name}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-2">
                        <span>Tel: {(selectedQuote as any).customerPhone || settings.phone}</span>
                        <span>&bull;</span>
                        <span className="font-mono text-emerald-400">Válido hasta: {selectedQuote.validUntil || (selectedQuote as any).valid_until}</span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center flex-wrap gap-2">
                      {selectedQuote.status === 'SENT' && (
                        <button
                          onClick={() => handleApproveQuote(selectedQuote.approvalToken || (selectedQuote as any).approval_token)}
                          className="flex items-center space-x-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all shadow-md shadow-emerald-600/20"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Aprobar (1-Clic)</span>
                        </button>
                      )}

                      <button
                        onClick={() => handleSendWhatsApp(selectedQuote)}
                        className="flex items-center space-x-1 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                        title="Copiar mensaje con enlace para WhatsApp"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                        <span>WhatsApp</span>
                      </button>

                      <button
                        onClick={() => handleCopyApprovalLink(selectedQuote.approvalToken || (selectedQuote as any).approval_token)}
                        className="flex items-center space-x-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                        title="Copiar enlace de aprobación pública"
                      >
                        <Copy className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Enlace</span>
                      </button>

                      <button
                        onClick={() => window.print()}
                        className="flex items-center space-x-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                        title="Imprimir o guardar como PDF"
                      >
                        <Printer className="w-3.5 h-3.5 text-slate-300" />
                        <span>Imprimir</span>
                      </button>
                    </div>
                  </div>

                  {/* Items Breakdown Table */}
                  <div className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-900/90 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-800">
                        <tr>
                          <th className="p-3">Descripción de Servicios & Repuestos</th>
                          <th className="p-3 text-center">Tipo</th>
                          <th className="p-3 text-center">Cant.</th>
                          <th className="p-3 text-right">Precio Unit.</th>
                          <th className="p-3 text-right">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-mono">
                        {(selectedQuote.items && selectedQuote.items.length > 0) ? (
                          selectedQuote.items.map((it: any, idx: number) => {
                            const unitPrice = Number(it.unitPrice ?? it.unit_price ?? 0);
                            const qty = Number(it.quantity ?? 1);
                            const lineTotal = Number(it.totalPrice ?? it.total_price ?? (qty * unitPrice));
                            return (
                              <tr key={idx} className="hover:bg-slate-900/40">
                                <td className="p-3 text-white font-sans font-medium">{it.description}</td>
                                <td className="p-3 text-center">
                                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                                    {it.itemType || it.item_type || 'PART'}
                                  </span>
                                </td>
                                <td className="p-3 text-center text-slate-300">{qty}</td>
                                <td className="p-3 text-right text-slate-300">{formatCurrency(unitPrice)}</td>
                                <td className="p-3 text-right text-cyan-300 font-bold">{formatCurrency(lineTotal)}</td>
                              </tr>
                            );
                          })
                        ) : (
                          <tr>
                            <td colSpan={5} className="p-4 text-center text-slate-500 italic">
                              No hay ítems detallados en este registro.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Summary & Notes */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Notes & Terms */}
                    <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-xs text-slate-400 space-y-1">
                      <div className="font-semibold text-slate-300 flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Términos y Condiciones Técnicas:</span>
                      </div>
                      <p className="text-[11px] leading-relaxed">
                        {selectedQuote.notes || settings.termsFooter || 'Garantía técnica de 90 días en mano de obra y componentes soldados en laboratorio.'}
                      </p>
                    </div>

                    {/* Financial Totals */}
                    <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2 text-xs font-mono">
                      <div className="flex justify-between text-slate-400">
                        <span>Subtotal Neto:</span>
                        <span>{formatCurrency(Number(selectedQuote.subtotal ?? (selectedQuote as any).subtotal ?? 0))}</span>
                      </div>
                      <div className="flex justify-between text-slate-400">
                        <span>IVA ({settings.defaultTaxRate || 19}%):</span>
                        <span>{formatCurrency(Number(selectedQuote.taxAmount ?? (selectedQuote as any).tax_amount ?? 0))}</span>
                      </div>
                      <div className="flex justify-between text-base font-black text-emerald-400 border-t border-slate-800 pt-2 font-windows">
                        <span>Total Presupuesto:</span>
                        <span>{formatCurrency(Number(selectedQuote.totalAmount ?? (selectedQuote as any).total_amount ?? 0))}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Token Info */}
                <div className="mt-4 p-2.5 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-[11px] text-slate-500 font-mono">
                  <span className="truncate">
                    Token Seguro: {selectedQuote.approvalToken || (selectedQuote as any).approval_token || 'TOKEN-APPRV'}
                  </span>
                  <span>Respaldado por el laboratorio ByteTaller</span>
                </div>
              </div>
            ) : (
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center text-slate-500">
                Selecciona una cotización de la lista para previsualizar el documento técnico.
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Invoices Tab View */
        <div className="bg-slate-900/95 border border-[var(--border-win)] rounded-2xl p-6 shadow-xl backdrop-blur-md space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white font-brand">
              Libro de Facturación Electrónica
            </h2>
            <span className="text-xs text-slate-400 font-mono">
              {invoices.length} facturas emitidas
            </span>
          </div>

          {invoices.length === 0 ? (
            <div className="p-12 text-center space-y-3 bg-slate-950/60 rounded-xl border border-slate-800">
              <div className="w-12 h-12 rounded-xl bg-slate-800/80 mx-auto flex items-center justify-center text-slate-500">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-semibold text-slate-200">No hay facturas registradas</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Las facturas se generan de forma automática en 1-clic al aprobar una cotización o dar salida a una orden de reparación en taller.
              </p>
              <button
                onClick={() => setActiveTab('QUOTES')}
                className="px-4 py-2 rounded-lg bg-brand-gradient text-white text-xs font-semibold shadow-md inline-flex items-center space-x-1.5"
              >
                <span>Ver Presupuestos para Aprobar</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-950 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="p-3">Factura #</th>
                    <th className="p-3">Cliente</th>
                    <th className="p-3">Presupuesto Origen</th>
                    <th className="p-3">Vence</th>
                    <th className="p-3 text-center">Estado</th>
                    <th className="p-3 text-right">Total Facturado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {invoices.map((inv) => {
                    const total = Number(inv.totalAmount ?? inv.total_amount ?? 0);
                    return (
                      <tr key={inv.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="p-3 font-bold text-cyan-400">{inv.invoiceNumber || inv.invoice_number}</td>
                        <td className="p-3 text-white font-sans font-medium">{inv.customerName || inv.customer_name}</td>
                        <td className="p-3 text-slate-400">{inv.quoteNumber || inv.quote_number || 'N/A'}</td>
                        <td className="p-3 text-slate-400">{inv.dueDate || inv.due_date || 'Inmediato'}</td>
                        <td className="p-3 text-center">
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                            {inv.status || 'PAID'}
                          </span>
                        </td>
                        <td className="p-3 text-right font-black text-emerald-400 text-sm">
                          {formatCurrency(total)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal: Crear Nueva Cotización */}
      {isNewQuoteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fade-in font-windows text-xs">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden animate-scale-up flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="h-12 bg-slate-950 px-5 flex items-center justify-between border-b border-slate-800 select-none">
              <div className="flex items-center space-x-2 text-white font-bold text-sm font-brand">
                <ReceiptText className="w-4 h-4 text-cyan-400" />
                <span>Generar Nueva Cotización Técnica</span>
              </div>
              <button
                onClick={() => setIsNewQuoteOpen(false)}
                className="w-7 h-7 rounded hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleCreateQuoteSubmit} className="p-5 overflow-y-auto space-y-4 flex-1">
              {/* Cliente Selector */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1 text-xs">
                  Cliente Destinatario:
                </label>
                <select
                  value={newCustomerId}
                  onChange={(e) => setNewCustomerId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                  required
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.taxId || c.phone || 'Sin NIT'})
                    </option>
                  ))}
                </select>
              </div>

              {/* Items Table Editor */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-slate-300 font-semibold text-xs">
                    Ítems de Mano de Obra & Repuestos:
                  </label>
                  <button
                    type="button"
                    onClick={handleAddLine}
                    className="text-[11px] px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 flex items-center space-x-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Agregar Fila</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {newLines.map((line, idx) => (
                    <div key={idx} className="flex items-center gap-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                      <select
                        value={line.itemType}
                        onChange={(e) => handleUpdateLine(idx, 'itemType', e.target.value)}
                        className="bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-slate-300 text-[11px] w-28 shrink-0"
                      >
                        <option value="LABOR">Mano de Obra</option>
                        <option value="PART">Repuesto</option>
                        <option value="SERVICE">Servicio</option>
                      </select>

                      <input
                        type="text"
                        value={line.description}
                        onChange={(e) => handleUpdateLine(idx, 'description', e.target.value)}
                        placeholder="Descripción técnica..."
                        className="flex-1 bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none"
                        required
                      />

                      <input
                        type="number"
                        value={line.quantity}
                        onChange={(e) => handleUpdateLine(idx, 'quantity', Math.max(1, Number(e.target.value)))}
                        min="1"
                        placeholder="Cant."
                        className="w-16 bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-slate-200 text-center text-xs font-mono"
                      />

                      <div className="relative w-24 shrink-0">
                        <input
                          type="number"
                          step="0.01"
                          value={line.unitPrice}
                          onChange={(e) => handleUpdateLine(idx, 'unitPrice', Number(e.target.value))}
                          placeholder="Precio"
                          className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-slate-200 text-right text-xs font-mono"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveLine(idx)}
                        disabled={newLines.length <= 1}
                        className="text-slate-500 hover:text-red-400 p-1 disabled:opacity-30 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Validity & Notes */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 text-[11px] font-semibold mb-1">
                    Días de Validez:
                  </label>
                  <input
                    type="number"
                    value={validityDays}
                    onChange={(e) => setValidityDays(Number(e.target.value))}
                    min="1"
                    max="90"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-slate-200 text-xs font-mono"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-slate-400 text-[11px] font-semibold mb-1">
                    Términos / Observaciones:
                  </label>
                  <input
                    type="text"
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-slate-200 text-xs"
                  />
                </div>
              </div>

              {/* Financial Calculation Box */}
              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between font-mono text-xs">
                <div className="text-slate-400">
                  Subtotal: <strong className="text-slate-200">{formatCurrency(modalSubtotal)}</strong> &bull; IVA ({settings.defaultTaxRate || 19}%): <strong className="text-slate-200">{formatCurrency(modalTaxAmount)}</strong>
                </div>
                <div className="text-sm font-bold text-emerald-400">
                  Total: {formatCurrency(modalTotal)}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsNewQuoteOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium text-xs transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-lg bg-brand-gradient hover:opacity-95 text-white font-semibold text-xs shadow-md glow-brand transition-all disabled:opacity-50"
                >
                  {isSubmitting ? 'Generando...' : 'Emitir Cotización'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
