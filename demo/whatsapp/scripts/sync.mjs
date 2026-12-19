// Copia al demo la lógica y los datos de postventa del repo, para no duplicarlos a mano.
// Se corre solo antes de `dev` y `build`. La carpeta lib/generated/ no se comitea.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(aqui, "..");
const repo = path.resolve(app, "../..");
const out = path.join(app, "lib/generated");
fs.mkdirSync(out, { recursive: true });

fs.copyFileSync(path.join(repo, "mcps/postventa/src/postventa.ts"), path.join(out, "postventa.ts"));
fs.copyFileSync(path.join(repo, "mcps/postventa/src/edificio.generated.json"), path.join(out, "edificio.json"));

const kb = ["manual-propietario", "garantia-legal", "edificio-mirador-los-aromos"].map((n) => {
	const t = fs.readFileSync(path.join(repo, "data/knowledge/postventa", n + ".md"), "utf8");
	const titulo = (t.match(/^title:\s*(.+)$/m) || [null, n])[1];
	return { titulo, texto: t.replace(/^---[\s\S]*?\n---\n/, "").replace(/\[\^[^\]]+\]/g, "") };
});
fs.writeFileSync(path.join(out, "kb.json"), JSON.stringify(kb));
console.log("sync: postventa + KB copiados a lib/generated/");
