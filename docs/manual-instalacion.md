# Manual de instalación — TallerTI ERP

> La instalación y la migración de datos se cotizan aparte de la iguala
> (Profesional $145/mes / Empresarial $225/mes). Ver `docs/texto-web.md`.

## Requisitos
- Servidor Windows o Linux con Node.js 22+ y npm, o Docker.
- Dominio/HTTPS recomendado si se expone a internet; si no, úsalo solo en LAN/VPN.

## Instalación manual
```bash
npm run install:all
cp .env.example .env
# Edita .env: JWT_SECRET y DATA_ENCRYPTION_KEY aleatorios (openssl rand -hex 32),
# CORS_ORIGIN con el origen exacto del cliente, NODE_ENV=production.
npm run build
npm start            # API en PORT (4000 por defecto)
```
Sirve el cliente compilado (`client/dist`) con tu servidor web o usa el
`client/Dockerfile` (nginx). No existe usuario por defecto. Si vienes de una versión vieja con usuarios de
demostración sembrados, rota sus contraseñas o desactívalos antes de exponer el
sistema: en el servidor, `RESET_USERNAME=<usuario> RESET_PASSWORD='<clave nueva>'
npm run reset-password --prefix server`.

## Docker Compose (opcional)
`docker-compose.prod.yml` levanta servicios opcionales de terceros (proxy,
Postgres, Redis, MinIO, WhatsApp, IA, RustDesk). Define en `.env` todas las
variables marcadas como requeridas; Compose falla si falta un secreto, a propósito.
Revisa puertos expuestos antes de abrirlos en el firewall.

## Datos, respaldo y actualización
- Datos: `DATABASE_PATH` (SQLite) y `UPLOADS_DIR`. Respaldar = copiar ambos con el
  servicio detenido o con copia consistente, y guardar la copia fuera del servidor.
- Antes de actualizar: respaldo verificable, luego `git pull`/nueva versión,
  `npm run install:all`, `npm run build`, reiniciar y comprobar `GET /api/health`.
- Migración de inventario/clientes/leads: usa las plantillas de `plantillas/`
  (Excel). La carga/migración asistida es un servicio aparte, no incluido en la iguala.

## Demo
Instalación separada, datos ficticios, `DEMO_MODE=true` (solo lectura): `demo/README.md`.
Nunca apuntes la demo a la base de producción.
