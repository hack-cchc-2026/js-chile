// Lógica de postventa sobre la ficha digital del edificio (edificio.generated.json).
// Funciones puras: sin red ni estado, para testearlas sin Worker.
// shortcut: datos en un JSON estático y sin escritura; los casos nuevos vivirán en D1 cuando exista el Worker de canales.

export type Partida = {
	item: string;
	descripcion: string;
	unidad: string;
	cantidad: number;
	pu_uf: number;
	capitulo: string;
	categoria_legal: CategoriaLegal;
	validar_legal: boolean;
	subcontrato: string;
};
export type CategoriaLegal = "estructura" | "instalaciones" | "elementos_constructivos" | "terminaciones" | "no_aplica";
export type Recinto = { nombre: string; m2?: number; elementos: { elemento: string; partida: string }[] };
export type Tipologia = { codigo: string; tipologia: string; m2_eje: number; fachada: string; recintos: Recinto[] };
export type Unidad = {
	depto: string;
	piso: number;
	codigo_planta: string;
	tipologia: string;
	m2_eje: number;
	fachada: string;
	propietario: { nombre: string; telefono: string };
	escritura: string;
	inscripcion_cbr: string;
};
export type Subcontrato = { id: string; nombre: string; especialidad: string; telefono: string; correo: string };
export type Caso = {
	id: string;
	depto: string;
	fecha: string;
	descripcion: string;
	recinto: string;
	elemento: string;
	partida: string | null;
	subcontrato: string | null;
	resultado: string;
	dias_solucion: number;
	nota: number;
};
export type Edificio = {
	proyecto: {
		id: string;
		nombre: string;
		direccion: string;
		mandante: string;
		constructora: string;
		arquitectura: string;
		calculo_estructural: string;
		recepcion_final: string;
		postventa_constructora_meses: number;
		retencion_contrato: string;
		provision_postventa_uf: number;
		valor_uf_clp: number;
		fecha_demo: string;
	};
	tipologias: Record<string, Tipologia>;
	pisos: Record<string, { pinturas_fin?: string; ventanas_fin?: string; holgura_dias?: number }>;
	unidades: Unidad[];
	partidas: Record<string, Partida>;
	subcontratos: Subcontrato[];
	casos_previos: Caso[];
};

/** Art. 18 LGUC (Ley 20.016): plazo y desde qué fecha se cuenta. */
export const PLAZOS: Record<Exclude<CategoriaLegal, "no_aplica">, { anios: number; desde: "recepcion_final" | "inscripcion_cbr"; texto: string }> = {
	estructura: { anios: 10, desde: "recepcion_final", texto: "estructura soportante" },
	instalaciones: { anios: 5, desde: "recepcion_final", texto: "instalaciones" },
	elementos_constructivos: { anios: 5, desde: "recepcion_final", texto: "elementos constructivos" },
	terminaciones: { anios: 3, desde: "inscripcion_cbr", texto: "terminaciones o acabados" },
};

const norm = (s: string) =>
	s
		.toLowerCase()
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.trim();
const soloDigitos = (s: string) => s.replace(/\D/g, "");
const sumarAnios = (iso: string, n: number) => {
	const d = new Date(`${iso}T00:00:00Z`);
	d.setUTCFullYear(d.getUTCFullYear() + n);
	return d.toISOString().slice(0, 10);
};
const sumarMeses = (iso: string, n: number) => {
	const d = new Date(`${iso}T00:00:00Z`);
	d.setUTCMonth(d.getUTCMonth() + n);
	return d.toISOString().slice(0, 10);
};
const diasEntre = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

export function crearPostventa(ed: Edificio) {
	const hoyDemo = ed.proyecto.fecha_demo;
	const sub = (id: string | null) => ed.subcontratos.find((s) => s.id === id) ?? null;

	/** Por teléfono (compara los últimos 8 dígitos) o por número de depto ("804", "depto 804"). */
	function buscarVivienda(q: { telefono?: string; depto?: string }) {
		let u: Unidad | undefined;
		if (q.telefono) {
			const t = soloDigitos(q.telefono).slice(-8);
			u = ed.unidades.find((x) => soloDigitos(x.propietario.telefono).endsWith(t));
		}
		if (!u && q.depto) {
			const d = soloDigitos(q.depto);
			u = ed.unidades.find((x) => x.depto === d);
		}
		if (!u) return null;
		const casos = ed.casos_previos.filter((c) => c.depto === u.depto);
		return { proyecto: ed.proyecto.nombre, recepcion_final: ed.proyecto.recepcion_final, ...u, casos_previos: casos };
	}

	/** Recintos y elementos del depto (todos o uno), con partida, subcontrato y fechas de terminación del piso. */
	function fichaDepto(depto: string, recinto?: string) {
		const u = ed.unidades.find((x) => x.depto === soloDigitos(depto));
		if (!u) return null;
		const t = ed.tipologias[u.codigo_planta];
		const recintos = t.recintos
			.filter((r) => !recinto || norm(r.nombre).includes(norm(recinto)) || norm(recinto).includes(norm(r.nombre)))
			.map((r) => ({
				...r,
				elementos: r.elementos.map((e) => {
					const p = ed.partidas[e.partida];
					return { ...e, descripcion_partida: p?.descripcion, categoria_legal: p?.categoria_legal, subcontrato: sub(p?.subcontrato ?? null)?.nombre };
				}),
			}));
		return {
			depto: u.depto,
			piso: u.piso,
			tipologia: u.tipologia,
			m2_eje: u.m2_eje,
			fachada: u.fachada,
			obra_del_piso: ed.pisos[String(u.piso)] ?? null,
			recintos,
		};
	}

	/** Encuentra la partida por número ("4.10") o por nombre de elemento ("ventana"). */
	function resolverPartida(ref: string): Partida | null {
		if (ed.partidas[ref.trim()]) return ed.partidas[ref.trim()];
		const q = norm(ref);
		for (const t of Object.values(ed.tipologias))
			for (const r of t.recintos)
				for (const e of r.elementos) if (norm(e.elemento).includes(q)) return ed.partidas[e.partida] ?? null;
		return Object.values(ed.partidas).find((p) => norm(p.descripcion).includes(q)) ?? null;
	}

	/** Cobertura legal de una partida en un depto, a una fecha (por defecto la fecha de la demo). */
	function consultarCobertura(depto: string, partidaRef: string, fecha = hoyDemo) {
		const u = ed.unidades.find((x) => x.depto === soloDigitos(depto));
		const p = resolverPartida(partidaRef);
		if (!u || !p) return { error: !u ? `No existe el depto ${depto}` : `No encuentro la partida "${partidaRef}"` };
		if (p.categoria_legal === "no_aplica") return { partida: p.item, cubierto: false, motivo: "La partida no queda en la vivienda (obra provisoria)." };
		const regla = PLAZOS[p.categoria_legal];
		const inicio = regla.desde === "recepcion_final" ? ed.proyecto.recepcion_final : u.inscripcion_cbr;
		const vence = sumarAnios(inicio, regla.anios);
		const finConstructora = sumarMeses(ed.proyecto.recepcion_final, ed.proyecto.postventa_constructora_meses);
		const vigente = fecha <= vence;
		return {
			depto: u.depto,
			partida: p.item,
			descripcion: p.descripcion,
			categoria_legal: p.categoria_legal,
			plazo: `${regla.anios} años (${regla.texto}) desde ${regla.desde === "recepcion_final" ? "la recepción final municipal" : "la inscripción en el Conservador a nombre del comprador"}`,
			desde: inicio,
			vence,
			fecha_consulta: fecha,
			cubierto: vigente,
			dias_restantes: vigente ? diasEntre(fecha, vence) : 0,
			quien_ejecuta:
				fecha <= finConstructora
					? `Constructora (postventa de ${ed.proyecto.postventa_constructora_meses} meses del contrato, hasta ${finConstructora})`
					: "Inmobiliaria, que luego puede repetir contra la constructora o los proyectistas",
			responde_ante_el_cliente: `${ed.proyecto.mandante}, como propietario primer vendedor`,
			advertencia: p.validar_legal ? "Clasificación a validar por el abogado de la inmobiliaria (podría ser terminación, 3 años)." : undefined,
			nota: "Si la falla es por uso o falta de mantención, no está cubierta aunque el plazo esté vigente.",
		};
	}

	/** Quién ejecutó la partida y su historial de casos. */
	function buscarResponsable(partidaRef: string) {
		const p = resolverPartida(partidaRef);
		if (!p) return null;
		const s = sub(p.subcontrato);
		const casos = ed.casos_previos.filter((c) => c.subcontrato === p.subcontrato);
		return {
			partida: p.item,
			descripcion: p.descripcion,
			subcontrato: s,
			casos_previos_del_subcontrato: casos.length,
			reaperturas: casos.filter((c) => c.resultado.includes("reabierto")).length,
			nota_promedio: casos.length ? +(casos.reduce((a, c) => a + c.nota, 0) / casos.length).toFixed(1) : null,
			recupero: `La ${ed.proyecto.retencion_contrato}. El costo se recupera con boleta de garantía, descuento en otro contrato vigente o cobro directo.`,
			proyectistas: { arquitectura: ed.proyecto.arquitectura, calculo: ed.proyecto.calculo_estructural },
		};
	}

	/** Valoriza la reparación con el precio unitario del contrato. */
	function valorizar(partidaRef: string, cantidad: number) {
		const p = resolverPartida(partidaRef);
		if (!p) return null;
		const uf = +(p.pu_uf * cantidad).toFixed(2);
		return {
			partida: p.item,
			descripcion: p.descripcion,
			unidad: p.unidad,
			cantidad,
			pu_uf: p.pu_uf,
			total_uf: uf,
			total_clp: Math.round(uf * ed.proyecto.valor_uf_clp),
			valor_uf_clp: ed.proyecto.valor_uf_clp,
			fuente: "Precio unitario del presupuesto de construcción (01_Presupuesto)",
		};
	}

	/** Tres bloques de visita hábiles desde una fecha (agenda simulada y determinista). */
	function horarios(subcontratoId: string, desde = hoyDemo) {
		const s = sub(subcontratoId);
		if (!s) return null;
		const bloques = ["09:00-11:00", "11:00-13:00", "15:00-17:00"];
		const out: string[] = [];
		const d = new Date(`${desde}T00:00:00Z`);
		let i = Number(subcontratoId.slice(1));
		while (out.length < 3) {
			d.setUTCDate(d.getUTCDate() + 1);
			const dow = d.getUTCDay();
			if (dow === 0 || dow === 6) continue;
			out.push(`${d.toISOString().slice(0, 10)} ${bloques[i++ % 3]}`);
		}
		return { subcontrato: s.nombre, horarios: out, nota: "Agenda simulada para la demo." };
	}

	/** Patrones para el agente de calidad: por partida, subcontrato, fachada y piso. */
	function patrones() {
		const fallas = ed.casos_previos.filter((c) => c.partida);
		const contar = (k: (c: Caso) => string) =>
			Object.entries(
				fallas.reduce<Record<string, number>>((a, c) => {
					a[k(c)] = (a[k(c)] ?? 0) + 1;
					return a;
				}, {}),
			)
				.sort((a, b) => b[1] - a[1])
				.map(([clave, casos]) => ({ clave, casos }));
		const u = (c: Caso) => ed.unidades.find((x) => x.depto === c.depto)!;
		const porPartida = contar((c) => `${c.partida} ${ed.partidas[c.partida!].descripcion}`);
		const ventanas = fallas.filter((c) => c.partida === "4.10");
		return {
			total_casos: ed.casos_previos.length,
			sin_visita_por_uso: ed.casos_previos.length - fallas.length,
			por_partida: porPartida,
			por_subcontrato: contar((c) => sub(c.subcontrato)!.nombre),
			ventanas_por_fachada_y_altura: contar((c) => `fachada ${u(c).fachada}, pisos ${u(c).piso >= 10 ? "10-14" : "1-9"}`).filter((x) =>
				ventanas.some((v) => `fachada ${u(v).fachada}, pisos ${u(v).piso >= 10 ? "10-14" : "1-9"}` === x.clave),
			),
			nota_promedio: +(ed.casos_previos.reduce((a, c) => a + c.nota, 0) / ed.casos_previos.length).toFixed(2),
			dias_solucion_promedio: +(fallas.reduce((a, c) => a + c.dias_solucion, 0) / fallas.length).toFixed(1),
		};
	}

	/** Arma el caso completo en borrador: cobertura, responsable, horarios y mensajes. No envía nada. */
	function prepararCaso(a: { depto: string; descripcion: string; partida: string; recinto?: string; cantidad?: number; fecha?: string }) {
		const viv = buscarVivienda({ depto: a.depto });
		const cob = consultarCobertura(a.depto, a.partida, a.fecha);
		const resp = buscarResponsable(a.partida);
		if (!viv || "error" in cob || !resp) return { error: "error" in cob ? cob.error : "Depto o partida no encontrados" };
		const val = a.cantidad ? valorizar(a.partida, a.cantidad) : null;
		const hor = cob.cubierto ? horarios(resp.subcontrato!.id, a.fecha) : null;
		const previos = viv.casos_previos.length;
		return {
			resumen: { depto: viv.depto, propietario: viv.propietario, descripcion: a.descripcion, recinto: a.recinto ?? null, casos_previos: previos },
			cobertura: cob,
			responsable: resp.subcontrato,
			valorizacion: val,
			horarios: hor?.horarios ?? [],
			borrador_correo_inmobiliaria: {
				asunto: `Depto ${viv.depto} · ${a.descripcion} · ${cob.cubierto ? "cubierto" : "fuera de plazo"}`,
				cuerpo: [
					`Cliente: ${viv.propietario.nombre} · ${previos ? `${previos + 1}.º reclamo` : "primer reclamo"}`,
					`Falla: ${a.descripcion}${a.recinto ? ` (${a.recinto})` : ""}`,
					`Cobertura: ${cob.plazo}; vence ${cob.vence} → ${cob.cubierto ? "CUBIERTO" : "VENCIDO"}`,
					`Ejecuta: ${cob.quien_ejecuta}`,
					`Responsable sugerido: ${resp.subcontrato!.nombre} (partida ${resp.partida})`,
					val ? `Valorización: ${val.total_uf} UF (${val.cantidad} ${val.unidad} × ${val.pu_uf} UF)` : null,
					cob.advertencia ?? null,
				]
					.filter(Boolean)
					.join("\n"),
				botones: cob.cubierto ? ["Aprobar y enviar orden", "Cambiar algo"] : ["Rechazar con explicación", "Revisar igual", "Llamar al cliente"],
			},
			borrador_whatsapp_cliente: cob.cubierto
				? `Revisé tu caso: ${a.descripcion.toLowerCase()} está cubierto por la garantía de ${PLAZOS[cob.categoria_legal as keyof typeof PLAZOS].texto} hasta el ${cob.vence}. ¿Qué horario te acomoda para la visita?`
				: `Revisé tu caso: la garantía de ${PLAZOS[cob.categoria_legal as keyof typeof PLAZOS].texto} venció el ${cob.vence}. Le pasé tu caso al equipo de postventa para que lo revise y te responda.`,
			requiere_aprobacion: true,
			nota: "Borrador: nada se envió. El envío real lo hará el Worker de canales (WhatsApp y correo).",
		};
	}

	return { buscarVivienda, fichaDepto, resolverPartida, consultarCobertura, buscarResponsable, valorizar, horarios, patrones, prepararCaso, hoyDemo };
}
