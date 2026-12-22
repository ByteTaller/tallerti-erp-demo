import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { db } from './db.js';
import { initializeDatabase } from './schema.js';

export function seedDatabase(opts: { forceDemo?: boolean; demoPassword?: string } = {}) {
  initializeDatabase();
  // Sin SEED_DEMO=true no se crea ningún usuario ni dato de demostración.
  if (!opts.forceDemo && process.env.SEED_DEMO !== 'true') return;
  const demoPassword = opts.demoPassword || process.env.SEED_DEMO_PASSWORD || '';
  if (demoPassword.length < 12) {
    throw new Error('SEED_DEMO_PASSWORD (mín. 12 caracteres) es obligatorio para sembrar la demo. No hay contraseñas por defecto.');
  }

  const userCount = (db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number }).count;
  if (userCount > 0) {
    console.log('⚡ La base de datos ya contiene datos. Omitiendo seed.');
    return;
  }

  console.log('🌱 Inicializando datos de demostración para TallerTI ERP...');

  const passwordHash = bcrypt.hashSync(demoPassword, 10);
  const techPassHash = passwordHash;

  // 1. Insertar Usuarios
  const adminId = 'usr-admin-001';
  const workshopTechId = 'usr-tech-001';
  const fieldTechId = 'usr-tech-002';
  const dispatcherId = 'usr-disp-001';
  const clientUserId = 'usr-client-001';

  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (id, username, email, password_hash, full_name, role, phone, avatar_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertUser.run(adminId, 'admin', 'admin@example.invalid', passwordHash, 'Admin Demo (ficticio)', 'ADMIN', '+1 555 010 0187', null);
  insertUser.run(workshopTechId, 'carlos.tech', 'tecnico.taller@example.invalid', techPassHash, 'Técnico Taller Demo (ficticio)', 'WORKSHOP_TECH', '+1 555 010 0141', null);
  insertUser.run(fieldTechId, 'jorge.campo', 'tecnico.campo@example.invalid', techPassHash, 'Técnico Campo Demo (ficticio)', 'FIELD_TECH', '+1 555 010 0180', null);
  insertUser.run(dispatcherId, 'maria.mesa', 'despacho@example.invalid', techPassHash, 'Despacho Demo (ficticio)', 'DISPATCHER', '+1 555 010 0143', null);
  insertUser.run(clientUserId, 'cliente.demo', 'contacto@empresa-ejemplo.invalid', passwordHash, 'Cliente Demo (ficticio)', 'CLIENT', '+1 555 010 0177', null);

  // 2. Insertar Clientes
  const custInnovaId = 'cust-innovatech-001';
  const custDoctorId = 'cust-roberto-002';
  const custColegioId = 'cust-colegio-003';

  const insertCustomer = db.prepare(`
    INSERT OR IGNORE INTO customers (id, account_type, tax_id, name, email, phone, whatsapp_id, address, latitude, longitude, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertCustomer.run(custInnovaId, 'COMPANY', 'DEMO-TAX-001', 'Empresa Ejemplo S.A. (ficticia)', 'contacto@empresa-ejemplo.invalid', '+1 555 010 0177', '15550100129', 'Dirección ficticia 100, Ciudad Ejemplo', 0, 0, 'Cliente corporativo con suscripción Plan Gold. 25 PCs en sede.');
  insertCustomer.run(custDoctorId, 'INDIVIDUAL', 'DEMO-TAX-002', 'Cliente Individual Ejemplo (ficticio)', 'individual@ejemplo.invalid', '+1 555 010 0180', '15550100185', 'Dirección ficticia 200, Ciudad Ejemplo', 0, 0, 'Médico radiólogo. Requiere alta fidelidad en pantallas.');
  insertCustomer.run(custColegioId, 'COMPANY', 'DEMO-TAX-003', 'Institución Ejemplo (ficticia)', 'sistemas@institucion-ejemplo.invalid', '+1 555 010 0126', '15550100146', 'Dirección ficticia 300, Ciudad Ejemplo', 0, 0, 'Laboratorio con 40 equipos.');

  // 3. Insertar Activos / Equipos de Clientes
  const assetDellId = 'ast-dell-001';
  const assetLenovoId = 'ast-lenovo-002';
  const assetMacId = 'ast-mac-003';

  const insertAsset = db.prepare(`
    INSERT OR IGNORE INTO customer_assets (id, customer_id, asset_type, brand, model, serial_number, motherboard_code, specs_json, bios_password)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertAsset.run(assetDellId, custInnovaId, 'LAPTOP', 'Dell', 'Latitude 5490', 'DEMO-SERIAL-001', 'LA-D871P', JSON.stringify({ cpu: 'Intel Core i7-8650U', ram: '16GB DDR4', storage: '512GB NVMe', display: '14" FHD IPS' }), null);
  insertAsset.run(assetLenovoId, custDoctorId, 'LAPTOP', 'Lenovo', 'IdeaPad 320-15IKB', 'DEMO-SERIAL-002', 'NM-A311', JSON.stringify({ cpu: 'Intel Core i5-7200U', ram: '8GB DDR4', storage: '1TB HDD', display: '15.6" HD' }), '');
  insertAsset.run(assetMacId, custInnovaId, 'LAPTOP', 'Apple', 'MacBook Pro 13" Retina 2015', 'DEMO-SERIAL-003', '820-00165', JSON.stringify({ cpu: 'Intel Core i5 2.7GHz', ram: '8GB LPDDR3', storage: '256GB SSD' }), '');

  // 4. Base Técnica: Motherboards, Esquemáticos y Boardviews
  const mbDellId = 'mb-dell-la-d871p';
  const mbLenovoId = 'mb-lenovo-nm-a311';
  const mbMacId = 'mb-mac-820-00165';

  const insertMb = db.prepare(`
    INSERT OR IGNORE INTO motherboard_models (id, code_name, brand, compatible_models, power_rails_reference_json, boardview_elements_json)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  // Simulación de elementos gráficos interactivos para el visor de Boardview
  const boardviewDell = [
    { id: 'DC_JACK', name: 'PJ1 (DC-IN Jack)', type: 'CONNECTOR', x: 45, y: 35, width: 30, height: 25, voltage: '+19.5V_DCIN', diodeDrop: '0.520V', pins: 5, side: 'TOP' },
    { id: 'PQ701', name: 'PQ701 (1st Input MOSFET)', type: 'MOSFET', x: 95, y: 40, width: 22, height: 18, voltage: '+19.5V_CHG', diodeDrop: '0.510V', pins: 8, side: 'TOP' },
    { id: 'PQ702', name: 'PQ702 (2nd Input MOSFET)', type: 'MOSFET', x: 135, y: 40, width: 22, height: 18, voltage: '+19.5V_BATT', diodeDrop: '0.510V', pins: 8, side: 'TOP' },
    { id: 'PR701', name: 'PR701 (Current Sense Resistor)', type: 'RESISTOR', x: 175, y: 42, width: 25, height: 12, voltage: '+19.5V_SYSTEM', diodeDrop: '0.505V', pins: 2, side: 'TOP' },
    { id: 'PU401', name: 'PU401 (SY8286BRAC - 3.3V Step Down)', type: 'IC', x: 110, y: 130, width: 32, height: 32, voltage: '+3VALWP', diodeDrop: '0.380V (Normal) / 0.012V (Short)', pins: 20, side: 'TOP' },
    { id: 'PL401', name: 'PL401 (3.3V ALW Inductor)', type: 'COIL', x: 160, y: 135, width: 28, height: 28, voltage: '+3VALW', diodeDrop: '0.380V', pins: 2, side: 'TOP' },
    { id: 'PC412', name: 'PC412 (10uF 0805 Filter Cap)', type: 'CAPACITOR', x: 200, y: 140, width: 14, height: 10, voltage: '+3VALWP', diodeDrop: '0.005V (SHORT FRECUENTE)', pins: 2, side: 'TOP' },
    { id: 'PU501', name: 'PU501 (SY8286CRAC - 5V Step Down)', type: 'IC', x: 260, y: 130, width: 32, height: 32, voltage: '+5VALWP', diodeDrop: '0.450V', pins: 20, side: 'TOP' },
    { id: 'PL501', name: 'PL501 (5V ALW Inductor)', type: 'COIL', x: 310, y: 135, width: 28, height: 28, voltage: '+5VALW', diodeDrop: '0.450V', pins: 2, side: 'TOP' },
    { id: 'UE1', name: 'MEC1416-NU (Super I/O EC)', type: 'IC', x: 180, y: 220, width: 55, height: 55, voltage: '+3VALW_EC', diodeDrop: '0.410V', pins: 128, side: 'TOP' },
    { id: 'UC1', name: 'W25Q128FV (SPI BIOS ROM)', type: 'IC', x: 260, y: 230, width: 24, height: 20, voltage: '+3.3V_SPI', diodeDrop: '0.540V', pins: 8, side: 'TOP' },
    { id: 'CPU_SOC', name: 'Intel Kaby Lake-R SOC (CPU+PCH)', type: 'BGA', x: 380, y: 160, width: 90, height: 90, voltage: '+VCC_CORE', diodeDrop: '0.045V (Baja impedancia normal)', pins: 1515, side: 'TOP' },
  ];

  insertMb.run(
    mbDellId, 'LA-D871P', 'Dell', 'Dell Latitude 5490, Latitude 5495',
    JSON.stringify({
      '+19.5V_DCIN': { expectedVolts: 19.5, minDiodeDrop: 0.480, maxDiodeDrop: 0.550, coil: 'N/A' },
      '+3VALWP': { expectedVolts: 3.3, minDiodeDrop: 0.350, maxDiodeDrop: 0.420, coil: 'PL401' },
      '+5VALWP': { expectedVolts: 5.0, minDiodeDrop: 0.420, maxDiodeDrop: 0.490, coil: 'PL501' },
      '+1.2V_DDR4': { expectedVolts: 1.2, minDiodeDrop: 0.280, maxDiodeDrop: 0.340, coil: 'PL601' },
      '+VCC_CORE': { expectedVolts: 0.95, minDiodeDrop: 0.035, maxDiodeDrop: 0.065, coil: 'PL901, PL902' }
    }),
    JSON.stringify(boardviewDell)
  );

  insertMb.run(
    mbLenovoId, 'NM-A311', 'Lenovo', 'Lenovo IdeaPad 320-15IKB, 320-14IKB',
    JSON.stringify({
      '+20V_DCIN': { expectedVolts: 20.0, minDiodeDrop: 0.490, coil: 'N/A' },
      '+3VALW': { expectedVolts: 3.3, minDiodeDrop: 0.370, coil: 'PL301' },
      '+5VALW': { expectedVolts: 5.0, minDiodeDrop: 0.430, coil: 'PL302' }
    }),
    JSON.stringify([])
  );

  insertMb.run(
    mbMacId, '820-00165', 'Apple', 'MacBook Air 13" A1466 (2015-2017)',
    JSON.stringify({
      'PPBUS_G3H': { expectedVolts: 8.6, minDiodeDrop: 0.410, coil: 'L7130' },
      'PP3V42_G3H': { expectedVolts: 3.42, minDiodeDrop: 0.330, coil: 'L6995' },
      'PPVRTC_G3H': { expectedVolts: 3.3, minDiodeDrop: 0.480, coil: 'N/A' },
      'PP5V_S5': { expectedVolts: 5.0, minDiodeDrop: 0.410, coil: 'L7560' }
    }),
    JSON.stringify([])
  );

  // 5. Fallas Comunes y Soluciones
  const insertFault = db.prepare(`
    INSERT OR IGNORE INTO hardware_fault_solutions (id, motherboard_id, symptom_title, symptom_description, faulty_components, solution_steps, verified_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  insertFault.run(
    uuidv4(), mbDellId,
    'No Enciende - Consumo 0.02A fijo en fuente regulada',
    'El equipo no responde al botón de encendido. La fuente de laboratorio indica 19.5V con 0.02A (20mA). Al medir PL401, el voltaje cae a 0.2V con impedancia de 3 ohms a tierra.',
    'PC412 (Capacitor cerámico SMD 0805 10uF 25V) / PU401 (SY8286BRAC)',
    '1. Desoldar bobina PL401 para aislar si el corto está del lado del generador (PU401) o de la carga.\n2. Inyectar 1.5V (límite 2A) en la línea +3VALWP.\n3. Mediante cámara térmica o alcohol isopropílico se evidencia que PC412 hierve de inmediato.\n4. Reemplazar PC412 por capacitor cerámico 10uF 25V X7R.\n5. Verificar que la impedancia suba a >400 ohms y probar encendido.',
    'Técnico Demo (ficticio)'
  );

  insertFault.run(
    uuidv4(), mbDellId,
    'Reinicios aleatorios bajo carga gráfica',
    'La laptop se apaga repentinamente al reproducir video 4K o correr pruebas de estrés GPU/CPU.',
    'Disipador obstruido + Pasta térmica seca + MOSFET PQ901 con fuga térmica',
    '1. Limpieza ultrasónica de ductos de cobre del disipador.\n2. Reemplazo de thermal pads por Honeywell PTM7950.\n3. Resoldado de terminales de potencia de fase CPU.',
    'Técnico Demo (ficticio)'
  );

  // 6. Inventario Inicial de Repuestos y Equipos
  const insertItem = db.prepare(`
    INSERT OR IGNORE INTO inventory_items (id, sku, name, category, cost_price, sale_price, stock_main, stock_workshop, stock_van_1, stock_van_2, min_stock_alert, location_bin, compatibility_notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const itemCapId = 'inv-cap-10uf';
  const itemIcId = 'inv-ic-sy8286b';
  const itemSsdId = 'inv-ssd-1tb';
  const itemThermalId = 'inv-ptm7950';

  insertItem.run(itemCapId, 'CAP-SMD-0805-10UF', 'Capacitor Cerámico SMD 0805 10uF 25V X7R (Tira x 50)', 'INTEGRATED_CIRCUIT', 2.50, 15.00, 120, 45, 10, 10, 20, 'EST-A-04', 'Universal para filtrado rieles 3.3V y 5V');
  insertItem.run(itemIcId, 'IC-SY8286BRAC-QFN', 'Integrado Regulador Step-Down SY8286BRAC (AWV)', 'INTEGRATED_CIRCUIT', 3.80, 25.00, 15, 8, 2, 0, 5, 'EST-B-12', 'Dell Latitude 5480, 5490, 7490');
  insertItem.run(itemSsdId, 'SSD-NVME-1TB-KNG', 'SSD Kingston NV2 1TB PCIe 4.0 NVMe M.2', 'SSD', 48.00, 79.00, 25, 6, 4, 3, 5, 'EST-C-01', 'Compatible con todas las laptops M.2 2280');
  insertItem.run(itemThermalId, 'PAD-HONEYWELL-PTM7950', 'Almohadilla Térmica de Cambio de Fase Honeywell PTM7950 (40x80mm)', 'ACCESSORY', 6.00, 18.00, 40, 15, 5, 5, 10, 'EST-A-01', 'Excelente conductividad térmica para laptops gaming y workstations');

  // 7. Planes de Suscripción
  const planGoldId = 'plan-gold-corp';
  const planSilverId = 'plan-silver-pyme';

  const insertPlan = db.prepare(`
    INSERT OR IGNORE INTO subscription_plans (id, name, code, description, monthly_fee, included_remote_hours, included_onsite_visits, parts_discount_pct, priority_sla_hours)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertPlan.run(planGoldId, 'Plan Gold Corporativo', 'PLAN-GOLD-2026', 'Soporte TI ilimitado L1/L2, 15 horas de soporte remoto avanzado, 4 visitas presenciales al mes y 15% de descuento en repuestos.', 280.00, 15, 4, 15.0, 2);
  insertPlan.run(planSilverId, 'Plan Silver PYME', 'PLAN-SILVER-2026', 'Soporte remoto para hasta 10 puestos de trabajo, 6 horas de soporte remoto mensual y 1 visita preventiva.', 120.00, 6, 1, 10.0, 4);

  // Suscripción de la empresa ejemplo
  const insertSub = db.prepare(`
    INSERT OR IGNORE INTO subscriptions (id, customer_id, plan_id, status, current_period_start, current_period_end, remaining_remote_hours, remaining_onsite_visits, auto_renew)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertSub.run(uuidv4(), custInnovaId, planGoldId, 'ACTIVE', '2026-09-01', '2026-09-30', 12.5, 3, 1);

  // 8. Tickets de Ejemplo
  const ticket1Id = 'tck-2026-00084';
  const ticket2Id = 'tck-2026-00085';

  const insertTicket = db.prepare(`
    INSERT OR IGNORE INTO tickets (id, ticket_number, customer_id, asset_id, service_mode, priority, status, title, description, ai_classification_json, assigned_tech_id, scheduled_for, remote_session_code, remote_session_url, sla_response_due, sla_resolution_due)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertTicket.run(
    ticket1Id, 'TCK-2026-00084', custInnovaId, assetDellId, 'WORKSHOP', 'HIGH', 'IN_WORKSHOP',
    'Laptop Dell 5490 no enciende tras tormenta eléctrica',
    'El equipo estaba conectado al cargador durante tormenta. Se apagó repentinamente y no da luces de carga ni enciende.',
    JSON.stringify({
      category: 'HARDWARE_MICROELECTRONICS',
      urgency: 'HIGH',
      likely_root_cause: 'Short circuit on primary 19V rail or 3.3V ALW circuit',
      estimated_repair_time_hours: 2.5,
      suggested_technician_skills: ['SMD Soldering', 'Oscilloscope Diagnosis', 'Schematics Analysis']
    }),
    workshopTechId, null, null, null, '2026-09-07 15:00:00', '2026-09-08 18:00:00'
  );

  insertTicket.run(
    ticket2Id, 'TCK-2026-00085', custDoctorId, assetLenovoId, 'REMOTE', 'MEDIUM', 'SCHEDULED',
    'Configuración de acceso remoto PACS y lentitud general',
    'Requiere conexión segura VPN a la clínica y limpieza de temporales en Windows 11.',
    JSON.stringify({
      category: 'SOFTWARE_SYSTEMS',
      urgency: 'MEDIUM',
      estimated_repair_time_hours: 1.0
    }),
    fieldTechId, '2026-09-07 16:30:00', 'DEMO-REMOTE-001', '', '2026-09-07 17:00:00', '2026-09-07 19:00:00'
  );

  // 9. Orden de Trabajo en Taller con Check-In y Firma
  const workOrder1Id = 'wrk-2026-00512';
  const insertOrder = db.prepare(`
    INSERT OR IGNORE INTO workshop_work_orders (
      id, order_number, ticket_id, asset_id, assigned_technician_id, tracking_token,
      initial_symptoms, aesthetic_condition_json, accessories_received_json, customer_signature_data,
      motherboard_model, power_rail_measurements_json, short_circuits_found_json, diagnostic_summary,
      repair_action_taken, current_state, warranty_days
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertOrder.run(
    workOrder1Id, 'WRK-2026-00512', ticket1Id, assetDellId, workshopTechId, 'DEMO-TRACKING-TOKEN-001',
    'Equipo no enciende, no carga batería. Sin signos de vida.',
    JSON.stringify({ scratches: true, screenCracked: false, missingScrews: ['inferior_derecho'], dents: false }),
    JSON.stringify(['Cargador Original Dell 65W Punta Redonda', 'Funda acolchada negra']),
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="60"><path d="M10 40 Q 50 10 90 35 T 180 20" fill="none" stroke="%230ea5e9" stroke-width="3"/></svg>',
    'LA-D871P',
    JSON.stringify({
      '+19.5V_DCIN': '19.48V (CORRECTO)',
      '+3VALWP': '0.18V (CORTO A TIERRA - 2.8 Ohms)',
      '+5VALWP': '0.00V (INHIBIDO POR FALTA DE 3.3V)',
      '+VCC_CORE': '0.00V'
    }),
    JSON.stringify([
      { component: 'PC412', rail: '+3VALWP', test: 'Inyección de 1.2V 1.8A revela disipación térmica intensa' }
    ]),
    'Se confirma cortocircuito franco en la etapa de potencia Always-On de 3.3V ocasionado por capacitor de filtrado PC412 averiado tras pico de tensión.',
    'Reemplazado capacitor PC412 por cerámico 10uF 25V X7R de alta calidad. Mantenimiento del sistema de disipación con compuesto térmico Honeywell PTM7950.',
    'DIAGNOSING', 90
  );

  // 10. Cotización Generada
  const quote1Id = 'qte-2026-00109';
  const insertQuote = db.prepare(`
    INSERT OR IGNORE INTO quotes (id, quote_number, customer_id, work_order_id, ticket_id, subtotal, tax_amount, total_amount, status, approval_token, notes, valid_until)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertQuote.run(
    quote1Id, 'QTE-2026-00109', custInnovaId, workOrder1Id, ticket1Id,
    55.00, 10.45, 65.45, 'SENT', 'DEMO-APPROVAL-TOKEN-001',
    'Incluye reparación de microelectrónica a nivel de componente en placa base LA-D871P, reemplazo de componentes SMD y mantenimiento térmico integral.',
    '2026-09-15'
  );

  const insertQuoteItem = db.prepare(`
    INSERT OR IGNORE INTO quote_items (id, quote_id, item_type, description, inventory_item_id, quantity, unit_price, total_price)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertQuoteItem.run(uuidv4(), quote1Id, 'LABOR', 'Mano de obra especializada en microelectrónica y reparación de placa base', null, 1, 45.00, 45.00);
  insertQuoteItem.run(uuidv4(), quote1Id, 'PART', 'Capacitor Cerámico SMD 10uF 25V X7R Grado Industrial', itemCapId, 1, 5.00, 5.00);
  insertQuoteItem.run(uuidv4(), quote1Id, 'SERVICE', 'Mantenimiento térmico profundo con Honeywell PTM7950', itemThermalId, 1, 5.00, 5.00);

  const insertLead = db.prepare(`INSERT OR IGNORE INTO crm_leads (id,name,company,email,phone,whatsapp,source,stage,estimated_value,probability,owner_id,next_follow_up_at,notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  insertLead.run('lead-demo-001','Ana Ejemplo (ficticia)','Taller Ejemplo LLC','ana@ejemplo.invalid','+1 555 010 0111','15550100111','REFERIDO','NEW',145,10,dispatcherId,new Date(Date.now()+86400000).toISOString(),'Lead ficticio de demostración.');
  insertLead.run('lead-demo-002','Bruno Ejemplo (ficticio)','Oficina Ejemplo Inc','bruno@ejemplo.invalid','+1 555 010 0122','15550100122','WEB','QUALIFIED',225,40,dispatcherId,new Date(Date.now()+2*86400000).toISOString(),'Interés ficticio en iguala Empresarial.');
  insertLead.run('lead-demo-003','Carmen Ejemplo (ficticia)',null,'carmen@ejemplo.invalid','+1 555 010 0133','15550100133','WHATSAPP','PROPOSAL',145,60,dispatcherId,new Date(Date.now()+3*86400000).toISOString(),'Propuesta ficticia enviada (demo).');
  db.prepare(`INSERT OR IGNORE INTO crm_activities (id,lead_id,type,subject,due_at,created_by) VALUES (?,?,?,?,?,?)`)
    .run('act-demo-001','lead-demo-001','CALL','Llamada de seguimiento (demo ficticia)',new Date(Date.now()+86400000).toISOString(),dispatcherId);
  console.log('✅ Base de datos poblada con datos FICTICIOS de demostración.');
}

if (process.argv[1]?.endsWith('seed.ts') || process.argv[1]?.endsWith('seed.js')) {
  seedDatabase();
}
