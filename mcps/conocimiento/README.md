# mcps/conocimiento · Worker de dominio "Conocimiento"

Worker MCP de JS Chile que busca en la base de conocimiento del agente TopKey : documentos del dominio (como el manual del propietario del Edificio Mirador Los Aromos), APIs y MCPs disponibles.

- **Tool**: `buscar`. A través del gateway se ve como `conocimiento_buscar`.
- **Datos**: `src/kb.generated.json`, que genera `backend/build.mjs` a partir de `data/knowledge/`. No se edita a mano: se cambia `data/` y se regenera.
- **Acceso**: solo por Service Binding desde el gateway (`mcps/gateway`). No tiene URL pública (`workers_dev: false`).

## Desarrollo

```bash
npm install
npm test            # tests
npm run deploy      # normalmente lo hace el workflow de CI al pushear a main
```

Para agregar otro dominio, ver la sección "Agregar un dominio nuevo" en [`CLAUDE.md`](../../CLAUDE.md).

Este Worker partió del template `remote-mcp-authless` de Cloudflare; el código del template se reemplazó por la tool de búsqueda de JS Chile.
