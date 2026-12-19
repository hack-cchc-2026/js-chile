---
type: MCP Server
title: JS Chile MCP Gateway
description: Punto de entrada único que hace login con GitHub y junta las tools de todos los MCP de dominio del equipo.
resource: https://js-chile-mcp.samuel-angulo.workers.dev/mcp
tags: [mcp, gateway, cloudflare]
generated: { by: human:js-chile, at: 2026-12-19T00:00:00Z }
# Extensiones del equipo
transport: streamable-http
auth: oauth-github (miembros con push en hack-cchc-2026/js-chile)
owner: equipo
code: mcps/gateway/
---

Los clientes (Claude, ChatGPT, Codex…) se conectan **solo** al gateway. El gateway:

1. Hace el login con GitHub (OAuth 2.1). Solo entran usuarios con permiso de escritura en `hack-cchc-2026/js-chile`.
2. Junta las tools de cada Worker de dominio, por Service Binding, con el prefijo `{server_id}_`.
3. Reenvía cada llamada al dominio que corresponde.

# Servidores de dominio

| Server ID | Servidor | Tools |
|---|---|---|
| `conocimiento` | [MCP Conocimiento](/mcps/conocimiento.md) | `conocimiento_buscar` |
| `postventa` | [MCP Postventa](/mcps/postventa.md) | `postventa_buscar_vivienda`, `postventa_ficha_depto`, `postventa_consultar_cobertura`, `postventa_buscar_responsable`, `postventa_valorizar_reparacion`, `postventa_horarios_disponibles`, `postventa_patrones_calidad`, `postventa_preparar_caso`, `postventa_proyecto` |

# Examples

```bash
claude mcp add --transport http js-chile https://js-chile-mcp.samuel-angulo.workers.dev/mcp
```
