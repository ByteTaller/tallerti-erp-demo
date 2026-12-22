import { Router, Request, Response } from 'express';
import { subscriptionsService } from './subscriptions.service.js';
import { authenticateJWT, requireRoles } from '../auth/auth.middleware.js';

export const subscriptionsRouter = Router();

subscriptionsRouter.get('/plans', (req: Request, res: Response) => {
  const plans = subscriptionsService.getPlans();
  res.json(plans);
});

subscriptionsRouter.get('/', authenticateJWT, (req: Request, res: Response) => {
  const { customerId } = req.query;
  const subs = subscriptionsService.getSubscriptions(customerId ? String(customerId) : undefined);
  res.json(subs);
});

subscriptionsRouter.post('/', authenticateJWT, requireRoles('ADMIN', 'BILLING', 'DISPATCHER'), (req: Request, res: Response) => {
  try {
    const sub = subscriptionsService.createSubscription(req.body);
    res.status(201).json(sub);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

subscriptionsRouter.post('/:id/consume', authenticateJWT, requireRoles('ADMIN', 'FIELD_TECH', 'WORKSHOP_TECH'), (req: Request, res: Response) => {
  try {
    const { hours } = req.body;
    const sub = subscriptionsService.consumeHours(String(req.params.id), Number(hours));
    res.json(sub);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});
