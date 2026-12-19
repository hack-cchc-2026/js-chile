---
type: MCP Portal
title: Portal MCP JS Chile
description: Punto de entrada único (Cloudflare MCP Server Portal) que junta todos los MCP de dominio del equipo.
tags: [mcp, gateway, portal, cloudflare]
resource: https://mcp.samuelangulo.com/mcp
status: draft   # pasar a stable cuando se confirme una llamada a tool con login real
generated: { by: human:js-chile, at: 2026-12-18T00:00:00Z }
sources:
  - { id: cf-portals, resource: https://developers.cloudflare.com/cloudflare-one/access-controls/ai-controls/mcp-portals/, title: Cloudflare MCP server portals }
# Extensiones del equipo
transport: streamable-http
auth: cloudflare-access + github (lista de correos)
---

Los clientes (Claude, ChatGPT, Codex…) se conectan **solo** al portal. El portal hace el login con Cloudflare Access usando GitHub, y solo deja entrar a la lista de correos del equipo; junta las tools de cada servidor de dominio con el prefijo `{server_id}_` y las enruta.[^cf-portals]

# Servidores

| Server ID | Servidor | Tools |
|---|---|---|
| `conocimiento` | [MCP Conocimiento](/mcps/conocimiento.md) | `conocimiento_buscar` |

# Examples

```bash
claude mcp add --transport http js-chile https://mcp.samuelangulo.com/mcp
```

[^cf-portals]: Cloudflare MCP server portals
