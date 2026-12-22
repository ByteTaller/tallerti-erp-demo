import { db } from '../../database/db.js';
import { config } from '../../config/index.js';

export class PortalService {
  getTrackingByToken(token: string) {
    const row = db.prepare(`
      SELECT 
        w.id, w.order_number as orderNumber, w.tracking_token as trackingToken,
        w.ticket_id as ticketId,
        t.ticket_number as ticketNumber, t.title as ticketTitle,
        a.brand as assetBrand, a.model as assetModel, a.serial_number as assetSerial,
        c.name as customerName,
        u.full_name as technicianName,
        w.initial_symptoms as initialSymptoms,
        w.aesthetic_condition_json as aestheticConditionJson,
        w.accessories_received_json as accessoriesReceivedJson,
        w.customer_signature_data as customerSignatureData,
        w.intake_photos_json as intakePhotosJson,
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
      WHERE w.tracking_token = ?
    `).get(token) as any;

    if (!row) return null;

    const quotes = db.prepare(`
      SELECT 
        id, quote_number as quoteNumber, subtotal, tax_amount as taxAmount,
        total_amount as totalAmount, status, approval_token as approvalToken,
        notes, valid_until as validUntil
      FROM quotes 
      WHERE work_order_id = ?
    `).all(row.id) as any[];

    // Define timeline progression
    const statesOrder = [
      'INTAKE_PENDING_TRIAGE',
      'DIAGNOSING',
      'WAITING_QUOTE_APPROVAL',
      'IN_REPAIR',
      'QUALITY_TESTING',
      'READY_FOR_PICKUP',
      'DELIVERED'
    ];

    const currentIndex = statesOrder.indexOf(row.currentState);

    const timeline = [
      { key: 'INTAKE_PENDING_TRIAGE', title: 'Recepción & Check-in', desc: 'Equipo ingresado e inspeccionado en laboratorio.', completed: currentIndex >= 0, active: currentIndex === 0 },
      { key: 'DIAGNOSING', title: 'Diagnóstico de Laboratorio', desc: 'Medición de rieles de poder e inspección de microelectrónica.', completed: currentIndex >= 1, active: currentIndex === 1 },
      { key: 'WAITING_QUOTE_APPROVAL', title: 'Presupuesto y Aprobación', desc: 'Cotización técnica enviada para validación del cliente.', completed: currentIndex >= 2, active: currentIndex === 2 },
      { key: 'IN_REPAIR', title: 'Reparación de Componentes', desc: 'Sustitución de componentes SMD/BGA y mantenimiento térmico.', completed: currentIndex >= 3, active: currentIndex === 3 },
      { key: 'QUALITY_TESTING', title: 'Control de Calidad & Estrés', desc: 'Pruebas de puertos, teclado, WiFi, pantalla y estrés térmico.', completed: currentIndex >= 4, active: currentIndex === 4 },
      { key: 'READY_FOR_PICKUP', title: 'Listo para Entrega', desc: 'Equipo empacado con sello de garantía listo en recepción.', completed: currentIndex >= 5, active: currentIndex === 5 },
      { key: 'DELIVERED', title: 'Entregado con Garantía', desc: 'Equipo entregado con certificado de garantía emitido.', completed: currentIndex >= 6, active: currentIndex === 6 }
    ];

    return {
      ...row,
      aestheticCondition: JSON.parse(row.aestheticConditionJson || '{}'),
      accessories: JSON.parse(row.accessoriesReceivedJson || '[]'),
      intakePhotos: JSON.parse(row.intakePhotosJson || '[]'),
      testResults: JSON.parse(row.testResultsJson || '{}'),
      timeline,
      quotes: quotes.map(q => ({
        ...q,
        items: db.prepare(`SELECT description, quantity, unit_price as unitPrice, total_price as totalPrice FROM quote_items WHERE quote_id = ?`).all(q.id)
      }))
    };
  }

  getDownloads() {
    return [
      {
        id: 'rustdesk-client',
        title: 'RustDesk Soporte Remoto Oficial (TallerTI)',
        description: 'Cliente ligero preconfigurado con el servidor Relay cifrado de TallerTI. No requiere instalación.',
        category: 'REMOTE_SUPPORT',
        version: '1.3.8',
        size: '18.4 MB',
        icon: 'Monitor',
        downloadUrl: config.rustdesk.customClientUrl,
        instructions: '1. Descarga y ejecuta la aplicación.\n2. Acepta los permisos de Windows.\n3. Comparte tu ID y contraseña temporal con nuestro técnico.'
      },
      {
        id: 'crystaldiskinfo',
        title: 'CrystalDiskInfo Portable (Salud de Disco)',
        description: 'Herramienta de diagnóstico para comprobar el estado de salud S.M.A.R.T. de discos duros y SSDs.',
        category: 'DIAGNOSTICS',
        version: '9.3.2',
        size: '5.2 MB',
        icon: 'HardDrive',
        downloadUrl: 'https://osdn.net/projects/crystaldiskinfo/downloads/79624/CrystalDiskInfo9_3_2.zip',
        instructions: 'Descomprime y ejecuta DiskInfo64.exe para ver si tu disco está en estado "Bueno", "Riesgo" o "Malo".'
      },
      {
        id: 'openhardwaremonitor',
        title: 'Open Hardware Monitor (Temperaturas & Voltajes)',
        description: 'Monitoriza en tiempo real las temperaturas de CPU, GPU y ventiladores de tu equipo.',
        category: 'DIAGNOSTICS',
        version: '0.9.6',
        size: '1.4 MB',
        icon: 'Cpu',
        downloadUrl: 'https://openhardwaremonitor.org/files/openhardwaremonitor-v0.9.6.zip',
        instructions: 'Ejecuta como administrador para supervisar temperaturas bajo carga.'
      }
    ];
  }

  getKnowledgeBaseFaqs() {
    return [
      {
        id: 'faq-1',
        category: 'REDES_Y_VPN',
        question: '¿Cómo conectar la VPN corporativa desde casa?',
        answer: '1. Abre el cliente OpenVPN o WireGuard proporcionado por TallerTI.\n2. Importa el archivo de perfil .ovpn o .conf que enviamos a tu correo.\n3. Ingresa tu usuario y contraseña institucional más el token 2FA de Authentik.'
      },
      {
        id: 'faq-2',
        category: 'MANTENIMIENTO',
        question: '¿Por qué mi laptop se calienta o el ventilador suena muy fuerte?',
        answer: 'La acumulación de polvo en los disipadores y la degradación de la pasta térmica después de 12-18 meses reducen la disipación. Recomendamos traer el equipo a mantenimiento térmico con compuesto de cambio de fase (PTM7950) para evitar daños en el procesador.'
      },
      {
        id: 'faq-3',
        category: 'GARANTIAS',
        question: '¿Qué cubre la garantía de reparación de microelectrónica?',
        answer: 'Todas nuestras reparaciones a nivel de placa base cuentan con 90 días de garantía total sobre los componentes sustituidos y mano de obra realizada, respaldadas por nuestro sello de seguridad inalterable.'
      }
    ];
  }
}

export const portalService = new PortalService();
