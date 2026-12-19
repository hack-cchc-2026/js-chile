const { chromium } = require("playwright");
const mock = `window.claude={use:async(n)=>{ if(n!=='sample') return null;
 const f=async(input,opts)=>{ await new Promise(r=>setTimeout(r,150)); const T=Object.fromEntries(opts.tools.map(t=>[t.name,t])); const s={signal:opts.signal};
  const lastC=input[input.length-1].content; const last=typeof lastC==='string'?lastC:JSON.stringify(lastC);
  if(/Ya lo hice/.test(last)) return {text:'¡Bien hecho! Mándame una foto.\\n[BOTONES] Registrar sin foto'};
  if(/Registrar sin foto/.test(last)){ await T.registrar_mantencion.execute({id:'M1'},s); return {text:'Registrada.'};}
  if(/mi depto al d/i.test(last)){ await T.mostrar_ficha_depto.execute({},s); return {text:'Tu ficha.'};}
  if(/gotea/.test(last)){ await T.postventa_buscar_vivienda.execute({depto:'804'},s); return {text:'Hola Francisca, ¿me mandas una foto?'};}
  if(/ayer/.test(last)){ await T.mostrar_plano.execute({recinto:'Cocina'},s); return {text:'¿Qué elemento?\\n[LISTA] Elegir elemento | Llave de paso | Alimentación de agua fría | Desagüe'};}
  if(/Alimentaci/.test(last)){ await T.mostrar_cobertura.execute({partida:'5.1'},s); const h=await T.postventa_horarios_disponibles.execute({subcontrato:'S05'},s); return {text:'Cubierto. Elige horario\\n[BOTONES] '+(h.horarios||['Lun 10:00','Mar 15:00']).slice(0,3).map(x=>x.texto||x.bloque||x).join(' | ')};}
  if(/aprob/i.test(last)) return {text:'Confirmado, va el técnico.'};
  if(/terminada/i.test(last)) return {text:'¿Quedó bien?\\n[BOTONES] Sí, quedó bien | No, sigue igual'};
  if(/qued/i.test(last)) return {text:'¿Nota?\\n[BOTONES] 5 · Excelente | 4 · Buena | 3 | 2 | 1'};
  if(/^\\s*5/.test(last)) return {text:'Gracias.'};
  if(!window.__caso){ window.__caso=1; await T.postventa_preparar_caso.execute({depto:'804',descripcion:'Filtración bajo lavaplatos',partida:'5.1',recinto:'Cocina'},s); return {text:'Listo, se lo paso a la inmobiliaria.'};}
  return {text:'ok'};
 }; f.limits=async()=>({maxPromptBytes:262144,tools:{maxCount:10},images:{maxCount:5,maxInputBytes:2e7,mediaTypes:['image/jpeg']}}); return f;}};`;
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1500, height: 1000 } });
  const errs = [];
  pg.on("pageerror", (e) => errs.push(String(e)));
  pg.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
  if (!process.env.NOMOCK) await pg.addInitScript(mock);
  await pg.goto("file://"+require("path").resolve(__dirname,"../dist/chat.html"));
  await pg.waitForTimeout(800);
  await pg.screenshot({ path: "/tmp/a0.png" });
  for (let i = 0; i < 10; i++) { console.log("BTN", await pg.textContent("#demoAuto")); await pg.click("#demoAuto"); await pg.waitForFunction(() => !document.getElementById("demoAuto").disabled, null, { timeout: 60000 }); }
  console.log("BTN", await pg.textContent("#demoAuto"));
  await pg.waitForTimeout(1500);
  await pg.screenshot({ path: "/tmp/a1.png", fullPage: true });
  console.log(await pg.$$eval("#agLog > *", (els) => els.map((e) => e.querySelector("summary,span").textContent).join("\n")));
  console.log("estado", await pg.evaluate(() => estado), "informe", !!(await pg.$("#informe .mail")));
  console.log("errs", errs);
  await b.close();
})();
