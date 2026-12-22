import { v4 as uuidv4 } from 'uuid';
import { db } from '../../database/db.js';

export class InventoryService {
  getItems(category?: string) {
    let sql = `
      SELECT 
        id, sku, name, category, cost_price as costPrice, sale_price as salePrice,
        stock_main as stockMain, stock_workshop as stockWorkshop,
        stock_van_1 as stockVan1, stock_van_2 as stockVan2,
        (stock_main + stock_workshop + stock_van_1 + stock_van_2) as totalStock,
        min_stock_alert as minStockAlert, location_bin as locationBin,
        compatibility_notes as compatibilityNotes, created_at as createdAt
      FROM inventory_items
      WHERE 1=1
    `;
    const params: any[] = [];
    if (category) {
      sql += ` AND category = ?`;
      params.push(category);
    }
    sql += ` ORDER BY name ASC`;

    return db.prepare(sql).all(...params);
  }

  getItemById(id: string) {
    return db.prepare(`
      SELECT 
        id, sku, name, category, cost_price as costPrice, sale_price as salePrice,
        stock_main as stockMain, stock_workshop as stockWorkshop,
        stock_van_1 as stockVan1, stock_van_2 as stockVan2,
        (stock_main + stock_workshop + stock_van_1 + stock_van_2) as totalStock,
        min_stock_alert as minStockAlert, location_bin as locationBin,
        compatibility_notes as compatibilityNotes, created_at as createdAt
      FROM inventory_items
      WHERE id = ?
    `).get(id);
  }

  createItem(data: {
    sku: string;
    name: string;
    category: string;
    costPrice: number;
    salePrice: number;
    stockMain?: number;
    stockWorkshop?: number;
    stockVan1?: number;
    stockVan2?: number;
    minStockAlert?: number;
    locationBin?: string;
    compatibilityNotes?: string;
  }) {
    const id = uuidv4();
    db.prepare(`
      INSERT INTO inventory_items (
        id, sku, name, category, cost_price, sale_price,
        stock_main, stock_workshop, stock_van_1, stock_van_2,
        min_stock_alert, location_bin, compatibility_notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, data.sku, data.name, data.category, data.costPrice, data.salePrice,
      data.stockMain || 0, data.stockWorkshop || 0, data.stockVan1 || 0, data.stockVan2 || 0,
      data.minStockAlert || 2, data.locationBin || null, data.compatibilityNotes || null
    );

    return this.getItemById(id);
  }

  transferStock(itemId: string, fromLoc: 'main' | 'workshop' | 'van1' | 'van2', toLoc: 'main' | 'workshop' | 'van1' | 'van2', quantity: number) {
    if (!itemId || typeof itemId !== 'string') {
      throw new Error('ID de artículo requerido.');
    }

    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0 || !Number.isInteger(qty)) {
      throw new Error('La cantidad debe ser un número entero mayor a cero.');
    }

    const colMap: Record<string, string> = {
      main: 'stock_main',
      workshop: 'stock_workshop',
      van1: 'stock_van_1',
      van2: 'stock_van_2'
    };

    const cleanFrom = String(fromLoc || '').toLowerCase();
    const cleanTo = String(toLoc || '').toLowerCase();

    if (cleanFrom === cleanTo) {
      throw new Error('La ubicación de origen y destino deben ser diferentes.');
    }

    const fromCol = colMap[cleanFrom];
    const toCol = colMap[cleanTo];

    if (!fromCol || !toCol) {
      throw new Error('Ubicación de origen o destino inválida. Opciones válidas: main, workshop, van1, van2.');
    }

    const item = db.prepare(`SELECT ${fromCol} as currentStock FROM inventory_items WHERE id = ?`).get(itemId) as any;
    if (!item) {
      throw new Error('Artículo de inventario no encontrado.');
    }
    if (item.currentStock < qty) {
      throw new Error(`Stock insuficiente en ${cleanFrom}. Disponible: ${item.currentStock}`);
    }

    db.prepare(`
      UPDATE inventory_items 
      SET ${fromCol} = ${fromCol} - ?,
          ${toCol} = ${toCol} + ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(qty, qty, itemId);

    return this.getItemById(itemId);
  }
}

export const inventoryService = new InventoryService();
