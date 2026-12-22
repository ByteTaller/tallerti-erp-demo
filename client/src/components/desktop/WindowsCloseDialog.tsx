import React, { useState } from 'react';
import { AlertCircle, X, ShieldAlert, LogOut, Minimize2, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.js';
import { useToast } from '../../context/ToastContext.js';

interface WindowsCloseDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onMinimize: () => void;
}

export const WindowsCloseDialog: React.FC<WindowsCloseDialogProps> = ({
  isOpen,
  onClose,
  onMinimize
}) => {
  const { logout } = useAuth();
  const { showToast } = useToast();
  const [selectedAction, setSelectedAction] = useState<'minimize' | 'logout' | 'exit'>('minimize');

  if (!isOpen) return null;

  const handleConfirm = () => {
    if (selectedAction === 'minimize') {
      onMinimize();
      showToast('info', 'ByteTaller ERP minimizado a la bandeja del sistema.');
      onClose();
    } else if (selectedAction === 'logout') {
      logout();
      showToast('success', 'Sesión cerrada con éxito.');
      onClose();
    } else {
      showToast('info', 'Cerrando sesión de trabajo de escritorio...');
      setTimeout(() => {
        onMinimize();
        onClose();
      }, 500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in font-windows text-xs">
      <div className="w-[420px] bg-white border border-gray-300 rounded-lg shadow-sm overflow-hidden animate-scale-up">
        {/* Windows Dialog Titlebar */}
        <div className="h-[34px] bg-white px-3 flex items-center justify-between border-b border-gray-200 select-none">
          <div className="flex items-center space-x-2 text-gray-800 font-semibold">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            <span>Cerrar ByteTaller ERP Desktop</span>
          </div>
          <button
            onClick={onClose}
            className="win-caption-btn win-close-btn w-7 h-7 rounded hover:bg-red-600 text-gray-500 hover:text-white transition-colors flex items-center justify-center"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Dialog Content */}
        <div className="p-4 space-y-4">
          <p className="text-gray-700 text-[13px] leading-relaxed">
            ¿Qué acción deseas realizar con la estación de trabajo de <strong>ByteTaller ERP</strong>?
          </p>

          <div className="space-y-2">
            <label
              onClick={() => setSelectedAction('minimize')}
              className={`flex items-start space-x-3 p-2.5 rounded-md border cursor-pointer transition-all ${
                selectedAction === 'minimize'
                  ? 'bg-[#f3eef1] border-[#714B67]/25 text-gray-900'
                  : 'bg-gray-100/40 border-gray-200 text-gray-700 hover:bg-gray-100/70'
              }`}
            >
              <input
                type="radio"
                name="closeAction"
                checked={selectedAction === 'minimize'}
                onChange={() => setSelectedAction('minimize')}
                className="mt-0.5 text-[#714B67] focus:ring-0"
              />
              <div>
                <div className="font-semibold flex items-center space-x-1.5">
                  <Minimize2 className="w-3.5 h-3.5 text-[#714B67]" />
                  <span>Minimizar a la bandeja del sistema (Recomendado)</span>
                </div>
                <div className="text-[11px] text-gray-500 mt-0.5">
                  Mantiene sincronizaciones en segundo plano con WhatsApp y el servidor local.
                </div>
              </div>
            </label>

            <label
              onClick={() => setSelectedAction('logout')}
              className={`flex items-start space-x-3 p-2.5 rounded-md border cursor-pointer transition-all ${
                selectedAction === 'logout'
                  ? 'bg-[#f3eef1] border-[#714B67]/25 text-gray-900'
                  : 'bg-gray-100/40 border-gray-200 text-gray-700 hover:bg-gray-100/70'
              }`}
            >
              <input
                type="radio"
                name="closeAction"
                checked={selectedAction === 'logout'}
                onChange={() => setSelectedAction('logout')}
                className="mt-0.5 text-[#714B67] focus:ring-0"
              />
              <div>
                <div className="font-semibold flex items-center space-x-1.5">
                  <LogOut className="w-3.5 h-3.5 text-amber-600" />
                  <span>Cerrar sesión de usuario</span>
                </div>
                <div className="text-[11px] text-gray-500 mt-0.5">
                  Bloquea la terminal para que otro técnico ingrese sus credenciales.
                </div>
              </div>
            </label>
          </div>
        </div>

        {/* Dialog Footer Actions */}
        <div className="h-[48px] bg-white px-4 flex items-center justify-end space-x-2 border-t border-gray-200 select-none">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirm}
            className="px-4 py-1.5 rounded bg-[#714B67] hover:opacity-95 text-white font-medium shadow-md transition-all"
          >
            Aceptar
          </button>
        </div>
      </div>
    </div>
  );
};
