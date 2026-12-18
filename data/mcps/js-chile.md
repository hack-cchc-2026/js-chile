---
type: MCP Server
title: JS Chile MCP
description: MCP gateway del equipo en Cloudflare Workers, con login GitHub.
resource: https://js-chile-mcp.samuel-angulo.workers.dev/mcp
tags: [mcp, gateway, cloudflare]
generated: { by: human:js-chile, at: 2026-12-18T00:00:00Z }
# Extensiones del equipo
transport: streamable-http
auth: oauth-github
owner: equipo
code: mcp/
---

Gateway MCP del equipo (código en `mcp/` del repo). Solo entran miembros con permiso de escritura en `hack-cchc-2026/js-chile`.

# Cuándo usarlo

- Para todas las tools propias del equipo.

# Tools

| Tool | Qué hace | Ejemplo |
|---|---|---|
| `add` | Suma dos números (tool de ejemplo) | `add(2, 3)` → `5` |
| `buscar_conocimiento` | Busca en la KB generada desde `data/` y devuelve fragmentos con su fuente | `buscar_conocimiento("fechas del hackathon")` |

# Examples

```bash
claude mcp add --transport http js-chile https://js-chile-mcp.samuel-angulo.workers.dev/mcp
```
