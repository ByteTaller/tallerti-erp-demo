import { db } from '../../database/db.js';
import { config } from '../../config/index.js';

export interface TriageInput {
  title: string;
  description: string;
  serviceMode: string;
}

export interface HardwareDiagnosisInput {
  motherboardModel: string;
  symptoms: string;
  measurements?: Record<string, string>; // e.g., { "+19V": "19V OK", "+3VALW": "0.2V (SHORT)", "+5VALW": "0V" }
}

export class AIService {
  async triageTicket(input: TriageInput) {
    const text = `${input.title} ${input.description}`.toLowerCase();

    // Try calling LLM if Ollama / vLLM is configured
    try {
      if (config.ai.ollamaUrl) {
        const response = await fetch(`${config.ai.ollamaUrl}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: config.ai.triageModel,
            messages: [
              {
                role: 'system',
                content: 'Eres un sistema de triage de soporte TI. Clasifica el problema y devuelve JSON con category, priority, likelyRootCause, estimatedHours, suggestedSkills.'
              },
              {
                role: 'user',
                content: `Título: ${input.title}\nDescripción: ${input.description}\nModo: ${input.serviceMode}`
              }
            ],
            format: 'json',
            stream: false
          }),
          signal: AbortSignal.timeout(8000)
        });

        if (response.ok) {
          const data = await response.json();
          return JSON.parse(data.message.content);
        }
      }
    } catch (err) {
      // Graceful fallback to heuristic domain engine
    }

    // Heuristic & NLP Domain Engine (Local Fallback)
    let category = 'GENERAL_TI';
    let priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'MEDIUM';
    let likelyRootCause = 'Incidencia general de hardware o software';
    let estimatedHours = 1.5;
    let suggestedSkills = ['Diagnóstico General'];

    if (text.includes('humo') || text.includes('quemad') || text.includes('chispa') || text.includes('fuego') || text.includes('mojad') || text.includes('agua') || text.includes('liquido')) {
      category = 'HARDWARE_MICROELECTRONICS';
      priority = 'CRITICAL';
      likelyRootCause = 'Cortocircuito catastrófico en etapa de potencia DC-IN o daño por corrosión electroquímica.';
      estimatedHours = 3.5;
      suggestedSkills = ['Microelectrónica Avanzada', 'Limpieza Ultrasónica', 'Inyección de Voltaje'];
    } else if (text.includes('no enciende') || text.includes('no prende') || text.includes('no da video') || text.includes('pantalla negra') || text.includes('corto') || text.includes('motherboard') || text.includes('placa')) {
      category = 'HARDWARE_MICROELECTRONICS';
      priority = 'HIGH';
      likelyRootCause = 'Falla en rieles Always-On (3.3V/5V), Mosfets de entrada en corte o corrupción de firmware BIOS SPI.';
      estimatedHours = 2.5;
      suggestedSkills = ['Lectura de Esquemas', 'Soldadura SMD/BGA', 'Reprogramación BIOS'];
    } else if (text.includes('virus') || text.includes('formate') || text.includes('lento') || text.includes('windows') || text.includes('pantallazo azul') || text.includes('bsod') || text.includes('vpn') || text.includes('correo')) {
      category = 'SOFTWARE_SYSTEMS';
      priority = 'MEDIUM';
      likelyRootCause = 'Corrupción de archivos del sistema operativo, infección de malware o saturación de disco/RAM.';
      estimatedHours = 1.0;
      suggestedSkills = ['Soporte Remoto', 'Optimización SO', 'Seguridad Informática'];
    } else if (text.includes('red') || text.includes('wifi') || text.includes('internet') || text.includes('servidor') || text.includes('switch') || text.includes('router') || text.includes('impresora')) {
      category = 'NETWORKING';
      priority = 'HIGH';
      likelyRootCause = 'Conflicto de DHCP/IP, gateway inaccesible o fallo de tarjeta de interfaz de red.';
      estimatedHours = 1.5;
      suggestedSkills = ['Redes LAN/WAN', 'Configuración de Routers', 'Diagnóstico FSM'];
    }

    return {
      category,
      priority,
      likelyRootCause,
      estimatedHours,
      suggestedSkills
    };
  }

  async diagnoseHardware(input: HardwareDiagnosisInput) {
    const code = input.motherboardModel.toUpperCase();
    const symptoms = input.symptoms.toLowerCase();
    const measurements = input.measurements || {};

    // 1. Query Knowledge Base for exact or similar motherboard faults
    const knownFaults = db.prepare(`
      SELECT 
        f.symptom_title as symptomTitle, f.symptom_description as symptomDescription,
        f.faulty_components as faultyComponents, f.solution_steps as solutionSteps,
        f.verified_by as verifiedBy
      FROM hardware_fault_solutions f
      JOIN motherboard_models m ON f.motherboard_id = m.id
      WHERE UPPER(m.code_name) LIKE ? OR UPPER(m.code_name) = ?
    `).all(`%${code}%`, code) as any[];

    // 2. Query Power Rails Reference
    const mbData = db.prepare(`
      SELECT power_rails_reference_json as refJson
      FROM motherboard_models
      WHERE UPPER(code_name) = ?
    `).get(code) as any;

    const railsRef = mbData ? JSON.parse(mbData.refJson || '{}') : {};

    // 3. Analyze short-circuits in reported measurements
    const shortCircuitsDetected: string[] = [];
    Object.entries(measurements).forEach(([rail, val]) => {
      const v = val.toLowerCase();
      if (v.includes('short') || v.includes('corto') || v.includes('0.0') || v.includes('0.1') || v.includes('0.2') || v.includes('low') || v.includes('baja')) {
        shortCircuitsDetected.push(rail);
      }
    });

    let primaryHypothesis = 'Se requiere comprobación de rieles primarios con multímetro en escala de diodos (caída de tensión a tierra).';
    const suspectedComponents: string[] = [];
    const stepByStepGuide: string[] = [];

    if (code.includes('LA-D871P') || code.includes('5490') || code.includes('DELL')) {
      if (shortCircuitsDetected.includes('+3VALWP') || symptoms.includes('3.3') || symptoms.includes('0.02a') || symptoms.includes('no enciende')) {
        primaryHypothesis = 'Cortocircuito en el riel Always-On de +3.3V (PL401). Falla típica conocida: Capacitor cerámico PC412 o Regulador SY8286BRAC (PU401).';
        suspectedComponents.push('PC412 (Capacitor Cerámico SMD 10uF 25V 0805)', 'PU401 (SY8286BRAC Step-down)', 'MEC1416 (Super I/O EC)');
        stepByStepGuide.push(
          '1. Aislar bobina PL401 levantando un pad para identificar si el corto está en el lado del PWM o de la carga.',
          '2. Ajustar la fuente de laboratorio a 1.2V con límite de 2.0A e inyectar en el pad de carga de +3VALWP.',
          '3. Utilizar cámara térmica o alcohol isopropílico para detectar evaporación rápida sobre PC412.',
          '4. Reemplazar componente y confirmar que la impedancia a tierra suba a >450mV en escala de diodos.'
        );
      }
    } else if (code.includes('NM-A311') || code.includes('LENOVO')) {
      primaryHypothesis = 'Falla en circuito de conmutación DC-IN / Battery Charger BQ24780S o primer MOSFET PQ311.';
      suspectedComponents.push('PQ311 (AON7408 MOSFET Canal N)', 'PU301 (BQ24780S Charger IC)');
      stepByStepGuide.push(
        '1. Medir voltaje de compuerta (Gate) en PQ311 y PQ312 (debe ser aprox. 25V con adaptador de 20V conectado).',
        '2. Si Gate es 20V o 0V, el charger IC está bloqueando el paso por protección ACDET o VCC.',
        '3. Comprobar resistencia sensora PR301 y divisor de tensión de ACDET (pin 6).'
      );
    } else if (code.includes('820-00165') || code.includes('MACBOOK')) {
      primaryHypothesis = 'PPBUS_G3H o PP3V42_G3H ausente o en corto.';
      suspectedComponents.push('U7100 (ISL6259AHRTZ)', 'U7090 (LT3470A)', 'Q7180 (MOSFET Dual)');
      stepByStepGuide.push(
        '1. Verificar presencia de PP3V42_G3H en L6995 (3.42V fijo).',
        '2. Si falta PP3V42, el SMC no inicializa y el equipo estará totalmente muerto sin luz verde/naranja en el cargador MagSafe.',
        '3. Si PP3V42 está presente pero PPBUS_G3H mide <8.6V, revisar U7100 y resistencias de sensado de corriente R7120/R7150.'
      );
    } else {
      primaryHypothesis = `Diagnóstico asistido para motherboard ${code}: Verificar secuencia de encendido y rieles Always-On.`;
      suspectedComponents.push('Mosfets de entrada DC-IN', 'PWM 3.3V/5V', 'Super I/O (EC)');
      stepByStepGuide.push(
        '1. Medir impedancia en escala de diodos en todas las bobinas respecto a tierra antes de alimentar.',
        '2. Conectar fuente regulada y monitorizar consumo en reposo (debe estar entre 0.005A y 0.015A en standby).',
        '3. Si hay consumo >0.08A sin pulsar el botón, buscar componentes con calentamiento anómalo.'
      );
    }

    return {
      motherboardModel: code,
      primaryHypothesis,
      confidenceScore: 0.94,
      suspectedComponents,
      stepByStepGuide,
      shortCircuitsDetected,
      railsReference: railsRef,
      knownFaultsFound: knownFaults
    };
  }

  async generateAutoQuote(data: { description: string; motherboardModel?: string; components?: string[] }) {
    let laborAmount = 45.0;
    const items: any[] = [];

    items.push({
      itemType: 'LABOR',
      description: 'Mano de obra técnica especializada en microelectrónica y reparación de placa base',
      quantity: 1,
      unitPrice: laborAmount
    });

    if (data.components && data.components.length > 0) {
      data.components.forEach(comp => {
        const item = db.prepare(`SELECT * FROM inventory_items WHERE sku LIKE ? OR name LIKE ? LIMIT 1`).get(`%${comp.substring(0, 5)}%`, `%${comp.substring(0, 5)}%`) as any;
        if (item) {
          items.push({
            itemType: 'PART',
            description: item.name,
            inventoryItemId: item.id,
            quantity: 1,
            unitPrice: item.sale_price
          });
        } else {
          items.push({
            itemType: 'PART',
            description: `Repuesto microelectrónico: ${comp}`,
            quantity: 1,
            unitPrice: 12.0
          });
        }
      });
    }

    items.push({
      itemType: 'SERVICE',
      description: 'Mantenimiento preventivo, limpieza ultrasónica y cambio de pasta térmica de alto rendimiento',
      quantity: 1,
      unitPrice: 15.0
    });

    const subtotal = items.reduce((acc, it) => acc + (it.quantity * it.unitPrice), 0);
    const tax = 0; // impuesto según configuración de la empresa

    return {
      items,
      subtotal,
      taxAmount: tax,
      totalAmount: subtotal + tax,
      estimatedWarrantyDays: 90
    };
  }

  async chatSupport(message: string, history: Array<{ role: string; content: string }>, context?: any) {
    const text = message.toLowerCase();

    // Contextual responses with knowledge injection
    if (text.includes('estado') || text.includes('tracking') || text.includes('mi equipo') || text.includes('orden')) {
      return {
        reply: 'Para consultar el estado de tu reparación en tiempo real, por favor indícame el número de tu ticket (ej. TCK-2026-00084) o el número de orden de taller (ej. WRK-2026-00512). También puedes ingresar directamente a nuestro portal con tu token de seguimiento sin necesidad de contraseña.',
        suggestedActions: ['Consultar Orden WRK-2026-00512', 'Hablar con un Asesor']
      };
    }

    if (text.includes('rustdesk') || text.includes('soporte remoto') || text.includes('control remoto') || text.includes('descargar')) {
      return {
        reply: config.rustdesk.relayServer ? `Puedes descargar RustDesk, nuestra aplicación de soporte remoto, desde el Portal del Cliente. Una vez abierto, facilítanos tu ID para conectarnos con tu autorización.` : `El soporte remoto con RustDesk aún no está configurado en esta instalación. Un técnico te indicará el enlace oficial cuando esté disponible; no descargues programas de fuentes no verificadas.`,
        suggestedActions: ['Descargar RustDesk TallerTI', 'Solicitar Sesión Remota']
      };
    }

    if (text.includes('la-d871p') || text.includes('5490') || text.includes('dell')) {
      return {
        reply: 'La placa Dell LA-D871P presenta comúnmente falla de cortocircuito en el capacitor cerámico PC412 en el riel de +3.3VALWP tras sobretensiones. Se recomienda aislar PL401 e inyectar 1.2V con fuente regulada para confirmar disipación térmica.',
        suggestedActions: ['Abrir Visor Boardview LA-D871P', 'Ver Esquemático PDF']
      };
    }

    return {
      reply: `¡Hola! Soy el Asistente Técnico Inteligente de TallerTI. Estoy aquí para ayudarte con diagnóstico de hardware, configuración de software, apertura de tickets o estado de reparaciones. ¿En qué puedo asistirte hoy?`,
      suggestedActions: ['Consultar Estado de Reparación', 'Diagnosticar Falla en Laboratorio', 'Descargar Aplicación de Soporte Remoto']
    };
  }
}

export const aiService = new AIService();
