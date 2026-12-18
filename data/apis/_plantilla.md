---
id: nombre-api
type: api
base_url: https://api.ejemplo.cl/v1
spec: openapi.yaml
auth: api-key | oauth | none
secret_name: NOMBRE_DEL_SECRET   # solo el nombre, nunca el valor
rate_limit: …
source: URL de la documentación oficial
updated: AAAA-MM-DD
---

# Nombre de la API

Cada API vive en su propia carpeta: `apis/<nombre-api>/README.md` (este formato) + `apis/<nombre-api>/openapi.yaml`.

## Qué datos entrega
- …

## Operaciones que se exponen como tools
| Operación (operationId) | Tool MCP | Descripción para el modelo |
|---|---|---|
| `getObra` | `buscar_obra` | Busca una obra por ID o nombre… |

## Notas
Paginación, formatos de fecha, errores comunes.
