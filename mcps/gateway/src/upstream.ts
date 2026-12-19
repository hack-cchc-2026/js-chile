// Habla MCP (JSON-RPC sobre Streamable HTTP) con los Workers de dominio por Service Binding.
// Los Workers de dominio no tienen URL pública: solo el gateway los alcanza.

/** server_id → nombre del Service Binding en wrangler.jsonc. Para sumar un dominio: binding + una línea aquí. */
export const DOMINIOS: Record<string, keyof Env> = {
	conocimiento: "CONOCIMIENTO",
	postventa: "POSTVENTA",
};

export type UpstreamTool = {
	name: string;
	description?: string;
	inputSchema: Record<string, unknown>;
	annotations?: Record<string, unknown>;
};

/** `conocimiento` + `buscar` → `conocimiento_buscar`. El server_id no lleva `_`. */
export const prefixName = (serverId: string, tool: string) => `${serverId}_${tool}`;

/** Extrae el resultado JSON-RPC de una respuesta JSON o SSE (`event: message\ndata: {...}`). */
export function parseRpcResponse(contentType: string | null, body: string): any {
	if (contentType?.includes("application/json")) return JSON.parse(body);
	const data = body
		.split(/\r?\n/)
		.filter((l) => l.startsWith("data:"))
		.map((l) => l.slice(5).trim())
		.filter(Boolean);
	if (!data.length) throw new Error("Respuesta MCP vacía del dominio");
	return JSON.parse(data[data.length - 1]);
}

export async function rpc(binding: Fetcher, method: string, params: unknown): Promise<any> {
	const res = await binding.fetch("https://upstream/mcp", {
		method: "POST",
		headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
		body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
	});
	if (!res.ok) throw new Error(`Dominio respondió HTTP ${res.status}`);
	const msg = parseRpcResponse(res.headers.get("content-type"), await res.text());
	if (msg.error) throw new Error(msg.error.message ?? "Error del dominio");
	return msg.result;
}

// shortcut: cache por isolate de 60 s; un tool nuevo en un dominio tarda hasta 60 s en verse. Usar KV o invalidación si molesta.
const cache = new Map<string, { at: number; tools: UpstreamTool[] }>();
const TTL_MS = 60_000;

export async function listTools(serverId: string, binding: Fetcher, now = Date.now()): Promise<UpstreamTool[]> {
	const hit = cache.get(serverId);
	if (hit && now - hit.at < TTL_MS) return hit.tools;
	const { tools } = await rpc(binding, "tools/list", {});
	cache.set(serverId, { at: now, tools });
	return tools;
}
