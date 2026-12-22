import React, { useState } from 'react';
import { 
  Sparkles, X, Send, Bot, User, Zap, 
  Cpu, ArrowRight, CheckCircle2, Layers
} from 'lucide-react';
import { api } from '../services/api.js';

interface AIAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenBoardview?: (code: string) => void;
}

export const AIAssistantChat: React.FC<AIAssistantProps> = ({ isOpen, onClose, onOpenBoardview }) => {
  const [messages, setMessages] = useState<Array<{ sender: 'AI' | 'USER'; text: string; actions?: string[] }>>([
    {
      sender: 'AI',
      text: '¡Hola! Soy tu Asistente del taller para Microelectrónica y Soporte TI. Puedo analizar voltajes en placas base, sugerir componentes en corto y ayudarte con diagnóstico de laboratorio. ¿En qué placa o falla estás trabajando?',
      actions: ['Diagnosticar Dell LA-D871P (No enciende)', 'Revisar PPBUS_G3H en MacBook 820-00165', 'Falla de carga en Lenovo NM-A311']
    }
  ]);
  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSend = async (textToSend?: string) => {
    const text = textToSend || input;
    if (!text.trim()) return;

    const userMsg = { sender: 'USER' as const, text };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.aiChat(text);
      setMessages(prev => [
        ...prev,
        {
          sender: 'AI',
          text: res.reply,
          actions: res.suggestedActions
        }
      ]);
    } catch (e: any) {
      setMessages(prev => [
        ...prev,
        {
          sender: 'AI',
          text: 'Disculpa, ocurrió un inconveniente con el motor de IA. Por favor reintenta.'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 w-full max-w-md bg-slate-900 border border-purple-500/40 rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[580px]">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-900/90 to-slate-900 p-4 border-b border-purple-500/30 flex items-center justify-between text-white">
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-xl bg-purple-500/20 border border-purple-400/40 flex items-center justify-center text-purple-300">
            <Sparkles className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="text-sm font-bold">Asistente del taller de Microelectrónica</h3>
            <p className="text-[11px] text-purple-300 font-mono">RAG Motor Local / Ollama</p>
          </div>
        </div>

        <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Messages Stream */}
      <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-950/90 text-xs">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex ${m.sender === 'USER' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[88%] p-3.5 rounded-2xl space-y-2 leading-relaxed ${
                m.sender === 'USER'
                  ? 'bg-purple-600 text-white rounded-tr-none'
                  : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-none'
              }`}
            >
              <p className="whitespace-pre-line">{m.text}</p>

              {/* Action Buttons */}
              {m.actions && m.actions.length > 0 && (
                <div className="pt-2 flex flex-col space-y-1.5 border-t border-slate-800/80">
                  {m.actions.map((act, aIdx) => (
                    <button
                      key={aIdx}
                      onClick={() => {
                        if (act.includes('Boardview') && onOpenBoardview) {
                          onOpenBoardview('LA-D871P');
                          onClose();
                        } else {
                          handleSend(act);
                        }
                      }}
                      className="text-left text-[11px] bg-slate-950 hover:bg-purple-950/60 text-purple-300 border border-purple-900/40 px-2.5 py-1.5 rounded-lg transition-all flex items-center justify-between"
                    >
                      <span>{act}</span>
                      <ArrowRight className="w-3 h-3 text-purple-400 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl text-xs text-purple-300 flex items-center space-x-2">
              <Sparkles className="w-3.5 h-3.5 animate-spin" />
              <span>Analizando base de esquemáticos...</span>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-3 bg-slate-900 border-t border-slate-800 flex items-center space-x-2"
      >
        <input
          type="text"
          placeholder="Pregunta sobre rieles, componentes o fallas..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
        />
        <button
          type="submit"
          className="p-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl transition-all shadow-md shadow-purple-600/30"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
