import assert from "node:assert/strict";
import { listTools, parseRpcResponse, prefixName, rpc } from "../src/upstream.ts";

assert.equal(prefixName("conocimiento", "buscar"), "conocimiento_buscar");

// SSE y JSON
assert.deepEqual(parseRpcResponse("text/event-stream", 'event: message\ndata: {"result":{"ok":1}}\n\n'), { result: { ok: 1 } });
assert.deepEqual(parseRpcResponse("application/json", '{"result":2}'), { result: 2 });
assert.throws(() => parseRpcResponse("text/event-stream", ""), /vacía/);

// Fetcher falso: simula un Worker de dominio.
let calls = 0;
const fake = (reply: (body: any) => Response) => ({
	fetch: async (_u: string, init: RequestInit) => {
		calls++;
		return reply(JSON.parse(init.body as string));
	},
}) as unknown as Fetcher;
const sse = (o: unknown) => new Response(`event: message\ndata: ${JSON.stringify(o)}\n\n`, { headers: { "content-type": "text/event-stream" } });

const ok = fake((b) => sse({ jsonrpc: "2.0", id: 1, result: b.method === "tools/list" ? { tools: [{ name: "buscar", inputSchema: { type: "object" } }] } : { echo: b.params } }));
assert.deepEqual(await rpc(ok, "tools/call", { name: "buscar", arguments: { consulta: "x" } }), { echo: { name: "buscar", arguments: { consulta: "x" } } }, "reenvía nombre sin prefijo y args");

// Cache de 60 s por dominio
calls = 0;
await listTools("d1", ok, 0);
await listTools("d1", ok, 30_000);
assert.equal(calls, 1, "usa cache dentro de 60 s");
await listTools("d1", ok, 61_000);
assert.equal(calls, 2, "refresca después de 60 s");

// Errores del dominio
await assert.rejects(rpc(fake(() => sse({ jsonrpc: "2.0", id: 1, error: { message: "boom" } })), "tools/list", {}), /boom/);
await assert.rejects(rpc(fake(() => new Response("no", { status: 401 })), "tools/list", {}), /HTTP 401/);
console.log("upstream OK");
