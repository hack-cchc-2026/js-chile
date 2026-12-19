---
type: Guide
title: Cómo usar data/
description: Propósito, estructura y convenciones OKF del contexto del agente.
tags: [convenciones, okf]
generated: { by: human:js-chile, at: 2026-12-18T00:00:00Z }
---

# data/ — contexto del agente (fuente de verdad)

Todo lo que el agente y sus MCPs necesitan saber, en **crudo y legible por humanos**. No hay código aquí: otro directorio (el backend) lee esta carpeta y genera de ella la KB, las tools y la configuración. Si algo del agente cambia, cambia **aquí** primero.

**Toda la carpeta es un bundle [OKF v0.2](https://github.com/GoogleCloudPlatform/knowledge-catalog/blob/main/okf/SPEC.md)** (Open Knowledge Format, Google Cloud): una carpeta de `.md` con frontmatter YAML. Cada `.md` es un *concepto*, y su ID es su ruta sin `.md` (por ejemplo `mcps/js-chile`).

```
data/
├── index.md     Índice raíz del bundle (okf_version) — reservado OKF
├── agent/       Quién es el agente: instrucciones, reglas, tono
├── mcps/        Un .md por servidor MCP: URL, auth, tools, cuándo usarlo
├── apis/        Una carpeta por API: README.md (concepto) + openapi.yaml
├── knowledge/   Conocimiento del dominio: knowledge/<tema>/<doc>.md
└── sources/     Originales sin procesar (PDF, XLSX…) de donde sale knowledge/
```

| Carpeta | `type` OKF | El backend lo convierte en… |
|---|---|---|
| `agent/` | `Agent Instructions` | System prompt y campo `instructions` del MCP |
| `mcps/` | `MCP Server` | Catálogo del gateway / config de clientes MCP |
| `apis/` | `API` | Tools MCP (una por operación del OpenAPI) |
| `knowledge/` | `Reference`, `Playbook`, `Metric`, `Glossary`… | Documentos de la KB |
| `sources/` | — (no son `.md`) | Nada directo: materia prima para `knowledge/` |

## Reglas OKF (obligatorias)

1. **Todo `.md` lleva frontmatter con `type`**, salvo `index.md` y `log.md` (reservados). Es lo único que exige la spec; lo verifica `node scripts/okf-check.mjs`.
2. **No usar `index.md` ni `log.md` como nombre de concepto.**
   - `index.md`: lista de contenido, sin frontmatter.
   - `log.md`: historial de cambios, el más nuevo primero.
3. **Fechas en ISO 8601 con zona:** `2026-12-18T00:00:00Z`.

## Convenciones del equipo

- **Campos recomendados:** `title`, `description` (una frase), `resource` (URL del recurso real), `tags` y `generated: { by: human:<id>, at: … }`.
- **Autor (`by`):**
  - `human:<id>` si lo escribió una persona.
  - `<herramienta>/<versión>` si lo generó un agente.
  - Para marcar algo como revisado se agrega `verified: { by: human:<id>, at: … }`.
- **Fuentes:** van en `sources:`, con `- { id: clave, resource: URL-o-ruta, title: … }`. Para citar una afirmación se usa una nota al pie con el mismo id: `texto[^clave]`.
- **Links entre conceptos:** se escriben relativos a la raíz del bundle, como `[Gateway](/mcps/gateway.md)`. Esos links son los que convierten la carpeta en un grafo.
- **Estado:** `status: draft | stable | deprecated`. Si se omite, cuenta como `stable`.
- **Nombres de archivo:** en `kebab-case`, sin espacios ni tildes. Un documento por tema, y mejor varios archivos chicos que uno grande.
- **Plantillas:** los archivos que empiezan con `_` son plantillas, y el backend no los carga.
- **Secretos:** nunca van aquí. Solo se anota el *nombre* del secret (`secret_name`).
- **Campos propios:** se permiten (por ejemplo `transport`, `auth`, `base_url`). OKF los acepta sin problema.
