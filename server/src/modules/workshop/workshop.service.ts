import { v4 as uuidv4 } from 'uuid';
import { db } from '../../database/db.js';
import { ticketsService } from '../tickets/tickets.service.js';

export interface CheckInData {
  ticketId?: string;
  customerId: string;
  assetId: string;
  assignedTechnicianId?: string;
  initialSymptoms: string;
  aestheticCondition: {
    scratches?: boolean;
    dents?: boolean;
    screenCracked?: boolean;
    missingScrews?: string[];
    waterDamageObserved?: boolean;
    otherNotes?: string;
  };
  accessoriesReceived: string[];
  customerSignatureData?: string; // base64
  intakePhotos?: string[];
  motherboardModel?: string;
}

export class WorkshopService {
  private io: any = null;

  setSocketIO(io: any) {
    this.io = io;
  }

  generateOrderNumber(): string {
    const year = new Date().getFullYear();
    const count = (db.prepare(`SELECT COUNT(*) as count FROM workshop_work_orders`).get() as { count: number }).count + 1;
    return `WRK-${year}-${count.toString().padStart(5, '0')}`;
  }

  generateTrackingToken(): string {
    return 'TRK-' + uuidv4().replace(/-/g, '').substring(0, 16).toUpperCase();
  }

  async checkIn(data: CheckInData) {
    const id = uuidv4();
    const orderNumber = this.generateOrderNumber();
    const trackingToken = this.generateTrackingToken();

    // If no existing ticket, create a workshop ticket automatically
    let ticketId: string = data.ticketId || '';
    if (!ticketId) {
      const ticket = await ticketsService.createTicket({
        customerId: data.customerId,
        assetId: data.assetId,
        serviceMode: 'WORKSHOP',
        priority: 'HIGH',
        title: `Ingreso a Taller: ${data.initialSymptoms.substring(0, 50)}...`,
        description: data.initialSymptoms,
        assignedTechId: data.assignedTechnicianId
      });
      ticketId = ticket.id;
    }

    // Update ticket status to IN_WORKSHOP
    ticketsService.updateTicketStatus(ticketId, 'IN_WORKSHOP', 'Equipo ingresado físicamente en recepción de laboratorio.');

    db.prepare(`
      INSERT INTO workshop_work_orders (
        id, order_number, ticket_id, asset_id, assigned_technician_id, tracking_token,
        initial_symptoms, aesthetic_condition_json, accessories_received_json, customer_signature_data,
        intake_photos_json, motherboard_model, current_state
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, orderNumber, ticketId, data.assetId,
      data.assignedTechnicianId || null, trackingToken,
      data.initialSymptoms, JSON.stringify(data.aestheticCondition || {}),
      JSON.stringify(data.accessoriesReceived || []), data.customerSignatureData || null,
      JSON.stringify(data.intakePhotos || []), data.motherboardModel || null, 'INTAKE_PENDING_TRIAGE'
    );

    const order = this.getOrderById(id);
    if (this.io) {
      this.io.emit('workshop:checkin', order);
      this.io.emit('tracking:update', { token: trackingToken, state: 'INTAKE_PENDING_TRIAGE' });
    }

    return order;
  }

  getAllOrders(filters?: { state?: string; technicianId?: string }) {
    let query = `
      SELECT 
        w.id, w.order_number as orderNumber, w.ticket_id as ticketId,
        t.ticket_number as ticketNumber,
        w.asset_id as assetId, a.brand as assetBrand, a.model as assetModel, a.serial_number as assetSerial,
        a.motherboard_code as motherboardCode,
        c.id as customerId, c.name as customerName, c.phone as customerPhone, c.whatsapp_id as customerWhatsapp,
        w.assigned_technician_id as assignedTechnicianId, u.full_name as technicianName,
        w.tracking_token as trackingToken, w.initial_symptoms as initialSymptoms,
        w.aesthetic_condition_json as aestheticConditionJson,
        w.accessories_received_json as accessoriesReceivedJson,
        w.customer_signature_data as customerSignatureData,
        w.intake_photos_json as intakePhotosJson,
        w.motherboard_model as motherboardModel,
        w.power_rail_measurements_json as powerRailMeasurementsJson,
        w.short_circuits_found_json as shortCircuitsFoundJson,
        w.diagnostic_summary as diagnosticSummary,
        w.repair_action_taken as repairActionTaken,
        w.test_results_json as testResultsJson,
        w.current_state as currentState,
        w.estimated_completion_date as estimatedCompletionDate,
        w.warranty_days as warrantyDays,
        w.created_at as createdAt, w.updated_at as updatedAt
      FROM workshop_work_orders w
      JOIN customer_assets a ON w.asset_id = a.id
      JOIN customers c ON a.customer_id = c.id
      LEFT JOIN tickets t ON w.ticket_id = t.id
      LEFT JOIN users u ON w.assigned_technician_id = u.id
      WHERE 1=1
    `;

    const params: any[] = [];
    if (filters?.state) {
      query += ` AND w.current_state = ?`;
      params.push(filters.state);
    }
    if (filters?.technicianId) {
      query += ` AND w.assigned_technician_id = ?`;
      params.push(filters.technicianId);
    }

    query += ` ORDER BY w.created_at DESC`;

    const rows = db.prepare(query).all(...params) as any[];
    return rows.map(r => ({
      ...r,
      aestheticCondition: JSON.parse(r.aestheticConditionJson || '{}'),
      accessories: JSON.parse(r.accessoriesReceivedJson || '[]'),
      intakePhotos: JSON.parse(r.intakePhotosJson || '[]'),
      powerRails: JSON.parse(r.powerRailMeasurementsJson || '{}'),
      shortCircuits: JSON.parse(r.shortCircuitsFoundJson || '[]'),
      testResults: JSON.parse(r.testResultsJson || '{}')
    }));
  }

  getOrderById(id: string) {
    const row = db.prepare(`
      SELECT 
        w.id, w.order_number as orderNumber, w.ticket_id as ticketId,
        t.ticket_number as ticketNumber,
        w.asset_id as assetId, a.brand as assetBrand, a.model as assetModel, a.serial_number as assetSerial,
        a.motherboard_code as motherboardCode, a.specs_json as assetSpecsJson,
        c.id as customerId, c.name as customerName, c.email as customerEmail, c.phone as customerPhone, c.whatsapp_id as customerWhatsapp,
        w.assigned_technician_id as assignedTechnicianId, u.full_name as technicianName,
        w.tracking_token as trackingToken, w.initial_symptoms as initialSymptoms,
        w.aesthetic_condition_json as aestheticConditionJson,
        w.accessories_received_json as accessoriesReceivedJson,
        w.customer_signature_data as customerSignatureData,
        w.intake_photos_json as intakePhotosJson,
        w.motherboard_model as motherboardModel,
        w.power_rail_measurements_json as powerRailMeasurementsJson,
        w.short_circuits_found_json as shortCircuitsFoundJson,
        w.diagnostic_summary as diagnosticSummary,
        w.repair_action_taken as repairActionTaken,
        w.test_results_json as testResultsJson,
        w.current_state as currentState,
        w.estimated_completion_date as estimatedCompletionDate,
        w.warranty_days as warrantyDays,
        w.created_at as createdAt, w.updated_at as updatedAt
      FROM workshop_work_orders w
      JOIN customer_assets a ON w.asset_id = a.id
      JOIN customers c ON a.customer_id = c.id
      LEFT JOIN tickets t ON w.ticket_id = t.id
      LEFT JOIN users u ON w.assigned_technician_id = u.id
      WHERE w.id = ?
    `).get(id) as any;

    if (!row) return null;

    const quotes = db.prepare(`SELECT * FROM quotes WHERE work_order_id = ?`).all(id) as any[];

    return {
      ...row,
      assetSpecs: JSON.parse(row.assetSpecsJson || '{}'),
      aestheticCondition: JSON.parse(row.aestheticConditionJson || '{}'),
      accessories: JSON.parse(row.accessoriesReceivedJson || '[]'),
      intakePhotos: JSON.parse(row.intakePhotosJson || '[]'),
      powerRails: JSON.parse(row.powerRailMeasurementsJson || '{}'),
      shortCircuits: JSON.parse(row.shortCircuitsFoundJson || '[]'),
      testResults: JSON.parse(row.testResultsJson || '{}'),
      quotes: quotes.map(q => ({
        ...q,
        items: db.prepare(`SELECT * FROM quote_items WHERE quote_id = ?`).all(q.id)
      }))
    };
  }

  getOrderByToken(token: string) {
    const row = db.prepare(`SELECT id FROM workshop_work_orders WHERE tracking_token = ?`).get(token) as { id: string } | undefined;
    if (!row) return null;
    return this.getOrderById(row.id);
  }

  updateDiagnostics(id: string, data: {
    powerRails?: Record<string, string>;
    shortCircuits?: any[];
    diagnosticSummary?: string;
    repairActionTaken?: string;
    motherboardModel?: string;
    currentState?: string;
    testResults?: Record<string, boolean>;
  }) {
    const order = this.getOrderById(id);
    if (!order) throw new Error('Orden de taller no encontrada.');

    const powerRails = data.powerRails || order.powerRails;
    const shortCircuits = data.shortCircuits || order.shortCircuits;
    const diagnosticSummary = data.diagnosticSummary !== undefined ? data.diagnosticSummary : order.diagnosticSummary;
    const repairActionTaken = data.repairActionTaken !== undefined ? data.repairActionTaken : order.repairActionTaken;
    const motherboardModel = data.motherboardModel || order.motherboardModel;
    const currentState = data.currentState || order.currentState;
    const testResults = data.testResults || order.testResults;

    db.prepare(`
      UPDATE workshop_work_orders
      SET power_rail_measurements_json = ?,
          short_circuits_found_json = ?,
          diagnostic_summary = ?,
          repair_action_taken = ?,
          motherboard_model = ?,
          current_state = ?,
          test_results_json = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      JSON.stringify(powerRails),
      JSON.stringify(shortCircuits),
      diagnosticSummary,
      repairActionTaken,
      motherboardModel,
      currentState,
      JSON.stringify(testResults),
      id
    );

    const updated = this.getOrderById(id);
    if (this.io) {
      this.io.emit('workshop:updated', updated);
      this.io.emit('tracking:update', { token: updated.trackingToken, state: currentState });
    }
    return updated;
  }
}

export const workshopService = new WorkshopService();
