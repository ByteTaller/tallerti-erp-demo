import { v4 as uuidv4 } from 'uuid';
import { db } from '../../database/db.js';

export const CRM_STAGES = ['NEW','CONTACTED','QUALIFIED','PROPOSAL','NEGOTIATION','WON','LOST'] as const;
export type CrmStage = typeof CRM_STAGES[number];

const STAGE_PROBABILITY: Record<string, number> = { NEW:10, CONTACTED:25, QUALIFIED:40, PROPOSAL:60, NEGOTIATION:80, WON:100, LOST:0 };

export class CrmService {
  listLeads(filters: { stage?: string; q?: string } = {}) {
    const where: string[] = []; const args: any[] = [];
    if (filters.stage) { where.push('stage = ?'); args.push(filters.stage); }
    if (filters.q) { where.push('(name LIKE ? OR company LIKE ? OR email LIKE ? OR phone LIKE ?)'); const q=`%${filters.q}%`; args.push(q,q,q,q); }
    const sql = `SELECT id, name, company, email, phone, whatsapp, source, stage,
      estimated_value as estimatedValue, probability, owner_id as ownerId,
      next_follow_up_at as nextFollowUpAt, notes, converted_customer_id as convertedCustomerId,
      created_at as createdAt, updated_at as updatedAt
      FROM crm_leads ${where.length ? 'WHERE '+where.join(' AND ') : ''}
      ORDER BY COALESCE(next_follow_up_at, created_at) ASC`;
    return db.prepare(sql).all(...args);
  }

  getLead(id: string) {
    const lead = (this.listLeads() as any[]).find(l => l.id === id);
    if (!lead) return null;
    const activities = db.prepare(`SELECT id, lead_id as leadId, type, subject, body, due_at as dueAt,
      completed_at as completedAt, created_by as createdBy, created_at as createdAt
      FROM crm_activities WHERE lead_id = ? ORDER BY created_at DESC`).all(id);
    return { ...lead, activities };
  }

  createLead(data: any, ownerId?: string) {
    if (!data?.name?.trim()) throw new Error('El nombre del lead es requerido.');
    const stage = CRM_STAGES.includes(data.stage) ? data.stage : 'NEW';
    const id = uuidv4();
    db.prepare(`INSERT INTO crm_leads (id,name,company,email,phone,whatsapp,source,stage,estimated_value,probability,owner_id,next_follow_up_at,notes)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id, data.name.trim(), data.company||null, data.email||null,
      data.phone||null, (data.whatsapp||data.phone||'').replace(/\D/g,'')||null, data.source||'MANUAL', stage,
      Number(data.estimatedValue)||0, data.probability ?? STAGE_PROBABILITY[stage], ownerId||null,
      data.nextFollowUpAt||null, data.notes||null);
    this.addActivity(id, { type:'NOTE', subject:'Lead creado', body:data.notes||null }, ownerId);
    return this.getLead(id);
  }

  updateLead(id: string, data: any) {
    const cur = this.getLead(id); if (!cur) throw new Error('Lead no encontrado.');
    const stage = data.stage && CRM_STAGES.includes(data.stage) ? data.stage : cur.stage;
    db.prepare(`UPDATE crm_leads SET name=?,company=?,email=?,phone=?,whatsapp=?,source=?,stage=?,
      estimated_value=?,probability=?,next_follow_up_at=?,notes=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(
      data.name?.trim()||cur.name, data.company??cur.company, data.email??cur.email, data.phone??cur.phone,
      (data.whatsapp??cur.whatsapp??'').toString().replace(/\D/g,'')||null, data.source||cur.source, stage,
      data.estimatedValue!==undefined?Number(data.estimatedValue):cur.estimatedValue,
      data.probability!==undefined?Number(data.probability):(stage!==cur.stage?STAGE_PROBABILITY[stage]:cur.probability),
      data.nextFollowUpAt!==undefined?data.nextFollowUpAt:cur.nextFollowUpAt,
      data.notes!==undefined?data.notes:cur.notes, id);
    if (stage !== cur.stage) this.addActivity(id, { type:'NOTE', subject:`Etapa: ${cur.stage} → ${stage}` });
    return this.getLead(id);
  }

  deleteLead(id: string) { db.prepare('DELETE FROM crm_leads WHERE id=?').run(id); return { success:true }; }

  convertLead(id: string) {
    const lead = this.getLead(id); if (!lead) throw new Error('Lead no encontrado.');
    if (lead.convertedCustomerId) return lead;
    const customerId = uuidv4();
    db.prepare(`INSERT INTO customers (id,account_type,name,email,phone,whatsapp_id,notes) VALUES (?,?,?,?,?,?,?)`)
      .run(customerId, lead.company?'COMPANY':'INDIVIDUAL', lead.company||lead.name, lead.email||'', lead.phone||'', lead.whatsapp||null, lead.notes||null);
    db.prepare(`UPDATE crm_leads SET stage='WON',probability=100,converted_customer_id=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(customerId,id);
    this.addActivity(id,{type:'NOTE',subject:'Convertido a cliente'});
    return this.getLead(id);
  }

  addActivity(leadId: string, data: any, createdBy?: string) {
    if (!data?.subject?.trim()) throw new Error('El asunto de la actividad es requerido.');
    const id = uuidv4();
    db.prepare(`INSERT INTO crm_activities (id,lead_id,type,subject,body,due_at,created_by) VALUES (?,?,?,?,?,?,?)`)
      .run(id, leadId, data.type||'NOTE', data.subject.trim(), data.body||null, data.dueAt||null, createdBy||null);
    if (data.dueAt) db.prepare('UPDATE crm_leads SET next_follow_up_at=? WHERE id=?').run(data.dueAt, leadId);
    return db.prepare(`SELECT id, lead_id as leadId, type, subject, body, due_at as dueAt, completed_at as completedAt, created_at as createdAt FROM crm_activities WHERE id=?`).get(id);
  }

  completeActivity(id: string) {
    db.prepare('UPDATE crm_activities SET completed_at=CURRENT_TIMESTAMP WHERE id=?').run(id);
    return { success:true };
  }

  reminders(days = 7) {
    const until = new Date(Date.now() + days*86400000).toISOString();
    const activities = db.prepare(`SELECT a.id, a.lead_id as leadId, l.name as leadName, a.type, a.subject, a.due_at as dueAt
      FROM crm_activities a JOIN crm_leads l ON l.id=a.lead_id
      WHERE a.completed_at IS NULL AND a.due_at IS NOT NULL AND a.due_at <= ? ORDER BY a.due_at ASC`).all(until);
    const followUps = db.prepare(`SELECT id, name, company, stage, next_follow_up_at as dueAt FROM crm_leads
      WHERE next_follow_up_at IS NOT NULL AND next_follow_up_at <= ? AND stage NOT IN ('WON','LOST') ORDER BY next_follow_up_at ASC`).all(until);
    return { activities, followUps };
  }

  pipelineSummary() {
    const rows = db.prepare(`SELECT stage, COUNT(*) as count, COALESCE(SUM(estimated_value),0) as totalValue,
      COALESCE(SUM(estimated_value*probability/100.0),0) as weightedValue FROM crm_leads GROUP BY stage`).all() as any[];
    return CRM_STAGES.map(stage => rows.find(r=>r.stage===stage) || { stage, count:0, totalValue:0, weightedValue:0 });
  }

  listCampaigns() {
    return db.prepare(`SELECT id,name,audience_stage as audienceStage,template,status,created_at as createdAt FROM crm_campaigns ORDER BY created_at DESC`).all();
  }

  createCampaign(data: any, createdBy?: string) {
    if (!data?.name?.trim() || !data?.template?.trim()) throw new Error('Nombre y plantilla de campaña requeridos.');
    const id = uuidv4();
    db.prepare(`INSERT INTO crm_campaigns (id,name,audience_stage,template,status,created_by) VALUES (?,?,?,?, 'DRAFT', ?)`)
      .run(id, data.name.trim(), data.audienceStage||null, data.template.trim(), createdBy||null);
    return db.prepare(`SELECT id,name,audience_stage as audienceStage,template,status,created_at as createdAt FROM crm_campaigns WHERE id=?`).get(id);
  }

  // Genera BORRADORES por lead. Nunca envía: una persona revisa y envía manualmente (wa.me / copiar).
  generateCampaignDrafts(campaignId: string) {
    const c = db.prepare('SELECT * FROM crm_campaigns WHERE id=?').get(campaignId) as any;
    if (!c) throw new Error('Campaña no encontrada.');
    const leads = (c.audience_stage ? this.listLeads({stage:c.audience_stage}) : this.listLeads()) as any[];
    const drafts: any[] = [];
    for (const lead of leads.filter(l=>!['WON','LOST'].includes(l.stage))) {
      const body = c.template.replaceAll('{nombre}', lead.name).replaceAll('{empresa}', lead.company||lead.name);
      const phone = (lead.whatsapp||lead.phone||'').replace(/\D/g,'');
      const waLink = phone ? `https://wa.me/${phone}?text=${encodeURIComponent(body)}` : null;
      const id = uuidv4();
      db.prepare(`INSERT INTO crm_message_drafts (id,campaign_id,lead_id,phone,body,wa_link,status) VALUES (?,?,?,?,?,?,'DRAFT')`)
        .run(id, campaignId, lead.id, phone||null, body, waLink);
      drafts.push({ id, leadId:lead.id, leadName:lead.name, phone, body, waLink, status:'DRAFT' });
    }
    db.prepare(`UPDATE crm_campaigns SET status='READY',updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(campaignId);
    return drafts;
  }

  listDrafts(campaignId?: string) {
    const sql = `SELECT d.id,d.campaign_id as campaignId,d.lead_id as leadId,l.name as leadName,d.phone,d.body,d.wa_link as waLink,d.status,d.created_at as createdAt
      FROM crm_message_drafts d JOIN crm_leads l ON l.id=d.lead_id ${campaignId?'WHERE d.campaign_id=?':''} ORDER BY d.created_at DESC`;
    return campaignId ? db.prepare(sql).all(campaignId) : db.prepare(sql).all();
  }

  updateDraftStatus(id: string, status: string) {
    if (!['DRAFT','COPIED','SENT_MANUALLY','DISCARDED'].includes(status)) throw new Error('Estado de borrador inválido.');
    db.prepare('UPDATE crm_message_drafts SET status=? WHERE id=?').run(status,id);
    return { success:true, status };
  }
}
export const crmService = new CrmService();
