# Manual de usuario — TallerTI ERP

## Entrar
Usa el usuario y la contraseña que te entregó tu administrador. No hay cuentas
por defecto. Si olvidas tu contraseña, pide a un administrador que la restablezca
en *Usuarios & Accesos*.

## Módulos
- **Dashboard:** resumen de tickets, taller e ingresos.
- **Mesa de Tickets & FSM:** tickets remotos, en sitio y de taller; estados y mensajes.
- **Taller & Microelectrónica:** check-in con firma, mediciones de rieles y diagnóstico.
- **Esquemas & Visor de placas ByteTaller:** modelos de placa, componentes y fallas típicas.
- **Inventario:** repuestos por ubicación y transferencias.
- **Cotizaciones & Facturación:** presupuestos, aprobación del cliente y facturas.
- **Suscripciones & Contratos:** igualas/planes y horas incluidas.
- **CRM Ventas:** ver abajo.
- **Directorio Clientes:** clientes y sus equipos. La clave BIOS, si se guarda,
  queda cifrada y no se muestra.
- **Portal Clientes:** seguimiento público por token.
- **Asistente del taller:** ayuda de diagnóstico; sus sugerencias siempre las
  revisa un técnico antes de aplicarlas o cotizarlas.

## CRM Ventas
1. **Leads:** agrega nombre, empresa, contacto, valor estimado y fecha de seguimiento.
2. **Pipeline:** mueve cada lead por etapas (Nuevo → Contactado → Calificado →
   Propuesta → Negociación → Ganado/Perdido). La probabilidad se ajusta por etapa
   y el tablero muestra el valor ponderado.
3. **Recordatorios:** crea actividades con fecha (llamada, reunión, tarea); aparecen
   en *Recordatorios próximos* hasta marcarlas hechas.
4. **Convertir a cliente:** crea el cliente en el directorio y marca el lead ganado.
5. **Campañas WhatsApp (borrador manual):** escribe la plantilla con `{nombre}` y
   `{empresa}`, elige la etapa y genera borradores. **El sistema no envía nada.**
   Revisa cada borrador, ábrelo en WhatsApp o cópialo, envíalo tú y marca
   *enviado manualmente*. Respeta el consentimiento y las políticas de WhatsApp.

## Buenas prácticas
- No compartas tu contraseña; cada persona usa su cuenta.
- Datos reales solo en la instalación de producción, nunca en la demo.
- Antes de enviar una cotización o mensaje a un cliente, revísalo completo.
