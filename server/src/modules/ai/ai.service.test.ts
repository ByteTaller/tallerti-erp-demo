import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import { initializeDatabase } from '../../database/schema.js';
import { seedDatabase } from '../../database/seed.js';
import { aiService } from './ai.service.js';

describe('AIService Suite - Triage & Asistente del taller', () => {
  before(() => {
    initializeDatabase();
    seedDatabase({ forceDemo:true, demoPassword:'T-'+Math.random().toString(36).slice(2)+Date.now() });
  });

  describe('Triage Heurístico Automático', () => {
    test('debe clasificar como CRÍTICO daños por agua, líquido o cortocircuito con humo', async () => {
      const result = await aiService.triageTicket({
        title: 'Se derramó café y salió humo',
        description: 'El cliente reporta que cayó agua sobre el teclado y hubo chispa y olor a quemado.',
        serviceMode: 'WORKSHOP'
      });

      assert.equal(result.priority, 'CRITICAL');
      assert.equal(result.category, 'HARDWARE_MICROELECTRONICS');
      assert.ok(result.likelyRootCause.includes('Cortocircuito'));
      assert.ok(result.suggestedSkills.includes('Microelectrónica Avanzada'));
    });

    test('debe clasificar como ALTA prioridad fallas de no enciende / placa base', async () => {
      const result = await aiService.triageTicket({
        title: 'Laptop Dell no enciende ni prende ningún LED',
        description: 'No da video, pantalla negra tras corte eléctrico en la oficina.',
        serviceMode: 'WORKSHOP'
      });

      assert.equal(result.priority, 'HIGH');
      assert.equal(result.category, 'HARDWARE_MICROELECTRONICS');
      assert.ok(result.suggestedSkills.includes('Lectura de Esquemas'));
    });

    test('debe clasificar problemas de sistema operativo o lentitud como SOFTWARE_SYSTEMS', async () => {
      const result = await aiService.triageTicket({
        title: 'Pantallazo azul en Windows y lentitud extrema',
        description: 'La máquina se cuelga con BSOD y posible virus.',
        serviceMode: 'REMOTE'
      });

      assert.equal(result.category, 'SOFTWARE_SYSTEMS');
      assert.ok(result.estimatedHours > 0);
    });
  });

  describe('Diagnóstico Asistido de Hardware & Rieles de Potencia', () => {
    test('debe identificar falla típica de PC412 en Dell LA-D871P ante corto en +3VALWP', async () => {
      const diagnosis = await aiService.diagnoseHardware({
        motherboardModel: 'LA-D871P',
        symptoms: 'No enciende, consumo 0.02A',
        measurements: {
          '+19V': '19.5V OK',
          '+3VALWP': '0.18V (SHORT)',
          '+5VALWP': '0V'
        }
      });

      assert.equal(diagnosis.motherboardModel, 'LA-D871P');
      assert.ok(diagnosis.shortCircuitsDetected.includes('+3VALWP'));
      assert.ok(diagnosis.primaryHypothesis.includes('PC412') || diagnosis.primaryHypothesis.includes('SY8286BRAC'));
      assert.ok(diagnosis.suspectedComponents.some((c: string) => c.includes('PC412')));
      assert.ok(diagnosis.stepByStepGuide.length > 0);
    });

    test('debe generar recomendaciones para MacBook 820-00165', async () => {
      const diagnosis = await aiService.diagnoseHardware({
        motherboardModel: '820-00165',
        symptoms: 'Sin luz en el cargador MagSafe, equipo muerto'
      });

      assert.ok(diagnosis.primaryHypothesis.includes('PP3V42_G3H') || diagnosis.primaryHypothesis.includes('PPBUS_G3H'));
      assert.ok(diagnosis.suspectedComponents.some((c: string) => c.includes('U7100') || c.includes('U7090')));
    });
  });

  describe('Generador Automático de Cotizaciones Técnicas', () => {
    test('debe calcular mano de obra y repuestos (impuesto según configuración)', async () => {
      const quote = await aiService.generateAutoQuote({
        description: 'Reparación de etapa de potencia en motherboard',
        motherboardModel: 'LA-D871P',
        components: ['Capacitor Cerámico SMD 10uF 25V', 'Regulador PWM SY8286BRAC']
      });

      assert.ok(quote.items.length >= 3, 'Debe incluir mano de obra, repuestos y servicio preventivo');
      assert.ok(quote.subtotal > 0);
      assert.ok(quote.taxAmount >= 0);
      assert.equal(Math.round((quote.subtotal + quote.taxAmount) * 100), Math.round(quote.totalAmount * 100));
      assert.equal(quote.estimatedWarrantyDays, 90);
    });
  });

  describe('Chatbot de Soporte y Consultas', () => {
    test('debe responder con información de soporte remoto RustDesk al consultar por descarga', async () => {
      const response = await aiService.chatSupport('¿Dónde puedo descargar el programa de soporte remoto RustDesk?', []);
      assert.ok(response.reply.toLowerCase().includes('rustdesk'));
      assert.ok(response.suggestedActions.some((a: string) => a.toLowerCase().includes('rustdesk')));
    });
  });
});
