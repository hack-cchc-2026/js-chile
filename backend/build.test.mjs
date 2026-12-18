import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildKb, chunkBody, conceptToChunks } from "./build.mjs";

// Fragmenta por encabezado; texto antes del primer encabezado usa la sección por defecto.
assert.deepEqual(chunkBody("intro\n# A\nuno\n## B\ndos\n# Vacía\n", "T"), [
	{ section: "T", text: "intro" },
	{ section: "A", text: "uno" },
	{ section: "B", text: "dos" },
]);
assert.deepEqual(chunkBody("<!-- nota -->\n# A\ntexto", "T"), [{ section: "A", text: "texto" }], "quita comentarios");

const doc = `---
type: Reference
title: Doc
tags: [x]
generated: { by: human:a, at: 2026-12-18T00:00:00Z }
sources:
  - { id: s1, resource: https://e.cl, title: Fuente }
---
# Sección
contenido`;
const [c] = conceptToChunks("knowledge/t/doc", doc);
assert.equal(c.concept, "knowledge/t/doc");
assert.equal(c.type, "Reference");
assert.equal(c.section, "Sección");
assert.deepEqual(c.sources, [{ id: "s1", resource: "https://e.cl", title: "Fuente" }]);
assert.equal(c.status, "stable", "status por defecto OKF");
assert.deepEqual(conceptToChunks("x", "---\ntype: R\nstatus: deprecated\n---\n# A\nb"), [], "deprecated no entra");

// buildKb: ignora plantillas, reservados y agent/; reporta conceptos sin type.
const dir = mkdtempSync(join(tmpdir(), "kb-"));
mkdirSync(join(dir, "knowledge/t"), { recursive: true });
mkdirSync(join(dir, "agent"));
writeFileSync(join(dir, "knowledge/t/doc.md"), doc);
writeFileSync(join(dir, "knowledge/_plantilla.md"), doc);
writeFileSync(join(dir, "knowledge/index.md"), "# Índice");
writeFileSync(join(dir, "agent/instructions.md"), doc);
let r = buildKb(dir);
assert.deepEqual(r.errors, []);
assert.deepEqual([...new Set(r.chunks.map((x) => x.concept))], ["knowledge/t/doc"]);
writeFileSync(join(dir, "knowledge/t/malo.md"), "---\ntitle: sin type\n---\nx");
r = buildKb(dir);
assert.equal(r.errors.length, 1, "concepto sin type es error");

console.log("backend build OK");
