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

## Arquitectura: MCP Gateway

Los MCP no se construyen uno por uno: un **gateway** es el único punto de entrada para los clientes MCP. Cada backend se registra como **target** y el gateway lo expone como herramientas MCP.

```
Clientes MCP ──MCP──▶ GATEWAY ──▶ Targets
(Claude, agentes,     1. Transporte (Streamable HTTP)      API REST (OpenAPI)
 IDEs)                2. Auth de entrada (OAuth/JWT)       Funciones (Lambda)
                      3. Catálogo de tools                 Servidores MCP existentes
                      4. Política (quién usa qué tool)     SaaS / servicios internos
                      5. Traducción MCP ⇄ backend
                      6. Auth de salida (vault)
                      7. Logs / auditoría
```

1. **Transporte:** atiende `initialize`, `tools/list` y `tools/call` por Streamable HTTP. El cliente ve un solo servidor.
2. **Auth de entrada:** se valida al usuario una sola vez con OAuth 2.1 o un JWT del IdP.
3. **Catálogo:** junta las tools de todos los targets con un prefijo por target (`billing__get_invoice`). Si hay muchas, conviene búsqueda semántica de tools.
4. **Política:** filtra qué tools ve y ejecuta cada usuario o rol.
5. **Traducción (aquí se "crea" el MCP):**
   - **OpenAPI → tools:** cada operación pasa a ser una tool y los parámetros y el body forman el `inputSchema`.
   - **Función → tool:** la función se expone con un schema.
   - **MCP existente:** se reexpone como proxy.
6. **Auth de salida:** el gateway guarda las credenciales de cada backend. El cliente nunca las ve.
7. **Observabilidad:** se registra cada `tools/call` (usuario, tool, args, latencia, error) y se aplica rate limiting.

**Flujo de una llamada:**
1. El cliente obtiene un token y hace `tools/list`, que viene filtrado por sus permisos.
2. Hace `tools/call`, y el gateway valida el token y la política.
3. El gateway enruta al target, inyecta la credencial y traduce la llamada.
4. Devuelve el resultado MCP y registra la auditoría.

**Referencia:** Amazon Bedrock AgentCore Gateway implementa este patrón. Sus targets son Lambda, OpenAPI, Smithy y MCP; la entrada usa JWT/Cognito y la salida AgentCore Identity.

**Reglas al trabajar en el gateway:**
- Una tool nueva se agrega como target o spec, no como un servidor MCP aparte, salvo que la lógica lo justifique.
- Nunca expongas secretos de backend al cliente.
- Las tools destructivas tienen que quedar detrás de la política.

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

## Contexto del agente (`data/`)

Fuente de verdad del agente: instrucciones, MCPs, APIs y conocimiento en crudo. **Es un bundle [OKF v0.2](https://github.com/GoogleCloudPlatform/knowledge-catalog/blob/main/okf/SPEC.md)**: todo `.md` lleva frontmatter YAML con `type` (salvo `index.md`/`log.md`). El backend lo consume desde otro directorio. Ver `data/README.md`.

- Al agregar una tool o una API, actualizar también su `.md` en `data/` y su entrada en `data/index.md`.
- Antes de comitear cambios en `data/`: `node scripts/okf-check.mjs`.

## Contexto

Repo del equipo **JS Chile** para el Hack 2026 CChC (18 al 20 de diciembre de 2026). Prioriza soluciones simples y rápidas.
