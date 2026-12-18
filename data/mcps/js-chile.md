---
id: js-chile
type: mcp
url: https://js-chile-mcp.samuel-angulo.workers.dev/mcp
transport: streamable-http
auth: oauth-github
owner: equipo
updated: 2026-12-18
---

# JS Chile MCP

MCP gateway del equipo, en Cloudflare Workers (código en `mcp/`). Solo entran miembros con permiso de escritura en `hack-cchc-2026/js-chile`.

## Cuándo usarlo
- Para todas las tools propias del equipo.

## Tools
| Tool | Qué hace | Ejemplo de uso |
|---|---|---|
| `add` | Suma dos números (tool de ejemplo) | `add(2, 3)` → `5` |

## Notas
- Conectar: `claude mcp add --transport http js-chile https://js-chile-mcp.samuel-angulo.workers.dev/mcp`
