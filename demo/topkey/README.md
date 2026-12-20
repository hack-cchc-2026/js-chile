# TopKey · demo de postventa con agentes

> Reporta, agenda, repara. El propietario escribe por WhatsApp, TopKey resuelve la garantía legal y le avisa sus mantenciones, y la inmobiliaria solo aprueba.

Equipo JS Chile · Hack 2026 CChC · Track 03 "Agentes para la cadena de valor". Todos los datos (edificio, propietarios, contratistas, casos) son **ficticios** y vienen del set de documentación tipo de la Cámara.

## Qué hay en esta carpeta

| Pieza | Para quién | Fuente | HTML listo |
|---|---|---|---|
| **Chat TopKey** (WhatsApp simulado + consola de agentes + botones guía) | Propietario | `chat/` | `dist/chat.html` |
| **Panel de postventa** (multi-edificio, mapa por piso, aprobación en 1 clic, tickets resueltos y satisfacción) | Inmobiliaria | `panel/` | `dist/panel.html` |
| **Onboarding de la inmobiliaria** (empresa, proyecto y planos, propietarios, contratistas, garantías, canales) | Inmobiliaria | `onboarding/` | `dist/onboarding.html` |
| **Mapa de punta a punta** (flujo en 4 carriles, qué existe hoy, referencias de UI) | Jurado / equipo | `mapa/` | `dist/mapa.html` |

`compartido/` tiene lo que usan varias piezas: la librería [Motion](https://motion.dev) (MIT) incrustada, los planos por tipología sacados del DXF ARQ-01 (`planos.json`), la foto de ejemplo, el logo y a Toki.

Las cuatro piezas se ejecutan como **artifacts de Claude** (el chat usa el plan de Claude del usuario y el conector del MCP Toki). Abiertas fuera de Claude se ven, pero el chat avisa que necesita Claude para responder.

## Cómo funcionan los agentes

```
Propietario (WhatsApp)
   │ mensaje / foto
   ▼
Orquestador ── estado del caso: recibido → diagnosticado → cobertura → agendado → aprobado → en visita → cerrado → encuestado
   │
   ├─ Recepción    identifica al cliente por su teléfono           → MCP postventa_proyecto, postventa_buscar_vivienda
   ├─ Diagnóstico  plano del depto con el recinto marcado + manual → MCP postventa_ficha_depto, conocimiento_buscar
   ├─ Garantía     Art. 18 LGUC (10/5/3 años) + postventa 12 meses
   │               de la constructora + mantención relacionada     → MCP postventa_consultar_cobertura, postventa_buscar_responsable
   ├─ Agenda       3 bloques del contratista que repara            → MCP postventa_horarios_disponibles
   ├─ Caso         arma el caso y el correo para aprobar           → MCP postventa_preparar_caso
   └─ Mantención   ficha "Mi depto al día", avisos y registro      (en la página)
   ▼
Inmobiliaria (correo al encargado y gerente) ── aprueba en 1 clic ──► Contratista ──► informe de cierre + recupero
```

- **El razonamiento es Claude real**: cada turno es una llamada a Claude con las herramientas de arriba; Claude decide qué herramienta usar.
- **Los datos vienen del MCP del repo**: las herramientas `postventa_*` se piden al **MCP Toki** (gateway `js-chile-mcp`, dominio `mcps/postventa`). Si el conector no está disponible, el chat usa una copia local del mismo motor (`mcps/postventa/src/postventa.ts`, incrustado en el build) con los mismos datos.
- **La consola de agentes** muestra en vivo qué agente toma el caso, cada llamada real (`callTool «Samuel-angulo MCP» → postventa_…` o `copia local`), su latencia y su entrada/salida, el tiempo de respuesta de Claude y el estado del caso. Arriba indica **MCP en vivo** o **copia local**.
- **Principio de diseño**: los agentes no le agregan trabajo al equipo de postventa; la inmobiliaria solo aprueba.

### Modo sin Claude

Claude y el conector MCP solo se le entregan a la página cuando la abre la cuenta dueña del artifact (o su organización). Si la abre otra cuenta, o el archivo `dist/chat.html` fuera de Claude, el chat pasa a **modo sin Claude**: el agente responde con un guion (`chat/guion.js`) pero las herramientas son las reales del motor de postventa, en copia local. La consola lo indica con "Guion" en vez de "Claude" y la etiqueta "sin Claude · copia local". Sirve para que cualquiera vea la demo y como plan B si falla Claude en vivo.

## Demo en vivo

1. Abrir el chat dentro de Claude.
2. Tocar la sugerencia "Hola, me gotea el agua bajo el lavaplatos". Desde ahí, en cada momento el chat muestra **la siguiente respuesta como botón**: mandar la foto, elegir el elemento en el plano, elegir horario, confirmar, poner nota. Las acciones de los otros roles también aparecen como botones naranjos: "🏢 Inmobiliaria: aprobar la visita" (abre el correo) y "🔧 Técnico: terminar la visita". Al cerrar el caso aparecen "🔔 Recibir aviso de mantención" y "📋 Ver mi depto al día".
3. Mientras se toca cada botón, mostrar la **consola de agentes** al lado del teléfono. También se puede escribir a mano en cualquier momento.

## Cómo se construye

Desde la raíz del repo (Node 22+):

```bash
cd demo/topkey/chat && node build.mjs        # → dist/chat.html
cd ../panel && node build.mjs                # → dist/panel.html
cd ../onboarding && node build.mjs           # → dist/onboarding.html
cd ../mapa && python3 gen.py                 # regenera flujo.svg del mapa
```

Los builds del chat y del panel leen el motor y la ficha del edificio desde `mcps/postventa/src/` y la base de conocimiento desde `data/knowledge/postventa/`, así que siempre usan los mismos datos que el MCP. Prueba automatizada del chat (Playwright, con Claude simulado): `node chat/test-auto.cjs`.

## Registro de cambios (19 dic 2026)

- **Marca TopKey** (antes "Llave"): colores y tipografía del brandbook, logo y mascota Toki en chat, panel y onboarding.
- **Plano del depto en el chat**: se manda el plano de la tipología (DXF ARQ-01) con el recinto marcado y opciones de elementos.
- **Cadena de garantía por pilares**: cliente → postventa de la inmobiliaria → constructora o contratista, con plazos del Art. 18 LGUC (estructura 10 años e instalaciones 5 desde la recepción final; terminaciones 3 desde la inscripción en el CBR).
- **Mantenciones del propietario**: plan de 9 mantenciones sacado del manual, avisos proactivos ("Ya lo hice / Recordar en 7 días / ¿Cómo se hace?") y ficha "Mi depto al día" con garantías, mantenciones e historial. La garantía revisa si la falla tiene una mantención relacionada.
- **Correo e informe a la inmobiliaria**: correo por caso al encargado y gerente de postventa para aprobar, e informe de cierre con recupero sugerido.
- **Onboarding de la inmobiliaria** (la inmobiliaria es el cliente de TopKey).
- **Tickets resueltos y satisfacción** en el panel: resueltos, % satisfechos, nota promedio, resueltos sin visita y a la primera, por mes y por nota, y últimos cerrados.
- **El agente se presenta como Toki**: el primer mensaje empieza con "Hola Samuel 👋 Soy Toki." (con Claude y en modo sin Claude). El nombre del chat es "Soy TOKI - Postventa Aromos". TopKey queda como la marca de la plataforma.
- **Propietario de la demo: Samuel Rodríguez** (depto 804) en el chat y el panel. La ficha del repo sigue con el nombre original; el chat lo reemplaza al recibir la respuesta de la tool, venga del MCP en vivo o de la copia local.
- **Operación al día** en el panel (gráficos): estado de los tickets abiertos, SLA de respuesta y visita vs meta, tiempo de solución por especialidad, alertas y próximas visitas, ahorro por casos resueltos sin visita (anillo), deptos con mantenciones al día (un cuadro por depto), reapertura y conformidad, y satisfacción por mes (línea). Se calculan desde los 60 casos históricos de la ficha; el tiempo hasta la visita y el costo por visita ($45.000) son supuestos de ejemplo.
- **Panel de la inmobiliaria**: multi-edificio, bandeja de casos con la conversación, mapa por piso, contratistas y "qué falla más" desde 60 casos históricos.
- **Mapa de punta a punta** y referencias de UI de startups (Duolingo, Upkept, Clixifix, Fixflo, Plentific, Polygrade).
- **Animaciones con Motion** en chat y panel.
- **Botones guía dentro del chat (reemplazan la demo automática) y consola de agentes** con trazas de cada llamada al MCP y la hora exacta de cada paso.
- **Modo sin Claude** para cuentas que no son la dueña del artifact y como plan B.
- **Decisión**: se evaluó WhatsApp real con Kapso (sandbox gratis); no se logró conectar a tiempo y se usa el chat simulado para la demo.

## Limitaciones conocidas

- No se envía nada real: ni WhatsApp ni correos. El rol de administrador del edificio (áreas comunes) está diseñado pero no construido.
- Las herramientas de tarjetas (plano, garantía, ficha, mantenciones) corren en la página; las de datos van al MCP.
- El panel usa casos de ejemplo y todavía no lee los casos creados en el chat.

## Guion de 3 minutos (lo que se dice, se ve)

1. **Problema (30 s)**: la inmobiliaria responde por la garantía legal y reserva 2.914 UF de postventa en este edificio; hoy todo se hace a mano y 1 de cada 4 casos se reabre.
2. **Propietario (60 s)**: tocar la primera sugerencia y seguir con los botones del chat. Samuel (depto 804) reporta la gotera; Toki le muestra su plano, la garantía y los horarios. Señalar la consola: cada agente y cada llamada al MCP.
3. **Inmobiliaria (45 s)**: el correo llega resuelto y se aprueba en 1 clic; al cerrar llega el informe con el recupero. Mostrar el panel.
4. **Mantención (15 s)**: aviso proactivo y ficha "Mi depto al día": el propietario no pierde su garantía por falta de mantención.
5. **Cierre (30 s)**: la garantía está en código con tests, una persona aprueba siempre, y lo pendiente es el Worker de canales (WhatsApp y correo reales).

**Plan B**: si falla Claude en vivo, el chat sigue en modo sin Claude (abrir `dist/chat.html` o el artifact desde otra cuenta); además conviene tener un video del camino feliz.
