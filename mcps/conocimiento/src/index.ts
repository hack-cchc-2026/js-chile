import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";
import { createIndex, formatHits, type KbChunk } from "./kb";
import kb from "./kb.generated.json";

// KB generada desde data/ por backend/build.mjs (se regenera en cada deploy).
const searchKb = createIndex(kb.chunks as KbChunk[]);

function createServer() {
	const server = new McpServer({
		name: "JS Chile · Conocimiento",
		version: "1.0.0",
	});

	// En el gateway se ve como `conocimiento_buscar` (prefijo = server_id en mcps/gateway/src/upstream.ts).
	server.registerTool(
		"buscar",
		{
			description:
				"Busca en la base de conocimiento del equipo JS Chile: documentos del dominio, APIs y MCPs disponibles (data/ del repo). " +
				"Úsala antes de responder preguntas del dominio o sobre qué APIs/tools existen. Devuelve fragmentos con su fuente: cítala en la respuesta.",
			inputSchema: z.object({
				consulta: z.string().min(2).describe("Qué buscar, en lenguaje natural o palabras clave."),
				limite: z.number().int().min(1).max(10).default(5).describe("Máximo de fragmentos a devolver."),
			}),
		},
		async ({ consulta, limite }) => ({
			content: [{ type: "text", text: formatHits(searchKb(consulta, limite)) }],
		}),
	);

	return server;
}

const mcpHandler = createMcpHandler(createServer);

export default {
	// Sin URL pública (workers_dev: false): solo lo alcanza el gateway por Service Binding.
	fetch(request: Request, env: Env, ctx: ExecutionContext) {
		return mcpHandler(request, env, ctx);
	},
} satisfies ExportedHandler<Env>;
