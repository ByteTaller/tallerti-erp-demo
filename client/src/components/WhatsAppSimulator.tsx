import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageSquare, Send, Phone, Video, MoreVertical, 
  Smile, Paperclip, Mic, Check, CheckCheck, Sparkles, RefreshCw
} from 'lucide-react';
import { api, socket } from '../services/api.js';

export const WhatsAppSimulator: React.FC = () => {
  const [phone, setPhone] = useState<string>('15550100111');
  const [messages, setMessages] = useState<any[]>([]);
  const [inputMessage, setInputMessage] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    loadMessages();

    // Listen to real-time incoming and outgoing messages
    const handleNewMessage = (msg: any) => {
      setMessages(prev => [...prev, msg]);
      scrollToBottom();
    };

    socket.on('whatsapp:message', handleNewMessage);
    return () => {
      socket.off('whatsapp:message', handleNewMessage);
    };
  }, [phone]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadMessages = async () => {
    try {
      const data = await api.getWhatsAppMessages(phone);
      setMessages(data);
    } catch (e) {
      console.error('Error loading WhatsApp messages:', e);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async (textToSend?: string) => {
    const text = textToSend || inputMessage;
    if (!text.trim()) return;

    setInputMessage('');
    setLoading(true);

    try {
      await api.simulateWhatsApp(phone, text.trim());
      loadMessages();
    } catch (err: any) {
      console.error('Error sending simulated WhatsApp message:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-gray-200 p-5 rounded-md">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-md bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Simulador en Vivo de WhatsApp Business Bot</h1>
            <p className="text-xs text-gray-500">
              Prueba los flujos conversacionales, auto-triage IA y aprobación de presupuestos mediante Evolution API / Baileys.
            </p>
          </div>
        </div>

        {/* Client Number Switcher */}
        <div className="flex items-center space-x-2 bg-white p-2 rounded-md border border-gray-200 text-xs">
          <span className="text-gray-500 font-semibold">Simular como:</span>
          <select
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="bg-white border border-gray-300 text-gray-900 font-mono font-bold rounded-lg px-2.5 py-1 focus:outline-none"
          >
            <option value="15550100111">+1 555 010 0111 (Empresa Ejemplo ficticia)</option>
            <option value="15550100122">+1 555 010 0122 (Cliente Ejemplo ficticio)</option>
            <option value="15550100133">+1 555 010 0133 (Institución Ejemplo ficticia)</option>
          </select>
        </div>
      </div>

      {/* Main Grid: Phone Frame + Fast Action Prompts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left 2 Cols: Smartphone Mockup */}
        <div className="lg:col-span-2 bg-[#efeae2] border-4 border-gray-200 rounded-[32px] overflow-hidden shadow-sm flex flex-col h-[620px] max-w-lg mx-auto w-full">
          {/* WhatsApp Header Bar */}
          <div className="bg-white px-4 py-3 flex items-center justify-between text-gray-900 select-none border-b border-gray-200">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-full bg-[#5d3d55] flex items-center justify-center font-bold text-sm">
                TI
              </div>
              <div>
                <h3 className="text-sm font-bold leading-tight">TallerTI Soporte Oficial</h3>
                <p className="text-[11px] text-emerald-600 font-medium">en línea (Bot IA)</p>
              </div>
            </div>

            <div className="flex items-center space-x-4 text-gray-700">
              <Video className="w-4 h-4 cursor-pointer" />
              <Phone className="w-4 h-4 cursor-pointer" />
              <MoreVertical className="w-4 h-4 cursor-pointer" />
            </div>
          </div>

          {/* Messages Stream Container */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#efeae2] bg-grid-pattern">
            {messages.map((m, idx) => {
              const isOut = m.direction === 'OUTBOUND';
              return (
                <div
                  key={idx}
                  className={`flex ${isOut ? 'justify-start' : 'justify-end'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-md px-3.5 py-2 text-xs shadow-md space-y-1 relative ${
                      isOut
                        ? 'bg-white text-gray-900 rounded-tl-none border border-gray-200'
                        : 'bg-[#005c4b] text-gray-900 rounded-tr-none'
                    }`}
                  >
                    <p className="whitespace-pre-line leading-relaxed font-sans">{m.content}</p>
                    <div className="flex items-center justify-end space-x-1 text-[10px] text-gray-500 font-mono">
                      <span>{new Date(m.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      {!isOut && <CheckCheck className="w-3.5 h-3.5 text-[#714B67]" />}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* WhatsApp Bottom Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="bg-white p-2.5 flex items-center space-x-2 border-t border-gray-200"
          >
            <div className="flex items-center space-x-1 text-gray-500 pl-1">
              <Smile className="w-5 h-5 cursor-pointer hover:text-gray-800" />
              <Paperclip className="w-5 h-5 cursor-pointer hover:text-gray-800" />
            </div>

            <input
              type="text"
              placeholder="Escribe un mensaje por WhatsApp..."
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              className="flex-1 bg-gray-100 rounded-md px-3.5 py-2 text-xs text-gray-900 placeholder-slate-400 focus:outline-none"
            />

            <button
              type="submit"
              disabled={loading}
              className="w-9 h-9 rounded-full bg-[#00a884] hover:bg-[#008f6f] text-gray-900 flex items-center justify-center transition-all shadow-md shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Right 1 Col: Quick Test Buttons */}
        <div className="bg-white border border-gray-200 rounded-md p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between border-b border-gray-200 pb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Pruebas Rápidas de Interacción
            </span>
            <Sparkles className="w-4 h-4 text-emerald-600" />
          </div>

          <div className="space-y-2">
            {[
              { label: ' Menú Principal', prompt: 'Hola' },
              { label: ' 1. Consultar mi equipo en taller', prompt: '1' },
              { label: ' 3. Ver cotización pendiente', prompt: '3' },
              { label: '✅ Aprobar Cotización QTE-2026-00109', prompt: 'APROBAR QTE-2026-00109' },
              { label: ' 4. Descargar RustDesk', prompt: '4' },
              { label: ' Preguntar por falla Dell 5490', prompt: '¿Qué falla común tiene la laptop Dell Latitude 5490 cuando no prende?' }
            ].map((btn, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(btn.prompt)}
                className="w-full text-left p-2.5 bg-white hover:bg-gray-100 border border-gray-200 rounded-md text-xs text-gray-700 hover:text-gray-900 font-medium transition-all flex items-center justify-between group"
              >
                <span>{btn.label}</span>
                <Send className="w-3 h-3 text-gray-600 group-hover:text-[#714B67] transition-colors" />
              </button>
            ))}
          </div>

          <div className="p-3 bg-white rounded-md border border-gray-200 text-[11px] text-gray-500 space-y-1">
            <span className="font-bold text-emerald-600 block">Gateway Evolution API:</span>
            <p>Los mensajes son procesados en tiempo real con WebSockets y almacenados en SQLite/PostgreSQL.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
