import { v4 as uuidv4 } from 'uuid';
import { db } from '../../database/db.js';
import { config } from '../../config/index.js';
import { aiService } from '../ai/ai.service.js';
import { ticketsService } from '../tickets/tickets.service.js';
import { workshopService } from '../workshop/workshop.service.js';
import { billingService } from '../billing/billing.service.js';

export class WhatsAppService {
  private io: any = null;

  setSocketIO(io: any) {
    this.io = io;
  }

  async handleIncomingMessage(data: {
    phoneNumber: string;
    content: string;
    messageType?: string;
    mediaUrl?: string;
    rawPayload?: any;
  }) {
    const cleanPhone = String(data.phoneNumber || '').replace(/\D/g, '');
    const text = (data.content || '').trim();

    // 1. Identify Customer by Phone (only search if phone has meaningful length)
    let customer: any = null;
    if (cleanPhone.length >= 7) {
      customer = db.prepare(`
        SELECT * FROM customers WHERE REPLACE(REPLACE(phone, '+', ''), ' ', '') LIKE ? OR whatsapp_id LIKE ? LIMIT 1
      `).get(`%${cleanPhone}%`, `%${cleanPhone}%`) as any;
    }

    // Save inbound message
    const inboundId = uuidv4();
    db.prepare(`
      INSERT INTO whatsapp_messages (id, phone_number, direction, message_type, content, media_url, customer_id, raw_payload)
      VALUES (?, ?, 'INBOUND', ?, ?, ?, ?, ?)
    `).run(
      inboundId, cleanPhone, data.messageType || 'TEXT', text,
      data.mediaUrl || null, customer?.id || null, JSON.stringify(data.rawPayload || {})
    );

    if (this.io) {
      this.io.emit('whatsapp:message', {
        id: inboundId,
        phoneNumber: cleanPhone,
        direction: 'INBOUND',
        content: text,
        customerName: customer?.name || 'Cliente WhatsApp',
        createdAt: new Date().toISOString()
      });
    }

    // 2. Automated State Machine & Response Logic
    let autoReply: string | null = null;
    const lowerText = text.toLowerCase();

    if (lowerText === 'hola' || lowerText === 'menu' || lowerText === 'buenas' || lowerText === 'inicio') {
      const custName = customer ? ` *${customer.name}*` : '';
      autoReply = `👋 ¡Hola${custName}! Bienvenido a *TallerTI - Soporte Técnico & Reparación Especializada*.\n\n` +
        `Por favor, responde con el número de la opción que necesitas:\n\n` +
        `*1.* 🛠️ Consultar estado de mi equipo en taller\n` +
        `*2.* 💻 Solicitar asistencia técnica remota o presencial\n` +
        `*3.* 📄 Aprobar presupuesto o consultar factura\n` +
        `*4.* 📥 Descargar aplicación de soporte remoto (RustDesk)\n` +
        `*5.* 🤖 Preguntar al Asistente Técnico Inteligente\n` +
        `*0.* 👤 Hablar con un asesor humano`;
    } else if (lowerText === '1' || lowerText.includes('estado') || lowerText.includes('taller') || lowerText.includes('equipo')) {
      if (customer) {
        const orders = workshopService.getAllOrders().filter(o => o.customerId === customer.id);
        if (orders.length > 0) {
          const latest = orders[0];
          autoReply = `📋 *Estado de tu orden de taller (${latest.orderNumber}):*\n\n` +
            `• *Equipo:* ${latest.assetBrand} ${latest.assetModel}\n` +
            `• *Etapa actual:* ${this.translateState(latest.currentState)}\n` +
            `• *Diagnóstico:* ${latest.diagnosticSummary || 'En proceso de pruebas de rieles de poder y microelectrónica.'}\n\n` +
            `🌐 *Ver seguimiento en vivo con fotos y firmas:* \n/portal/track/${latest.trackingToken}`;
        } else {
          autoReply = 'No encontramos equipos en taller asociados a tu número. Si tienes un número de orden (ej. WRK-2026-00512), escríbelo directamente para buscarlo.';
        }
      } else {
        autoReply = 'Por favor indícanos tu número de orden de taller (ej. WRK-2026-00512) o tu ticket para consultar el progreso en vivo.';
      }
    } else if (lowerText === '2' || lowerText.includes('soporte') || lowerText.includes('ticket') || lowerText.includes('falla')) {
      autoReply = '📝 Para abrir una solicitud de servicio, por favor descríbenos brevemente el síntoma de tu equipo (ej. *Mi laptop Dell no da video y el ventilador gira al máximo*) y si prefieres atención *Remota*, *En Taller* o *Visita Presencial*. Nuestro sistema de IA realizará el triage de inmediato.';
    } else if (lowerText === '3' || lowerText.includes('presupuesto') || lowerText.includes('cotizacion')) {
      if (customer) {
        const quotes = billingService.getQuotes({ customerId: customer.id, status: 'SENT' });
        if (quotes.length > 0) {
          const q = quotes[0];
          autoReply = `📄 *Tienes una cotización pendiente (${q.quoteNumber}):*\n\n` +
            `• Total: *$${q.totalAmount.toFixed(2)} USD*\n` +
            `• Válida hasta: ${q.validUntil}\n\n` +
            `👉 Para aprobar este presupuesto en 1 clic, ingresa aquí: \n/portal/quote/${q.approvalToken}\n\nO responde *"APROBAR ${q.quoteNumber}"* por este medio.`;
        } else {
          autoReply = 'No tienes cotizaciones pendientes de aprobación en este momento.';
        }
      } else {
        autoReply = 'Por favor compártenos el número de tu cotización (ej. QTE-2026-00109) para gestionar tu aprobación.';
      }
    } else if (lowerText.startsWith('aprobar qte') || lowerText.includes('aprobar')) {
      const match = text.match(/QTE-\d{4}-\d{5}/i);
      if (match) {
        const quoteNumber = match[0].toUpperCase();
        const quote = db.prepare(`SELECT * FROM quotes WHERE UPPER(quote_number) = ?`).get(quoteNumber) as any;
        if (quote) {
          billingService.approveQuote(quote.id);
          autoReply = `✅ *¡Presupuesto ${quoteNumber} Aprobado con éxito!*\n\nTu equipo ha pasado inmediatamente a fase de reparación en laboratorio (*IN_REPAIR*). Te notificaremos en cuanto finalicen las pruebas de control de calidad.`;
        }
      }
    } else if (lowerText === '4' || lowerText.includes('rustdesk') || lowerText.includes('descargar')) {
      autoReply = `💻 *Descarga de Aplicación Oficial de Soporte Remoto:*\n\n` +
        `Descarga nuestro cliente RustDesk seguro preconfigurado en el siguiente enlace:\n` +
        (config.rustdesk.customClientUrl ? `📥 ${config.rustdesk.customClientUrl}\n\n` : `Un técnico te compartirá el enlace oficial de descarga.\n\n`) +
        `Una vez abierto, facilítanos tu ID de 9 dígitos para conectarnos con tu autorización.`;
    } else {
      // Use AI Engine RAG for intelligent conversational response
      const aiResult = await aiService.chatSupport(text, []);
      autoReply = `🤖 *Asistente TallerTI:*\n\n${aiResult.reply}`;
    }

    if (autoReply && config.whatsapp.autoReplyEnabled) {
      await this.sendMessage({
        phoneNumber: cleanPhone,
        content: autoReply,
        customerId: customer?.id
      });
    }

    return { inboundId, customer, replySent: autoReply };
  }

  async sendMessage(data: {
    phoneNumber: string;
    content: string;
    customerId?: string;
    ticketId?: string;
  }) {
    const cleanPhone = data.phoneNumber.replace(/\D/g, '');
    const id = uuidv4();

    db.prepare(`
      INSERT INTO whatsapp_messages (id, phone_number, direction, message_type, content, customer_id, ticket_id, status)
      VALUES (?, ?, 'OUTBOUND', 'TEXT', ?, ?, ?, 'DELIVERED')
    `).run(id, cleanPhone, data.content, data.customerId || null, data.ticketId || null);

    // Call Evolution API / Open-WA if active
    try {
      if (config.whatsapp.apiUrl && config.whatsapp.apiKey) {
        await fetch(`${config.whatsapp.apiUrl}/message/sendText/${config.whatsapp.instanceName}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': config.whatsapp.apiKey
          },
          body: JSON.stringify({
            number: cleanPhone,
            text: data.content
          }),
          signal: AbortSignal.timeout(5000)
        });
      }
    } catch (e) {
      // Mock / local simulation mode
    }

    const payload = {
      id,
      phoneNumber: cleanPhone,
      direction: 'OUTBOUND',
      content: data.content,
      createdAt: new Date().toISOString()
    };

    if (this.io) {
      this.io.emit('whatsapp:message', payload);
    }

    return payload;
  }

  getMessages(phoneNumber?: string) {
    let sql = `
      SELECT 
        m.id, m.phone_number as phoneNumber, m.direction, m.message_type as messageType,
        m.content, m.media_url as mediaUrl, m.customer_id as customerId,
        c.name as customerName, m.status, m.created_at as createdAt
      FROM whatsapp_messages m
      LEFT JOIN customers c ON m.customer_id = c.id
      WHERE 1=1
    `;
    const params: any[] = [];
    if (phoneNumber) {
      const clean = phoneNumber.replace(/\D/g, '');
      sql += ` AND m.phone_number LIKE ?`;
      params.push(`%${clean}%`);
    }
    sql += ` ORDER BY m.created_at ASC`;

    return db.prepare(sql).all(...params);
  }

  private translateState(state: string): string {
    const dict: Record<string, string> = {
      'INTAKE_PENDING_TRIAGE': 'Ingreso recibido / Pendiente de Triage',
      'DIAGNOSING': 'En Diagnóstico y Medición de Rieles',
      'WAITING_QUOTE_APPROVAL': 'Esperando Aprobación de Presupuesto',
      'WAITING_PARTS': 'Esperando Repuestos',
      'IN_REPAIR': 'En Reparación de Microelectrónica',
      'QUALITY_TESTING': 'Pruebas de Estrés y Control de Calidad',
      'READY_FOR_PICKUP': 'Listo para Entrega',
      'DELIVERED': 'Entregado al Cliente'
    };
    return dict[state] || state;
  }
}

export const whatsappService = new WhatsAppService();
