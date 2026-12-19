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

## Arquitectura: MCP Server Portal en Cloudflare (opción B)

El gateway es un **MCP Server Portal** de Cloudflare (Zero Trust): un único endpoint que hace el login con Cloudflare Access, junta las tools de **un Worker MCP por dominio** y las enruta. **El agente lo pone el cliente** (Claude, ChatGPT, Codex…), que es plug and play: se conecta al portal por MCP. `data/` es la fuente de verdad del contexto del agente.

```
 Clientes MCP (agente = LLM + loop + UI): Claude Code · Claude.ai · ChatGPT · Codex · Cursor
                     │ MCP (Streamable HTTP) + OAuth de Cloudflare Access
                     ▼
 MCP SERVER PORTAL  https://mcp.samuelangulo.com/mcp   (Zero Trust › Access controls › MCP Portals)
   · Login: Access con GitHub; solo entran los correos de la lista (policy en el portal y en cada servidor)
   · Catálogo: junta tools con prefijo {server_id}_  ·  Logs de cada llamada a tool
                     │ Authorization: Bearer <PORTAL_TOKEN de cada Worker>
        ┌────────────┴─────────────┬──────────────────────────┐
        ▼                          ▼                          ▼
 Worker js-chile-conocimiento   Worker <dominio-2>  ⏳      MCP de terceros (opcional)
   conocimiento_buscar ──▶ KB (kb.generated.json) ◀── backend/ ◀── data/
 ───────────────────────────────────────────────────────────────────────────
 Repo: mcps/<dominio>/ (un Worker por dominio) · data/ (bundle OKF) · backend/ (data/ → KB)
```

**Flujo de una petición:**
1. El cliente se conecta al portal y Access pide iniciar sesión con GitHub. Solo entran los correos de la lista, que tienen que ser el correo de la cuenta de GitHub.
2. `tools/list` devuelve las tools de todos los servidores, cada una con el prefijo de su servidor (`conocimiento_buscar`).
3. El modelo elige una tool, y el portal la reenvía al Worker de ese dominio con su token Bearer.
4. El Worker responde, y el portal registra la llamada en sus logs.

**Reglas:**
- **Un Worker por dominio** en `mcps/<dominio>/`. Para crear uno nuevo, copia `mcps/conocimiento/` y deja solo `auth.ts`, `index.ts` y sus tools.
  - Cada Worker tiene **su propio `PORTAL_TOKEN`**, con `openssl rand -hex 32`, y se agrega al portal.
  - El `server_id` es en kebab-case, **sin guiones bajos**, porque el portal separa el prefijo por el primer `_`.
- **Las URLs `workers.dev` no son para clientes:** sin el Bearer del portal responden 401. Los clientes solo usan la URL del portal.
- **Escribe descripciones claras en las tools:** el modelo elige cuál usar leyéndolas.
- **Nunca expongas secretos al cliente:** van como secrets de cada Worker.
- **Las tools que modifican datos piden confirmación.**
- **Documenta cada servidor y tool en `data/mcps/`.**

**Pendiente** (actualizar esta lista al avanzar):
- Probar una llamada a tool por el portal con login real.
- Borrar el Worker viejo `js-chile-mcp`, su KV `OAUTH_KV` y la OAuth App de GitHub cuando el portal funcione.
- Tools de dominio.
- Instrucciones del agente (`data/agent/`) en el portal.

## Portal: cómo se creó (dashboard de Cloudflare)

Portal: **`https://mcp.samuelangulo.com/mcp`** (portal ID `js-chile`). Conectar: `claude mcp add --transport http js-chile https://mcp.samuelangulo.com/mcp`.

La sesión de Wrangler no tiene permisos de Access ni de DNS, así que el portal se crea a mano desde el dashboard: [docs](https://developers.cloudflare.com/cloudflare-one/access-controls/ai-controls/mcp-portals/).

1. **Zero Trust:** activarlo si no está activo y elegir el team name.
2. **Login con GitHub:**
   - Crear una OAuth App en GitHub con callback `https://<team>.cloudflareaccess.com/cdn-cgi/access/callback`. El team domain está en *Zero Trust › Settings*.
   - En *Zero Trust › Integrations › Identity providers › Add › GitHub*, pegar el Client ID y el secret, y probarlo con **Test**.
   - En la aplicación de Access del portal (*Access controls › Applications*), dejar solo **GitHub** en *Login methods*.
3. **Política reutilizable:** en *Access controls › Policies*, crear "Equipo JS Chile" con Action **Allow** e Include **Emails** con la lista de correos del equipo. Cada correo tiene que ser el que GitHub entrega para esa cuenta. Para dar acceso a alguien, se agrega su correo aquí; no hay que tocar código.
4. **Servidor:** en *Access controls › MCP Portals › MCP servers › Add*:
   - Server ID: `conocimiento`
   - URL: `https://js-chile-conocimiento.samuel-angulo.workers.dev/mcp`
   - Auth: **Bearer token**, con el valor de `~/.config/js-chile/portal-token-conocimiento` (solo en la máquina de quien lo generó).
   - Policy: "Equipo JS Chile".
   - *Save and connect* y esperar a que quede **Ready**.
5. **Portal:** en *Add server portal*:
   - Dominio: `mcp.<dominio>` (tiene que ser una zona activa de la cuenta).
   - Agregar el servidor `conocimiento` y la policy "Equipo JS Chile".
   - Para Claude.ai, en *Advanced*, agregar el redirect URI `https://claude.ai/api/mcp/auth_callback`.
6. **DNS:** si el portal responde 522, crear un CNAME **proxied** de `mcp` → `gateway.agents.cloudflare.com`.
7. **Agregar un servidor nuevo:** *MCP servers › Add*. Usar Custom headers `Authorization: Bearer <PORTAL_TOKEN>` y agregarlo al portal `js-chile`.

## MCP de dominio: conocimiento (`mcps/conocimiento/`)

- **Worker:** `js-chile-conocimiento` (`agents` + `@modelcontextprotocol/server`). Solo acepta `Authorization: Bearer <PORTAL_TOKEN>` (`src/auth.ts`).
- **Tool:** `buscar`, que en el portal aparece como `conocimiento_buscar`.
- **Comandos:** `cd mcps/conocimiento && npm run type-check` · `npm test` · `npm run deploy` (regenera la KB antes de subir).
- **Rotar el token:** generar uno nuevo, cargarlo con `npx wrangler secret put PORTAL_TOKEN` y actualizarlo en el servidor del portal.

## Backend y KB (`backend/`)

`backend/build.mjs` lee `data/` (bundle OKF), valida cada concepto y lo separa por encabezado. Con eso escribe `mcps/conocimiento/src/kb.generated.json`, que la tool `buscar` (`mcps/conocimiento/src/kb.ts`) consulta con un ranking TF-IDF en memoria.

- **Qué entra:** `data/knowledge/`, `apis/` y `mcps/`.
- **Qué no entra:** `agent/`, plantillas `_*`, `index.md`/`log.md` y conceptos con `status: deprecated`.
- **Cuándo se regenera:** en cada deploy de `mcps/conocimiento` (hook `predeploy`), o a mano con `cd mcps/conocimiento && npm run build:kb`. El JSON se comitea, así que si cambia `data/` hay que regenerarlo antes de comitear.
- **Instalación:** `cd backend && npm i` la primera vez, por la dependencia `yaml`. Los tests se corren con `npm test`.
- **Límite:** es búsqueda por palabras, no semántica. Si la KB crece, pasar a D1 FTS5 o Vectorize.

## Contexto del agente (`data/`)

Fuente de verdad del agente: instrucciones, MCPs, APIs y conocimiento en crudo. **Es un bundle [OKF v0.2](https://github.com/GoogleCloudPlatform/knowledge-catalog/blob/main/okf/SPEC.md)**: todo `.md` lleva frontmatter YAML con `type` (salvo `index.md`/`log.md`). El backend lo consume desde otro directorio. Ver `data/README.md`.

- Al agregar una tool o una API, actualizar también su `.md` en `data/` y su entrada en `data/index.md`.
- Antes de comitear cambios en `data/`: `node scripts/okf-check.mjs`.

## Contexto

Repo del equipo **JS Chile** para el Hack 2026 CChC (18 al 20 de diciembre de 2026). Prioriza soluciones simples y rápidas.
