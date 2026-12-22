import { v4 as uuidv4 } from 'uuid';
import { db } from '../../database/db.js';
import { workshopService } from '../workshop/workshop.service.js';

export interface CreateQuoteItemData {
  itemType: 'LABOR' | 'PART' | 'SERVICE' | 'EQUIPMENT';
  description: string;
  inventoryItemId?: string;
  quantity: number;
  unitPrice: number;
}

export interface CreateQuoteData {
  customerId: string;
  workOrderId?: string;
  ticketId?: string;
  items: CreateQuoteItemData[];
  taxRate?: number; // fracción, p. ej. 0.06625; por defecto 0
  notes?: string;
  validUntilDays?: number;
}

export class BillingService {
  private io: any = null;

  setSocketIO(io: any) {
    this.io = io;
  }

  generateQuoteNumber(): string {
    const year = new Date().getFullYear();
    const count = (db.prepare(`SELECT COUNT(*) as count FROM quotes`).get() as { count: number }).count + 1;
    return `QTE-${year}-${count.toString().padStart(5, '0')}`;
  }

  generateInvoiceNumber(): string {
    const year = new Date().getFullYear();
    const count = (db.prepare(`SELECT COUNT(*) as count FROM invoices`).get() as { count: number }).count + 1;
    return `INV-${year}-${count.toString().padStart(5, '0')}`;
  }

  getQuotes(filters?: { customerId?: string; status?: string }) {
    let sql = `
      SELECT 
        q.id, q.quote_number as quoteNumber, q.customer_id as customerId,
        c.name as customerName, c.phone as customerPhone, c.whatsapp_id as customerWhatsapp,
        q.work_order_id as workOrderId, q.ticket_id as ticketId,
        q.subtotal, q.tax_amount as taxAmount, q.total_amount as totalAmount,
        q.status, q.approval_token as approvalToken, q.approved_at as approvedAt,
        q.notes, q.valid_until as validUntil, q.created_at as createdAt
      FROM quotes q
      JOIN customers c ON q.customer_id = c.id
      WHERE 1=1
    `;
    const params: any[] = [];
    if (filters?.customerId) {
      sql += ` AND q.customer_id = ?`;
      params.push(filters.customerId);
    }
    if (filters?.status) {
      sql += ` AND q.status = ?`;
      params.push(filters.status);
    }
    sql += ` ORDER BY q.created_at DESC`;

    const quotes = db.prepare(sql).all(...params) as any[];
    return quotes.map(q => ({
      ...q,
      items: db.prepare(`
        SELECT 
          id, quote_id as quoteId, item_type as itemType, description,
          inventory_item_id as inventoryItemId, quantity, unit_price as unitPrice, total_price as totalPrice
        FROM quote_items 
        WHERE quote_id = ?
      `).all(q.id)
    }));
  }

  getQuoteById(id: string) {
    const q = db.prepare(`
      SELECT 
        q.id, q.quote_number as quoteNumber, q.customer_id as customerId,
        c.name as customerName, c.email as customerEmail, c.phone as customerPhone, c.whatsapp_id as customerWhatsapp,
        q.work_order_id as workOrderId, q.ticket_id as ticketId,
        q.subtotal, q.tax_amount as taxAmount, q.total_amount as totalAmount,
        q.status, q.approval_token as approvalToken, q.approved_at as approvedAt,
        q.rejection_reason as rejectionReason, q.notes, q.valid_until as validUntil, q.created_at as createdAt
      FROM quotes q
      JOIN customers c ON q.customer_id = c.id
      WHERE q.id = ?
    `).get(id) as any;

    if (!q) return null;

    const items = db.prepare(`
      SELECT 
        id, quote_id as quoteId, item_type as itemType, description,
        inventory_item_id as inventoryItemId, quantity, unit_price as unitPrice, total_price as totalPrice
      FROM quote_items
      WHERE quote_id = ?
    `).all(id) as any[];

    return { ...q, items };
  }

  getQuoteByToken(token: string) {
    const q = db.prepare(`SELECT id FROM quotes WHERE approval_token = ?`).get(token) as any;
    if (!q) return null;
    return this.getQuoteById(q.id);
  }

  createQuote(data: CreateQuoteData) {
    const id = uuidv4();
    const quoteNumber = this.generateQuoteNumber();
    const approvalToken = 'APPRV-' + uuidv4().replace(/-/g, '').substring(0, 16).toUpperCase();

    let subtotal = 0;
    const itemsProcessed = data.items.map(it => {
      const total = it.quantity * it.unitPrice;
      subtotal += total;
      return { ...it, total };
    });

    const taxRate = data.taxRate !== undefined ? data.taxRate : 0;
    const taxAmount = subtotal * taxRate;
    const totalAmount = subtotal + taxAmount;

    const validUntilDate = new Date();
    validUntilDate.setDate(validUntilDate.getDate() + (data.validUntilDays || 15));
    const validUntil = validUntilDate.toISOString().split('T')[0];

    db.prepare(`
      INSERT INTO quotes (
        id, quote_number, customer_id, work_order_id, ticket_id,
        subtotal, tax_amount, total_amount, status, approval_token, notes, valid_until
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, quoteNumber, data.customerId, data.workOrderId || null, data.ticketId || null,
      subtotal, taxAmount, totalAmount, 'SENT', approvalToken, data.notes || null, validUntil
    );

    const insertItem = db.prepare(`
      INSERT INTO quote_items (id, quote_id, item_type, description, inventory_item_id, quantity, unit_price, total_price)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const item of itemsProcessed) {
      insertItem.run(
        uuidv4(), id, item.itemType, item.description,
        item.inventoryItemId || null, item.quantity, item.unitPrice, item.total
      );
    }

    // If linked to work order, update state to WAITING_QUOTE_APPROVAL
    if (data.workOrderId) {
      workshopService.updateDiagnostics(data.workOrderId, { currentState: 'WAITING_QUOTE_APPROVAL' });
    }

    const quote = this.getQuoteById(id);
    if (this.io) {
      this.io.emit('quote:created', quote);
    }
    return quote;
  }

  approveQuote(tokenOrId: string) {
    const quote = db.prepare(`
      SELECT * FROM quotes 
      WHERE approval_token = ? OR id = ?
    `).get(tokenOrId, tokenOrId) as any;

    if (!quote) throw new Error('Cotización no encontrada.');
    if (quote.status === 'APPROVED') return this.getQuoteById(quote.id);

    db.prepare(`
      UPDATE quotes
      SET status = 'APPROVED', approved_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(quote.id);

    // If associated with a work order, advance to IN_REPAIR
    if (quote.work_order_id) {
      workshopService.updateDiagnostics(quote.work_order_id, { currentState: 'IN_REPAIR' });
    }

    // Generate Invoice automatically
    const invoiceId = uuidv4();
    const invoiceNumber = this.generateInvoiceNumber();
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 5);

    db.prepare(`
      INSERT INTO invoices (
        id, invoice_number, customer_id, quote_id, total_amount, paid_amount, status, due_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      invoiceId, invoiceNumber, quote.customer_id, quote.id,
      quote.total_amount, 0, 'UNPAID', dueDate.toISOString().split('T')[0]
    );

    const updated = this.getQuoteById(quote.id);
    if (this.io) {
      this.io.emit('quote:approved', updated);
    }
    return updated;
  }

  getInvoices(customerId?: string) {
    let sql = `
      SELECT 
        i.id, i.invoice_number as invoiceNumber, i.customer_id as customerId,
        c.name as customerName, c.phone as customerPhone,
        i.quote_id as quoteId, q.quote_number as quoteNumber,
        i.total_amount as totalAmount, i.paid_amount as paidAmount,
        i.status, i.payment_method as paymentMethod, i.due_date as dueDate,
        i.paid_at as paidAt, i.created_at as createdAt
      FROM invoices i
      JOIN customers c ON i.customer_id = c.id
      LEFT JOIN quotes q ON i.quote_id = q.id
      WHERE 1=1
    `;
    const params: any[] = [];
    if (customerId) {
      sql += ` AND i.customer_id = ?`;
      params.push(customerId);
    }
    sql += ` ORDER BY i.created_at DESC`;

    return db.prepare(sql).all(...params);
  }
}

export const billingService = new BillingService();
