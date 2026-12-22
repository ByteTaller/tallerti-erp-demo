import React, { useState, useEffect } from 'react';
import { 
  Boxes, Search, ArrowRightLeft, AlertTriangle, 
  Plus, Check, RefreshCw, Layers, Shield
} from 'lucide-react';
import { InventoryItem } from '../types/index.js';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.js';

export const InventoryView: React.FC = () => {
  const toast = useToast();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isTransferOpen, setIsTransferOpen] = useState<boolean>(false);
  const [transferItem, setTransferItem] = useState<InventoryItem | null>(null);
  
  // Transfer Form State
  const [fromLocation, setFromLocation] = useState<string>('main');
  const [toLocation, setToLocation] = useState<string>('workshop');
  const [transferQty, setTransferQty] = useState<number>(1);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadInventory();
  }, []);

  const loadInventory = async () => {
    try {
      const data = await api.getInventoryItems();
      setItems(data);
    } catch (e) {
      console.error('Error loading inventory:', e);
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferItem) return;
    setLoading(true);
    try {
      await api.transferStock({
        itemId: transferItem.id,
        fromLocation,
        toLocation,
        quantity: transferQty
      });
      setIsTransferOpen(false);
      loadInventory();
      toast.success('Transferencia de stock completada con éxito.', 'Stock Transferido');
    } catch (err: any) {
      toast.error(err.message || 'Error en transferencia.', 'Error de Stock');
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = items.filter(it => {
    const matchesCat = selectedCategory === 'ALL' || it.category === selectedCategory;
    const matchesSearch = searchQuery === '' || 
      it.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      it.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (it.compatibilityNotes && it.compatibilityNotes.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-gray-200 p-5 rounded-md">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-md bg-[#f3eef1] border border-[#714B67]/25 flex items-center justify-center text-[#714B67]">
            <Boxes className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Inventario Técnico Multi-Bodega</h1>
            <p className="text-xs text-gray-500">
              Control de stock distribuido: Bodega Principal, Laboratorio y Vehículos de Soporte en Campo.
            </p>
          </div>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 absolute left-3 top-3 text-gray-500" />
          <input
            type="text"
            placeholder="Buscar por SKU, nombre o modelo..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-gray-200 rounded-md pl-9 pr-3 py-2 text-xs text-gray-900 placeholder-slate-500 focus:outline-none focus:border-[#714B67]"
          />
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-white border border-gray-200 rounded-md overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-white text-gray-500 font-bold uppercase tracking-wider border-b border-gray-200">
              <tr>
                <th className="py-3.5 px-4">SKU / Descripción</th>
                <th className="py-3.5 px-4">Categoría</th>
                <th className="py-3.5 px-4 text-center">Bodega Princ.</th>
                <th className="py-3.5 px-4 text-center">Lab. Taller</th>
                <th className="py-3.5 px-4 text-center">Furgón 1</th>
                <th className="py-3.5 px-4 text-center">Total</th>
                <th className="py-3.5 px-4 text-right">Precio Venta</th>
                <th className="py-3.5 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 font-mono">
              {filteredItems.map((item) => {
                const isLow = (item.totalStock || 0) <= item.minStockAlert;
                return (
                  <tr key={item.id} className="hover:bg-gray-100/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-gray-900 text-xs">{item.name}</div>
                      <span className="text-[11px] text-[#714B67] font-mono font-semibold">{item.sku}</span>
                      {item.compatibilityNotes && (
                        <p className="text-[10px] text-gray-500 font-sans mt-0.5">{item.compatibilityNotes}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-[10px] bg-gray-100 text-gray-700 px-2 py-0.5 rounded font-sans">
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center text-gray-700">{item.stockMain}</td>
                    <td className="py-3.5 px-4 text-center text-[#714B67] font-bold">{item.stockWorkshop}</td>
                    <td className="py-3.5 px-4 text-center text-emerald-600">{item.stockVan1}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full font-bold ${
                        isLow ? 'bg-rose-500/20 text-rose-600 border border-rose-500/30' : 'bg-gray-100 text-gray-900'
                      }`}>
                        {item.totalStock}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right text-emerald-600 font-bold">
                      ${item.salePrice.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => {
                          setTransferItem(item);
                          setIsTransferOpen(true);
                        }}
                        className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-[11px] font-sans font-semibold flex items-center space-x-1 ml-auto"
                      >
                        <ArrowRightLeft className="w-3 h-3" />
                        <span>Transferir</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transfer Stock Modal */}
      {isTransferOpen && transferItem && (
        <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-md w-full max-w-md p-6 space-y-5 shadow-sm">
            <h3 className="text-base font-bold text-gray-900 flex items-center space-x-2">
              <ArrowRightLeft className="w-4 h-4 text-[#714B67]" />
              <span>Transferir Stock de Repuestos</span>
            </h3>

            <div className="bg-white p-3 rounded-md border border-gray-200 text-xs font-mono space-y-1">
              <p className="font-bold text-gray-900">{transferItem.name}</p>
              <p className="text-[#714B67]">SKU: {transferItem.sku}</p>
              <p className="text-gray-500">Stock actual: {transferItem.totalStock} unidades</p>
            </div>

            <form onSubmit={handleTransfer} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-500 mb-1">Origen</label>
                  <select
                    value={fromLocation}
                    onChange={(e) => setFromLocation(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-md px-3 py-2 text-gray-900"
                  >
                    <option value="main">Bodega Principal ({transferItem.stockMain})</option>
                    <option value="workshop">Laboratorio Taller ({transferItem.stockWorkshop})</option>
                    <option value="van1">Furgón 1 ({transferItem.stockVan1})</option>
                    <option value="van2">Furgón 2 ({transferItem.stockVan2})</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-gray-500 mb-1">Destino</label>
                  <select
                    value={toLocation}
                    onChange={(e) => setToLocation(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-md px-3 py-2 text-gray-900"
                  >
                    <option value="workshop">Laboratorio Taller</option>
                    <option value="main">Bodega Principal</option>
                    <option value="van1">Furgón 1 (Campo)</option>
                    <option value="van2">Furgón 2 (Campo)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-500 mb-1">Cantidad a Transferir</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={transferQty}
                  onChange={(e) => setTransferQty(parseInt(e.target.value, 10))}
                  className="w-full bg-white border border-gray-200 rounded-md px-3 py-2 text-gray-900 font-mono font-bold"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsTransferOpen(false)}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-[#5d3d55] hover:bg-[#714B67] text-gray-900 rounded-md font-bold"
                >
                  {loading ? 'Procesando...' : 'Confirmar Transferencia'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
