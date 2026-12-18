// Chequeo mínimo de conformidad OKF v0.2 (§11): todo .md no reservado tiene frontmatter con `type`.
// shortcut: no parsea YAML completo ni valida index.md/log.md; usar un parser YAML si el bundle crece.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const RESERVED = new Set(["index.md", "log.md"]);

export function okfErrors(text) {
	const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
	if (!m) return ["sin frontmatter"];
	return /^type:[ \t]*\S/m.test(m[1]) ? [] : ["frontmatter sin `type`"];
}

function* mdFiles(dir) {
	for (const e of readdirSync(dir, { withFileTypes: true })) {
		const p = join(dir, e.name);
		if (e.isDirectory()) yield* mdFiles(p);
		else if (e.name.endsWith(".md") && !RESERVED.has(e.name)) yield p;
	}
}

if (import.meta.url === `file://${process.argv[1]}`) {
	const root = process.argv[2] ?? "data";
	let bad = 0;
	for (const f of mdFiles(root)) {
		for (const err of okfErrors(readFileSync(f, "utf8"))) {
			console.error(`✘ ${f}: ${err}`);
			bad++;
		}
	}
	console.log(bad ? `${bad} error(es) OKF` : `OKF OK: ${root}`);
	process.exit(bad ? 1 : 0);
}
