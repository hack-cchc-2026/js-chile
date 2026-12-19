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

## Arquitectura: gateway MCP propio + un Worker por dominio (opción B sin Access)

Un **Worker gateway** (`mcps/gateway`, desplegado como `js-chile-mcp`) es el único punto de entrada:
- Hace el login con GitHub.
- Junta las tools de **un Worker MCP por dominio** con el prefijo `{server_id}_`.
- Les reenvía cada llamada por **Service Binding**. Los dominios no tienen URL pública.

**El agente lo pone el cliente** (Claude, ChatGPT, Codex…), que es plug and play: se conecta al gateway por MCP. `data/` es la fuente de verdad del contexto del agente. No se usa Cloudflare Access, ni dominio propio, ni Zero Trust.

```
 Clientes MCP (agente = LLM + loop + UI): Claude Code · Claude.ai · ChatGPT · Codex · Cursor
                     │ MCP (Streamable HTTP) + token OAuth
                     ▼
 GATEWAY  js-chile-mcp.samuel-angulo.workers.dev/mcp   (mcps/gateway)
   · OAuth 2.1: /register · /authorize · /token → login GitHub
     → solo si tiene push en hack-cchc-2026/js-chile (si no, 403); tokens en KV
   · tools/list: junta las tools de cada dominio con prefijo (cache de 60 s)
   · tools/call: quita el prefijo y reenvía al dominio
                     │ Service Binding (interno, sin URL pública)
        ┌────────────┴──────────────┐
        ▼                           ▼
 Worker js-chile-conocimiento    Worker <dominio-2>  ⏳
   buscar ──▶ KB (kb.generated.json) ◀── backend/ ◀── data/
 ───────────────────────────────────────────────────────────────────────────
 Repo: mcps/gateway/ · mcps/<dominio>/ · data/ (bundle OKF) · backend/ (data/ → KB)
```

**Flujo de una petición:**
1. La primera vez, el cliente se registra solo (`/register`) y el usuario inicia sesión con GitHub.
2. `tools/list` devuelve las tools de todos los dominios con su prefijo (`conocimiento_buscar`). Si un dominio está caído, solo desaparecen sus tools.
3. El modelo elige una tool, y el gateway quita el prefijo y la reenvía al dominio por Service Binding.
4. El dominio responde y el gateway devuelve el resultado.

**Agregar un dominio nuevo:**
1. Copia `mcps/conocimiento/` en `mcps/<dominio>/` y deja solo `index.ts` y sus tools. El `wrangler.jsonc` debe tener `"workers_dev": false` y `"preview_urls": false`.
2. Haz deploy del dominio. Después, en `mcps/gateway/wrangler.jsonc`, agrega `{ "binding": "<DOMINIO>", "service": "js-chile-<dominio>" }` en `services`.
3. En `mcps/gateway/src/upstream.ts`, agrega `<server_id>: "<DOMINIO>"` en `DOMINIOS`. El `server_id` va en kebab-case y **sin guiones bajos**.
4. En el gateway, corre `npx wrangler types` y `npm run deploy`.
5. Documenta el dominio en `data/mcps/` y en la tabla de `data/mcps/gateway.md`.

**Reglas:**
- Escribe descripciones claras en las tools: el modelo elige cuál usar leyéndolas.
- Nunca expongas secretos al cliente: van como secrets del Worker de dominio que los usa.
- Las tools que modifican datos piden confirmación.
- Un Worker de dominio nunca debe tener URL pública. La seguridad depende de que solo el gateway pueda llamarlo.

**Pendiente** (actualizar esta lista al avanzar):
- Probar el login y una llamada a tool por el gateway.
- Tools de dominio: `postventa` listo (solo lectura). Falta el Worker de canales (webhook de WhatsApp, correo a la inmobiliaria, D1 para casos y R2 para fotos).
- Demo de prueba: `demo/whatsapp/` (app Next.js + Tailwind con el agente TopKey; `npm install && npm run dev` con `ANTHROPIC_API_KEY` en `.env.local`; copia la lógica de `mcps/postventa` sola al arrancar).
- Deploy de `mcps/postventa` y del gateway con el binding `POSTVENTA`.
- Pasar las instrucciones del agente (`data/agent/instructions.md`, ya escritas para postventa) al campo `instructions` del gateway.
- Política por tool, y pasar la identidad del usuario a los dominios si hace falta.

## CI/CD (`.github/workflows/deploy.yml`)

Cada push a `main` que toque `mcps/`, `data/`, `backend/` o `scripts/` corre en GitHub Actions: `okf-check`, los tests y el type-check, y luego despliega **primero los dominios y después el gateway**. Si algo falla, no se despliega. También se lanza a mano desde la pestaña Actions (`workflow_dispatch`).

- **Secrets del repo** (Settings → Secrets and variables → Actions): `CLOUDFLARE_API_TOKEN` (plantilla "Edit Cloudflare Workers") y `CLOUDFLARE_ACCOUNT_ID`.
- **Desplegar a mano:** `scripts/deploy.sh` (lo mismo que corre el workflow). Toma solo cada carpeta de `mcps/`, así que un dominio nuevo no requiere tocar nada.
- Los secrets de cada Worker siguen en Cloudflare (`wrangler secret put`). El deploy no los toca.

## Gateway (`mcps/gateway/`)

- **Worker:** `js-chile-mcp`. La URL `https://js-chile-mcp.samuel-angulo.workers.dev/mcp` es la única que usan los clientes.
- **Archivos:**
  - `src/index.ts`: OAuth y armado del catálogo.
  - `src/upstream.ts`: registro de dominios, JSON-RPC por binding y cache.
  - `src/github-handler.ts`: login con GitHub, copiado del template oficial de Cloudflare `remote-mcp-github-oauth`.
- **Quién entra:** usuarios con permiso de escritura (push) en `GITHUB_REPO` (`hack-cchc-2026/js-chile`). Para dar acceso, se agrega a la persona como colaborador del repo; no hay que tocar código.
- **Secrets** (nunca en el repo): `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` y `COOKIE_ENCRYPTION_KEY`, con `npx wrangler secret put <NOMBRE>`.
- **GitHub OAuth App:** callback `https://js-chile-mcp.samuel-angulo.workers.dev/callback`. Si la organización restringe las OAuth Apps, un owner tiene que aprobarla.
- **Comandos:** `cd mcps/gateway && npm run type-check` · `npm test` · `npm run deploy`.
- **Conectar:** `claude mcp add --transport http js-chile https://js-chile-mcp.samuel-angulo.workers.dev/mcp`

## MCP de dominio: conocimiento (`mcps/conocimiento/`)

- **Worker:** `js-chile-conocimiento`. No tiene URL pública (`workers_dev: false`); solo lo llama el gateway.
- **Tool:** `buscar`, que en el gateway aparece como `conocimiento_buscar`.
- **Comandos:** `cd mcps/conocimiento && npm run type-check` · `npm test` · `npm run deploy` (regenera la KB antes de subir).

## MCP de dominio: postventa (`mcps/postventa/`)

- **Worker:** `js-chile-postventa`. No tiene URL pública; solo lo llama el gateway (binding `POSTVENTA`).
- **Tools** (en el gateway con prefijo `postventa_`): `proyecto`, `buscar_vivienda`, `ficha_depto`, `consultar_cobertura`, `buscar_responsable`, `valorizar_reparacion`, `horarios_disponibles`, `patrones_calidad`, `preparar_caso`. Todas son de solo lectura; `preparar_caso` arma borradores y no envía nada.
- **Datos:** `src/edificio.generated.json` es la ficha digital del Edificio Mirador Los Aromos (paquete ficticio de la CChC + datos simulados). Se regenera con `pip install ezdxf openpyxl && python scripts/postventa/generar_edificio.py <carpeta A_Edificio_Mirador_Los_Aromos_14p>`.
- **Lógica:** `src/postventa.ts` (funciones puras, garantía legal del art. 18 LGUC). Las tools están en `src/index.ts`.
- **Comandos:** `cd mcps/postventa && npm run type-check` · `npm test` · `npm run deploy`.
- **Orden de deploy:** primero `mcps/postventa`, después el gateway (que ya tiene el binding). Si se despliega el gateway antes, falla porque el servicio `js-chile-postventa` no existe.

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
