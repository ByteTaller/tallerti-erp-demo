import path from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();
dotenv.config({ path: path.resolve(process.cwd(), '../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

function requiredInProd(name: string, value: string | undefined): string {
  if (value && value.trim()) return value.trim();
  if (isProd) throw new Error(`${name} es obligatorio en producción. Defínelo en .env (ver .env.example).`);
  // Desarrollo/pruebas: secreto efímero por proceso, nunca un valor fijo en código.
  return crypto.randomBytes(32).toString('hex');
}

const corsRaw = (process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173').trim();
if (isProd && corsRaw === '*') {
  throw new Error('CORS_ORIGIN no puede ser "*" en producción. Lista los orígenes exactos separados por coma.');
}

export const config = {
  port: parseInt(process.env.PORT || '4000', 10),
  nodeEnv,
  isProd,
  demoMode: process.env.DEMO_MODE === 'true',
  readOnly: process.env.DEMO_MODE === 'true' || process.env.READ_ONLY === 'true',
  jwtSecret: requiredInProd('JWT_SECRET', process.env.JWT_SECRET),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  corsOrigins: corsRaw.split(',').map(s => s.trim()).filter(Boolean),
  databasePath: process.env.DATABASE_PATH || path.resolve(process.cwd(), 'data', 'tallerti.db'),
  uploadsDir: process.env.UPLOADS_DIR || path.resolve(process.cwd(), 'uploads'),
  schematicsDir: path.resolve(process.env.UPLOADS_DIR || path.resolve(process.cwd(), 'uploads'), 'schematics'),
  signaturesDir: path.resolve(process.env.UPLOADS_DIR || path.resolve(process.cwd(), 'uploads'), 'signatures'),
  photosDir: path.resolve(process.env.UPLOADS_DIR || path.resolve(process.cwd(), 'uploads'), 'photos'),
  // Clave para cifrar secretos de clientes (p. ej. clave BIOS). Sin clave no se almacena nada.
  dataEncryptionKey: (process.env.DATA_ENCRYPTION_KEY || '').trim(),
  whatsapp: {
    apiUrl: (process.env.WHATSAPP_API_URL || '').trim(),
    apiKey: (process.env.WHATSAPP_API_KEY || '').trim(),
    instanceName: process.env.WHATSAPP_INSTANCE || '',
    webhookSecret: (process.env.WHATSAPP_WEBHOOK_SECRET || '').trim(),
    autoReplyEnabled: process.env.WHATSAPP_AUTO_REPLY === 'true',
  },
  ai: {
    ollamaUrl: (process.env.OLLAMA_URL || '').trim(),
    modelName: process.env.AI_MODEL || '',
    triageModel: process.env.AI_TRIAGE_MODEL || '',
    enableLocalFallback: true,
  },
  rustdesk: {
    // Sin valores por defecto: se configuran por entorno en cada instalación.
    relayServer: (process.env.RUSTDESK_RELAY || '').trim(),
    key: (process.env.RUSTDESK_KEY || '').trim(),
    customClientUrl: (process.env.RUSTDESK_CLIENT_URL || '').trim(),
  },
};
