import Anthropic from "@anthropic-ai/sdk";
import { buscarCliente, responder } from "@/lib/agente";

export const runtime = "nodejs";
export const maxDuration = 120;

type Cuerpo = {
	telefono: string;
	mensajes: Anthropic.Beta.BetaMessageParam[];
	texto?: string;
	foto?: { data: string; mediaType: "image/jpeg" | "image/png" | "image/webp" | "image/gif" };
	sistema?: boolean;
};

export async function POST(req: Request) {
	const c = (await req.json()) as Cuerpo;
	const contenido: Anthropic.Beta.BetaContentBlockParam[] = [];
	if (c.foto) contenido.push({ type: "image", source: { type: "base64", media_type: c.foto.mediaType, data: c.foto.data } });
	const texto = (c.sistema ? "[SISTEMA] " : "") + (c.texto?.trim() || (c.foto ? "(envió una foto)" : ""));
	contenido.push({ type: "text", text: texto });
	const mensajes = [...(c.mensajes ?? []), { role: "user" as const, content: contenido }];

	try {
		const r = await responder(mensajes, c.telefono);
		const v = buscarCliente(c.telefono);
		return Response.json({ ...r, cliente: v ? { nombre: v.propietario.nombre, depto: v.depto } : null });
	} catch (e) {
		if (e instanceof Anthropic.AuthenticationError) return Response.json({ error: "Falta ANTHROPIC_API_KEY en .env.local (o `ant auth login`)." }, { status: 500 });
		if (e instanceof Anthropic.RateLimitError) return Response.json({ error: "Demasiadas consultas seguidas. Espera un momento." }, { status: 429 });
		if (e instanceof Anthropic.APIError) return Response.json({ error: `Error de la API (${e.status}).` }, { status: 502 });
		throw e;
	}
}
