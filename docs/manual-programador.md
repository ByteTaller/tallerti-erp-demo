# Manual del programador — TallerTI ERP

## Arquitectura
- `server/`: Node + Express + TypeScript (ESM), `node:sqlite` (WAL), Socket.io,
  JWT (bcryptjs), multer para imágenes. Módulos en `server/src/modules/*`
  (auth, customers, tickets, workshop, schematics, inventory, billing,
  subscriptions, whatsapp, ai, portal, settings, **crm**).
- `client/`: React + Vite + Tailwind. Vistas en `client/src/components/*`,
  API en `client/src/services/api.ts`.
- Esquema y migraciones idempotentes: `server/src/database/schema.ts`
  (`CREATE TABLE IF NOT EXISTS` + limpieza de claves BIOS en texto plano).
- Configuración solo por entorno: `server/src/config/index.ts`. Sin secretos por
  defecto; producción exige `JWT_SECRET` y CORS exacto.

## API (base `/api/v1`, JWT Bearer salvo login/portal/webhook firmado)
- Auth: `POST /auth/login`, `GET /auth/me`, CRUD `/auth/users` (ADMIN).
- CRM: `GET/POST /crm/leads`, `PUT/DELETE /crm/leads/:id`,
  `POST /crm/leads/:id/convert`, `POST /crm/leads/:id/activities`,
  `PATCH /crm/activities/:id/complete`, `GET /crm/pipeline`,
  `GET /crm/reminders?days=`, `GET/POST /crm/campaigns`,
  `POST /crm/campaigns/:id/drafts`, `GET /crm/drafts`,
  `PATCH /crm/drafts/:id/status`. Las campañas solo generan borradores.
- Salud: `GET /api/health` (incluye `demoMode`/`readOnly`, sin secretos).

## Seguridad
- `DEMO_MODE=true`/`READ_ONLY=true`: bloquea mutaciones salvo login (403).
- Seed demo solo con `SEED_DEMO=true` + `SEED_DEMO_PASSWORD` (≥12); datos ficticios.
- Secretos de equipo cifrados AES-256-GCM (`server/src/security/secret-box.ts`).
- Webhook WhatsApp exige cabecera `x-webhook-secret` = `WHATSAPP_WEBHOOK_SECRET`.
- Nunca commitees `.env`, BD, `uploads/` ni `.agents/` (ver `.gitignore`).

## Desarrollo y pruebas
```bash
npm run install:all
# Pruebas con BD temporal (no toques la BD real):
#   PowerShell: $env:DATABASE_PATH="$env:TEMP\tallerti-test.db"; $env:JWT_SECRET='test-only'
#   bash: DATABASE_PATH=/tmp/tallerti-test.db JWT_SECRET=test-only npm test
npm run build
```
Las pruebas siembran datos ficticios con contraseña aleatoria por ejecución.

## Convenciones
- Textos visibles en español; nombres de marca de terceros solo descriptivos.
- El asistente se llama **Asistente del taller** y el visor **Visor de placas ByteTaller**.
- Toda función que contacte clientes debe requerir revisión humana (borrador manual).
