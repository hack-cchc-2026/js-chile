import OAuthProvider from "@cloudflare/workers-oauth-provider";
import { fromJsonSchema, McpServer } from "@modelcontextprotocol/server";
import { env } from "cloudflare:workers";
import { createMcpHandler } from "agents/mcp/server";
import { GitHubHandler } from "./github-handler";
import { DOMINIOS, listTools, prefixName, rpc } from "./upstream";

// Gateway MCP: junta las tools de cada Worker de dominio (Service Bindings) con prefijo `{server_id}_`
// y reenvía cada llamada al dominio que corresponde.
async function createServer() {
	const server = new McpServer({ name: "JS Chile MCP Gateway", version: "2.0.0" });

	for (const [serverId, bindingName] of Object.entries(DOMINIOS)) {
		const binding = env[bindingName] as Fetcher;
		let tools;
		try {
			tools = await listTools(serverId, binding);
		} catch (e) {
			// Un dominio caído no debe botar el gateway: sus tools simplemente no aparecen.
			console.error(`Dominio ${serverId} no disponible:`, e);
			continue;
		}
		for (const tool of tools) {
			server.registerTool(
				prefixName(serverId, tool.name),
				{
					description: tool.description,
					inputSchema: fromJsonSchema(tool.inputSchema as any),
					annotations: tool.annotations,
				},
				async (args: unknown) => rpc(binding, "tools/call", { name: tool.name, arguments: args }),
			);
		}
	}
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
