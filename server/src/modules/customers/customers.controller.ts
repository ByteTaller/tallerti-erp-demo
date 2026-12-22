import { Router, Request, Response } from 'express';
import { customersService } from './customers.service.js';
import { authenticateJWT, requireRoles } from '../auth/auth.middleware.js';

export const customersRouter = Router();

customersRouter.get('/', authenticateJWT, (req: Request, res: Response) => {
  const customers = customersService.getAllCustomers();
  res.json(customers);
});

customersRouter.get('/assets', authenticateJWT, (req: Request, res: Response) => {
  const assets = customersService.getAssets();
  res.json(assets);
});

customersRouter.get('/:id', authenticateJWT, (req: Request, res: Response) => {
  const customer = customersService.getCustomerById(String(req.params.id));
  if (!customer) {
    return res.status(404).json({ error: 'Cliente no encontrado.' });
  }
  res.json(customer);
});

customersRouter.post('/', authenticateJWT, requireRoles('ADMIN', 'DISPATCHER', 'WORKSHOP_TECH'), (req: Request, res: Response) => {
  try {
    const customer = customersService.createCustomer(req.body);
    res.status(201).json(customer);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

customersRouter.post('/assets', authenticateJWT, requireRoles('ADMIN', 'DISPATCHER', 'WORKSHOP_TECH'), (req: Request, res: Response) => {
  try {
    const asset = customersService.createAsset(req.body);
    res.status(201).json(asset);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});
