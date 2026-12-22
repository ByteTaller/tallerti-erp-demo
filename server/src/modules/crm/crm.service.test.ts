import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { initializeDatabase } from '../../database/schema.js';
import { seedDatabase } from '../../database/seed.js';
import { crmService } from './crm.service.js';

describe('CRM Ventas', () => {
  before(() => { initializeDatabase(); seedDatabase({ forceDemo:true, demoPassword:'T-'+crypto.randomUUID() }); });
  test('lead → pipeline → recordatorio → campaña borrador manual (sin envío)', () => {
    const lead:any = crmService.createLead({ name:'Lead Prueba Ficticio', company:'Empresa Ejemplo', phone:'+1 555 010 0199', estimatedValue:1000, nextFollowUpAt:new Date().toISOString() });
    assert.equal(lead.stage,'NEW');
    const moved:any = crmService.updateLead(lead.id,{stage:'PROPOSAL'});
    assert.equal(moved.probability,60);
    crmService.addActivity(lead.id,{type:'CALL',subject:'Llamar (prueba)',dueAt:new Date().toISOString()});
    assert.ok(crmService.reminders(7).activities.length>0);
    assert.ok(crmService.pipelineSummary().find((s:any)=>s.stage==='PROPOSAL').count>=1);
    const camp:any = crmService.createCampaign({name:'Campaña prueba',audienceStage:'PROPOSAL',template:'Hola {nombre} de {empresa}'});
    const drafts = crmService.generateCampaignDrafts(camp.id);
    assert.ok(drafts.length>=1);
    assert.equal(drafts[0].status,'DRAFT');
    assert.ok(drafts[0].waLink.startsWith('https://wa.me/'));
    assert.ok(drafts[0].body.includes('Lead Prueba Ficticio'));
  });
});
