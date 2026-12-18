---
type: API
title: Nombre de la API
description: Qué datos entrega, en una frase.
resource: https://api.ejemplo.cl/v1
tags: [api]
status: draft
generated: { by: human:<id>, at: AAAA-MM-DDT00:00:00Z }
sources:
  - { id: docs, resource: https://docs.ejemplo.cl, title: Documentación oficial }
# Extensiones del equipo
spec: openapi.yaml            # junto a este archivo
auth: api-key | oauth | none
secret_name: NOMBRE_DEL_SECRET  # solo el nombre, nunca el valor
rate_limit: …
---

Cada API vive en su carpeta: `apis/<nombre-api>/README.md` (este formato) + `apis/<nombre-api>/openapi.yaml`.

# Operaciones que se exponen como tools

| Operación (operationId) | Tool MCP | Descripción para el modelo |
|---|---|---|
| `getObra` | `buscar_obra` | Busca una obra por ID o nombre… |

# Notas

Paginación, formatos de fecha, errores comunes.[^docs]

[^docs]: Documentación oficial
