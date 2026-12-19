import fs from "node:fs";
const esc = (x) => x.replace(/</g, "\\u003c");
let h = fs.readFileSync("template.html", "utf8");
h = h.replace("__DATOS__", () => esc(fs.readFileSync("datos.json", "utf8"))).replace("__PLANOS__", () => esc(fs.readFileSync("../compartido/planos.json", "utf8")));
h = h.replaceAll("__WM__", "data:image/png;base64," + fs.readFileSync("../compartido/wordmark-claro.png").toString("base64")).replaceAll("__TOKI__", "data:image/jpeg;base64," + fs.readFileSync("../compartido/toki.jpg").toString("base64"));
fs.writeFileSync("../dist/onboarding.html", h); console.log(h.length);
