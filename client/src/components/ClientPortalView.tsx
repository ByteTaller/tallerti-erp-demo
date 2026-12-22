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
      <div className="bg-white p-8 rounded-md border border-[#714B67]/25 text-center space-y-4 relative overflow-hidden shadow-sm">
        <div className="inline-flex items-center space-x-2 bg-[#f3eef1] border border-[#714B67]/25 text-[#714B67] text-xs font-bold px-3 py-1 rounded-full">
          <Globe className="w-3.5 h-3.5" />
          <span>Portal de Autoservicio & Live Tracking para Clientes</span>
        </div>
        <h1 className="text-3xl font-semibold text-gray-900 tracking-tight">
          Seguimiento en Tiempo Real & Centro de Descargas
        </h1>
        <p className="text-sm text-gray-700 max-w-2xl mx-auto">
          Consulta el estado de tu equipo en taller sin necesidad de iniciar sesión. Descarga herramientas oficiales de soporte remoto y consulta guías de solución.
        </p>

        {/* Search Bar */}
        <div className="max-w-xl mx-auto flex items-center bg-white/80 border border-gray-300 rounded-md p-1.5 shadow-sm">
          <Search className="w-5 h-5 text-gray-500 ml-3 shrink-0" />
          <input
            type="text"
            placeholder="Ingresa tu Token de Seguimiento o N° de Orden..."
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            className="w-full bg-transparent px-3 py-2 text-sm text-gray-900 placeholder-slate-500 focus:outline-none font-mono font-bold"
          />
          <button
            onClick={() => handleSearchTracking()}
            className="bg-[#5d3d55] hover:bg-[#714B67] text-gray-900 px-5 py-2.5 rounded-md text-xs font-bold transition-all shadow-md shrink-0"
          >
            {loading ? 'Consultando...' : 'Rastrear Equipo'}
          </button>
        </div>
      </div>

      {/* Live Tracking Result */}
      {trackingData && (
        <div className="bg-white border border-gray-200 rounded-md p-6 sm:p-8 space-y-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-5">
            <div>
              <span className="text-xs font-mono font-bold text-[#714B67]">{trackingData.orderNumber}</span>
              <h2 className="text-xl font-semibold text-gray-900">
                {trackingData.assetBrand} {trackingData.assetModel}
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Propietario: <strong className="text-gray-800">{trackingData.customerName}</strong> • S/N: {trackingData.assetSerial || 'N/A'}
              </p>
            </div>

            <div className="text-right">
              <span className="text-xs px-3 py-1 rounded-full bg-[#f3eef1] text-[#714B67] border border-[#714B67]/25 font-bold font-mono">
                {trackingData.currentState}
              </span>
              <p className="text-[11px] text-gray-500 mt-1 font-mono">Garantía: {trackingData.warrantyDays} días</p>
            </div>
          </div>

          {/* Step-by-Step Timeline */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Línea de Tiempo de Reparación
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {trackingData.timeline?.map((step: any, idx: number) => (
                <div
                  key={idx}
                  className={`p-4 rounded-md border space-y-2 transition-all ${
                    step.completed
                      ? 'bg-emerald-50 border-emerald-500/40 text-emerald-200'
                      : step.active
                      ? 'bg-[#f3eef1] border-[#714B67] shadow-md text-gray-900'
                      : 'bg-white border-gray-200 text-gray-500 opacity-60'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    {step.completed ? (
                      <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : step.active ? (
                      <Clock className="w-4 h-4 text-[#714B67] animate-spin shrink-0" />
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-gray-300 shrink-0" />
                    )}
                    <h4 className="text-xs font-bold">{step.title}</h4>
                  </div>
                  <p className="text-[11px] text-gray-500 leading-tight">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Diagnostic Note for Client */}
          {trackingData.diagnosticSummary && (
            <div className="bg-white p-4 rounded-md border border-gray-200 space-y-1 text-xs">
              <span className="font-bold text-[#714B67] uppercase tracking-wider text-[10px]">
                Informe Técnico del Laboratorio:
              </span>
              <p className="text-gray-800 leading-relaxed">{trackingData.diagnosticSummary}</p>
            </div>
          )}

          {/* Customer Signature Verification Preview */}
          {trackingData.customerSignatureData && (
            <div className="p-3 bg-white rounded-md border border-gray-200 flex items-center justify-between text-xs">
              <span className="text-gray-500 font-semibold">Firma de Check-In registrada en recepción:</span>
              <div className="h-8 bg-white px-3 py-1 rounded border border-gray-200 flex items-center">
                <span className="text-[11px] font-mono text-[#714B67] font-bold">Firma Digital Válida</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Official Downloads Center */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-gray-900 flex items-center space-x-2">
          <Download className="w-5 h-5 text-[#714B67]" />
          <span>Centro Oficial de Descargas de Software TI</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {downloads.map((d) => (
            <div
              key={d.id}
              className="bg-white border border-gray-200 p-6 rounded-md space-y-4 flex flex-col justify-between shadow-sm"
            >
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-md bg-[#f3eef1] border border-[#714B67]/25 flex items-center justify-center text-[#714B67]">
                  <Monitor className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">{d.title}</h3>
                  <p className="text-xs text-gray-500 mt-1">{d.description}</p>
                </div>
                <div className="bg-white p-3 rounded-lg border border-gray-200 text-[11px] text-gray-700 font-mono whitespace-pre-line">
                  {d.instructions}
                </div>
              </div>

              <div className="pt-3 border-t border-gray-200 flex items-center justify-between">
                <span className="text-xs font-mono text-gray-500">v{d.version} • {d.size}</span>
                <a
                  href={d.downloadUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center space-x-1.5 bg-[#5d3d55] hover:bg-[#714B67] text-gray-900 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all shadow-md"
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
      <div className="bg-white border border-gray-200 rounded-md p-6 sm:p-8 space-y-5 shadow-sm">
        <h2 className="text-lg font-bold text-gray-900 flex items-center space-x-2">
          <HelpCircle className="w-5 h-5 text-[#714B67]" />
          <span>Preguntas Frecuentes & Guías de Solución</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {faqs.map((faq) => (
            <div key={faq.id} className="bg-white p-5 rounded-md border border-gray-200 space-y-2 text-xs">
              <h4 className="font-bold text-gray-900 text-sm">{faq.question}</h4>
              <p className="text-gray-500 whitespace-pre-line leading-relaxed">{faq.answer}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
