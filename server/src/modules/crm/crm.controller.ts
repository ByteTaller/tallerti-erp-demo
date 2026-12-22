import { Router, Request, Response } from 'express';
import { crmService } from './crm.service.js';
import { authenticateJWT, requireRoles } from '../auth/auth.middleware.js';

export const crmRouter = Router();
const sales = requireRoles('ADMIN','DISPATCHER','BILLING');
const wrap = (fn:(req:Request,res:Response)=>any) => (req:Request,res:Response) => {
  try { const r = fn(req,res); if (r!==undefined && !res.headersSent) res.json(r); }
  catch(e:any){ res.status(400).json({error:e.message}); }
};
crmRouter.get('/leads', authenticateJWT, wrap(req=>crmService.listLeads({stage:req.query.stage as string, q:req.query.q as string})));
crmRouter.get('/pipeline', authenticateJWT, wrap(()=>crmService.pipelineSummary()));
crmRouter.get('/reminders', authenticateJWT, wrap(req=>crmService.reminders(Number(req.query.days)||7)));
crmRouter.get('/leads/:id', authenticateJWT, wrap((req,res)=>{ const l=crmService.getLead(String(req.params.id)); if(!l){res.status(404).json({error:'Lead no encontrado.'});return;} return l; }));
crmRouter.post('/leads', authenticateJWT, sales, wrap((req,res)=>{ res.status(201); return crmService.createLead(req.body, req.user?.id); }));
crmRouter.put('/leads/:id', authenticateJWT, sales, wrap(req=>crmService.updateLead(String(req.params.id), req.body)));
crmRouter.delete('/leads/:id', authenticateJWT, requireRoles('ADMIN'), wrap(req=>crmService.deleteLead(String(req.params.id))));
crmRouter.post('/leads/:id/convert', authenticateJWT, sales, wrap(req=>crmService.convertLead(String(req.params.id))));
crmRouter.post('/leads/:id/activities', authenticateJWT, sales, wrap((req,res)=>{ res.status(201); return crmService.addActivity(String(req.params.id), req.body, req.user?.id); }));
crmRouter.patch('/activities/:id/complete', authenticateJWT, sales, wrap(req=>crmService.completeActivity(String(req.params.id))));
crmRouter.get('/campaigns', authenticateJWT, wrap(()=>crmService.listCampaigns()));
crmRouter.post('/campaigns', authenticateJWT, sales, wrap((req,res)=>{ res.status(201); return crmService.createCampaign(req.body, req.user?.id); }));
crmRouter.post('/campaigns/:id/drafts', authenticateJWT, sales, wrap(req=>crmService.generateCampaignDrafts(String(req.params.id))));
crmRouter.get('/drafts', authenticateJWT, wrap(req=>crmService.listDrafts(req.query.campaignId as string)));
crmRouter.patch('/drafts/:id/status', authenticateJWT, sales, wrap(req=>crmService.updateDraftStatus(String(req.params.id), req.body.status)));
