/* ---------- consola de agentes + guía de la demo ---------- */
(() => {
  const AG = {
    postventa_proyecto: "Recepción", postventa_buscar_vivienda: "Recepción",
    mostrar_plano: "Diagnóstico", conocimiento_buscar: "Diagnóstico", postventa_ficha_depto: "Diagnóstico",
    mostrar_cobertura: "Garantía", postventa_consultar_cobertura: "Garantía", postventa_buscar_responsable: "Garantía",
    postventa_horarios_disponibles: "Agenda", postventa_preparar_caso: "Caso",
    mostrar_ficha_depto: "Mantención", mantenciones_del_depto: "Mantención", registrar_mantencion: "Mantención", programar_recordatorio: "Mantención",
  };
  const COL = { Guion: "#b45309", MCP: "#15803d", Local: "#64748b", Orquestador: "#E0662A", Recepción: "#0369a1", Diagnóstico: "#6d28d9", Garantía: "#15803d", Agenda: "#b45309", Caso: "#be185d", Mantención: "#0f766e", Inmobiliaria: "#0B1F3A", Contratista: "#b91c1c", Claude: "#2356B2" };
  const reloj = () => { const d = new Date(); return d.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }) + "." + String(d.getMilliseconds()).padStart(3, "0"); };
  const caja = $("agLog");
  function linea(agente, texto, detalle, cls) {
    const d = document.createElement(detalle ? "details" : "div"); d.className = "ag " + (cls || "");
    const s = document.createElement(detalle ? "summary" : "span");
    const h = document.createElement("i"); h.textContent = reloj();
    const b = document.createElement("b"); b.textContent = agente; b.style.color = COL[agente] || "#0B1F3A";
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

  /* ----- guía: en cada momento, la siguiente respuesta como botón dentro del chat ----- */
  function adjuntarFoto() {
    const bin = atob(FOTO_EJEMPLO.split(",")[1]); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    foto = { blob: new Blob([u8], { type: "image/jpeg" }), url: FOTO_EJEMPLO }; $("prevImg").src = FOTO_EJEMPLO; $("prev").style.display = "flex";
  }
  function chips(lista) {
    $("sugs").replaceChildren(...lista.map(([txt, fn, cls]) => { const b = document.createElement("button"); b.textContent = txt; if (cls) b.className = cls; b.onclick = () => { if (ocupado) return; $("sugs").replaceChildren(); fn(); }; return b; }));
  }
  const verInmo = () => { if ($("inmo").hidden) $("verInmo").click(); };
  function botonesVivos() {
    const ch = $("chat"); const cli = [...ch.querySelectorAll(".m.c")].pop();
    return [...ch.querySelectorAll(".bts")].some((w) => w.querySelector("button:not(:disabled)") && (!cli || (cli.compareDocumentPosition(w) & Node.DOCUMENT_POSITION_FOLLOWING)));
  }
  const textoAgente = () => ([...$("chat").querySelectorAll(".m.a")].pop()?.textContent || "");
  function guia() {
    if (ocupado || !turns.length || botonesVivos()) return;
    const txt = textoAgente();
    const enviarChip = (t) => [t, () => window.enviar(t)];
    if (estado === 3 && !aprobado) return chips([["🏢 Inmobiliaria: aprobar la visita desde el correo", () => { verInmo(); window.aprobar(); }, "rol"]]);
    if (estado === 4 && !$("evVisita").hidden) return chips([["🔧 Técnico: terminar la visita", () => $("evVisita").click(), "rol"]]);
    if (estado >= 7 || (estado < 0 && turns.length)) {
      const l = [];
      if (/foto/i.test(txt) && !/registrad/i.test(txt) && flujoMant) l.push(enviarChip("Registrar sin foto"));
      l.push(["🔔 Recibir aviso de mantención", () => $("avisoMant").click(), "rol"], enviarChip("📋 Ver mi depto al día"));
      if (estado < 0) l.push(enviarChip("Hola, me gotea el agua bajo el lavaplatos"));
      return chips(l);
    }
    if (estado === 6) return chips([enviarChip("5 · Excelente"), enviarChip("4 · Buena"), enviarChip("3 · Regular")]);
    if (estado === 5) return chips([enviarChip("Sí, quedó bien"), enviarChip("Sigue el problema")]);
    if (estado === 2) return chips([enviarChip("El primer horario que tengas")]);
    if (estado <= 1) {
      const l = [];
      if (!fotoEnviada) l.push(["📷 Mandar foto + «Desde ayer en la noche»", () => { adjuntarFoto(); window.enviar("Desde ayer en la noche"); }]);
      else l.push(enviarChip("Desde ayer en la noche"));
      if (estado === 1) l.push(enviarChip("Es la cañería del agua bajo el lavaplatos"));
      return chips(l);
    }
  }
  setInterval(() => { if (!ocupado && !$("sugs").children.length) guia(); }, 1200);
  window.agGuia = guia;
  const _env2 = window.enviar;
  window.enviar = async function (t, e) { if (!ocupado) $("sugs").replaceChildren(); await _env2(t, e); setTimeout(guia, 60); };
  $("nueva").onclick = () => window.reiniciar();
})();
