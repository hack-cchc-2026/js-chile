---
type: MCP Server
title: MCP Conocimiento
description: Servidor MCP de dominio que busca en la base de conocimiento generada desde data/.
resource: https://js-chile-conocimiento.samuel-angulo.workers.dev/mcp
tags: [mcp, conocimiento, kb]
generated: { by: human:js-chile, at: 2026-12-18T00:00:00Z }
# Extensiones del equipo
transport: streamable-http
auth: bearer-portal
server_id: conocimiento
owner: equipo
code: mcps/conocimiento/
---

Servidor de dominio detrás del [Portal MCP JS Chile](/mcps/portal.md). No se usa directo: solo acepta llamadas del portal (`Authorization: Bearer <PORTAL_TOKEN>`). Los clientes se conectan al portal.

# Cuándo usarlo

- Preguntas del dominio, del equipo o del hackathon.
- Saber qué APIs y MCPs existen.

# Tools

| Tool (en el portal) | Qué hace | Ejemplo |
|---|---|---|
| `conocimiento_buscar` | Busca en la KB generada desde `data/` y devuelve fragmentos con su fuente | `conocimiento_buscar("fechas del hackathon")` |
