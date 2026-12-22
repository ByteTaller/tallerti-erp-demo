import { Router, Request, Response } from 'express';
import { whatsappService } from './whatsapp.service.js';
import { authenticateJWT, requireRoles } from '../auth/auth.middleware.js';
import { config } from '../../config/index.js';

export const whatsappRouter = Router();

// Webhook endpoint for Evolution API / Open-WA
whatsappRouter.post('/webhook', async (req: Request, res: Response) => {
  if (!config.whatsapp.webhookSecret || req.headers['x-webhook-secret'] !== config.whatsapp.webhookSecret) {
    return res.status(401).json({ error:'Webhook no autorizado.' });
  }
  try {
    const body = req.body;
    // Adapt to Evolution API / Baileys webhook structure
    const sender = body.data?.key?.remoteJid || body.sender || body.phone || '';
    const content = body.data?.message?.conversation || body.data?.message?.extendedTextMessage?.text || body.text || body.content || '';
    
    const result = await whatsappService.handleIncomingMessage({
      phoneNumber: sender,
      content,
      rawPayload: body
    });

    res.json({ success: true, result });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Interactive Simulator endpoint (used by the frontend testing simulator)
whatsappRouter.post('/simulate', authenticateJWT, async (req: Request, res: Response) => {
  try {
    const { phoneNumber, content } = req.body;
    if (!content) return res.status(400).json({ error: 'Mensaje requerido.' });

    const result = await whatsappService.handleIncomingMessage({
      phoneNumber: phoneNumber || '',
      content
    });

    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

whatsappRouter.get('/messages', authenticateJWT, (req: Request, res: Response) => {
  const { phoneNumber } = req.query;
  const msgs = whatsappService.getMessages(phoneNumber as string);
  res.json(msgs);
});

whatsappRouter.post('/send', authenticateJWT, requireRoles('ADMIN', 'DISPATCHER', 'WORKSHOP_TECH', 'FIELD_TECH'), async (req: Request, res: Response) => {
  try {
    const result = await whatsappService.sendMessage(req.body);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});
