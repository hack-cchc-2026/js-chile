import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";
import edificio from "./edificio.generated.json";
import { crearPostventa, type Edificio } from "./postventa";

// Ficha digital del Edificio Mirador Los Aromos (datos de la CChC + datos simulados).
// Se regenera con scripts/postventa/generar_edificio.py.
const pv = crearPostventa(edificio as unknown as Edificio);

const json = (data: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(data, null, 1) }] });
const noEncontrado = (que: string) => ({ content: [{ type: "text" as const, text: `No encontré ${que}.` }], isError: true });
const soloLectura = { readOnlyHint: true, openWorldHint: false };
const fecha = z
	.string()
	.regex(/^\d{4}-\d{2}-\d{2}$/)
	.optional()
	.describe("Fecha AAAA-MM-DD. Si se omite, se usa la fecha de la demo.");

function createServer() {
	const server = new McpServer({ name: "JS Chile · Postventa", version: "1.0.0" });

	// En el gateway cada tool aparece con el prefijo `postventa_`.
	server.registerTool(
		"proyecto",
		{
			description:
				"Datos del proyecto en postventa: mandante, constructora, proyectistas, fecha de recepción final, postventa de la constructora, retención, provisión de postventa y la fecha que usa la demo como 'hoy'.",
			inputSchema: z.object({}),
			annotations: soloLectura,
		},
		async () => json(edificio.proyecto),
	);

	server.registerTool(
		"buscar_vivienda",
		{
			description:
				"Identifica al cliente y su vivienda por teléfono (el número desde el que escribe por WhatsApp) o por número de depto. " +
				"Devuelve propietario, piso, tipología, fachada, fecha de escritura e inscripción en el Conservador, y sus casos previos (memoria del cliente). " +
				"Úsala siempre al empezar una conversación.",
			inputSchema: z.object({
				telefono: z.string().optional().describe("Teléfono del cliente, en cualquier formato."),
				depto: z.string().optional().describe('Número de depto, por ejemplo "804".'),
			}),
			annotations: soloLectura,
		},
		async (q) => {
			const v = pv.buscarVivienda(q);
			return v ? json(v) : noEncontrado("una vivienda con ese teléfono o depto; pide edificio y número de depto");
		},
	);

	server.registerTool(
		"ficha_depto",
		{
			description:
				"Ficha digital del depto, sacada de los planos: recintos con su m², y en cada uno los elementos (ventana, calefont, tabique, artefactos, tablero…) " +
				"con su partida del presupuesto, categoría legal y subcontrato que lo ejecutó. Incluye cuándo se terminaron pinturas y ventanas en ese piso. " +
				"Úsala para diagnosticar: qué hay en el recinto donde está la falla.",
			inputSchema: z.object({
				depto: z.string().describe('Número de depto, por ejemplo "804".'),
				recinto: z.string().optional().describe('Filtra un recinto: "Cocina", "Baño 1", "Dormitorio 2", "Estar-Comedor", "Acceso/Logia".'),
			}),
			annotations: soloLectura,
		},
		async ({ depto, recinto }) => {
			const f = pv.fichaDepto(depto, recinto);
			return f ? json(f) : noEncontrado(`el depto ${depto}`);
		},
	);

	server.registerTool(
		"consultar_cobertura",
		{
			description:
				"Decide si una falla está cubierta por la garantía legal (art. 18 LGUC, Ley 20.016): estructura 10 años e instalaciones o elementos constructivos 5 años desde la recepción final; " +
				"terminaciones 3 años desde la inscripción en el Conservador. Dice desde cuándo corre, cuándo vence, si sigue vigente y quién ejecuta la reparación " +
				"(constructora durante su postventa contractual, después la inmobiliaria). No considera mal uso: eso lo decide el diagnóstico.",
			inputSchema: z.object({
				depto: z.string().describe("Número de depto."),
				partida: z.string().describe('Ítem del presupuesto ("4.10") o nombre del elemento ("ventana", "calefont").'),
				fecha,
			}),
			annotations: soloLectura,
		},
		async ({ depto, partida, fecha }) => json(pv.consultarCobertura(depto, partida, fecha)),
	);

	server.registerTool(
		"buscar_responsable",
		{
			description:
				"Quién ejecutó una partida (subcontrato con contacto), cuántos casos previos tiene, sus reaperturas y nota promedio, y cómo se recupera el costo. " +
				"Úsala para despachar la reparación al responsable correcto.",
			inputSchema: z.object({
				partida: z.string().describe('Ítem del presupuesto ("5.5") o nombre del elemento ("calefont").'),
			}),
			annotations: soloLectura,
		},
		async ({ partida }) => {
			const r = pv.buscarResponsable(partida);
			return r ? json(r) : noEncontrado(`la partida "${partida}"`);
		},
	);

	server.registerTool(
		"valorizar_reparacion",
		{
			description: "Valoriza una reparación con el precio unitario del contrato (UF y pesos), para cobrarle al responsable sin discusión.",
			inputSchema: z.object({
				partida: z.string().describe('Ítem del presupuesto ("4.8") o nombre del elemento.'),
				cantidad: z.number().positive().describe("Cantidad en la unidad de la partida (m2, ml, un…)."),
			}),
			annotations: soloLectura,
		},
		async ({ partida, cantidad }) => {
			const v = pv.valorizar(partida, cantidad);
			return v ? json(v) : noEncontrado(`la partida "${partida}"`);
		},
	);

	server.registerTool(
		"horarios_disponibles",
		{
			description: "Tres bloques de visita disponibles del subcontrato, para ofrecerlos al cliente como botones. Agenda simulada para la demo.",
			inputSchema: z.object({
				subcontrato: z.string().describe('ID del subcontrato, por ejemplo "S08" (sale de buscar_responsable).'),
				desde: fecha,
			}),
			annotations: soloLectura,
		},
		async ({ subcontrato, desde }) => {
			const h = pv.horarios(subcontrato, desde);
			return h ? json(h) : noEncontrado(`el subcontrato ${subcontrato}`);
		},
	);

	server.registerTool(
		"patrones_calidad",
		{
			description:
				"Analiza los casos de postventa del edificio: fallas por partida, por subcontrato, ventanas por fachada y altura, nota y días de solución promedio. " +
				"Úsala para el informe de calidad y para el puntaje de subcontratos en la próxima obra.",
			inputSchema: z.object({}),
			annotations: soloLectura,
		},
		async () => json(pv.patrones()),
	);

	server.registerTool(
		"preparar_caso",
		{
			description:
				"Arma el caso completo en borrador después del diagnóstico: cobertura, responsable, valorización, horarios, el correo para la inmobiliaria (con botones de aprobación) " +
				"y el mensaje de WhatsApp para el cliente. No envía nada: muestra el borrador y pide aprobación antes de cualquier envío.",
			inputSchema: z.object({
				depto: z.string().describe("Número de depto."),
				descripcion: z.string().describe('Falla en pocas palabras, por ejemplo "Filtración bajo el lavaplatos".'),
				partida: z.string().describe('Ítem del presupuesto o elemento afectado ("5.1", "ventana").'),
				recinto: z.string().optional().describe("Recinto donde está la falla."),
				cantidad: z.number().positive().optional().describe("Cantidad a reparar, para valorizar."),
				fecha,
			}),
			annotations: soloLectura,
		},
		async (a) => json(pv.prepararCaso(a)),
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
