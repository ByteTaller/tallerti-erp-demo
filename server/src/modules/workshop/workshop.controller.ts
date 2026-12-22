import { Router, Request, Response } from 'express';
import { workshopService } from './workshop.service.js';
import { authenticateJWT, requireRoles } from '../auth/auth.middleware.js';

export const workshopRouter = Router();

workshopRouter.get('/orders', authenticateJWT, (req: Request, res: Response) => {
  const { state, technicianId } = req.query;
  const orders = workshopService.getAllOrders({
    state: state ? String(state) : undefined,
    technicianId: technicianId ? String(technicianId) : undefined
  });
  res.json(orders);
});

workshopRouter.get('/orders/:id', authenticateJWT, (req: Request, res: Response) => {
  const order = workshopService.getOrderById(String(req.params.id));
  if (!order) {
    return res.status(404).json({ error: 'Orden de taller no encontrada.' });
  }
  res.json(order);
});

workshopRouter.post('/check-in', authenticateJWT, requireRoles('ADMIN', 'DISPATCHER', 'WORKSHOP_TECH'), async (req: Request, res: Response) => {
  try {
    const order = await workshopService.checkIn(req.body);
    res.status(201).json(order);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

workshopRouter.patch('/orders/:id/diagnostics', authenticateJWT, requireRoles('ADMIN', 'WORKSHOP_TECH'), (req: Request, res: Response) => {
  try {
    const updated = workshopService.updateDiagnostics(String(req.params.id), req.body);
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});
