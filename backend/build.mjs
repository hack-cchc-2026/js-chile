// Backend: lee el bundle OKF de data/ y genera la KB que usa la tool buscar del MCP conocimiento.
// Uso: node build.mjs [dirData] [archivoSalida]
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { okfErrors } from "../scripts/okf-check.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
// Carpetas del bundle que van a la KB. agent/ no: va como instrucciones del MCP.
const KB_DIRS = ["knowledge", "apis", "mcps"];
const RESERVED = new Set(["index.md", "log.md"]);

/** Separa frontmatter y body de un concepto OKF. */
export function parseConcept(text) {
	const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
	return { meta: parse(m[1]) ?? {}, body: m[2] };
}

/** Divide el body en fragmentos por encabezado (#, ##, ###): la KB recupera por sección. */
export function chunkBody(body, fallbackSection) {
	const chunks = [];
	let section = fallbackSection;
	let lines = [];
	const flush = () => {
		const text = lines.join("\n").replace(/<!--[\s\S]*?-->/g, "").trim();
		if (text) chunks.push({ section, text });
		lines = [];
	};
	for (const line of body.split(/\r?\n/)) {
		const h = line.match(/^#{1,3}\s+(.+?)\s*$/);
		if (h) {
			flush();
			section = h[1];
		} else lines.push(line);
	}
	flush();
	return chunks;
}

/** Convierte un concepto en fragmentos de KB. Devuelve [] si no debe indexarse. */
export function conceptToChunks(conceptId, text) {
	const { meta, body } = parseConcept(text);
	if (meta.status === "deprecated") return [];
	const title = meta.title ?? conceptId.split("/").pop();
	return chunkBody(body, title).map((c, i) => ({
		id: `${conceptId}#${i}`,
		concept: conceptId,
		type: meta.type,
		title,
		description: meta.description ?? "",
		section: c.section,
		text: c.text,
		tags: meta.tags ?? [],
		resource: meta.resource ?? null,
		sources: (meta.sources ?? []).map(({ id, resource, title }) => ({ id, resource, title })),
		status: meta.status ?? "stable",
		stale_after: meta.stale_after ? String(meta.stale_after) : null,
	}));
}

function* mdFiles(dir) {
	let entries;
	try {
		entries = readdirSync(dir, { withFileTypes: true });
	} catch {
		return; // carpeta aún no creada
	}
	for (const e of entries) {
		const p = join(dir, e.name);
		if (e.isDirectory()) yield* mdFiles(p);
		else if (e.name.endsWith(".md") && !RESERVED.has(e.name) && !e.name.startsWith("_")) yield p;
	}
}

export function buildKb(dataDir) {
	const chunks = [];
	const errors = [];
	for (const d of KB_DIRS) {
		for (const file of mdFiles(join(dataDir, d))) {
			const text = readFileSync(file, "utf8");
			const errs = okfErrors(text);
			if (errs.length) {
				errors.push(`${file}: ${errs.join(", ")}`);
				continue;
			}
			const conceptId = relative(dataDir, file).split(sep).join("/").replace(/\.md$/, "");
			chunks.push(...conceptToChunks(conceptId, text));
		}
	}
	return { chunks, errors };
}

if (import.meta.url === `file://${process.argv[1]}`) {
	const dataDir = process.argv[2] ?? join(ROOT, "data");
	const out = process.argv[3] ?? join(ROOT, "mcps/conocimiento/src/kb.generated.json");
	const { chunks, errors } = buildKb(dataDir);
	if (errors.length) {
		console.error(`✘ Conceptos OKF inválidos, no se genera la KB:\n${errors.join("\n")}`);
		process.exit(1);
	}
	writeFileSync(out, `${JSON.stringify({ chunks }, null, "\t")}\n`);
	console.log(`KB: ${chunks.length} fragmentos de ${new Set(chunks.map((c) => c.concept)).size} conceptos → ${relative(ROOT, out)}`);
}
