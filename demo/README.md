# Demo separada de TallerTI ERP (datos ficticios, solo lectura)

Esta carpeta documenta la demo; la demo se instala como copia separada del
proyecto (repo público `tallerti-erp-demo` cuando exista), nunca sobre producción.

Configuración de la demo (`.env` propio, fuera de git):
```
NODE_ENV=production
DEMO_MODE=true
SEED_DEMO=true
SEED_DEMO_PASSWORD=<clave que defines tú, mín. 12, no la publiques en el repo>
JWT_SECRET=<aleatorio>
CORS_ORIGIN=<origen exacto de la demo>
DATABASE_PATH=<ruta separada, p. ej. ./data-demo/tallerti-demo.db>
```
- Al primer arranque siembra solo datos ficticios (clientes, leads y equipos de ejemplo).
- `DEMO_MODE=true` bloquea cambios (solo lectura) salvo iniciar sesión.
- Comparte las credenciales de acceso por un canal privado; no están en el código.
- Capturas de pantalla para la web deben salir de esta demo ficticia, nunca de
  datos reales de clientes.
