import { Router, Request, Response } from 'express';
import { billingService } from './billing.service.js';
import { authenticateJWT, requireRoles } from '../auth/auth.middleware.js';

export const billingRouter = Router();

billingRouter.get('/quotes', authenticateJWT, (req: Request, res: Response) => {
  const { customerId, status } = req.query;
  const quotes = billingService.getQuotes({
    customerId: customerId ? String(customerId) : undefined,
    status: status ? String(status) : undefined
  });
  res.json(quotes);
});

billingRouter.get('/quotes/:id', authenticateJWT, (req: Request, res: Response) => {
  const quote = billingService.getQuoteById(String(req.params.id));
  if (!quote) return res.status(404).json({ error: 'Cotización no encontrada.' });
  res.json(quote);
});

// Endpoint público para aprobación de presupuestos con token
billingRouter.get('/quotes/token/:token', (req: Request, res: Response) => {
  const quote = billingService.getQuoteByToken(String(req.params.token));
  if (!quote) return res.status(404).json({ error: 'Enlace de cotización inválido o expirado.' });
  res.json(quote);
});

billingRouter.post('/quotes/token/:token/approve', (req: Request, res: Response) => {
  try {
    const approved = billingService.approveQuote(String(req.params.token));
    res.json({ message: 'Presupuesto aprobado con éxito.', quote: approved });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

billingRouter.post('/quotes', authenticateJWT, requireRoles('ADMIN', 'WORKSHOP_TECH', 'DISPATCHER', 'BILLING'), (req: Request, res: Response) => {
  try {
    const quote = billingService.createQuote(req.body);
    res.status(201).json(quote);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

billingRouter.get('/invoices', authenticateJWT, (req: Request, res: Response) => {
  const { customerId } = req.query;
  const invoices = billingService.getInvoices(customerId ? String(customerId) : undefined);
  res.json(invoices);
});
