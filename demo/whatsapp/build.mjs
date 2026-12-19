// Arma demo/whatsapp/index.html: incrusta la lógica de mcps/postventa, la ficha del edificio
// y la KB de postventa en una sola página. Uso: node demo/whatsapp/build.mjs (Node 22.13+).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stripTypeScriptTypes } from "node:module";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const R = path.resolve(aqui, "../..");
let eng = stripTypeScriptTypes(fs.readFileSync(R + "/mcps/postventa/src/postventa.ts", "utf8"));
eng = eng.replace(/^\s*import[^\n]*\n/gm, "").replace(/\bexport\s+/g, "");
const ed = fs.readFileSync(R + "/mcps/postventa/src/edificio.generated.json", "utf8");
const kb = ["manual-propietario", "garantia-legal", "edificio-mirador-los-aromos"].map((n) => {
	const t = fs.readFileSync(R + "/data/knowledge/postventa/" + n + ".md", "utf8");
	const titulo = (t.match(/^title:\s*(.+)$/m) || [, n])[1];
	return { titulo, texto: t.replace(/^---[\s\S]*?\n---\n/, "").replace(/\[\^[^\]]+\]/g, "") };
});
const esc = (x) => x.replace(/</g, "\\u003c");
let h = fs.readFileSync(aqui + "/template.html", "utf8");
h = h
	.replace("__EDIFICIO__", () => esc(JSON.stringify(JSON.parse(ed))))
	.replace("__KB__", () => esc(JSON.stringify(kb)))
	.replace("__ENGINE__", () => eng.replace(/<\/script/gi, "<\\/script"));
fs.writeFileSync(aqui + "/index.html", h);
console.log("demo/whatsapp/index.html", h.length, "bytes");
