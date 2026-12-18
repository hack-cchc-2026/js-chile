# CLAUDE.md

## Regla #1: todo cambio se comitea y se pushea

Cada cambio que hagas en este repo (código, docs, config) debe quedar **comiteado y pusheado a `main`** apenas esté listo. No dejes trabajo sin subir.

```bash
git add <archivos>
git commit -m "tipo: descripción corta"
git pull --rebase origin main   # traer lo del equipo (después del commit: rebase no acepta cambios sin comitear)
git push origin main
```

- Un commit por cambio lógico, con Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`).
- Si el push falla por cambios remotos: `git pull --rebase origin main`, resuelve los conflictos y vuelve a pushear. Nunca uses `--force`.
- Nunca comitees secretos (`.env`, credenciales, tokens).

## Arquitectura: MCP Gateway en Cloudflare (opción A)

Un solo Worker (`js-chile-mcp`) es el **gateway MCP**: autentica, expone el catálogo de tools y llama a los backends. **El agente lo pone el cliente** (Claude, ChatGPT, Codex…), que es plug and play: se conecta por MCP y usa las tools. `data/` es la fuente de verdad del contexto del agente.

```
 Clientes MCP (agente = LLM + loop + UI): Claude Code · Claude.ai · ChatGPT · Codex · Cursor
                     │ MCP (Streamable HTTP) + token OAuth
                     ▼
 Worker js-chile-mcp (GATEWAY) ─────────────────────────────────────────────
   1. OAuth 2.1: /register · /authorize · /token → login GitHub
      → solo si tiene push en hack-cchc-2026/js-chile (si no, 403); tokens en KV
   2. /mcp: instructions (← data/agent/) + catálogo de tools
        ├─ buscar_conocimiento ──▶ KB (kb.generated.json en el Worker) ◀── backend/ ◀── data/
        └─ tools de dominio ─────▶ APIs externas (data/apis/), con secrets del Worker
   3. Política por tool (confirmación en tools destructivas)
   4. Workers Logs (cada tools/call)
 ───────────────────────────────────────────────────────────────────────────
 Repo: mcp/ (Worker) · data/ (bundle OKF, fuente de verdad) · backend/ (data/ → KB y config)
```

**Flujo de una petición:**
1. La primera vez, el cliente se registra solo (`/register`) y el usuario inicia sesión con GitHub.
2. El cliente hace `tools/list` y recibe las tools junto con las instrucciones.
3. El modelo elige una tool y el gateway la ejecuta: consulta la KB o llama a una API.
4. El gateway devuelve el resultado y lo registra en los logs. El modelo repite hasta poder responder.

**Para escalar (opción B):** varios Workers MCP detrás de Cloudflare MCP Server Portals. `js-chile-mcp` pasaría a ser uno de ellos, sin reescribirlo.

**Reglas al trabajar en el gateway:**
- Las tools nuevas van en `mcp/src/index.ts`, con descripciones claras: el modelo elige la tool leyendo la descripción. No crees un MCP aparte salvo que haga falta.
- Nunca expongas secretos al cliente: van como secrets del Worker.
- Las tools que modifican datos piden confirmación.
- Cada tool o API nueva se documenta en `data/`.

**Pendiente** (actualizar esta lista al avanzar):
- Tools de dominio.
- `instructions` del MCP desde `data/agent/`.
- Política por tool.

## MCP en Cloudflare (`mcp/`)

Servidor MCP remoto en Cloudflare Workers (`agents` + `@modelcontextprotocol/server`), protegido con **OAuth 2.1** (`@cloudflare/workers-oauth-provider`). El login es con **GitHub**.

- URL: `https://js-chile-mcp.samuel-angulo.workers.dev/mcp`
- Tools en `mcp/src/index.ts` (`server.registerTool(...)`).
- **Quién entra:** usuarios con permiso de escritura (push) en `GITHUB_REPO` (`hack-cchc-2026/js-chile`, en `mcp/wrangler.jsonc`). Para dar acceso, agregar a la persona como colaborador del repo en GitHub; no hay que tocar código.
- **Secrets** (nunca en el repo): `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `COOKIE_ENCRYPTION_KEY`, con `npx wrangler secret put <NOMBRE>`.
- **GitHub OAuth App:** callback `https://js-chile-mcp.samuel-angulo.workers.dev/callback`. Si la organización restringe las OAuth Apps, un owner tiene que aprobarla.
- Flujo OAuth en `mcp/src/github-handler.ts`, copiado del template oficial de Cloudflare `remote-mcp-github-oauth`.
- `cd mcp && npm run dev` (local) · `npm run type-check` · `npm test` · `npm run deploy` (a Cloudflare).
- Conectar: `claude mcp add --transport http js-chile https://js-chile-mcp.samuel-angulo.workers.dev/mcp`

## Backend y KB (`backend/`)

`backend/build.mjs` lee `data/` (bundle OKF), valida cada concepto y lo separa por encabezado. Con eso escribe `mcp/src/kb.generated.json`, que la tool `buscar_conocimiento` (`mcp/src/kb.ts`) consulta con un ranking TF-IDF en memoria.

- **Qué entra:** `data/knowledge/`, `apis/` y `mcps/`.
- **Qué no entra:** `agent/`, plantillas `_*`, `index.md`/`log.md` y conceptos con `status: deprecated`.
- **Cuándo se regenera:** en cada `npm run deploy` (hook `predeploy`), o a mano con `cd mcp && npm run build:kb`. El JSON se comitea, así que si cambia `data/` hay que regenerarlo antes de comitear.
- **Instalación:** `cd backend && npm i` la primera vez, por la dependencia `yaml`. Los tests se corren con `npm test`.
- **Límite:** es búsqueda por palabras, no semántica ("conecto" no encuentra "conectar"). Si la KB crece, pasar a D1 FTS5 o Vectorize.

## Contexto del agente (`data/`)

Fuente de verdad del agente: instrucciones, MCPs, APIs y conocimiento en crudo. **Es un bundle [OKF v0.2](https://github.com/GoogleCloudPlatform/knowledge-catalog/blob/main/okf/SPEC.md)**: todo `.md` lleva frontmatter YAML con `type` (salvo `index.md`/`log.md`). El backend lo consume desde otro directorio. Ver `data/README.md`.

- Al agregar una tool o una API, actualizar también su `.md` en `data/` y su entrada en `data/index.md`.
- Antes de comitear cambios en `data/`: `node scripts/okf-check.mjs`.

## Contexto

Repo del equipo **JS Chile** para el Hack 2026 CChC (18 al 20 de diciembre de 2026). Prioriza soluciones simples y rápidas.
