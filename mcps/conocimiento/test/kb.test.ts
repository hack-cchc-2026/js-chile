import assert from "node:assert/strict";
import { createIndex, formatHits, tokenize, type KbChunk } from "../src/kb.ts";

const chunk = (id: string, title: string, text: string, extra: Partial<KbChunk> = {}): KbChunk => ({
	id, concept: id, type: "Reference", title, description: "", section: title, text,
	tags: [], resource: null, sources: [], status: "stable", stale_after: null, ...extra,
});

assert.deepEqual(tokenize("Las Normas de Construcción"), ["norma", "construccion"], "tildes, stopwords y plural");

const search = createIndex([
	chunk("a", "Normas de seguridad", "Uso obligatorio de casco en obra."),
	chunk("b", "Fechas del hackathon", "Del 18 al 20 de diciembre."),
	chunk("c", "Otro", "Menciona seguridad una vez."),
]);
assert.equal(search("¿cuándo es el hackathon?")[0].chunk.id, "b");
assert.equal(search("norma seguridad")[0].chunk.id, "a", "el título pesa más");
assert.deepEqual(search("xyz inexistente"), []);
assert.equal(search("seguridad", 1).length, 1, "respeta el límite");

assert.match(formatHits([]), /Sin resultados/);
const out = formatHits(
	[{ chunk: chunk("k/x", "T", "texto", { status: "draft", stale_after: "2020-01-01T00:00:00Z", sources: [{ resource: "u", title: "Fuente X" }] }), score: 1 }],
	new Date("2026-12-18"),
);
assert.match(out, /borrador/);
assert.match(out, /desactualizado/);
assert.match(out, /Fuentes: Fuente X/);
assert.match(out, /Concepto: \/k\/x\.md/);
console.log("kb OK");
