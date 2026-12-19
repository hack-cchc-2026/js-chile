# TopKey · postventa inmobiliaria con agentes

**Equipo JS Chile · Hack 2026 CChC (18 al 20 de diciembre de 2026) · Track 03 "Agentes para la cadena de valor"**

> Reporta, agenda, repara. El propietario escribe por WhatsApp, TopKey resuelve la garantía legal y le avisa sus mantenciones, y la inmobiliaria solo aprueba.

## El problema

Cuando algo falla en un depto nuevo, el propietario no sabe a quién reclamar ni si está cubierto. La inmobiliaria responde ante él por la garantía legal (Art. 18 LGUC: estructura 10 años, instalaciones y elementos constructivos 5 años desde la recepción final, terminaciones 3 años desde la inscripción en el CBR) y después tiene que repetir contra la constructora o el subcontrato. Hoy el equipo de postventa hace todo a mano: recibe el reclamo, busca planos y contratos, revisa plazos, coordina la visita y persigue el cobro.

**Las cifras del caso de prueba** (Edificio Mirador Los Aromos, paquete ficticio de la CChC, 108 deptos):

- La evaluación inmobiliaria reserva una **provisión de postventa de 2.914 UF** (unos $119 millones con UF a $41.000), cerca de 27 UF por depto. Sale de "Ventas netas" × el supuesto `post` de `03_Evaluacion_Inmobiliaria_A_*.xlsx`.
- La **retención de 5%** del contrato se libera en la recepción municipal, así que no queda plata retenida para cobrarle al contratista en postventa. El recupero tiene que salir de un cobro documentado.
- En los **60 casos históricos simulados**, una reparación tarda en promedio **8,2 días**, la nota del cliente es **4,1 de 5**, **1 de cada 4 casos se reabre** (15 de 60) y **1 de cada 6 era uso y mantención** y no necesitaba visita (10 de 60).

Las cifras de casos son simuladas; sirven para mostrar qué mediría TopKey, no como dato real del mercado.

## Para quién

- **Propietario**: reporta por WhatsApp con una foto, sabe al tiro si está cubierto, elige horario y recibe avisos de mantención para no perder su garantía.
- **Inmobiliaria** (cliente de TopKey): recibe un correo por caso con todo resuelto (garantía, responsable, horario, costo) y aprueba en 1 clic. Al cerrar recibe un informe con el recupero sugerido.
- **Constructora o contratista**: recibe la orden de trabajo con el plano y la partida.

Principio de diseño: **los agentes no le agregan trabajo al equipo de postventa; se lo quitan.**

## Cómo ver la demo

| Qué | Dónde | Cómo correrla |
|---|---|---|
| **Demo principal**: chat de WhatsApp con consola de agentes y demo automática, panel de la inmobiliaria, onboarding y mapa de punta a punta | [`demo/topkey/`](demo/topkey/README.md) | Se ejecuta como artifact dentro de Claude (usa el plan del usuario y el conector MCP del equipo). Las versiones listas están en `demo/topkey/dist/`. |
| Versión app web (Next.js + Tailwind) | [`demo/whatsapp/`](demo/whatsapp/README.md) | `npm install && npm run dev` con `ANTHROPIC_API_KEY` en `.env.local` (o `ant auth login`). |
| Las tools del agente desde cualquier cliente MCP | Gateway `https://js-chile-mcp.samuel-angulo.workers.dev/mcp` | Login con GitHub; solo miembros con push en este repo. |

**Camino feliz** (el mismo en las dos demos): Francisca Rodríguez, depto 804, escribe "me gotea el agua bajo el lavaplatos" → manda foto → TopKey le muestra el plano de su cocina y ella elige el elemento → garantía de instalaciones vigente hasta 26-09-2033, repara Sanitarias del Sur → elige horario → la inmobiliaria aprueba desde el correo → el técnico cierra la visita → Francisca evalúa → informe de cierre con recupero → aviso de mantención y ficha "Mi depto al día".

### Qué pasa por el MCP y qué no

- **Demo principal (`demo/topkey`)**: cada respuesta es Claude real. Las tools de datos (`postventa_*`, `conocimiento_buscar`) se piden al gateway MCP por el conector del equipo; si el conector no está disponible, usa una copia local del mismo motor. La consola de agentes muestra en cada llamada si fue **MCP en vivo** o **copia local**.
- **App Next.js (`demo/whatsapp`)**: llama a la API de Claude desde su servidor y ejecuta la lógica de postventa del repo directamente (copiada de `mcps/postventa` al arrancar). **No pasa por el gateway.**
- **Gateway MCP**: expone las mismas tools a Claude, ChatGPT, Codex o Cursor.

## Las piezas

```
 Propietario (WhatsApp*)      Inmobiliaria (correo* / panel)
            │                            │
            ▼                            ▼
   Agente TopKey (Claude, claude-opus-5-5) · orquestador por estados
            │ tools MCP
            ▼
   GATEWAY  mcps/gateway  (Worker js-chile-mcp, login GitHub, Service Bindings)
        ├── mcps/postventa     9 tools de solo lectura: vivienda, ficha, cobertura,
        │                      responsable, horarios, preparar caso, valorizar, patrones, proyecto
        └── mcps/conocimiento  búsqueda en la base de conocimiento (manual del propietario)
            ▲
   data/  (bundle OKF: instrucciones del agente, MCPs, conocimiento)
   scripts/postventa/generar_edificio.py  →  mcps/postventa/src/edificio.generated.json
 * WhatsApp y correo reales: pendiente (Worker de canales)
```

| Carpeta | Qué es |
|---|---|
| `mcps/gateway/` | Worker gateway: OAuth con GitHub, junta las tools de cada dominio con prefijo y las reenvía por Service Binding. |
| `mcps/postventa/` | Worker de dominio con el motor de garantía (`src/postventa.ts`) y sus tests (`test/postventa.test.ts`: vencimientos, constructora vs. inmobiliaria, ventanas "a validar"). Sin URL pública. |
| `mcps/conocimiento/` | Worker de dominio con la búsqueda en la base de conocimiento. |
| `data/` | Fuente de verdad del contexto del agente (formato OKF v0.2): `agent/instructions.md`, `mcps/`, `knowledge/postventa/`. |
| `backend/` | Genera la KB de `mcps/conocimiento` desde `data/`. |
| `scripts/postventa/` | `generar_edificio.py` arma la ficha del edificio desde el paquete de la CChC. |
| `demo/` | Las demos (ver arriba). |
| `.github/workflows/deploy.yml` | En cada push a `main`: chequeo OKF, tests, type-check y deploy (primero dominios, después gateway). |

**Modelo**: Claude Opus 5.5 (`claude-opus-5-5`) en la app Next.js; en la demo principal, el modelo del plan de Claude del usuario.

**La regla crítica no depende del modelo**: la garantía legal, los plazos y quién responde están en código con tests. Claude decide qué preguntar y qué tool usar, pero no calcula plazos. `postventa_preparar_caso` devuelve `requiere_aprobacion: true` y no envía nada: siempre aprueba una persona de la inmobiliaria.

## Datos y cómo reproducirlos

- Todo es **ficticio**. Propietarios, escrituras, subcontratos y casos están marcados "(ficticio)" o "SIMULADOS".
- `scripts/postventa/generar_edificio.py` lee del paquete de la CChC la planta en DXF (ARQ-01), el presupuesto, la Gantt y la evaluación inmobiliaria. Ese paquete **no está en el repo**, pero el resultado sí: `mcps/postventa/src/edificio.generated.json` está comiteado, así que las demos y los tests corren sin el paquete.
- Probar el motor: `cd mcps/postventa && npm install && npm test`.

## Qué funciona hoy y qué falta

| Funciona | Pendiente |
|---|---|
| Gateway MCP desplegado con login GitHub y tools de postventa y conocimiento | Worker de canales: webhook de WhatsApp, correo real a la inmobiliaria, D1 para casos y R2 para fotos |
| Motor de garantía con tests | Rol de administrador del edificio (áreas comunes) |
| Demo completa del caso (chat, consola de agentes, correo, informe, mantenciones) | Que el panel lea los casos creados en el chat |
| Panel, onboarding y mapa de la inmobiliaria | Pasar `data/agent/instructions.md` al campo `instructions` del gateway |
| CI/CD a Cloudflare | Envío real de mensajes (hoy nada sale a WhatsApp ni a correos) |

## Qué es propio y qué viene de terceros

- **Propio**: el motor de postventa, el generador de la ficha, las tools, las instrucciones del agente, las demos y el diseño TopKey.
- **De plantillas**: el login OAuth con GitHub del gateway (`github-handler.ts`, `workers-oauth-utils.ts`) parte del template [remote-mcp-github-oauth](https://github.com/cloudflare/ai/tree/main/demos/remote-mcp-github-oauth) de Cloudflare; `mcps/conocimiento` parte del template `remote-mcp-authless`.
- **Librerías**: [Motion](https://motion.dev) (MIT) para las animaciones de la demo, Next.js, Tailwind y el SDK de Anthropic.
- **Datos de entrada**: paquete de documentación tipo de la CChC para el hackathon.

## Reglas del repo

Ver [`CLAUDE.md`](CLAUDE.md): todo cambio se comitea y se pushea a `main`, nunca secretos en el repo (las claves van como secrets de cada Worker o en `.env.local`), y los Workers de dominio nunca tienen URL pública.
