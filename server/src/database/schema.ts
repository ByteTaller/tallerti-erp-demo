import { db } from './db.js';

export function initializeDatabase() {
  db.exec(`
    -- 1. Usuarios y Autenticación RBAC
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('ADMIN', 'DISPATCHER', 'WORKSHOP_TECH', 'FIELD_TECH', 'BILLING', 'CLIENT')),
      phone TEXT,
      avatar_url TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 2. Clientes
    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      account_type TEXT NOT NULL CHECK (account_type IN ('INDIVIDUAL', 'COMPANY')),
      tax_id TEXT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      whatsapp_id TEXT,
      address TEXT,
      latitude REAL,
      longitude REAL,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 3. Dispositivos y Equipos de Clientes (Hardware Assets)
    CREATE TABLE IF NOT EXISTS customer_assets (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      asset_type TEXT NOT NULL, -- LAPTOP, PC_DESKTOP, SERVER, PRINTER, MOTHERBOARD, CONSOLE
      brand TEXT NOT NULL,
      model TEXT NOT NULL,
      serial_number TEXT UNIQUE,
      motherboard_code TEXT, -- LA-D871P, NM-A311, 820-00165, etc.
      specs_json TEXT DEFAULT '{}',
      bios_password TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    );

    -- 4. Tickets de Soporte & Field Service (FSM)
    CREATE TABLE IF NOT EXISTS tickets (
      id TEXT PRIMARY KEY,
      ticket_number TEXT UNIQUE NOT NULL,
      customer_id TEXT NOT NULL,
      asset_id TEXT,
      service_mode TEXT NOT NULL CHECK (service_mode IN ('REMOTE', 'ON_SITE', 'WORKSHOP')),
      priority TEXT NOT NULL CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')) DEFAULT 'MEDIUM',
      status TEXT NOT NULL CHECK (status IN (
        'OPEN', 'AI_TRIAGE', 'SCHEDULED', 'IN_PROGRESS', 
        'WAITING_CLIENT', 'IN_WORKSHOP', 'RESOLVED', 'CLOSED', 'CANCELLED'
      )) DEFAULT 'OPEN',
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      ai_classification_json TEXT DEFAULT '{}',
      assigned_tech_id TEXT,
      scheduled_for DATETIME,
      remote_session_code TEXT,
      remote_session_url TEXT,
      sla_response_due DATETIME,
      sla_resolution_due DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id),
      FOREIGN KEY (asset_id) REFERENCES customer_assets(id),
      FOREIGN KEY (assigned_tech_id) REFERENCES users(id)
    );

    -- Mensajes y Bitácora de Tickets
    CREATE TABLE IF NOT EXISTS ticket_messages (
      id TEXT PRIMARY KEY,
      ticket_id TEXT NOT NULL,
      sender_type TEXT NOT NULL CHECK (sender_type IN ('CUSTOMER', 'AGENT', 'SYSTEM', 'AI_BOT')),
      sender_id TEXT,
      message TEXT NOT NULL,
      attachments_json TEXT DEFAULT '[]',
      is_internal INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE
    );

    -- 5. Módulo de Taller Electrónico / Check-In de Laboratorio (Work Orders)
    CREATE TABLE IF NOT EXISTS workshop_work_orders (
      id TEXT PRIMARY KEY,
      order_number TEXT UNIQUE NOT NULL,
      ticket_id TEXT,
      asset_id TEXT NOT NULL,
      assigned_technician_id TEXT,
      tracking_token TEXT UNIQUE NOT NULL,
      
      -- Recepción / Check-In
      initial_symptoms TEXT NOT NULL,
      aesthetic_condition_json TEXT NOT NULL DEFAULT '{}',
      accessories_received_json TEXT NOT NULL DEFAULT '[]',
      customer_signature_data TEXT, -- Base64 PNG
      intake_photos_json TEXT NOT NULL DEFAULT '[]',
      
      -- Diagnóstico y Mediciones de Microelectrónica
      motherboard_model TEXT,
      power_rail_measurements_json TEXT DEFAULT '{}', -- {"19v": "19.2V (OK)", "3v3_alw": "0.2V (SHORT)", "5v_alw": "0V"}
      short_circuits_found_json TEXT DEFAULT '[]',
      diagnostic_summary TEXT,
      repair_action_taken TEXT,
      test_results_json TEXT DEFAULT '{}', -- { wifi: true, keyboard: true, battery: true, stress_test: true }
      
      current_state TEXT NOT NULL DEFAULT 'INTAKE_PENDING_TRIAGE' CHECK (current_state IN (
        'INTAKE_PENDING_TRIAGE', 'DIAGNOSING', 'WAITING_QUOTE_APPROVAL', 
        'WAITING_PARTS', 'IN_REPAIR', 'QUALITY_TESTING', 'READY_FOR_PICKUP', 'DELIVERED'
      )),
      estimated_completion_date DATE,
      warranty_days INTEGER DEFAULT 90,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (ticket_id) REFERENCES tickets(id),
      FOREIGN KEY (asset_id) REFERENCES customer_assets(id),
      FOREIGN KEY (assigned_technician_id) REFERENCES users(id)
    );

    -- 6. Base de Datos Técnica: Modelos de Motherboard, Esquemas y Boardviews
    CREATE TABLE IF NOT EXISTS motherboard_models (
      id TEXT PRIMARY KEY,
      code_name TEXT UNIQUE NOT NULL, -- LA-D871P, NM-A311, 820-00165, etc.
      brand TEXT NOT NULL,
      compatible_models TEXT,
      power_rails_reference_json TEXT DEFAULT '{}', -- Standard expected coil voltages & diode mode drops
      boardview_elements_json TEXT DEFAULT '[]', -- Interactive visual coordinates for boardview
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS hardware_schematics (
      id TEXT PRIMARY KEY,
      motherboard_id TEXT NOT NULL,
      file_name TEXT NOT NULL,
      file_type TEXT NOT NULL CHECK (file_type IN ('PDF_SCHEMATIC', 'BOARDVIEW_BRD', 'BOARDVIEW_CAD', 'BOARDVIEW_FZ', 'BIOS_BIN')),
      file_path TEXT NOT NULL,
      file_size_bytes INTEGER NOT NULL,
      version TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (motherboard_id) REFERENCES motherboard_models(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS hardware_fault_solutions (
      id TEXT PRIMARY KEY,
      motherboard_id TEXT NOT NULL,
      symptom_title TEXT NOT NULL,
      symptom_description TEXT NOT NULL,
      faulty_components TEXT NOT NULL, -- PU401, PC412, ITE IT8586E, etc.
      solution_steps TEXT NOT NULL,
      verified_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (motherboard_id) REFERENCES motherboard_models(id) ON DELETE CASCADE
    );

    -- 7. Inventario y Repuestos
    CREATE TABLE IF NOT EXISTS inventory_items (
      id TEXT PRIMARY KEY,
      sku TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL, -- INTEGRATED_CIRCUIT, SCREEN, BATTERY, RAM, SSD, EQUIPMENT, ACCESSORY
      cost_price REAL NOT NULL,
      sale_price REAL NOT NULL,
      stock_main INTEGER NOT NULL DEFAULT 0,
      stock_workshop INTEGER NOT NULL DEFAULT 0,
      stock_van_1 INTEGER NOT NULL DEFAULT 0,
      stock_van_2 INTEGER NOT NULL DEFAULT 0,
      min_stock_alert INTEGER NOT NULL DEFAULT 2,
      location_bin TEXT,
      compatibility_notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 8. Cotizaciones y Facturación
    CREATE TABLE IF NOT EXISTS quotes (
      id TEXT PRIMARY KEY,
      quote_number TEXT UNIQUE NOT NULL,
      customer_id TEXT NOT NULL,
      work_order_id TEXT,
      ticket_id TEXT,
      subtotal REAL NOT NULL,
      tax_amount REAL NOT NULL,
      total_amount REAL NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('DRAFT', 'SENT', 'APPROVED', 'REJECTED', 'INVOICED')) DEFAULT 'DRAFT',
      approval_token TEXT UNIQUE,
      approved_at DATETIME,
      rejection_reason TEXT,
      notes TEXT,
      valid_until DATE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id),
      FOREIGN KEY (work_order_id) REFERENCES workshop_work_orders(id),
      FOREIGN KEY (ticket_id) REFERENCES tickets(id)
    );

    CREATE TABLE IF NOT EXISTS quote_items (
      id TEXT PRIMARY KEY,
      quote_id TEXT NOT NULL,
      item_type TEXT NOT NULL CHECK (item_type IN ('LABOR', 'PART', 'SERVICE', 'EQUIPMENT')),
      description TEXT NOT NULL,
      inventory_item_id TEXT,
      quantity REAL NOT NULL DEFAULT 1,
      unit_price REAL NOT NULL,
      total_price REAL NOT NULL,
      FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE,
      FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id)
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      invoice_number TEXT UNIQUE NOT NULL,
      customer_id TEXT NOT NULL,
      quote_id TEXT,
      subscription_id TEXT,
      total_amount REAL NOT NULL,
      paid_amount REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL CHECK (status IN ('UNPAID', 'PARTIALLY_PAID', 'PAID', 'CANCELLED')) DEFAULT 'UNPAID',
      payment_method TEXT,
      due_date DATE NOT NULL,
      paid_at DATETIME,
      pdf_path TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id),
      FOREIGN KEY (quote_id) REFERENCES quotes(id)
    );

    -- 9. Suscripciones y Planes
    CREATE TABLE IF NOT EXISTS subscription_plans (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      code TEXT UNIQUE NOT NULL,
      description TEXT,
      monthly_fee REAL NOT NULL,
      included_remote_hours INTEGER NOT NULL DEFAULT 0,
      included_onsite_visits INTEGER NOT NULL DEFAULT 0,
      parts_discount_pct REAL NOT NULL DEFAULT 0,
      priority_sla_hours INTEGER NOT NULL DEFAULT 4,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL,
      plan_id TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('ACTIVE', 'PAST_DUE', 'CANCELLED', 'PAUSED')) DEFAULT 'ACTIVE',
      current_period_start DATE NOT NULL,
      current_period_end DATE NOT NULL,
      remaining_remote_hours REAL NOT NULL,
      remaining_onsite_visits INTEGER NOT NULL,
      auto_renew INTEGER NOT NULL DEFAULT 1,
      payment_token TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id),
      FOREIGN KEY (plan_id) REFERENCES subscription_plans(id)
    );

    -- 10. WhatsApp Gateway Messages & Sessions
    CREATE TABLE IF NOT EXISTS whatsapp_messages (
      id TEXT PRIMARY KEY,
      phone_number TEXT NOT NULL,
      direction TEXT NOT NULL CHECK (direction IN ('INBOUND', 'OUTBOUND')),
      message_type TEXT NOT NULL, -- TEXT, IMAGE, AUDIO, LOCATION, BUTTON_RESPONSE
      content TEXT,
      media_url TEXT,
      customer_id TEXT,
      ticket_id TEXT,
      status TEXT NOT NULL DEFAULT 'DELIVERED',
      raw_payload TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 11. Auditoría Inmutable
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      old_values_json TEXT,
      new_values_json TEXT,
      ip_address TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 12. Configuración General de la Empresa y Personalización de Temas
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );


    -- 13. CRM de Ventas: leads, pipeline, recordatorios y campañas (borrador manual)
    CREATE TABLE IF NOT EXISTS crm_leads (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      company TEXT,
      email TEXT,
      phone TEXT,
      whatsapp TEXT,
      source TEXT NOT NULL DEFAULT 'MANUAL',
      stage TEXT NOT NULL DEFAULT 'NEW' CHECK (stage IN ('NEW','CONTACTED','QUALIFIED','PROPOSAL','NEGOTIATION','WON','LOST')),
      estimated_value REAL NOT NULL DEFAULT 0,
      probability INTEGER NOT NULL DEFAULT 10 CHECK (probability BETWEEN 0 AND 100),
      owner_id TEXT,
      next_follow_up_at DATETIME,
      notes TEXT,
      converted_customer_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (owner_id) REFERENCES users(id),
      FOREIGN KEY (converted_customer_id) REFERENCES customers(id)
    );
    CREATE TABLE IF NOT EXISTS crm_activities (
      id TEXT PRIMARY KEY,
      lead_id TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'NOTE' CHECK (type IN ('NOTE','CALL','EMAIL','WHATSAPP','MEETING','TASK')),
      subject TEXT NOT NULL,
      body TEXT,
      due_at DATETIME,
      completed_at DATETIME,
      created_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (lead_id) REFERENCES crm_leads(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS crm_campaigns (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      audience_stage TEXT,
      template TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','READY','ARCHIVED')),
      created_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS crm_message_drafts (
      id TEXT PRIMARY KEY,
      campaign_id TEXT,
      lead_id TEXT NOT NULL,
      phone TEXT,
      body TEXT NOT NULL,
      wa_link TEXT,
      status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','COPIED','SENT_MANUALLY','DISCARDED')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (campaign_id) REFERENCES crm_campaigns(id) ON DELETE SET NULL,
      FOREIGN KEY (lead_id) REFERENCES crm_leads(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_crm_leads_stage ON crm_leads(stage);
    CREATE INDEX IF NOT EXISTS idx_crm_leads_followup ON crm_leads(next_follow_up_at);
    CREATE INDEX IF NOT EXISTS idx_crm_activities_due ON crm_activities(due_at);

    -- Índices para alto rendimiento en búsquedas
    CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);
    CREATE INDEX IF NOT EXISTS idx_tickets_customer ON tickets(customer_id);
    CREATE INDEX IF NOT EXISTS idx_workshop_token ON workshop_work_orders(tracking_token);
    CREATE INDEX IF NOT EXISTS idx_quotes_token ON quotes(approval_token);
    CREATE INDEX IF NOT EXISTS idx_inventory_sku ON inventory_items(sku);
    CREATE INDEX IF NOT EXISTS idx_whatsapp_phone ON whatsapp_messages(phone_number);
  `);

  // Seguridad: cualquier clave BIOS guardada en texto plano por versiones viejas se elimina.
  // Solo se conserva el formato cifrado enc:v1: (ver security/secret-box.ts).
  try { db.exec("UPDATE customer_assets SET bios_password = NULL WHERE bios_password IS NOT NULL AND bios_password NOT LIKE 'enc:v1:%'"); } catch { /* tabla aún no existe en primer arranque */ }
  console.log('✅ Base de datos inicializada con éxito.');
}
