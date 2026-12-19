import fs from "node:fs"; import { stripTypeScriptTypes } from "node:module";
const R=process.env.REPO||"../../..";
let eng = stripTypeScriptTypes(fs.readFileSync(R+"/mcps/postventa/src/postventa.ts","utf8"));
eng = eng.replace(/^\s*import[^\n]*\n/gm,"").replace(/\bexport\s+/g,"");
const ed = fs.readFileSync(R+"/mcps/postventa/src/edificio.generated.json","utf8");
const kb = ["manual-propietario","garantia-legal","edificio-mirador-los-aromos"].map(n=>{
  const t=fs.readFileSync(R+"/data/knowledge/postventa/"+n+".md","utf8");
  const titulo=(t.match(/^title:\s*(.+)$/m)||[,n])[1];
  return {titulo, texto:t.replace(/^---[\s\S]*?\n---\n/,"").replace(/\[\^[^\]]+\]/g,"")};
});
const esc = (x)=>x.replace(/</g,"\\u003c");
let h = fs.readFileSync("template.html","utf8");
h = h.replace("__EDIFICIO__",()=>esc(JSON.stringify(JSON.parse(ed)))).replace("__KB__",()=>esc(JSON.stringify(kb))).replace("__ENGINE__",()=>eng.replace(/<\/script/gi,"<\\/script"));
h = h.replace("__PLANOS__",()=>esc(fs.readFileSync("../compartido/planos.json","utf8"))).replace("__FOTO__",()=>JSON.stringify("data:image/jpeg;base64,"+fs.readFileSync("../compartido/gotera.jpg").toString("base64")));
const WM="data:image/png;base64,"+fs.readFileSync("../compartido/wordmark-claro.png").toString("base64"), TOKI="data:image/jpeg;base64,"+fs.readFileSync("../compartido/toki.jpg").toString("base64");
h = h.replaceAll("__WM__",WM).replaceAll("__TOKI__",TOKI);
h = h.replace("__MOTION__",()=>fs.readFileSync("../compartido/motion.js","utf8")).replace("__ANIM__",()=>fs.readFileSync("anim.js","utf8")).replace("__GUION__",()=>fs.readFileSync("guion.js","utf8")).replace("__AGENTES__",()=>fs.readFileSync("agentes.js","utf8"));
fs.writeFileSync("../dist/chat.html",h); console.log(h.length);
