import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import path from 'path';
import { config } from './config/index.js';
import { initializeDatabase } from './database/schema.js';
import { seedDatabase } from './database/seed.js';

// Import Route Controllers
import { authRouter } from './modules/auth/auth.controller.js';
import { customersRouter } from './modules/customers/customers.controller.js';
import { ticketsRouter } from './modules/tickets/tickets.controller.js';
import { workshopRouter } from './modules/workshop/workshop.controller.js';
import { schematicsRouter } from './modules/schematics/schematics.controller.js';
import { inventoryRouter } from './modules/inventory/inventory.controller.js';
import { billingRouter } from './modules/billing/billing.controller.js';
import { subscriptionsRouter } from './modules/subscriptions/subscriptions.controller.js';
import { whatsappRouter } from './modules/whatsapp/whatsapp.controller.js';
import { aiRouter } from './modules/ai/ai.controller.js';
import { portalRouter } from './modules/portal/portal.controller.js';
import { settingsRouter } from './modules/settings/settings.controller.js';
import { crmRouter } from './modules/crm/crm.controller.js';

// Import Services for Socket.io binding
import { ticketsService } from './modules/tickets/tickets.service.js';
import { workshopService } from './modules/workshop/workshop.service.js';
import { billingService } from './modules/billing/billing.service.js';
import { whatsappService } from './modules/whatsapp/whatsapp.service.js';
import { settingsService } from './modules/settings/settings.service.js';

const app = express();
const server = http.createServer(app);

// Socket.io for Real-Time Events
const io = new SocketIOServer(server, {
  cors: {
    origin: config.corsOrigins,
    methods: ['GET', 'POST', 'PATCH', 'DELETE']
  }
});

// Bind socket instance to services
ticketsService.setSocketIO(io);
workshopService.setSocketIO(io);
billingService.setSocketIO(io);
whatsappService.setSocketIO(io);
settingsService.setSocketIO(io);

io.on('connection', (socket) => {
  console.log(`🔌 Cliente WebSocket conectado: ${socket.id}`);

  socket.on('join:ticket', (ticketId) => {
    socket.join(`ticket:${ticketId}`);
  });

  socket.on('join:tracking', (token) => {
    socket.join(`tracking:${token}`);
  });

  socket.on('disconnect', () => {
    // console.log(`Client disconnected: ${socket.id}`);
  });
});

// Middlewares
app.use(cors({
  origin: config.corsOrigins
}));
// Modo demo / solo lectura: bloquea mutaciones salvo login.
app.use((req,res,next)=>{
  if (config.readOnly && !['GET','HEAD','OPTIONS'].includes(req.method) && !req.path.endsWith('/auth/login') && !req.path.endsWith('/auth/demo-login')) {
    return res.status(403).json({ error:'Demo de solo lectura: los cambios están deshabilitados.' });
  }
  next();
});
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static uploads folder
app.use('/uploads', express.static(config.uploadsDir));

// API Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    services: {
      database: 'connected (SQLite / WAL)',
      whatsappGateway: config.whatsapp.apiUrl && config.whatsapp.apiKey ? 'configured' : 'not_configured',
      aiEngine: config.ai.ollamaUrl ? 'configured' : 'local_rule_fallback',
      demoMode: config.demoMode, readOnly: config.readOnly,
      rustdeskConfigured: Boolean(config.rustdesk.relayServer && config.rustdesk.key)
    }
  });
});

// API Routes (v1)
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/customers', customersRouter);
app.use('/api/v1/tickets', ticketsRouter);
app.use('/api/v1/workshop', workshopRouter);
app.use('/api/v1/schematics', schematicsRouter);
app.use('/api/v1/inventory', inventoryRouter);
app.use('/api/v1/billing', billingRouter);
app.use('/api/v1/subscriptions', subscriptionsRouter);
app.use('/api/v1/whatsapp', whatsappRouter);
app.use('/api/v1/ai', aiRouter);
app.use('/api/v1/portal', portalRouter);
app.use('/api/v1/settings', settingsRouter);
app.use('/api/v1/crm', crmRouter);

// Servir el cliente compilado si existe (demo / instalación simple de un proceso)
import fs from 'fs';
const clientDist = process.env.CLIENT_DIST || path.resolve(process.cwd(), '../client/dist');
if (fs.existsSync(path.join(clientDist, 'index.html'))) {
  app.use(express.static(clientDist));
  app.get(/^(?!\/api\/|\/uploads\/|\/socket\.io\/).*/, (req,res)=>res.sendFile(path.join(clientDist,'index.html')));
}

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Server error:', err);
  res.status(500).json({
    error: err.message || 'Error interno del servidor.'
  });
});

// Start Server & Initialize Database
server.listen(config.port, () => {
  console.log(`
  ================================================================
  🚀 TALLER-TI ERP & SERVICE DESK API INICIADO
  ================================================================
  📡 Servidor API:    http://localhost:${config.port}
  📋 Health Check:     http://localhost:${config.port}/api/health
  🤖 Motor de IA:      ${config.ai.enableLocalFallback ? 'Modo Híbrido RAG + Fallback Activo' : 'Ollama Direct'}
  💬 WhatsApp Gateway: ${config.whatsapp.instanceName}
  💻 Soporte Remoto:   ${config.rustdesk.relayServer ? 'configurado' : 'sin configurar'}
  ================================================================
  `);


  try {
    initializeDatabase();
    seedDatabase();
  } catch (e) {
    console.error('Error al inicializar la base de datos:', e);
  }
});
