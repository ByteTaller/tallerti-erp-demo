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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 p-5 rounded-2xl">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Simulador en Vivo de WhatsApp Business Bot</h1>
            <p className="text-xs text-slate-400">
              Prueba los flujos conversacionales, auto-triage IA y aprobación de presupuestos mediante Evolution API / Baileys.
            </p>
          </div>
        </div>

        {/* Client Number Switcher */}
        <div className="flex items-center space-x-2 bg-slate-950 p-2 rounded-xl border border-slate-800 text-xs">
          <span className="text-slate-400 font-semibold">Simular como:</span>
          <select
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-white font-mono font-bold rounded-lg px-2.5 py-1 focus:outline-none"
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
        <div className="lg:col-span-2 bg-[#0b141a] border-4 border-slate-800 rounded-[32px] overflow-hidden shadow-2xl flex flex-col h-[620px] max-w-lg mx-auto w-full">
          {/* WhatsApp Header Bar */}
          <div className="bg-[#202c33] px-4 py-3 flex items-center justify-between text-white select-none border-b border-[#2a3942]">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-full bg-cyan-600 flex items-center justify-center font-bold text-sm">
                TI
              </div>
              <div>
                <h3 className="text-sm font-bold leading-tight">TallerTI Soporte Oficial</h3>
                <p className="text-[11px] text-emerald-400 font-medium">en línea (Bot IA)</p>
              </div>
            </div>

            <div className="flex items-center space-x-4 text-slate-300">
              <Video className="w-4 h-4 cursor-pointer" />
              <Phone className="w-4 h-4 cursor-pointer" />
              <MoreVertical className="w-4 h-4 cursor-pointer" />
            </div>
          </div>

          {/* Messages Stream Container */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#0b141a] bg-grid-pattern">
            {messages.map((m, idx) => {
              const isOut = m.direction === 'OUTBOUND';
              return (
                <div
                  key={idx}
                  className={`flex ${isOut ? 'justify-start' : 'justify-end'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-xs shadow-md space-y-1 relative ${
                      isOut
                        ? 'bg-[#202c33] text-slate-100 rounded-tl-none border border-[#2a3942]'
                        : 'bg-[#005c4b] text-white rounded-tr-none'
                    }`}
                  >
                    <p className="whitespace-pre-line leading-relaxed font-sans">{m.content}</p>
                    <div className="flex items-center justify-end space-x-1 text-[10px] text-slate-400 font-mono">
                      <span>{new Date(m.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      {!isOut && <CheckCheck className="w-3.5 h-3.5 text-cyan-400" />}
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
            className="bg-[#202c33] p-2.5 flex items-center space-x-2 border-t border-[#2a3942]"
          >
            <div className="flex items-center space-x-1 text-slate-400 pl-1">
              <Smile className="w-5 h-5 cursor-pointer hover:text-slate-200" />
              <Paperclip className="w-5 h-5 cursor-pointer hover:text-slate-200" />
            </div>

            <input
              type="text"
              placeholder="Escribe un mensaje por WhatsApp..."
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              className="flex-1 bg-[#2a3942] rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-400 focus:outline-none"
            />

            <button
              type="submit"
              disabled={loading}
              className="w-9 h-9 rounded-full bg-[#00a884] hover:bg-[#008f6f] text-white flex items-center justify-center transition-all shadow-md shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Right 1 Col: Quick Test Buttons */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Pruebas Rápidas de Interacción
            </span>
            <Sparkles className="w-4 h-4 text-emerald-400" />
          </div>

          <div className="space-y-2">
            {[
              { label: '👋 Menú Principal', prompt: 'Hola' },
              { label: '🛠️ 1. Consultar mi equipo en taller', prompt: '1' },
              { label: '📄 3. Ver cotización pendiente', prompt: '3' },
              { label: '✅ Aprobar Cotización QTE-2026-00109', prompt: 'APROBAR QTE-2026-00109' },
              { label: '📥 4. Descargar RustDesk', prompt: '4' },
              { label: '🤖 Preguntar por falla Dell 5490', prompt: '¿Qué falla común tiene la laptop Dell Latitude 5490 cuando no prende?' }
            ].map((btn, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(btn.prompt)}
                className="w-full text-left p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs text-slate-300 hover:text-white font-medium transition-all flex items-center justify-between group"
              >
                <span>{btn.label}</span>
                <Send className="w-3 h-3 text-slate-600 group-hover:text-cyan-400 transition-colors" />
              </button>
            ))}
          </div>

          <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80 text-[11px] text-slate-400 space-y-1">
            <span className="font-bold text-emerald-400 block">Gateway Evolution API:</span>
            <p>Los mensajes son procesados en tiempo real con WebSockets y almacenados en SQLite/PostgreSQL.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
