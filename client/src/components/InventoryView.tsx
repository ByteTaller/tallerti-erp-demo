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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/90 border border-slate-800 p-5 rounded-2xl">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
            <Boxes className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Inventario Técnico Multi-Bodega</h1>
            <p className="text-xs text-slate-400">
              Control de stock distribuido: Bodega Principal, Laboratorio y Vehículos de Soporte en Campo.
            </p>
          </div>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por SKU, nombre o modelo..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
          />
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-800">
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
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {filteredItems.map((item) => {
                const isLow = (item.totalStock || 0) <= item.minStockAlert;
                return (
                  <tr key={item.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-white text-xs">{item.name}</div>
                      <span className="text-[11px] text-cyan-400 font-mono font-semibold">{item.sku}</span>
                      {item.compatibilityNotes && (
                        <p className="text-[10px] text-slate-400 font-sans mt-0.5">{item.compatibilityNotes}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-sans">
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center text-slate-300">{item.stockMain}</td>
                    <td className="py-3.5 px-4 text-center text-cyan-300 font-bold">{item.stockWorkshop}</td>
                    <td className="py-3.5 px-4 text-center text-emerald-300">{item.stockVan1}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full font-bold ${
                        isLow ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-slate-800 text-white'
                      }`}>
                        {item.totalStock}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right text-emerald-400 font-bold">
                      ${item.salePrice.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => {
                          setTransferItem(item);
                          setIsTransferOpen(true);
                        }}
                        className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-[11px] font-sans font-semibold flex items-center space-x-1 ml-auto"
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
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-5 shadow-2xl">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <ArrowRightLeft className="w-4 h-4 text-cyan-400" />
              <span>Transferir Stock de Repuestos</span>
            </h3>

            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs font-mono space-y-1">
              <p className="font-bold text-white">{transferItem.name}</p>
              <p className="text-cyan-400">SKU: {transferItem.sku}</p>
              <p className="text-slate-400">Stock actual: {transferItem.totalStock} unidades</p>
            </div>

            <form onSubmit={handleTransfer} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-400 mb-1">Origen</label>
                  <select
                    value={fromLocation}
                    onChange={(e) => setFromLocation(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="main">Bodega Principal ({transferItem.stockMain})</option>
                    <option value="workshop">Laboratorio Taller ({transferItem.stockWorkshop})</option>
                    <option value="van1">Furgón 1 ({transferItem.stockVan1})</option>
                    <option value="van2">Furgón 2 ({transferItem.stockVan2})</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-400 mb-1">Destino</label>
                  <select
                    value={toLocation}
                    onChange={(e) => setToLocation(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                  >
                    <option value="workshop">Laboratorio Taller</option>
                    <option value="main">Bodega Principal</option>
                    <option value="van1">Furgón 1 (Campo)</option>
                    <option value="van2">Furgón 2 (Campo)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-400 mb-1">Cantidad a Transferir</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={transferQty}
                  onChange={(e) => setTransferQty(parseInt(e.target.value, 10))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono font-bold"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsTransferOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold"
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
