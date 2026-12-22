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
    <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white border border-gray-200 rounded-md w-full max-w-2xl shadow-sm overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-white">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#f3eef1] text-[#714B67] flex items-center justify-center border border-[#714B67]/25">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Check-in de Equipo en Taller</h2>
              <p className="text-xs text-gray-500">Recepción digital con inspección y firma biométrica del cliente.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Progress Bar */}
        <div className="grid grid-cols-3 bg-white/80 border-b border-gray-200 text-xs text-center font-semibold">
          <div className={`py-2.5 border-r border-gray-200${step >= 1 ? 'text-[#714B67] bg-[#f3eef1]' : 'text-gray-500'}`}>
            1. Cliente & Activo
          </div>
          <div className={`py-2.5 border-r border-gray-200${step >= 2 ? 'text-[#714B67] bg-[#f3eef1]' : 'text-gray-500'}`}>
            2. Síntomas & Daños
          </div>
          <div className={`py-2.5${step >= 3 ? 'text-[#714B67] bg-[#f3eef1]' : 'text-gray-500'}`}>
            3. Firma & Recepción
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* STEP 1: Customer & Asset Selection */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                  Seleccionar Cliente
                </label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full bg-white border border-gray-200 rounded-md px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-[#714B67]"
                >
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.phone}) - {c.accountType}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                  Seleccionar Equipo a Reparar
                </label>
                <select
                  value={selectedAssetId}
                  onChange={(e) => setSelectedAssetId(e.target.value)}
                  className="w-full bg-white border border-gray-200 rounded-md px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-[#714B67]"
                >
                  {assets.map(a => (
                    <option key={a.id} value={a.id}>
                      {a.brand} {a.model} (S/N: {a.serialNumber || 'N/A'}) - Placa: {a.motherboardCode || 'Desconocida'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                  Código de Placa Base / Motherboard
                </label>
                <input
                  type="text"
                  value={motherboardModel}
                  onChange={(e) => setMotherboardModel(e.target.value)}
                  placeholder="Ej: LA-D871P, NM-A311, 820-00165..."
                  className="w-full bg-white border border-gray-200 rounded-md px-3.5 py-2.5 text-sm text-gray-900 font-mono focus:outline-none focus:border-[#714B67]"
                />
              </div>
            </div>
          )}

          {/* STEP 2: Symptoms, Cosmetic Check & Accessories */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
                  Síntomas Iniciales Reportados
                </label>
                <textarea
                  rows={3}
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  className="w-full bg-white border border-gray-200 rounded-md px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-[#714B67]"
                  placeholder="Describe la falla reportada por el cliente..."
                />
              </div>

              {/* Physical Condition Inspection */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                  Estado Físico / Daños Cosméticos Preexistentes
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center space-x-2 bg-white p-2.5 rounded-lg border border-gray-200 cursor-pointer">
                    <input type="checkbox" checked={scratches} onChange={(e) => setScratches(e.target.checked)} className="rounded text-[#714B67]" />
                    <span className="text-gray-700">Rayones en tapa / chasis</span>
                  </label>
                  <label className="flex items-center space-x-2 bg-white p-2.5 rounded-lg border border-gray-200 cursor-pointer">
                    <input type="checkbox" checked={screenCracked} onChange={(e) => setScreenCracked(e.target.checked)} className="rounded text-[#714B67]" />
                    <span className="text-gray-700">Pantalla fisurada</span>
                  </label>
                  <label className="flex items-center space-x-2 bg-white p-2.5 rounded-lg border border-gray-200 cursor-pointer">
                    <input type="checkbox" checked={missingScrews} onChange={(e) => setMissingScrews(e.target.checked)} className="rounded text-[#714B67]" />
                    <span className="text-gray-700">Tornillos faltantes</span>
                  </label>
                  <label className="flex items-center space-x-2 bg-white p-2.5 rounded-lg border border-gray-200 cursor-pointer">
                    <input type="checkbox" checked={waterDamage} onChange={(e) => setWaterDamage(e.target.checked)} className="rounded text-[#714B67]" />
                    <span className="text-gray-700">Derrame de líquido</span>
                  </label>
                </div>
              </div>

              {/* Accessories Received */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                  Accesorios Recibidos
                </label>
                <div className="flex flex-wrap gap-2 text-xs">
                  <label className="flex items-center space-x-2 bg-white px-3 py-2 rounded-lg border border-gray-200 cursor-pointer">
                    <input type="checkbox" checked={accCharger} onChange={(e) => setAccCharger(e.target.checked)} className="rounded text-[#714B67]" />
                    <span className="text-gray-700">Cargador Original</span>
                  </label>
                  <label className="flex items-center space-x-2 bg-white px-3 py-2 rounded-lg border border-gray-200 cursor-pointer">
                    <input type="checkbox" checked={accCase} onChange={(e) => setAccCase(e.target.checked)} className="rounded text-[#714B67]" />
                    <span className="text-gray-700">Funda / Maletín</span>
                  </label>
                  <label className="flex items-center space-x-2 bg-white px-3 py-2 rounded-lg border border-gray-200 cursor-pointer">
                    <input type="checkbox" checked={accCable} onChange={(e) => setAccCable(e.target.checked)} className="rounded text-[#714B67]" />
                    <span className="text-gray-700">Adaptadores</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Signature Canvas */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="bg-white/60 p-4 rounded-md border border-gray-200 text-xs text-gray-500 space-y-1">
                <p className="font-semibold text-gray-700">Términos del Servicio Técnico:</p>
                <p>El cliente autoriza el desmontaje y diagnóstico de microelectrónica. TallerTI no se responsabiliza por pérdida de información en discos dañados antes del ingreso.</p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center space-x-1.5">
                    <PenTool className="w-3.5 h-3.5 text-[#714B67]" />
                    <span>Firma Digital del Cliente</span>
                  </label>
                  <button
                    onClick={clearSignature}
                    className="text-[11px] text-gray-500 hover:text-gray-900 flex items-center space-x-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Limpiar Firma</span>
                  </button>
                </div>

                <div className="bg-white border border-gray-200 rounded-md overflow-hidden touch-none flex justify-center">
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
                    className="cursor-crosshair bg-white"
                  />
                </div>
                <p className="text-[11px] text-gray-500 text-center mt-1">
                  Firma directamente sobre el recuadro con el dedo o puntero del ratón.
                </p>
              </div>
            </div>
          )}

          {/* STEP 4: Success & QR Thermal Label */}
          {step === 4 && createdOrder && (
            <div className="space-y-5 text-center py-4">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-600 border border-emerald-500/30 flex items-center justify-center mx-auto">
                <Check className="w-8 h-8" />
              </div>

              <div className="space-y-1">
                <h3 className="text-xl font-semibold text-gray-900">¡Orden de Taller Registrada!</h3>
                <p className="text-sm font-mono text-[#714B67] font-bold">{createdOrder.orderNumber}</p>
              </div>

              <div className="bg-white p-4 rounded-md border border-gray-200 max-w-md mx-auto space-y-2 text-xs font-mono text-left">
                <div className="flex justify-between">
                  <span className="text-gray-500">Token de Seguimiento:</span>
                  <strong className="text-gray-900">{createdOrder.trackingToken}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Enlace Público Live Tracking:</span>
                  <strong className="text-[#714B67] truncate">/portal/track/{createdOrder.trackingToken}</strong>
                </div>
              </div>

              <div className="flex items-center justify-center space-x-3 pt-2">
                <button
                  onClick={() => toast.info(`Enviando comando ESC/POS para orden ${createdOrder.orderNumber}...`, 'Impresora Térmica')}
                  className="flex items-center space-x-2 bg-gray-100 hover:bg-gray-200 text-gray-900 px-4 py-2 rounded-md text-xs font-bold"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir Etiqueta Térmica QR</span>
                </button>
                <button
                  onClick={onClose}
                  className="bg-[#5d3d55] hover:bg-[#714B67] text-gray-900 px-5 py-2 rounded-md text-xs font-bold"
                >
                  Finalizar
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        {step < 4 && (
          <div className="px-6 py-4 border-t border-gray-200 bg-white flex items-center justify-between">
            {step > 1 ? (
              <button
                onClick={() => setStep(prev => prev - 1)}
                className="px-4 py-2 rounded-md text-xs font-semibold text-gray-500 hover:text-gray-900 bg-gray-100"
              >
                Anterior
              </button>
            ) : <div />}

            {step < 3 ? (
              <button
                onClick={() => setStep(prev => prev + 1)}
                className="flex items-center space-x-1.5 px-5 py-2.5 rounded-md text-xs font-bold text-gray-900 bg-[#5d3d55] hover:bg-[#714B67] transition-all shadow-md"
              >
                <span>Siguiente</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex items-center space-x-1.5 px-6 py-2.5 rounded-md text-xs font-bold text-white bg-[#714B67] transition-all shadow-sm"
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
