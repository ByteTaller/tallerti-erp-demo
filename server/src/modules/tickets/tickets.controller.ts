import { Router, Request, Response } from 'express';
import { ticketsService } from './tickets.service.js';
import { authenticateJWT, requireRoles } from '../auth/auth.middleware.js';

export const ticketsRouter = Router();

ticketsRouter.get('/', authenticateJWT, (req: Request, res: Response) => {
  const { status, serviceMode, assignedTechId, customerId } = req.query;
  const tickets = ticketsService.getAllTickets({
    status: status ? String(status) : undefined,
    serviceMode: serviceMode ? String(serviceMode) : undefined,
    assignedTechId: assignedTechId ? String(assignedTechId) : undefined,
    customerId: customerId ? String(customerId) : undefined,
  });
  res.json(tickets);
});

ticketsRouter.get('/:id', authenticateJWT, (req: Request, res: Response) => {
  const isClient = req.user?.role === 'CLIENT';
  const ticket = ticketsService.getTicketById(String(req.params.id), isClient);
  if (!ticket) {
    return res.status(404).json({ error: 'Ticket no encontrado.' });
  }
  res.json(ticket);
});

ticketsRouter.post('/', authenticateJWT, async (req: Request, res: Response) => {
  try {
    const ticket = await ticketsService.createTicket(req.body);
    res.status(201).json(ticket);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

ticketsRouter.patch('/:id/status', authenticateJWT, requireRoles('ADMIN', 'DISPATCHER', 'WORKSHOP_TECH', 'FIELD_TECH'), (req: Request, res: Response) => {
  try {
    const { status, techNotes } = req.body;
    const updated = ticketsService.updateTicketStatus(String(req.params.id), status, techNotes, req.user?.id);
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

ticketsRouter.post('/:id/messages', authenticateJWT, (req: Request, res: Response) => {
  try {
    const { message, isInternal, attachments } = req.body;
    const isClient = req.user?.role === 'CLIENT';
    const msg = ticketsService.addMessage({
      ticketId: String(req.params.id),
      senderType: isClient ? 'CUSTOMER' : 'AGENT',
      senderId: req.user?.id,
      message,
      attachments,
      isInternal: isClient ? false : !!isInternal
    });
    res.status(201).json(msg);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});
