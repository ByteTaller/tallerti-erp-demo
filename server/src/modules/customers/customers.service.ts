import { v4 as uuidv4 } from 'uuid';
import { db } from '../../database/db.js';
import { encryptSecret } from '../../security/secret-box.js';

export interface CustomerData {
  id?: string;
  accountType: 'INDIVIDUAL' | 'COMPANY';
  taxId?: string;
  name: string;
  email: string;
  phone: string;
  whatsappId?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  notes?: string;
}

export interface AssetData {
  id?: string;
  customerId: string;
  assetType: string;
  brand: string;
  model: string;
  serialNumber?: string;
  motherboardCode?: string;
  specsJson?: any;
  biosPassword?: string;
}

export class CustomersService {
  getAllCustomers() {
    const customers = db.prepare(`
      SELECT 
        c.id, c.account_type as accountType, c.tax_id as taxId, c.name, 
        c.email, c.phone, c.whatsapp_id as whatsappId, c.address, 
        c.latitude, c.longitude, c.notes, c.created_at as createdAt,
        (SELECT COUNT(*) FROM customer_assets WHERE customer_id = c.id) as assetCount,
        (SELECT COUNT(*) FROM tickets WHERE customer_id = c.id) as ticketCount,
        (SELECT s.status FROM subscriptions s WHERE s.customer_id = c.id LIMIT 1) as subscriptionStatus
      FROM customers c
      ORDER BY c.name ASC
    `).all() as any[];

    return customers;
  }

  getCustomerById(id: string) {
    const customer = db.prepare(`
      SELECT 
        id, account_type as accountType, tax_id as taxId, name, 
        email, phone, whatsapp_id as whatsappId, address, 
        latitude, longitude, notes, created_at as createdAt
      FROM customers
      WHERE id = ?
    `).get(id) as any;

    if (!customer) return null;

    const assets = db.prepare(`
      SELECT 
        id, customer_id as customerId, asset_type as assetType, 
        brand, model, serial_number as serialNumber, 
        motherboard_code as motherboardCode, specs_json as specsJson, 
        (bios_password IS NOT NULL) as hasBiosPassword, created_at as createdAt
      FROM customer_assets
      WHERE customer_id = ?
    `).all(id) as any[];

    return {
      ...customer,
      assets: assets.map(a => ({
        ...a,
        specs: JSON.parse(a.specsJson || '{}')
      }))
    };
  }

  createCustomer(data: CustomerData) {
    const id = data.id || uuidv4();
    const whatsappClean = (data.whatsappId || data.phone).replace(/\D/g, '');

    db.prepare(`
      INSERT INTO customers (id, account_type, tax_id, name, email, phone, whatsapp_id, address, latitude, longitude, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, data.accountType, data.taxId || null, data.name, data.email,
      data.phone, whatsappClean, data.address || null,
      data.latitude || null, data.longitude || null, data.notes || null
    );

    return this.getCustomerById(id);
  }

  createAsset(data: AssetData) {
    const id = data.id || uuidv4();
    db.prepare(`
      INSERT INTO customer_assets (id, customer_id, asset_type, brand, model, serial_number, motherboard_code, specs_json, bios_password)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, data.customerId, data.assetType, data.brand, data.model,
      data.serialNumber || null, data.motherboardCode || null,
      JSON.stringify(data.specsJson || {}), encryptSecret(data.biosPassword)
    );

    const row:any = db.prepare(`SELECT id,customer_id as customerId,asset_type as assetType,brand,model,serial_number as serialNumber,motherboard_code as motherboardCode,(bios_password IS NOT NULL) as hasBiosPassword FROM customer_assets WHERE id = ?`).get(id); return row;
  }

  getAssets() {
    return db.prepare(`
      SELECT 
        a.id, a.customer_id as customerId, c.name as customerName,
        a.asset_type as assetType, a.brand, a.model, 
        a.serial_number as serialNumber, a.motherboard_code as motherboardCode, 
        a.specs_json as specsJson, a.created_at as createdAt
      FROM customer_assets a
      JOIN customers c ON a.customer_id = c.id
      ORDER BY a.created_at DESC
    `).all().map((a: any) => ({
      ...a,
      specs: JSON.parse(a.specsJson || '{}')
    }));
  }
}

export const customersService = new CustomersService();
