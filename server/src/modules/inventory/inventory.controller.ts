import { Router, Request, Response } from 'express';
import { inventoryService } from './inventory.service.js';
import { authenticateJWT, requireRoles } from '../auth/auth.middleware.js';

export const inventoryRouter = Router();

inventoryRouter.get('/items', authenticateJWT, (req: Request, res: Response) => {
  const { category } = req.query;
  const items = inventoryService.getItems(category ? String(category) : undefined);
  res.json(items);
});

inventoryRouter.get('/items/:id', authenticateJWT, (req: Request, res: Response) => {
  const item = inventoryService.getItemById(String(req.params.id));
  if (!item) return res.status(404).json({ error: 'Artículo no encontrado.' });
  res.json(item);
});

inventoryRouter.post('/items', authenticateJWT, requireRoles('ADMIN', 'WORKSHOP_TECH'), (req: Request, res: Response) => {
  try {
    const item = inventoryService.createItem(req.body);
    res.status(201).json(item);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

inventoryRouter.post('/transfer', authenticateJWT, requireRoles('ADMIN', 'WORKSHOP_TECH', 'FIELD_TECH'), (req: Request, res: Response) => {
  try {
    const { itemId, fromLocation, toLocation, quantity } = req.body;
    const item = inventoryService.transferStock(itemId, fromLocation, toLocation, quantity);
    res.json(item);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});
