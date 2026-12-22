import { Router, Request, Response } from 'express';
import { schematicsService } from './schematics.service.js';
import { authenticateJWT, requireRoles } from '../auth/auth.middleware.js';

export const schematicsRouter = Router();

schematicsRouter.get('/motherboards', authenticateJWT, (req: Request, res: Response) => {
  const motherboards = schematicsService.getMotherboards();
  res.json(motherboards);
});

schematicsRouter.get('/motherboards/:code', authenticateJWT, (req: Request, res: Response) => {
  const motherboard = schematicsService.getMotherboardByCode(String(req.params.code));
  if (!motherboard) {
    return res.status(404).json({ error: 'Modelo de motherboard no encontrado.' });
  }
  res.json(motherboard);
});

schematicsRouter.get('/faults', authenticateJWT, (req: Request, res: Response) => {
  const { query } = req.query;
  const faults = schematicsService.searchFaults(query ? String(query) : undefined);
  res.json(faults);
});

schematicsRouter.post('/faults', authenticateJWT, requireRoles('ADMIN', 'WORKSHOP_TECH'), (req: Request, res: Response) => {
  try {
    const fault = schematicsService.addFault(req.body);
    res.status(201).json(fault);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});
