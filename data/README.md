# data/ — contexto del agente (fuente de verdad)

Todo lo que el agente y sus MCPs necesitan saber, en **crudo y legible por humanos**. No hay código aquí: otro directorio (el backend) lee esta carpeta y genera de ella la KB, las tools y la configuración. Si algo del agente cambia, cambia **aquí** primero.

```
data/
├── agent/       Quién es el agente: instrucciones, reglas, tono
├── mcps/        Un .md por servidor MCP disponible: URL, auth, tools, cuándo usarlo
├── apis/        Una carpeta por API: spec OpenAPI + notas (auth, límites)
├── knowledge/   Conocimiento del dominio en Markdown (lo que va a la KB / OKF)
└── sources/     Originales sin procesar (PDF, XLSX, etc.) de donde sale knowledge/
```

## Qué va en cada carpeta

| Carpeta | Contenido | El backend lo convierte en… |
|---|---|---|
| `agent/` | `instructions.md`: system prompt, reglas, límites | Instrucciones del agente y campo `instructions` del MCP |
| `mcps/` | `<nombre>.md` por servidor MCP (propio o de terceros) | Config de clientes MCP / catálogo del gateway |
| `apis/` | `<api>/openapi.yaml` + `<api>/README.md` | Tools MCP (una por operación) |
| `knowledge/` | `<tema>/<doc>.md` con frontmatter | Documentos de la KB (RAG) |
| `sources/` | Archivos originales | Nada directo: se procesan a mano o con script hacia `knowledge/` |

## Convenciones

- **Nombres:** `kebab-case`, sin espacios ni tildes (`normas-seguridad.md`).
- **Frontmatter obligatorio** en todo `.md` de `mcps/`, `apis/` y `knowledge/` (ver `_plantilla.md` de cada carpeta). El backend lo usa para indexar y filtrar.
- **Un documento = un tema.** Mejor varios archivos chicos que uno gigante: la KB recupera por fragmentos.
- **Siempre citar la fuente** (`source:` en el frontmatter) para que el agente pueda referenciarla.
- **Nunca secretos** (API keys, tokens, client secrets). Aquí solo va el *nombre* del secret; el valor vive en el gestor de secrets.
- Archivos que empiezan con `_` (plantillas) **no** se cargan a la KB.
