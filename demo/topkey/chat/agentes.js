/* ---------- consola de agentes + demo paso a paso ---------- */
(() => {
  const AG = {
    postventa_proyecto: "Recepción", postventa_buscar_vivienda: "Recepción",
    mostrar_plano: "Diagnóstico", conocimiento_buscar: "Diagnóstico", postventa_ficha_depto: "Diagnóstico",
    mostrar_cobertura: "Garantía", postventa_consultar_cobertura: "Garantía", postventa_buscar_responsable: "Garantía",
    postventa_horarios_disponibles: "Agenda", postventa_preparar_caso: "Caso",
    mostrar_ficha_depto: "Mantención", mantenciones_del_depto: "Mantención", registrar_mantencion: "Mantención", programar_recordatorio: "Mantención",
  };
  const COL = { Guion: "#fcd34d", MCP: "#22c55e", Local: "#94a3b8", Orquestador: "#FD884C", Recepción: "#7dd3fc", Diagnóstico: "#c4b5fd", Garantía: "#86efac", Agenda: "#fcd34d", Caso: "#f9a8d4", Mantención: "#5eead4", Inmobiliaria: "#ffffff", Contratista: "#fda4af", Claude: "#D3DAE6" };
  const reloj = () => { const d = new Date(); return d.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }) + "." + String(d.getMilliseconds()).padStart(3, "0"); };
  const caja = $("agLog");
  function linea(agente, texto, detalle, cls) {
    const d = document.createElement(detalle ? "details" : "div"); d.className = "ag " + (cls || "");
    const s = document.createElement(detalle ? "summary" : "span");
    const h = document.createElement("i"); h.textContent = reloj();
    const b = document.createElement("b"); b.textContent = agente; b.style.color = COL[agente] || "#fff";
    s.append(h, b, document.createTextNode(" " + texto)); d.append(s);
    if (detalle) { const p = document.createElement("pre"); p.textContent = typeof detalle === "string" ? detalle : JSON.stringify(detalle, null, 1); d.append(p); }
    caja.append(d); caja.scrollTop = caja.scrollHeight; return { d, s };
  }
  window.agLinea = linea;
  const resumen = (n, o) => {
    try {
      if (n === "postventa_buscar_vivienda") return `identificó a ${String(o.propietario?.nombre || "").replace(" (ficticio)", "")} · depto ${o.depto} · ${(o.casos_previos || []).length} casos previos`;
      if (n === "mostrar_plano") return `envió el plano (${o.recinto}) · ${o.elementos?.length || 0} elementos para elegir`;
      if (n === "mostrar_cobertura") return `${o.tipo_garantia} → ${o.cubierto ? "CUBIERTO hasta " + o.vence : "VENCIDO"} · constructora ${o.postventa_constructora_vigente ? "vigente" : "terminó: coordina la inmobiliaria"} · repara ${o.subcontrato?.nombre || "-"}` + (o.mantencion_relacionada && o.mantencion_relacionada.estado ? ` · mantención ${o.mantencion_relacionada.estado.replace("_", " ")}` : "");
      if (n === "postventa_horarios_disponibles") return `${o.horarios?.length || 0} bloques de ${o.subcontrato}`;
      if (n === "postventa_preparar_caso") return `caso armado · correo al encargado y gerente: «${o.borrador_correo_inmobiliaria?.asunto}»`;
      if (n === "conocimiento_buscar") return `${o.length || 0} fragmentos del manual del propietario`;
      if (n === "mostrar_ficha_depto") return `ficha enviada · ${o.al_dia}/${o.total} mantenciones al día`;
      if (n === "mantenciones_del_depto") return `${o.al_dia}/${o.total} al día`;
      if (n === "registrar_mantencion") return `registró «${o.registrada}» · próxima ${o.proxima}`;
      if (n === "programar_recordatorio") return `nuevo aviso el ${o.nuevo_aviso}`;
    } catch {}
    return "listo";
  };
  let herramientas = 0, ultimoAgente = null;
  const _logTool = window.logTool;
  window.logTool = function (name, input) {
    const row = _logTool(name, input); const ag = AG[name] || "Agente";
    if (ag !== ultimoAgente) { linea("Orquestador", `pasa el caso a ${ag}`, null, "hand"); ultimoAgente = ag; }
    herramientas++; const ini = performance.now();
    const l = linea(ag, `${name} …`, input, "run");
    return {
      done(out) { row.done(out); const ms = Math.round(performance.now() - ini); l.s.lastChild.textContent = ` ${resumen(name, out)} (${ms} ms)`; l.d.classList.remove("run"); const p = l.d.querySelector("pre"); if (p) p.textContent = "entrada " + JSON.stringify(input || {}) + "\n\nsalida " + JSON.stringify(out, null, 1).slice(0, 2500); },
      fail(m) { row.fail(m); l.s.lastChild.textContent = ` ✗ ${m}`; l.d.classList.remove("run"); l.d.classList.add("x"); },
    };
  };
  const NOM = ["recibido", "diagnosticado", "cobertura", "agendado", "aprobado", "en visita", "cerrado", "encuestado"];
  const _set = window.setEstado; let prev = -1;
  window.setEstado = function (i) { _set(i); pipe(); if (i > prev && i >= 0) { linea("Orquestador", `estado del caso → ${NOM[i]}`, null, "st"); prev = i; } };
  function pipe() { $("agPipe").replaceChildren(...NOM.map((n, k) => { const s = document.createElement("span"); s.textContent = n; if (k < estado) s.className = "done"; if (k === estado) s.className = "now"; return s; })); }
  const _enviar = window.enviar;
  window.enviar = async function (texto, esEvento) {
    if (ocupado || (!String(texto || "").trim() && !foto)) return _enviar(texto, esEvento);
    if (!esEvento) linea("Orquestador", `mensaje del cliente${foto ? " + foto" : ""}: «${String(texto).slice(0, 60)}»`, null, "in");
    try { await window.cargarCliente(); } catch {}
    const ini = performance.now(); herramientas = 0;
    const quien = window.MODO_GUION ? "Guion" : "Claude"; const l = linea(quien, window.MODO_GUION ? "modo sin Claude: elige la respuesta del guion…" : "razona qué agente necesita el caso…", null, "run");
    await _enviar(texto, esEvento);
    l.d.classList.remove("run"); l.s.lastChild.textContent = ` respondió en ${((performance.now() - ini) / 1000).toFixed(1)} s · ${herramientas} herramienta${herramientas === 1 ? "" : "s"}`;
  };
  const _backend = window.backend;
  window.backend = async function (tool, input) {
    const ini = performance.now();
    try { const r = await _backend(tool, input); const ms = Math.round(performance.now() - ini); const enVivo = fuenteActual === "conector";
      linea(enVivo ? "MCP" : "Local", `${enVivo ? "callTool MCP Toki" : "copia local del repo"} → ${tool} (${ms} ms)`, { herramienta: tool, entrada: input, origen: enVivo ? "MCP Toki (gateway → Worker postventa)" : "copia local de postventa.ts en la página" }, enVivo ? "mcp" : "loc");
      fuenteTag(); return r;
    } catch (e) { linea("MCP", `✗ ${tool}: ${e.message}`, null, "x"); fuenteTag(); throw e; }
  };
  function fuenteTag() { const t = $("agFuente"); const v = fuenteActual === "conector"; t.textContent = window.MODO_GUION ? "sin Claude · copia local" : v ? "MCP Toki en vivo" : fuenteActual ? "copia local" : "conectando…"; t.className = v ? "mcp" : "loc"; }
  window.agFuenteTag = fuenteTag; window.agModoGuion = () => { fuenteTag(); linea("Orquestador", "esta cuenta no puede usar a Claude desde la página: modo sin Claude (guion + herramientas reales en copia local)", null, "st"); }; setTimeout(fuenteTag, 1500);
  const _cargar = window.cargarCliente;
  window.cargarCliente = async function () {
    if (proyecto) return _cargar();
    const ini = performance.now(); const l = linea("Recepción", "identifica al cliente por su número de WhatsApp…", null, "run");
    await _cargar(); const ms = Math.round(performance.now() - ini); l.d.classList.remove("run");
    l.s.lastChild.textContent = vivienda ? ` reconoció a ${String(vivienda.propietario?.nombre || "").replace(" (ficticio)", "")} · depto ${vivienda.depto} · ${(vivienda.casos_previos || []).length ? vivienda.casos_previos.length + " casos previos" : "sin casos previos"} (${ms} ms)` : ` número desconocido: pedirá el depto (${ms} ms)`;
    ultimoAgente = "Recepción";
  };
  const _aprobar = window.aprobar;
  window.aprobar = function () { if (aprobado) return; linea("Inmobiliaria", "Camila (encargada) aprobó la visita desde el correo · 1 clic", null, "hum"); linea("Orquestador", `orden de trabajo enviada a ${caso?.responsable?.nombre || "el contratista"}`, null, "hand"); _aprobar(); };
  const _inf = window.informe;
  window.informe = function () { _inf(); linea("Caso", "informe de cierre enviado al encargado y gerente · recupero listo para cobrar al contratista", null, "fin"); };
  const _aviso = window.avisoMantencion;
  window.avisoMantencion = function () { linea("Mantención", "recordatorio programado: le toca una mantención al propietario", null, "run2"); _aviso(); };
  const _rein = window.reiniciar;
  window.reiniciar = function () { _rein(); caja.replaceChildren(); prev = -1; ultimoAgente = null; linea("Orquestador", "listo · esperando al cliente por WhatsApp", null, "st"); pipe(); };
  $("evVisita").addEventListener("click", () => linea("Contratista", "marcó la visita como terminada y subió la foto de cierre", null, "hum"), true);
  caja.replaceChildren(); linea("Orquestador", "listo · esperando al cliente por WhatsApp", null, "st"); pipe();

  /* ----- demo paso a paso (el presentador avanza) ----- */
  let corriendo = false, paso = 0;
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
  async function libre() { await esperar(400); while (ocupado) await esperar(250); await esperar(500); }
  async function tipear(t) { const x = $("txt"); x.value = ""; for (const ch of t) { x.value += ch; await esperar(28); } await esperar(250); window.enviar(x.value); await libre(); }
  function bloque() { const bs = [...document.querySelectorAll("#chat .bts")]; const b = bs[bs.length - 1]; return b ? [...b.querySelectorAll("button:not(:disabled)")] : []; }
  async function elegir(re) {
    const btns = bloque(); if (!btns.length) return false;
    if (btns.length === 1 && btns[0].textContent.startsWith("☰")) { btns[0].click(); await esperar(900); const op = [...document.querySelectorAll("#sheetL button")]; await esperar(300); (op.find((x) => re.test(x.textContent)) || op[0]).click(); }
    else (btns.find((x) => re.test(x.textContent)) || btns[0]).click();
    await libre(); return true;
  }
  function adjuntarFoto() {
    const chip = [...document.querySelectorAll("#sugs button")].find((b) => /foto de ejemplo/i.test(b.textContent)); if (chip) { chip.click(); return; }
    const bin = atob(FOTO_EJEMPLO.split(",")[1]); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    foto = { blob: new Blob([u8], { type: "image/jpeg" }), url: FOTO_EJEMPLO }; $("prevImg").src = FOTO_EJEMPLO; $("prev").style.display = "flex";
  }
  const PASOS = [
    ["La clienta reporta la gotera", async () => { await tipear("Hola, me gotea el agua bajo el lavaplatos"); }],
    ["Manda la foto y desde cuándo", async () => { adjuntarFoto(); await esperar(700); await tipear("Desde ayer en la noche"); }],
    ["Elige el elemento en el plano", async () => { if (!(await elegir(/alimentaci|agua fr/i))) await tipear("Es la cañería del agua bajo el lavaplatos"); }],
    ["Elige un horario", async () => { for (let k = 0; k < 3 && !caso; k++) { if (!(await elegir(/\d{4}-\d{2}-\d{2}|lun|mar|mi[eé]|jue|vie/i))) await tipear("El primer horario que tengas"); } }],
    ["La inmobiliaria aprueba en el correo", async () => { if ($("inmo").hidden) { $("verInmo").click(); await esperar(1200); } window.aprobar(); await libre(); }],
    ["El técnico termina la visita", async () => { $("evVisita").click(); await libre(); }],
    ["La clienta confirma y evalúa", async () => { await elegir(/s[ií],? qued/i); await esperar(400); await elegir(/^5/); }],
    ["Aviso de mantención", async () => { $("avisoMant").click(); await esperar(1200); }],
    ["La clienta registra la mantención", async () => { await elegir(/ya lo hice/i); if (!(await elegir(/registrar sin foto/i))) await tipear("Registrar sin foto"); }],
    ["Ficha «Mi depto al día»", async () => { await tipear("📋 Ver mi depto al día"); await esperar(900); const fb = [...document.querySelectorAll(".fi-bt")].pop(); if (fb) fb.click(); }],
  ];
  const bt = $("demoAuto");
  function rotulo() { bt.disabled = corriendo; bt.textContent = corriendo ? `… ${PASOS[paso][0]}` : paso >= PASOS.length ? "↺ Empezar de nuevo" : `▶ Paso ${paso + 1} de ${PASOS.length} · ${PASOS[paso][0]}`; }
  async function siguiente() {
    if (corriendo) return;
    if (!sample) { aviso("La demo todavía está cargando. Intenta de nuevo en un segundo."); return; }
    if (paso >= PASOS.length) { paso = 0; window.reiniciar(); rotulo(); return; }
    corriendo = true; rotulo();
    if (paso === 0) { window.reiniciar(); await esperar(300); }
    linea("Orquestador", `▶ paso ${paso + 1}: ${PASOS[paso][0]}`, null, "st");
    try { await PASOS[paso][1](); } catch (e) { linea("Orquestador", "el paso falló: " + e.message, null, "x"); }
    paso++; corriendo = false; rotulo();
    if (paso >= PASOS.length) linea("Orquestador", "✓ fin de la demo: caso cerrado, informe enviado y ficha al día", null, "fin");
  }
  bt.onclick = siguiente; $("nueva").onclick = () => window.reiniciar();
  addEventListener("keydown", (e) => { if ((e.key === "ArrowRight" || e.key === "PageDown") && !/TEXTAREA|INPUT/.test(document.activeElement?.tagName || "")) { e.preventDefault(); siguiente(); } });
  const _rein2 = window.reiniciar;
  window.reiniciar = function () { _rein2(); if (!corriendo) { paso = 0; rotulo(); } };
  rotulo();
})();
