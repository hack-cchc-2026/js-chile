import { env } from "cloudflare:workers";
import OAuthProvider from "@cloudflare/workers-oauth-provider";
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";
import { GitHubHandler } from "./github-handler";
import { createIndex, formatHits, type KbChunk } from "./kb";
import kb from "./kb.generated.json";

// KB generada desde data/ por backend/build.mjs (se regenera en cada deploy).
const searchKb = createIndex(kb.chunks as KbChunk[]);

function createServer() {
	const server = new McpServer({
		name: "JS Chile MCP",
		version: "1.0.0",
	});

	server.registerTool(
		"add",
		{
			description: "Suma dos números. Tool de ejemplo.",
			inputSchema: z.object({ a: z.number(), b: z.number() }),
		},
		async ({ a, b }) => ({
			content: [{ type: "text", text: String(a + b) }],
		}),
	);

	server.registerTool(
		"buscar_conocimiento",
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

// /mcp exige token OAuth; el login lo hace GitHub (github-handler.ts) y solo entran miembros de GITHUB_REPO.
export default new OAuthProvider<Env>({
	apiHandler: {
		fetch(request: Request, env: Env, ctx: ExecutionContext) {
			return mcpHandler(request, env, ctx);
		},
	},
	apiRoute: "/mcp",
	authorizeEndpoint: "/authorize",
	clientRegistrationEndpoint: "/register",
	defaultHandler: GitHubHandler as any,
	tokenEndpoint: "/token",
	resourceMetadata: { resource: env.MCP_RESOURCE },
});
