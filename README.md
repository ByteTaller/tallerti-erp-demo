# TallerTI ERP — ByteTaller

Plataforma para talleres de soporte TI y microelectrónica: tickets y servicio en
campo, laboratorio/check-in, visor de placas ByteTaller, inventario, cotizaciones
y facturación, suscripciones/igualas, clientes y activos, **CRM de ventas**
(leads, pipeline, recordatorios y campañas de WhatsApp en borrador manual),
portal de seguimiento y Asistente del taller (IA local opcional).

**Software propietario de ByteTaller.** Ver `LICENSE` y `THIRD_PARTY_NOTICES.md`.
No es software libre ni open source.

## Seguridad (sin valores por defecto)
- No hay cuentas ni contraseñas de demostración en el código. El primer usuario
  lo crea el administrador; la demo separada usa datos ficticios y solo lectura.
- `JWT_SECRET` es obligatorio en producción; en desarrollo se genera uno efímero.
- CORS exige orígenes exactos (`*` prohibido en producción).
- RustDesk y WhatsApp no tienen relay/clave por defecto: se configuran por `.env`.
- La clave BIOS de un equipo solo se guarda cifrada (AES-256-GCM con
  `DATA_ENCRYPTION_KEY`) y nunca se devuelve al cliente; sin clave no se almacena.
- `.agents/`, bases de datos, `uploads/` y `.env` están fuera de git (`.gitignore`).

## Arranque rápido (desarrollo)
Requisitos: Node.js 22+ (se usa `node:sqlite`) y npm.
```bash
npm run install:all
cp .env.example .env   # completa JWT_SECRET y CORS_ORIGIN
npm run build
npm test               # requiere una BD de prueba: ver docs/manual-programador.md
```
- API: `http://localhost:4000` · Salud: `GET /api/health`
- Cliente (dev): `npm run dev:client` → `http://localhost:5173`

## Demo separada (datos ficticios, solo lectura)
Ver `demo/README.md`. Nunca uses la demo con datos reales ni la base de producción.

## Documentación
- `docs/manual-usuario.md` — uso diario, incluido CRM Ventas.
- `docs/manual-programador.md` — arquitectura, API, pruebas y seguridad.
- `docs/manual-instalacion.md` — instalación, `.env`, Docker, respaldo y actualización.
- `docs/texto-web.md` — texto comercial aprobado con salvedades de igualas.
- `plantillas/` — plantillas Excel de inventario, clientes y leads (importación manual asistida).

## Igualas (resumen comercial)
TallerTI ERP se ofrece dentro de la iguala **Profesional $145/mes** o
**Empresarial $225/mes** según alcance acordado. La instalación, la migración de
datos y la carga de inventario **no están incluidas** en la iguala: se cotizan
aparte (la carga inicial puede hacerse con las plantillas Excel de `plantillas/`).
Detalle y salvedades en `docs/texto-web.md`.
