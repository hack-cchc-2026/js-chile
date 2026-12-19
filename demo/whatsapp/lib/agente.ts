// El agente TopKey: system prompt, tools de postventa (ejecutadas aquí mismo con la lógica del repo) y el loop con Claude.
import Anthropic from "@anthropic-ai/sdk";
import edificio from "./generated/edificio.json";
import kb from "./generated/kb.json";
import { crearPostventa, type Edificio } from "./generated/postventa";

const ED = edificio as unknown as Edificio;
const PV = crearPostventa(ED);
const MODELO = "claude-opus-5-5";

export type Caso = ReturnType<typeof PV.prepararCaso>;
export type Vivienda = NonNullable<ReturnType<typeof PV.buscarVivienda>>;

// ---------- tools ----------
type Entrada = Record<string, unknown>;
const s = (v: unknown) => (v == null ? "" : String(v));

const secciones = (kb as { titulo: string; texto: string }[]).flatMap((d) =>
	d.texto
		.split(/\n(?=# )/)
		.map((t) => ({ documento: d.titulo, texto: t.trim() }))
		.filter((x) => x.texto.length > 40),
);
const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
function buscarKB(consulta: string, limite = 3) {
	const terminos = norm(consulta).split(/\W+/).filter((t) => t.length > 3);
	return secciones
		.map((x) => ({ x, p: terminos.filter((t) => norm(x.texto).includes(t)).length }))
		.filter((r) => r.p > 0)
		.sort((a, b) => b.p - a.p)
		.slice(0, limite)
		.map((r) => ({ documento: r.x.documento, fragmento: r.x.texto.slice(0, 900) }));
}

const obj = (props: Record<string, unknown>, required: string[]) =>
	({ type: "object" as const, properties: props, required, additionalProperties: false });
const txt = (description: string) => ({ type: "string", description });

export const TOOLS: Anthropic.Tool[] = [
	{
		name: "ficha_depto",
		description:
			"Ficha del depto sacada de los planos: recintos y, en cada uno, los elementos con su partida del presupuesto, categoría legal y subcontrato. Úsala para saber qué elemento falló.",
		input_schema: obj({ depto: txt('Depto, ej. "804"'), recinto: txt('Opcional: "Cocina", "Baño 1", "Baño 2", "Dormitorio 1", "Estar-Comedor", "Acceso/Logia"') }, ["depto"]),
	},
	{
		name: "consultar_cobertura",
		description:
			"Aplica la garantía legal (art. 18 LGUC) a una partida del depto: plazo, desde cuándo corre, vencimiento, si está cubierto y quién ejecuta. Nunca calcules plazos a mano.",
		input_schema: obj({ depto: txt("Depto"), partida: txt('Ítem ("5.1") o elemento ("ventana")') }, ["depto", "partida"]),
	},
	{
		name: "buscar_responsable",
		description: "Subcontrato que ejecutó la partida (id, nombre, contacto) y su historial de casos.",
		input_schema: obj({ partida: txt('Ítem ("5.1") o elemento') }, ["partida"]),
	},
	{
		name: "horarios_disponibles",
		description: "Tres bloques de visita del subcontrato, para ofrecerlos al cliente como botones.",
		input_schema: obj({ subcontrato: txt('ID del subcontrato, ej. "S02"') }, ["subcontrato"]),
	},
	{
		name: "preparar_caso",
		description:
			"Arma el caso completo (resumen, cobertura, responsable y borrador del correo a la inmobiliaria para que lo apruebe). No envía nada.",
		input_schema: obj(
			{ depto: txt("Depto"), descripcion: txt("Falla en pocas palabras"), partida: txt("Ítem o elemento"), recinto: txt("Recinto") },
			["depto", "descripcion", "partida", "recinto"],
		),
	},
	{
		name: "buscar_manual",
		description:
			"Busca en el manual del propietario y la guía de garantía legal. Úsala si la falla parece de uso o mantención (condensación, ventilación, golpes).",
		input_schema: obj({ consulta: txt("Qué buscar") }, ["consulta"]),
	},
];

function ejecutar(nombre: string, a: Entrada): unknown {
	switch (nombre) {
		case "ficha_depto":
			return PV.fichaDepto(s(a.depto), a.recinto ? s(a.recinto) : undefined) ?? { error: "No encontré ese depto." };
		case "consultar_cobertura":
			return PV.consultarCobertura(s(a.depto), s(a.partida));
		case "buscar_responsable":
			return PV.buscarResponsable(s(a.partida)) ?? { error: "No encontré esa partida." };
		case "horarios_disponibles":
			return PV.horarios(s(a.subcontrato)) ?? { error: "No encontré ese subcontrato." };
		case "preparar_caso":
			return PV.prepararCaso({ depto: s(a.depto), descripcion: s(a.descripcion), partida: s(a.partida), recinto: s(a.recinto) });
		case "buscar_manual":
			return buscarKB(s(a.consulta));
		default:
			return { error: "Tool desconocida." };
	}
}

// ---------- prompt ----------
export function buscarCliente(telefono: string) {
	return PV.buscarVivienda({ telefono }) ?? null;
}

function sistema(v: Vivienda | null) {
	return `Eres TopKey, el agente de postventa de ${ED.proyecto.mandante} para el ${ED.proyecto.nombre}. Atiendes al propietario por WhatsApp. Principio: no le das más trabajo al equipo de postventa, se lo quitas.

Hoy es ${ED.proyecto.fecha_demo} (fecha de la demo).
Cliente identificado por su teléfono: ${v ? JSON.stringify(v) : "NO ENCONTRADO. Pide con amabilidad el número de depto."}

Cómo escribir:
- Español de Chile, cálido y breve: máximo 60 palabras por mensaje. Es WhatsApp: nada de títulos, tablas, listas largas ni markdown; para resaltar usa *así*. Máximo un emoji.
- Un mensaje = un paso. Termina con el siguiente paso o una pregunta.
- No le muestres al cliente datos internos: ni números de partida, ni categorías legales técnicas, ni montos, ni ids, ni nombres de tools.
- Si ofreces opciones, la última línea debe ser exactamente una de estas:
  [BOTONES] opción 1 | opción 2 | opción 3   (máximo 3, de hasta 20 caracteres cada una)
  [LISTA] Texto del botón | opción 1 | opción 2 | ...   (hasta 10)
- Fechas cortas en español, por ejemplo "lun 10 jun, 15:00".

Camino del caso:
1. Primer mensaje con una falla: saluda por el nombre, muestra que entendiste y pide en un solo mensaje una foto y desde cuándo pasa (y el recinto si no está claro). Si no tiene foto, sigue igual.
2. Con eso: usa ficha_depto con el recinto para identificar el elemento, después consultar_cobertura y buscar_responsable y, si está cubierto, horarios_disponibles. Dile en 2 o 3 líneas qué viste en la foto (si hay), que está cubierto por la garantía y hasta cuándo, y qué empresa irá. Ofrece los 3 horarios como [BOTONES].
3. Cuando elija horario: usa preparar_caso. Dile que dejaste la visita reservada y que la inmobiliaria la confirma en minutos. Sin opciones.
4. Los mensajes que empiezan con [SISTEMA] son avisos internos, no del cliente: reacciona escribiéndole al cliente lo que corresponde.
5. Tras la visita, pregunta si quedó resuelto: [BOTONES] Sí, quedó bien | Sigue el problema
6. Si quedó bien: [LISTA] Evaluar atención | 5 · Excelente | 4 · Buena | 3 · Regular | 2 · Mala | 1 · Muy mala
7. Con la nota: agradece y cierra en una línea. Si la nota es 1 o 2, o sigue el problema, di que una persona del equipo lo llamará hoy.

Reglas:
- La cobertura sale solo de consultar_cobertura; explica el plazo con la fecha desde la que corre.
- Si es uso o mantención, responde con buscar_manual y cierra sin visita.
- No inventes cifras, nombres, fechas ni horarios.
- Emergencia de agua, gas o electricidad: primero que cierre la llave de paso o baje el automático.
- Si amenaza con demanda o SERNAC, o discute una cobertura vencida, di que lo llamará una persona del equipo.`;
}

// ---------- loop ----------
let client: Anthropic | null = null;

export type Respuesta = {
	mensajes: Anthropic.Beta.BetaMessageParam[];
	texto: string;
	caso: Caso | null;
};

export async function responder(mensajes: Anthropic.Beta.BetaMessageParam[], telefono: string): Promise<Respuesta> {
	client ??= new Anthropic();
	const vivienda = buscarCliente(telefono);
	const historial = [...mensajes];
	let caso: Caso | null = null;

	for (let ronda = 0; ronda < 8; ronda++) {
		const r = await client.beta.messages.create({
			model: MODELO,
			max_tokens: 16000,
			betas: ["server-side-fallback-2026-07-01"],
			fallbacks: "default",
			output_config: { effort: "low" },
			cache_control: { type: "ephemeral" },
			system: sistema(vivienda),
			tools: TOOLS,
			messages: historial,
		});
		historial.push({ role: "assistant", content: r.content });

		if (r.stop_reason === "refusal") {
			return { mensajes: historial, texto: "Perdón, no pude procesar eso. Una persona del equipo te va a contactar.", caso };
		}
		if (r.stop_reason !== "tool_use") {
			const texto = r.content
				.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
				.map((b) => b.text)
				.join("\n")
				.trim();
			return { mensajes: historial, texto, caso };
		}

		const resultados: Anthropic.Beta.BetaToolResultBlockParam[] = [];
		for (const b of r.content) {
			if (b.type !== "tool_use") continue;
			let out: unknown;
			try {
				out = ejecutar(b.name, (b.input ?? {}) as Entrada);
			} catch (e) {
				out = { error: e instanceof Error ? e.message : "Error" };
			}
			if (b.name === "preparar_caso" && out && typeof out === "object" && !("error" in out)) caso = out as Caso;
			resultados.push({ type: "tool_result", tool_use_id: b.id, content: JSON.stringify(out) });
		}
		historial.push({ role: "user", content: resultados });
	}
	return { mensajes: historial, texto: "Dame un momento, estoy revisando tu caso.", caso };
}
