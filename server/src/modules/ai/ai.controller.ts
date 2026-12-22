import { Router, Request, Response } from 'express';
import { aiService } from './ai.service.js';
import { authenticateJWT } from '../auth/auth.middleware.js';

export const aiRouter = Router();

aiRouter.post('/triage', async (req: Request, res: Response) => {
  try {
    const result = await aiService.triageTicket(req.body);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

aiRouter.post('/diagnose', authenticateJWT, async (req: Request, res: Response) => {
  try {
    const result = await aiService.diagnoseHardware(req.body);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

aiRouter.post('/auto-quote', authenticateJWT, async (req: Request, res: Response) => {
  try {
    const result = await aiService.generateAutoQuote(req.body);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

aiRouter.post('/chat', async (req: Request, res: Response) => {
  try {
    const { message, history, context } = req.body;
    const response = await aiService.chatSupport(message, history || [], context);
    res.json(response);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});
