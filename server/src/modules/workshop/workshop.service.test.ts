import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import { initializeDatabase } from '../../database/schema.js';
import { seedDatabase } from '../../database/seed.js';
import { workshopService } from './workshop.service.js';

describe('WorkshopService Suite - Taller & Laboratorio Microelectrónico', () => {
  before(() => {
    initializeDatabase();
    seedDatabase({ forceDemo:true, demoPassword:'T-'+Math.random().toString(36).slice(2)+Date.now() });
  });

  test('debe registrar un Check-In de equipo exitosamente con token y número de orden', async () => {
    const order = await workshopService.checkIn({
      customerId: 'cust-innovatech-001',
      assetId: 'ast-dell-001',
      assignedTechnicianId: 'usr-tech-001',
      initialSymptoms: 'Equipo no enciende tras tormenta eléctrica. LED de cargador parpadea.',
      aestheticCondition: {
        scratches: true,
        dents: false,
        screenCracked: false
      },
      accessoriesReceived: ['Cargador Original 65W', 'Funda de Neopreno'],
      customerSignatureData: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      motherboardModel: 'LA-D871P'
    });

    assert.ok(order.id, 'Debe generar un ID');
    assert.match(order.orderNumber, /^WRK-\d{4}-\d{5}$/, 'Número de orden debe tener formato WRK-YYYY-XXXXX');
    assert.match(order.trackingToken, /^TRK-[A-Z0-9]{16}$/, 'Token de seguimiento debe tener prefijo TRK-');
    assert.equal(order.currentState, 'INTAKE_PENDING_TRIAGE');
    assert.equal(order.motherboardModel, 'LA-D871P');
  });

  test('debe actualizar mediciones de rieles de potencia y diagnóstico técnico', async () => {
    const orders = workshopService.getAllOrders();
    assert.ok(orders.length > 0, 'Debe existir al menos una orden');
    const orderId = orders[0].id;

    const updated = await workshopService.updateDiagnostics(orderId, {
      powerRails: {
        '+19.5V_DCIN': '19.48V (OK)',
        '+3VALWP': '0.15V (CORTO A TIERRA - 1.2 Ohms)',
        '+5VALWP': '0.00V',
        '+VCC_CORE': '0.00V'
      },
      diagnosticSummary: 'Corto franco detectado en capacitor cerámico PC412. Se aísla PL401.',
      repairActionTaken: 'Reemplazo de PC412 por capacitor 10uF 25V 0805 nuevo. Impedancia restaurada a 480mV.',
      currentState: 'IN_REPAIR'
    });

    assert.equal(updated.currentState, 'IN_REPAIR');
    assert.ok(updated.powerRails['+3VALWP'].includes('CORTO'));
    assert.ok(updated.diagnosticSummary.includes('PC412'));
    assert.ok(updated.repairActionTaken.includes('Reemplazo'));
  });

  test('debe permitir buscar una orden por su token de seguimiento público', () => {
    const orders = workshopService.getAllOrders();
    const targetOrder = orders[0];

    const found = workshopService.getOrderByToken(targetOrder.trackingToken);
    assert.ok(found, 'Debe encontrar la orden por su token');
    assert.equal(found.id, targetOrder.id);
    assert.equal(found.orderNumber, targetOrder.orderNumber);
    assert.equal(found.customerName, targetOrder.customerName);
  });
});
