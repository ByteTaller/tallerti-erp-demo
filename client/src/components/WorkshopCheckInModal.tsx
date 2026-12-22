import React, { useState, useRef, useEffect } from 'react';
import { 
  X, Wrench, CheckCircle, Shield, Camera, 
  PenTool, RotateCcw, ArrowRight, Check, Printer, QrCode
} from 'lucide-react';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.js';

interface CheckInModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (order: any) => void;
}

export const WorkshopCheckInModal: React.FC<CheckInModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const toast = useToast();
  const [step, setStep] = useState<number>(1);
  const [customers, setCustomers] = useState<any[]>([]);
  const [assets, setAssets] = useState<any[]>([]);
  
  // Form State
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('cust-innovatech-001');
  const [selectedAssetId, setSelectedAssetId] = useState<string>('ast-dell-001');
  const [symptoms, setSymptoms] = useState<string>('Equipo no enciende tras sobretensión. No encienden LEDs de carga.');
  const [motherboardModel, setMotherboardModel] = useState<string>('LA-D871P');
  
  // Cosmetic conditions
  const [scratches, setScratches] = useState<boolean>(true);
  const [screenCracked, setScreenCracked] = useState<boolean>(false);
  const [missingScrews, setMissingScrews] = useState<boolean>(false);
  const [waterDamage, setWaterDamage] = useState<boolean>(false);
  const [otherCosmetic, setOtherCosmetic] = useState<string>('');
  
  // Accessories
  const [accCharger, setAccCharger] = useState<boolean>(true);
  const [accCase, setAccCase] = useState<boolean>(true);
  const [accCable, setAccCable] = useState<boolean>(false);
  
  // Signature Canvas
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [hasSignature, setHasSignature] = useState<boolean>(false);
  
  // Submission
  const [loading, setLoading] = useState<boolean>(false);
  const [createdOrder, setCreatedOrder] = useState<any | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadInitialData();
      setStep(1);
      setCreatedOrder(null);
    }
  }, [isOpen]);

  const loadInitialData = async () => {
    try {
      const [cList, aList] = await Promise.all([
        api.getCustomers(),
        api.getAssets()
      ]);
      setCustomers(cList);
      setAssets(aList);
    } catch (e) {
      console.error('Error loading customers for check-in:', e);
    }
  };

  // Canvas drawing handlers
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);
    const rect = canvas.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0ea5e9'; // Cyan signature
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasSignature(true);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      let signatureBase64 = null;
      if (canvasRef.current && hasSignature) {
        signatureBase64 = canvasRef.current.toDataURL('image/png');
      }

      const accessoriesList: string[] = [];
      if (accCharger) accessoriesList.push('Cargador Original');
      if (accCase) accessoriesList.push('Funda / Maletín');
      if (accCable) accessoriesList.push('Cable de poder / Adaptador');

      const payload = {
        customerId: selectedCustomerId,
        assetId: selectedAssetId,
        initialSymptoms: symptoms,
        motherboardModel,
        aestheticCondition: {
          scratches,
          screenCracked,
          missingScrews: missingScrews ? ['tornillos de chasis'] : [],
          waterDamageObserved: waterDamage,
          otherNotes: otherCosmetic
        },
        accessoriesReceived: accessoriesList,
        customerSignatureData: signatureBase64,
        intakePhotos: []
      };

      const order = await api.workshopCheckIn(payload);
      setCreatedOrder(order);
      setStep(4); // Success step
      onSuccess(order);
      toast.success(`Orden ${order.orderNumber} creada con éxito con token ${order.trackingToken}.`, 'Check-in Registrado');
    } catch (err: any) {
      toast.error(err.message || 'Error al registrar check-in.', 'Error');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/40">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center border border-cyan-500/30">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Check-in de Equipo en Taller</h2>
              <p className="text-xs text-slate-400">Recepción digital con inspección y firma biométrica del cliente.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Progress Bar */}
        <div className="grid grid-cols-3 bg-slate-950/80 border-b border-slate-800 text-xs text-center font-semibold">
          <div className={`py-2.5 border-r border-slate-800 ${step >= 1 ? 'text-cyan-400 bg-cyan-500/10' : 'text-slate-500'}`}>
            1. Cliente & Activo
          </div>
          <div className={`py-2.5 border-r border-slate-800 ${step >= 2 ? 'text-cyan-400 bg-cyan-500/10' : 'text-slate-500'}`}>
            2. Síntomas & Daños
          </div>
          <div className={`py-2.5 ${step >= 3 ? 'text-cyan-400 bg-cyan-500/10' : 'text-slate-500'}`}>
            3. Firma & Recepción
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* STEP 1: Customer & Asset Selection */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Seleccionar Cliente
                </label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                >
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.phone}) - {c.accountType}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Seleccionar Equipo a Reparar
                </label>
                <select
                  value={selectedAssetId}
                  onChange={(e) => setSelectedAssetId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                >
                  {assets.map(a => (
                    <option key={a.id} value={a.id}>
                      {a.brand} {a.model} (S/N: {a.serialNumber || 'N/A'}) - Placa: {a.motherboardCode || 'Desconocida'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Código de Placa Base / Motherboard
                </label>
                <input
                  type="text"
                  value={motherboardModel}
                  onChange={(e) => setMotherboardModel(e.target.value)}
                  placeholder="Ej: LA-D871P, NM-A311, 820-00165..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          )}

          {/* STEP 2: Symptoms, Cosmetic Check & Accessories */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Síntomas Iniciales Reportados
                </label>
                <textarea
                  rows={3}
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
                  placeholder="Describe la falla reportada por el cliente..."
                />
              </div>

              {/* Physical Condition Inspection */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Estado Físico / Daños Cosméticos Preexistentes
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center space-x-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800 cursor-pointer">
                    <input type="checkbox" checked={scratches} onChange={(e) => setScratches(e.target.checked)} className="rounded text-cyan-500" />
                    <span className="text-slate-300">Rayones en tapa / chasis</span>
                  </label>
                  <label className="flex items-center space-x-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800 cursor-pointer">
                    <input type="checkbox" checked={screenCracked} onChange={(e) => setScreenCracked(e.target.checked)} className="rounded text-cyan-500" />
                    <span className="text-slate-300">Pantalla fisurada</span>
                  </label>
                  <label className="flex items-center space-x-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800 cursor-pointer">
                    <input type="checkbox" checked={missingScrews} onChange={(e) => setMissingScrews(e.target.checked)} className="rounded text-cyan-500" />
                    <span className="text-slate-300">Tornillos faltantes</span>
                  </label>
                  <label className="flex items-center space-x-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800 cursor-pointer">
                    <input type="checkbox" checked={waterDamage} onChange={(e) => setWaterDamage(e.target.checked)} className="rounded text-cyan-500" />
                    <span className="text-slate-300">Derrame de líquido</span>
                  </label>
                </div>
              </div>

              {/* Accessories Received */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Accesorios Recibidos
                </label>
                <div className="flex flex-wrap gap-2 text-xs">
                  <label className="flex items-center space-x-2 bg-slate-950 px-3 py-2 rounded-lg border border-slate-800 cursor-pointer">
                    <input type="checkbox" checked={accCharger} onChange={(e) => setAccCharger(e.target.checked)} className="rounded text-cyan-500" />
                    <span className="text-slate-300">Cargador Original</span>
                  </label>
                  <label className="flex items-center space-x-2 bg-slate-950 px-3 py-2 rounded-lg border border-slate-800 cursor-pointer">
                    <input type="checkbox" checked={accCase} onChange={(e) => setAccCase(e.target.checked)} className="rounded text-cyan-500" />
                    <span className="text-slate-300">Funda / Maletín</span>
                  </label>
                  <label className="flex items-center space-x-2 bg-slate-950 px-3 py-2 rounded-lg border border-slate-800 cursor-pointer">
                    <input type="checkbox" checked={accCable} onChange={(e) => setAccCable(e.target.checked)} className="rounded text-cyan-500" />
                    <span className="text-slate-300">Adaptadores</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Signature Canvas */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 text-xs text-slate-400 space-y-1">
                <p className="font-semibold text-slate-300">Términos del Servicio Técnico:</p>
                <p>El cliente autoriza el desmontaje y diagnóstico de microelectrónica. TallerTI no se responsabiliza por pérdida de información en discos dañados antes del ingreso.</p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
                    <PenTool className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Firma Digital del Cliente</span>
                  </label>
                  <button
                    onClick={clearSignature}
                    className="text-[11px] text-slate-400 hover:text-white flex items-center space-x-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Limpiar Firma</span>
                  </button>
                </div>

                <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden touch-none flex justify-center">
                  <canvas
                    ref={canvasRef}
                    width={480}
                    height={140}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                    className="cursor-crosshair bg-slate-950"
                  />
                </div>
                <p className="text-[11px] text-slate-500 text-center mt-1">
                  Firma directamente sobre el recuadro con el dedo o puntero del ratón.
                </p>
              </div>
            </div>
          )}

          {/* STEP 4: Success & QR Thermal Label */}
          {step === 4 && createdOrder && (
            <div className="space-y-5 text-center py-4">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto">
                <Check className="w-8 h-8" />
              </div>

              <div className="space-y-1">
                <h3 className="text-xl font-extrabold text-white">¡Orden de Taller Registrada!</h3>
                <p className="text-sm font-mono text-cyan-400 font-bold">{createdOrder.orderNumber}</p>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 max-w-md mx-auto space-y-2 text-xs font-mono text-left">
                <div className="flex justify-between">
                  <span className="text-slate-400">Token de Seguimiento:</span>
                  <strong className="text-white">{createdOrder.trackingToken}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Enlace Público Live Tracking:</span>
                  <strong className="text-cyan-400 truncate">/portal/track/{createdOrder.trackingToken}</strong>
                </div>
              </div>

              <div className="flex items-center justify-center space-x-3 pt-2">
                <button
                  onClick={() => toast.info(`Enviando comando ESC/POS para orden ${createdOrder.orderNumber}...`, 'Impresora Térmica')}
                  className="flex items-center space-x-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-xl text-xs font-bold"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir Etiqueta Térmica QR</span>
                </button>
                <button
                  onClick={onClose}
                  className="bg-cyan-600 hover:bg-cyan-500 text-white px-5 py-2 rounded-xl text-xs font-bold"
                >
                  Finalizar
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        {step < 4 && (
          <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/40 flex items-center justify-between">
            {step > 1 ? (
              <button
                onClick={() => setStep(prev => prev - 1)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white bg-slate-800"
              >
                Anterior
              </button>
            ) : <div />}

            {step < 3 ? (
              <button
                onClick={() => setStep(prev => prev + 1)}
                className="flex items-center space-x-1.5 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-cyan-600 hover:bg-cyan-500 transition-all shadow-md shadow-cyan-600/30"
              >
                <span>Siguiente</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex items-center space-x-1.5 px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 transition-all shadow-lg shadow-cyan-600/30"
              >
                <Check className="w-4 h-4" />
                <span>{loading ? 'Registrando...' : 'Confirmar Check-In'}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
