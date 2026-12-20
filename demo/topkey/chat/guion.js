/* ---------- modo sin Claude: respuestas guionadas con las herramientas reales (copia local) ---------- */
window.crearGuion = function () {
  let st = {};
  const esperar = (ms, signal) => new Promise((r, x) => { const t = setTimeout(r, ms); signal?.addEventListener("abort", () => { clearTimeout(t); x(Object.assign(new Error("abort"), { name: "AbortError" })); }); });
  const RECINTOS = [[/lavaplatos|cocina|horno|encimera/i, "Cocina"], [/ba[nñ]o|ducha|tina|wc|inodoro|lavamanos/i, "Baño 1"], [/logia|calefont|lavadora/i, "Acceso/Logia"], [/living|estar|comedor/i, "Estar-Comedor"], [/dormitorio|pieza|ventana|closet/i, "Dorm. Principal"]];
  const nombre = () => String(vivienda?.propietario?.nombre || "").replace(/\s*\(ficticio\)/i, "").split(" ")[0] || "";
  const hola = () => (nombre() ? `Hola ${nombre()} 👋 Soy Toki. ` : "Hola 👋 Soy Toki. ");
  async function pendiente(T, s) { const r = await T.mantenciones_del_depto.execute({}, s); const l = r.mantenciones || r.items || r.lista || []; return l.find((m) => m.estado === "por_vencer") || l.find((m) => m.estado === "atrasada") || l[0]; }
  const f = async function (input, opts = {}) {
    const s = { signal: opts.signal };
    const T = Object.fromEntries((opts.tools || []).map((t) => [t.name, t]));
    if (turns.length <= 1) st = {};
    const lastC = input[input.length - 1].content;
    const last = typeof lastC === "string" ? lastC : JSON.stringify(lastC);
    const conFoto = (opts.images || []).length > 0;
    await esperar(650, opts.signal);
    if (/aprob[oó] la orden/i.test(last)) return { text: `Listo ${nombre()} 🙌 La inmobiliaria aprobó la visita. Va ${st.sub || "el técnico"}${horarioElegido ? " el " + horarioElegido : ""}. Si no puedes, me avisas por aquí.` };
    if (/visita como terminada|termin[oó] la visita/i.test(last)) return { text: `El técnico de ${st.sub || "la empresa"} marcó la visita como terminada. ¿Quedó bien?\n[BOTONES] Sí, quedó bien | No, sigue igual` };
    if (/no,? sigue/i.test(last)) return { text: "Lo siento mucho. Reabro el caso con prioridad y le aviso a la inmobiliaria para que vuelva el técnico." };
    if (/s[ií],? qued/i.test(last)) return { text: "¡Qué bueno! ¿Cómo evaluarías la atención?\n[BOTONES] 5 · Excelente | 4 · Buena | 3 · Regular | 2 · Mala | 1 · Muy mala" };
    if (/^\s*[1-5]\s*·/.test(last)) return { text: "¡Gracias por tu nota! Le envié el informe de cierre a la inmobiliaria. Cualquier cosa, me escribes por aquí." };
    if (/ya lo hice/i.test(last)) { st.reg = true; return { text: "¡Bien hecho! Si quieres, mándame una foto de cómo quedó para guardarla en tu ficha.\n[BOTONES] Registrar sin foto" }; }
    if (/registrar sin foto/i.test(last) || (st.reg && conFoto)) { st.reg = false; const m = await pendiente(T, s); const r = await T.registrar_mantencion.execute({ id: m?.id || "M1" }, s); return { text: `Listo, quedó registrada en tu ficha ✅ La próxima toca el ${fCorta(r.proxima)}.` }; }
    if (/recordar en 7/i.test(last)) { const m = await pendiente(T, s); const r = await T.programar_recordatorio.execute({ id: m?.id || "M1", dias: 7 }, s); return { text: `Hecho, te vuelvo a avisar el ${fCorta(r.nuevo_aviso)}.` }; }
    if (/c[oó]mo se hace/i.test(last)) { const m = await pendiente(T, s); return { text: `${m?.tarea || "La mantención"}: ${m?.como || "te lo explico en tu ficha, en «Cómo se hace»."}\n[BOTONES] Ya lo hice | Recordar en 7 días` }; }
    if (/mi depto al d|mi ficha|mis mantenciones/i.test(last)) { const r = await T.mostrar_ficha_depto.execute({}, s); return { text: `Aquí está tu ficha. Tienes ${r.al_dia} de ${r.total} mantenciones al día.` }; }
    if (/condensa|por dentro de la ventana|empa[nñ]/i.test(last)) { await T.conocimiento_buscar.execute({ consulta: "condensación en ventanas y ventilación" }, s); return { text: `${hola()}Eso suele ser condensación: pasa cuando hay mucha humedad adentro y el vidrio está frío. Según el manual, ventila 10 minutos cada mañana y seca los rieles. Es uso y mantención, así que no hace falta visita. Si sigue igual en una semana, me mandas una foto.` }; }
    if (st.horarios && st.horarios.includes(last.trim())) {
      const c = await T.postventa_preparar_caso.execute({ depto: vivienda?.depto || "804", descripcion: st.desc, partida: st.partida, recinto: st.recinto }, s); st.caso = c;
      return { text: `Perfecto, reservé ${last.trim()}. Le pasé el caso a la inmobiliaria para que apruebe la visita; te aviso apenas confirme.` };
    }
    const el = (st.elementos || []).find((e) => e.elemento.toLowerCase() === last.trim().toLowerCase());
    if (el) {
      st.partida = el.partida; const c = await T.mostrar_cobertura.execute({ partida: el.partida }, s);
      if (!c.cubierto) return { text: "Revisé tu garantía y este elemento ya no está cubierto. Igual te puedo pasar el contacto de un técnico." };
      st.sub = c.subcontrato?.nombre;
      const h = c.subcontrato ? await T.postventa_horarios_disponibles.execute({ subcontrato: c.subcontrato.id }, s) : null;
      st.horarios = h?.horarios || [];
      return { text: `Está cubierto por tu garantía 👍 Repara ${st.sub || "el contratista"}. ¿Qué horario te acomoda?` + (st.horarios.length ? "\n[BOTONES] " + st.horarios.join(" | ") : "") };
    }
    if (st.desc && !st.elementos) {
      const p = await T.mostrar_plano.execute({ recinto: st.recinto }, s); st.elementos = p.elementos || [];
      return { text: `Gracias. Te marqué ${p.recinto} en tu plano. ¿Qué elemento falla?\n[LISTA] Elegir elemento | ${st.elementos.slice(0, 9).map((e) => e.elemento).join(" | ")}` };
    }
    const r = RECINTOS.find(([re]) => re.test(last));
    if (r && !st.desc) {
      st.desc = last.replace(/^hola,?\s*/i, "").replace(/^me\s+/i, "").slice(0, 80); st.recinto = r[1];
      if (conFoto) { const p = await T.mostrar_plano.execute({ recinto: st.recinto }, s); st.elementos = p.elementos || []; return { text: `${hola()}Gracias por la foto. Te marqué ${p.recinto} en tu plano. ¿Qué elemento falla?\n[LISTA] Elegir elemento | ${st.elementos.slice(0, 9).map((e) => e.elemento).join(" | ")}` }; }
      return { text: `${hola()}Lamento lo que pasa. ¿Me mandas una foto y me cuentas desde cuándo?` };
    }
    return { text: "En este modo de demostración puedo seguir un reclamo de tu depto, tus mantenciones y tu ficha.\n[BOTONES] Me gotea el agua bajo el lavaplatos | 📋 Ver mi depto al día" };
  };
  f.limits = async () => ({ maxPromptBytes: 262144, tools: { maxCount: 20 }, images: { maxCount: 5, maxInputBytes: 2e7, mediaTypes: ["image/jpeg", "image/png", "image/webp"] } });
  f.guion = true;
  return f;
};
