import React, { useState, useEffect } from 'react';
import { 
  Globe, Search, CheckCircle, Clock, Shield, 
  Download, ExternalLink, HelpCircle, HardDrive, Cpu, Monitor, Check
} from 'lucide-react';
import { api } from '../services/api.js';

export const ClientPortalView: React.FC = () => {
  const [tokenInput, setTokenInput] = useState<string>('TOKEN-LIVE-TRACK-DELL-9482');
  const [trackingData, setTrackingData] = useState<any | null>(null);
  const [downloads, setDownloads] = useState<any[]>([]);
  const [faqs, setFaqs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    loadPortalResources();
    handleSearchTracking('TOKEN-LIVE-TRACK-DELL-9482');
  }, []);

  const loadPortalResources = async () => {
    try {
      const [dList, fList] = await Promise.all([
        api.getPortalDownloads(),
        api.getPortalFaqs()
      ]);
      setDownloads(dList);
      setFaqs(fList);
    } catch (e) {
      console.error('Error loading portal resources:', e);
    }
  };

  const handleSearchTracking = async (tokenToSearch?: string) => {
    const token = tokenToSearch || tokenInput;
    if (!token.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const data = await api.getPublicTracking(token.trim());
      setTrackingData(data);
    } catch (e) {
      setTrackingData(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-slate-900 p-8 rounded-3xl border border-blue-900/40 text-center space-y-4 relative overflow-hidden shadow-2xl">
        <div className="inline-flex items-center space-x-2 bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs font-bold px-3 py-1 rounded-full">
          <Globe className="w-3.5 h-3.5" />
          <span>Portal de Autoservicio & Live Tracking para Clientes</span>
        </div>
        <h1 className="text-3xl font-black text-white tracking-tight">
          Seguimiento en Tiempo Real & Centro de Descargas
        </h1>
        <p className="text-sm text-slate-300 max-w-2xl mx-auto">
          Consulta el estado de tu equipo en taller sin necesidad de iniciar sesión. Descarga herramientas oficiales de soporte remoto y consulta guías de solución.
        </p>

        {/* Search Bar */}
        <div className="max-w-xl mx-auto flex items-center bg-slate-950/80 border border-slate-700 rounded-2xl p-1.5 shadow-2xl">
          <Search className="w-5 h-5 text-slate-400 ml-3 shrink-0" />
          <input
            type="text"
            placeholder="Ingresa tu Token de Seguimiento o N° de Orden..."
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            className="w-full bg-transparent px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none font-mono font-bold"
          />
          <button
            onClick={() => handleSearchTracking()}
            className="bg-cyan-600 hover:bg-cyan-500 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md shadow-cyan-600/30 shrink-0"
          >
            {loading ? 'Consultando...' : 'Rastrear Equipo'}
          </button>
        </div>
      </div>

      {/* Live Tracking Result */}
      {trackingData && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
            <div>
              <span className="text-xs font-mono font-bold text-cyan-400">{trackingData.orderNumber}</span>
              <h2 className="text-xl font-black text-white">
                {trackingData.assetBrand} {trackingData.assetModel}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Propietario: <strong className="text-slate-200">{trackingData.customerName}</strong> • S/N: {trackingData.assetSerial || 'N/A'}
              </p>
            </div>

            <div className="text-right">
              <span className="text-xs px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-bold font-mono">
                {trackingData.currentState}
              </span>
              <p className="text-[11px] text-slate-500 mt-1 font-mono">Garantía: {trackingData.warrantyDays} días</p>
            </div>
          </div>

          {/* Step-by-Step Timeline */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Línea de Tiempo de Reparación
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {trackingData.timeline?.map((step: any, idx: number) => (
                <div
                  key={idx}
                  className={`p-4 rounded-xl border space-y-2 transition-all ${
                    step.completed
                      ? 'bg-emerald-950/20 border-emerald-500/40 text-emerald-200'
                      : step.active
                      ? 'bg-cyan-950/40 border-cyan-500 shadow-md shadow-cyan-500/20 text-white'
                      : 'bg-slate-950/40 border-slate-800/80 text-slate-500 opacity-60'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    {step.completed ? (
                      <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : step.active ? (
                      <Clock className="w-4 h-4 text-cyan-400 animate-spin shrink-0" />
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-slate-700 shrink-0" />
                    )}
                    <h4 className="text-xs font-bold">{step.title}</h4>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-tight">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Diagnostic Note for Client */}
          {trackingData.diagnosticSummary && (
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-1 text-xs">
              <span className="font-bold text-cyan-400 uppercase tracking-wider text-[10px]">
                Informe Técnico del Laboratorio:
              </span>
              <p className="text-slate-200 leading-relaxed">{trackingData.diagnosticSummary}</p>
            </div>
          )}

          {/* Customer Signature Verification Preview */}
          {trackingData.customerSignatureData && (
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-400 font-semibold">Firma de Check-In registrada en recepción:</span>
              <div className="h-8 bg-slate-900 px-3 py-1 rounded border border-slate-800 flex items-center">
                <span className="text-[11px] font-mono text-cyan-400 font-bold">Firma Digital Válida</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Official Downloads Center */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-white flex items-center space-x-2">
          <Download className="w-5 h-5 text-cyan-400" />
          <span>Centro Oficial de Descargas de Software TI</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {downloads.map((d) => (
            <div
              key={d.id}
              className="bg-slate-900/90 border border-slate-800 p-6 rounded-2xl space-y-4 flex flex-col justify-between shadow-xl"
            >
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                  <Monitor className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">{d.title}</h3>
                  <p className="text-xs text-slate-400 mt-1">{d.description}</p>
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-[11px] text-slate-300 font-mono whitespace-pre-line">
                  {d.instructions}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                <span className="text-xs font-mono text-slate-400">v{d.version} • {d.size}</span>
                <a
                  href={d.downloadUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center space-x-1.5 bg-cyan-600 hover:bg-cyan-500 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all shadow-md shadow-cyan-600/20"
                >
                  <span>Descargar</span>
                  <Download className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Knowledge Base FAQs */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-5 shadow-xl">
        <h2 className="text-lg font-bold text-white flex items-center space-x-2">
          <HelpCircle className="w-5 h-5 text-purple-400" />
          <span>Preguntas Frecuentes & Guías de Solución</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {faqs.map((faq) => (
            <div key={faq.id} className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-2 text-xs">
              <h4 className="font-bold text-white text-sm">{faq.question}</h4>
              <p className="text-slate-400 whitespace-pre-line leading-relaxed">{faq.answer}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
