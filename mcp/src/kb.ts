// Búsqueda en la KB generada por backend/build.mjs desde data/ (bundle OKF).
// shortcut: ranking TF-IDF en memoria, sin sinónimos ni embeddings; pasar a D1 FTS5 o Vectorize si la KB crece o hace falta búsqueda semántica.

export type KbChunk = {
	id: string;
	concept: string;
	type: string;
	title: string;
	description: string;
	section: string;
	text: string;
	tags: string[];
	resource: string | null;
	sources: { id?: string; resource: string; title?: string }[];
	status: string;
	stale_after: string | null;
};

export type KbHit = { chunk: KbChunk; score: number };

const STOPWORDS = new Set(
	"de la el en y a los las un una por para con que del se es al lo como su sus o no le da son hay mas pero esta este esto cual cuales qué the of and to in".split(
		" ",
	),
);

/** minúsculas, sin tildes, sin stopwords, con un plural simple quitado. */
export function tokenize(text: string): string[] {
	return text
		.toLowerCase()
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.split(/[^a-z0-9ñ]+/)
		.filter((t) => t.length > 1 && !STOPWORDS.has(t))
		.map((t) => (t.length > 4 ? t.replace(/(es|s)$/, "") : t));
}

type Indexed = { chunk: KbChunk; tf: Map<string, number> };

/** Pre-tokeniza la KB una vez. Título, descripción, tags y sección pesan el doble que el texto. */
export function createIndex(chunks: KbChunk[]) {
	const docs: Indexed[] = chunks.map((chunk) => {
		const tf = new Map<string, number>();
		const add = (text: string, w: number) => {
			for (const t of tokenize(text)) tf.set(t, (tf.get(t) ?? 0) + w);
		};
		add(`${chunk.title} ${chunk.description} ${chunk.tags.join(" ")} ${chunk.section}`, 2);
		add(chunk.text, 1);
		return { chunk, tf };
	});
	const df = new Map<string, number>();
	for (const d of docs) for (const t of d.tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);

	return function search(query: string, limit = 5): KbHit[] {
		const terms = [...new Set(tokenize(query))];
		return docs
			.map(({ chunk, tf }) => {
				let score = 0;
				for (const t of terms) {
					const f = tf.get(t);
					if (f) score += (1 + Math.log(f)) * Math.log(1 + docs.length / df.get(t)!);
				}
				return { chunk, score };
			})
			.filter((h) => h.score > 0)
			.sort((a, b) => b.score - a.score)
			.slice(0, limit);
	};
}

/** Texto para el modelo: cada resultado con su fuente, para que pueda citarla. */
export function formatHits(hits: KbHit[], now = new Date()): string {
	if (!hits.length) return "Sin resultados en la base de conocimiento. No inventes la respuesta: dilo o pide más contexto.";
	return hits
		.map(({ chunk: c }, i) => {
			const warn = [
				c.status === "draft" ? "⚠ borrador" : "",
				c.stale_after && now >= new Date(c.stale_after) ? "⚠ posiblemente desactualizado" : "",
			]
				.filter(Boolean)
				.join(" · ");
			const src = c.sources.map((s) => s.title ?? s.resource).join("; ");
			return [
				`## [${i + 1}] ${c.title} — ${c.section}${warn ? ` (${warn})` : ""}`,
				`Concepto: /${c.concept}.md (${c.type})${c.resource ? ` · Recurso: ${c.resource}` : ""}${src ? ` · Fuentes: ${src}` : ""}`,
				c.text.length > 1500 ? `${c.text.slice(0, 1500)}…` : c.text,
			].join("\n");
		})
		.join("\n\n");
}
