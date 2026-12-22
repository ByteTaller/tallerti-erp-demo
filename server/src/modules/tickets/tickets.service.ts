import { v4 as uuidv4 } from 'uuid';
import { db } from '../../database/db.js';
import { aiService } from '../ai/ai.service.js';

export interface CreateTicketData {
  customerId: string;
  assetId?: string;
  serviceMode: 'REMOTE' | 'ON_SITE' | 'WORKSHOP';
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  title: string;
  description: string;
  scheduledFor?: string;
  assignedTechId?: string;
}

export class TicketsService {
  private io: any = null;

  setSocketIO(io: any) {
    this.io = io;
  }

  generateTicketNumber(): string {
    const year = new Date().getFullYear();
    const count = (db.prepare(`SELECT COUNT(*) as count FROM tickets`).get() as { count: number }).count + 1;
    return `TCK-${year}-${count.toString().padStart(5, '0')}`;
  }

  generateRemoteCode(): string {
    const part1 = Math.floor(1000 + Math.random() * 9000);
    const part2 = Math.floor(1000 + Math.random() * 9000);
    return `RUST-${part1}-${part2}`;
  }

  getAllTickets(filters?: { status?: string; serviceMode?: string; assignedTechId?: string; customerId?: string }) {
    let query = `
      SELECT 
        t.id, t.ticket_number as ticketNumber, t.customer_id as customerId,
        c.name as customerName, c.phone as customerPhone, c.whatsapp_id as customerWhatsapp,
        t.asset_id as assetId, a.brand as assetBrand, a.model as assetModel, a.motherboard_code as motherboardCode,
        t.service_mode as serviceMode, t.priority, t.status, t.title, t.description,
        t.ai_classification_json as aiClassificationJson, t.assigned_tech_id as assignedTechId,
        u.full_name as assignedTechName, t.scheduled_for as scheduledFor,
        t.remote_session_code as remoteSessionCode, t.remote_session_url as remoteSessionUrl,
        t.sla_response_due as slaResponseDue, t.sla_resolution_due as slaResolutionDue,
        t.created_at as createdAt, t.updated_at as updatedAt,
        (SELECT w.id FROM workshop_work_orders w WHERE w.ticket_id = t.id LIMIT 1) as workOrderId,
        (SELECT w.tracking_token FROM workshop_work_orders w WHERE w.ticket_id = t.id LIMIT 1) as trackingToken
      FROM tickets t
      JOIN customers c ON t.customer_id = c.id
      LEFT JOIN customer_assets a ON t.asset_id = a.id
      LEFT JOIN users u ON t.assigned_tech_id = u.id
      WHERE 1=1
    `;

    const params: any[] = [];
    if (filters?.status) {
      query += ` AND t.status = ?`;
      params.push(filters.status);
    }
    if (filters?.serviceMode) {
      query += ` AND t.service_mode = ?`;
      params.push(filters.serviceMode);
    }
    if (filters?.assignedTechId) {
      query += ` AND t.assigned_tech_id = ?`;
      params.push(filters.assignedTechId);
    }
    if (filters?.customerId) {
      query += ` AND t.customer_id = ?`;
      params.push(filters.customerId);
    }

    query += ` ORDER BY t.created_at DESC`;

    const rows = db.prepare(query).all(...params) as any[];
    return rows.map(r => ({
      ...r,
      aiClassification: JSON.parse(r.aiClassificationJson || '{}')
    }));
  }

  getTicketById(id: string, isClient = false) {
    const row = db.prepare(`
      SELECT 
        t.id, t.ticket_number as ticketNumber, t.customer_id as customerId,
        c.name as customerName, c.email as customerEmail, c.phone as customerPhone, c.whatsapp_id as customerWhatsapp,
        c.address as customerAddress, c.latitude as customerLat, c.longitude as customerLng,
        t.asset_id as assetId, a.brand as assetBrand, a.model as assetModel, a.serial_number as assetSerial,
        a.motherboard_code as motherboardCode, a.specs_json as assetSpecsJson,
        t.service_mode as serviceMode, t.priority, t.status, t.title, t.description,
        t.ai_classification_json as aiClassificationJson, t.assigned_tech_id as assignedTechId,
        u.full_name as assignedTechName, t.scheduled_for as scheduledFor,
        t.remote_session_code as remoteSessionCode, t.remote_session_url as remoteSessionUrl,
        t.sla_response_due as slaResponseDue, t.sla_resolution_due as slaResolutionDue,
        t.created_at as createdAt, t.updated_at as updatedAt
      FROM tickets t
      JOIN customers c ON t.customer_id = c.id
      LEFT JOIN customer_assets a ON t.asset_id = a.id
      LEFT JOIN users u ON t.assigned_tech_id = u.id
      WHERE t.id = ?
    `).get(id) as any;

    if (!row) return null;

    const messageQuery = isClient
      ? `SELECT 
          id, ticket_id as ticketId, sender_type as senderType, 
          sender_id as senderId, message, attachments_json as attachmentsJson, 
          is_internal as isInternal, created_at as createdAt
        FROM ticket_messages
        WHERE ticket_id = ? AND is_internal = 0
        ORDER BY created_at ASC`
      : `SELECT 
          id, ticket_id as ticketId, sender_type as senderType, 
          sender_id as senderId, message, attachments_json as attachmentsJson, 
          is_internal as isInternal, created_at as createdAt
        FROM ticket_messages
        WHERE ticket_id = ?
        ORDER BY created_at ASC`;

    const messages = db.prepare(messageQuery).all(id) as any[];

    const workOrder = db.prepare(`
      SELECT * FROM workshop_work_orders WHERE ticket_id = ?
    `).get(id) as any;

    const safeParse = (str: any, fallback: any) => {
      try {
        return str ? JSON.parse(str) : fallback;
      } catch {
        return fallback;
      }
    };

    return {
      ...row,
      aiClassification: safeParse(row.aiClassificationJson, {}),
      assetSpecs: safeParse(row.assetSpecsJson, {}),
      messages: messages.map(m => ({ ...m, attachments: safeParse(m.attachmentsJson, []) })),
      workOrder: workOrder ? {
        ...workOrder,
        aestheticCondition: safeParse(workOrder.aesthetic_condition_json, {}),
        accessories: safeParse(workOrder.accessories_received_json, []),
        powerRails: safeParse(workOrder.power_rail_measurements_json, {}),
        shortCircuits: safeParse(workOrder.short_circuits_found_json, [])
      } : null
    };
  }

  async createTicket(data: CreateTicketData) {
    const id = uuidv4();
    const ticketNumber = this.generateTicketNumber();

    // AI Automated Triage Analysis
    let aiTriage: any = {};
    try {
      aiTriage = await aiService.triageTicket({
        title: data.title,
        description: data.description,
        serviceMode: data.serviceMode
      });
    } catch (e) {
      console.warn('AI Triage error:', e);
      aiTriage = { category: 'GENERAL_TI', priority: data.priority || 'MEDIUM', estimatedHours: 1.5 };
    }

    const priority = data.priority || aiTriage.priority || 'MEDIUM';

    // Remote Session Generation if REMOTE mode
    let remoteCode = null;
    let remoteUrl = null;
    if (data.serviceMode === 'REMOTE') {
      remoteCode = this.generateRemoteCode();
      remoteUrl = `/remote?code=${remoteCode}`;
    }

    // SLA calculation: Critical=2h response, High=4h, Med=8h, Low=24h
    const now = new Date();
    const slaHours = priority === 'CRITICAL' ? 2 : priority === 'HIGH' ? 4 : priority === 'MEDIUM' ? 8 : 24;
    const slaDue = new Date(now.getTime() + slaHours * 3600 * 1000).toISOString();

    db.prepare(`
      INSERT INTO tickets (
        id, ticket_number, customer_id, asset_id, service_mode, priority, status,
        title, description, ai_classification_json, assigned_tech_id, scheduled_for,
        remote_session_code, remote_session_url, sla_response_due, sla_resolution_due
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, ticketNumber, data.customerId, data.assetId || null, data.serviceMode,
      priority, 'OPEN', data.title, data.description,
      JSON.stringify(aiTriage), data.assignedTechId || null, data.scheduledFor || null,
      remoteCode, remoteUrl, slaDue, new Date(now.getTime() + slaHours * 3 * 3600 * 1000).toISOString()
    );

    // Initial system log message
    this.addMessage({
      ticketId: id,
      senderType: 'SYSTEM',
      message: `Ticket creado en canal ${data.serviceMode}. Clasificación IA: ${aiTriage.category || 'General TI'}. Prioridad asignada: ${priority}.`,
      isInternal: true
    });

    const ticket = this.getTicketById(id);
    if (this.io) {
      this.io.emit('ticket:created', ticket);
    }

    return ticket;
  }

  updateTicketStatus(id: string, status: string, techNotes?: string, userId?: string) {
    db.prepare(`
      UPDATE tickets 
      SET status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(status, id);

    if (techNotes) {
      this.addMessage({
        ticketId: id,
        senderType: 'AGENT',
        senderId: userId,
        message: `Estado actualizado a [${status}]. Nota: ${techNotes}`,
        isInternal: false
      });
    }

    const updated = this.getTicketById(id);
    if (this.io) {
      this.io.emit('ticket:updated', updated);
    }
    return updated;
  }

  addMessage(data: { ticketId: string; senderType: string; senderId?: string; message: string; attachments?: any[]; isInternal?: boolean }) {
    const id = uuidv4();
    db.prepare(`
      INSERT INTO ticket_messages (id, ticket_id, sender_type, sender_id, message, attachments_json, is_internal)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, data.ticketId, data.senderType, data.senderId || null,
      data.message, JSON.stringify(data.attachments || []), data.isInternal ? 1 : 0
    );

    const message = {
      id,
      ticketId: data.ticketId,
      senderType: data.senderType,
      senderId: data.senderId,
      message: data.message,
      attachments: data.attachments || [],
      isInternal: !!data.isInternal,
      createdAt: new Date().toISOString()
    };

    if (this.io) {
      this.io.to(`ticket:${data.ticketId}`).emit('ticket:message', message);
    }

    return message;
  }
}

export const ticketsService = new TicketsService();
