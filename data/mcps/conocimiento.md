---
type: MCP Server
title: MCP Conocimiento
description: Servidor MCP de dominio que busca en la base de conocimiento generada desde data/.
tags: [mcp, conocimiento, kb]
generated: { by: human:js-chile, at: 2026-12-18T00:00:00Z }
# Extensiones del equipo
transport: streamable-http
auth: service-binding (sin URL pública)
server_id: conocimiento
owner: equipo
code: mcps/conocimiento/
---

Servidor de dominio detrás del [JS Chile MCP Gateway](/mcps/gateway.md). No tiene URL pública: solo lo llama el gateway por Service Binding. Los clientes se conectan al gateway.

# Cuándo usarlo

- Preguntas del dominio, del equipo o del hackathon.
- Saber qué APIs y MCPs existen.

# Tools

| Tool (en el gateway) | Qué hace | Ejemplo |
|---|---|---|
| `conocimiento_buscar` | Busca en la KB generada desde `data/` y devuelve fragmentos con su fuente | `conocimiento_buscar("fechas del hackathon")` |
