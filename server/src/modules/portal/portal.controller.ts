import { Router, Request, Response } from 'express';
import { portalService } from './portal.service.js';

export const portalRouter = Router();

// Tracking público con token (sin autenticación requerida para los clientes)
portalRouter.get('/track/:token', (req: Request, res: Response) => {
  const data = portalService.getTrackingByToken(String(req.params.token));
  if (!data) {
    return res.status(404).json({ error: 'Token de seguimiento no válido o expirado.' });
  }
  res.json(data);
});

portalRouter.get('/downloads', (req: Request, res: Response) => {
  const downloads = portalService.getDownloads();
  res.json(downloads);
});

portalRouter.get('/faqs', (req: Request, res: Response) => {
  const faqs = portalService.getKnowledgeBaseFaqs();
  res.json(faqs);
});
