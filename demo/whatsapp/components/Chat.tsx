"use client";

import { useEffect, useRef, useState } from "react";

type Opciones = { tipo: "botones" | "lista"; items: string[]; titulo: string };
type Burbuja =
	| { id: number; de: "cliente" | "llave"; texto: string; foto?: string; hora: string; opciones?: Opciones }
	| { id: number; de: "aviso"; texto: string };
type Caso = {
	resumen: { descripcion: string; recinto?: string; propietario: { nombre: string }; depto: string };
	cobertura: { plazo: string; vence: string; cubierto: boolean };
	responsable: { nombre: string } | null;
	borrador_correo_inmobiliaria: { asunto: string; cuerpo: string; botones: string[] };
};
type Etapa = "chat" | "por_aprobar" | "aprobado" | "visita_hecha" | "cerrado";

const TELEFONO = "+56900000804";
const SUGERENCIAS = ["Hola, me gotea el agua bajo el lavaplatos", "Me sale agua por dentro de la ventana en las mañanas"];

let contador = 0;
const nuevoId = () => ++contador;
const hora = () => new Date().toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" });

function separar(texto: string): { cuerpo: string; opciones?: Opciones } {
	const lineas = texto.trim().split("\n");
	for (let i = lineas.length - 1; i >= Math.max(0, lineas.length - 3); i--) {
		const m = lineas[i].match(/^\s*\[(BOTONES|LISTA)\]\s*(.+)$/i);
		if (!m) continue;
		const partes = m[2].split("|").map((p) => p.trim()).filter(Boolean);
		lineas.splice(i, 1);
		const tipo = m[1].toUpperCase() === "BOTONES" ? "botones" : "lista";
		const titulo = tipo === "lista" ? partes.shift() ?? "Ver opciones" : "";
		return { cuerpo: lineas.join("\n").trim(), opciones: { tipo, items: partes.slice(0, tipo === "botones" ? 3 : 10), titulo } };
	}
	return { cuerpo: texto.trim() };
}

function ConNegritas({ texto }: { texto: string }) {
	return (
		<>
			{texto.split(/(\*[^*\n]+\*)/).map((p, i) =>
				/^\*[^*\n]+\*$/.test(p) ? <b key={i}>{p.slice(1, -1)}</b> : <span key={i}>{p}</span>,
			)}
		</>
	);
}

async function achicar(file: File): Promise<{ data: string; url: string }> {
	const img = await createImageBitmap(file);
	const escala = Math.min(1, 1280 / Math.max(img.width, img.height));
	const c = document.createElement("canvas");
	c.width = Math.round(img.width * escala);
	c.height = Math.round(img.height * escala);
	c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
	const url = c.toDataURL("image/jpeg", 0.82);
	return { data: url.split(",")[1], url };
}

export default function Chat() {
	const [burbujas, setBurbujas] = useState<Burbuja[]>([]);
	const [historial, setHistorial] = useState<unknown[]>([]);
	const [texto, setTexto] = useState("");
	const [foto, setFoto] = useState<{ data: string; url: string } | null>(null);
	const [ocupado, setOcupado] = useState(false);
	const [usadas, setUsadas] = useState<Set<number>>(new Set());
	const [lista, setLista] = useState<{ id: number; o: Opciones } | null>(null);
	const [caso, setCaso] = useState<Caso | null>(null);
	const [horario, setHorario] = useState<string | null>(null);
	const [nota, setNota] = useState<string | null>(null);
	const [etapa, setEtapa] = useState<Etapa>("chat");
	const [verInmobiliaria, setVerInmobiliaria] = useState(false);
	const [cliente, setCliente] = useState<{ nombre: string; depto: string } | null>(null);
	const chatRef = useRef<HTMLDivElement>(null);
	const fileRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: "smooth" });
	}, [burbujas, ocupado]);

	const agregar = (b: Burbuja) => setBurbujas((xs) => [...xs, b]);

	async function enviar(mensaje: string, opts: { sistema?: boolean; aviso?: string } = {}) {
		const t = mensaje.trim();
		if (ocupado || (!t && !foto && !opts.sistema)) return;
		const f = opts.sistema ? null : foto;
		if (opts.aviso) agregar({ id: nuevoId(), de: "aviso", texto: opts.aviso });
		if (!opts.sistema) {
			agregar({ id: nuevoId(), de: "cliente", texto: t, foto: f?.url, hora: hora() });
			if (/^s[ií],? qued/i.test(t)) setEtapa("cerrado");
			if (/^[1-5] ·/.test(t)) setNota(t);
			if (/\d{1,2}:\d{2}/.test(t) && !caso) setHorario(t);
		}
		setTexto("");
		setFoto(null);
		setOcupado(true);
		try {
			const r = await fetch("/api/chat", {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ telefono: TELEFONO, mensajes: historial, texto: t, sistema: opts.sistema, foto: f ? { data: f.data, mediaType: "image/jpeg" } : undefined }),
			});
			const j = await r.json();
			if (!r.ok) throw new Error(j.error || "No pude responder");
			setHistorial(j.mensajes);
			if (j.cliente) setCliente(j.cliente);
			if (j.caso && !caso) {
				setCaso(j.caso);
				setEtapa("por_aprobar");
			}
			const { cuerpo, opciones } = separar(j.texto || "");
			if (cuerpo || opciones) agregar({ id: nuevoId(), de: "llave", texto: cuerpo, hora: hora(), opciones });
		} catch (e) {
			agregar({ id: nuevoId(), de: "aviso", texto: e instanceof Error ? e.message : "No pude responder. Intenta de nuevo." });
		} finally {
			setOcupado(false);
		}
	}

	function elegir(id: number, opcion: string) {
		if (ocupado) return;
		setUsadas((s) => new Set(s).add(id));
		enviar(opcion);
	}

	function aprobar() {
		setEtapa("aprobado");
		enviar(
			`El encargado de postventa aprobó la orden desde el correo y se envió a ${caso?.responsable?.nombre ?? "el subcontrato"}${horario ? ` para «${horario}»` : ""}. Confírmale la visita al cliente: quién va y cuándo.`,
			{ sistema: true, aviso: "La inmobiliaria aprobó la visita" },
		);
	}

	function terminarVisita() {
		setEtapa("visita_hecha");
		enviar("El técnico marcó la visita como terminada y subió la foto de cierre. Pregúntale al cliente si quedó resuelto (paso 5).", {
			sistema: true,
			aviso: "El técnico terminó la visita",
		});
	}

	function reiniciar() {
		setBurbujas([]);
		setHistorial([]);
		setCaso(null);
		setHorario(null);
		setNota(null);
		setEtapa("chat");
		setUsadas(new Set());
	}

	return (
		<div className="flex w-full flex-col items-center gap-6 lg:flex-row lg:items-start lg:justify-center">
			<div className="flex flex-col items-center gap-4">
				{/* Teléfono */}
				<div className="w-[360px] rounded-[44px] bg-black p-3 shadow-2xl ring-1 ring-white/10 sm:w-[390px]">
					<div className="relative flex h-[720px] flex-col overflow-hidden rounded-[34px]">
						<div className="flex items-center gap-3 bg-wa-green px-4 pt-6 pb-3 text-white">
							<div className="grid size-10 place-items-center rounded-full bg-yellow-300 text-lg font-extrabold text-navy">L</div>
							<div className="leading-tight">
								<p className="font-semibold">Postventa Aromos</p>
								<p className="text-xs text-white/80">{ocupado ? "escribiendo…" : "en línea"}</p>
							</div>
						</div>

						<div ref={chatRef} className="wa-pattern flex flex-1 flex-col gap-1.5 overflow-y-auto px-3 py-3">
							<p className="mx-auto mb-2 max-w-[85%] rounded-md bg-[#ffeecd] px-3 py-1 text-center text-[11px] text-[#54656f]">
								🔒 Demo: nada se envía a WhatsApp ni a correos reales.
							</p>
							{burbujas.map((b) =>
								b.de === "aviso" ? (
									<p key={b.id} className="aparecer mx-auto my-1 rounded-md bg-[#ffeecd] px-3 py-1 text-center text-xs text-[#54656f]">
										{b.texto}
									</p>
								) : (
									<div key={b.id} className={`aparecer flex flex-col gap-1 ${b.de === "cliente" ? "items-end" : "items-start"}`}>
										{(b.texto || b.foto) && (
											<div
												className={`max-w-[85%] rounded-lg px-2.5 pt-1.5 pb-1 text-[14px] leading-snug whitespace-pre-wrap text-[#111b21] shadow-sm ${
													b.de === "cliente" ? "rounded-tr-none bg-wa-out" : "rounded-tl-none bg-white"
												}`}
											>
												{b.foto && <img src={b.foto} alt="Foto enviada" className="mb-1 max-h-56 rounded-md" />}
												{b.texto && <ConNegritas texto={b.texto} />}
												<span className="mt-0.5 block text-right text-[10px] text-[#667781]">
													{b.hora}
													{b.de === "cliente" && <span className="ml-1 text-sky-500">✓✓</span>}
												</span>
											</div>
										)}
										{b.opciones && (
											<div className="flex w-[85%] flex-col gap-1">
												{b.opciones.tipo === "botones" ? (
													b.opciones.items.map((it) => (
														<button
															key={it}
															disabled={usadas.has(b.id) || ocupado}
															onClick={() => elegir(b.id, it)}
															className="rounded-lg bg-white py-2 text-sm font-medium text-wa-link shadow-sm transition hover:bg-sky-50 disabled:text-slate-400"
														>
															{it}
														</button>
													))
												) : (
													<button
														disabled={usadas.has(b.id) || ocupado}
														onClick={() => setLista({ id: b.id, o: b.opciones! })}
														className="rounded-lg bg-white py-2 text-sm font-medium text-wa-link shadow-sm transition hover:bg-sky-50 disabled:text-slate-400"
													>
														☰ {b.opciones.titulo}
													</button>
												)}
											</div>
										)}
									</div>
								),
							)}
							{ocupado && (
								<div className="aparecer w-fit rounded-lg rounded-tl-none bg-white px-3 py-2.5 shadow-sm">
									{[0, 1, 2].map((i) => (
										<span key={i} className="punto mx-0.5 inline-block size-1.5 rounded-full bg-slate-400" style={{ animationDelay: `${i * 0.2}s` }} />
									))}
								</div>
							)}
						</div>

						{burbujas.length === 0 && (
							<div className="flex gap-2 overflow-x-auto bg-[#f0f2f5] px-2 pt-2">
								{SUGERENCIAS.map((s) => (
									<button key={s} onClick={() => enviar(s)} className="shrink-0 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs text-wa-green">
										{s}
									</button>
								))}
							</div>
						)}
						{foto && (
							<div className="flex items-center gap-2 bg-[#f0f2f5] px-3 pt-2 text-xs text-[#54656f]">
								<img src={foto.url} alt="Foto adjunta" className="h-12 rounded" />
								Foto lista
								<button onClick={() => setFoto(null)} className="text-red-500">Quitar</button>
							</div>
						)}
						<form
							onSubmit={(e) => {
								e.preventDefault();
								enviar(texto);
							}}
							className="flex items-center gap-2 bg-[#f0f2f5] px-2 py-2"
						>
							<button type="button" onClick={() => fileRef.current?.click()} className="grid size-10 place-items-center text-xl text-[#54656f]" aria-label="Adjuntar foto">
								📷
							</button>
							<input
								ref={fileRef}
								type="file"
								accept="image/*"
								hidden
								onChange={async (e) => {
									const f = e.target.files?.[0];
									if (f) setFoto(await achicar(f));
									e.target.value = "";
								}}
							/>
							<input
								value={texto}
								onChange={(e) => setTexto(e.target.value)}
								placeholder="Mensaje"
								className="h-10 flex-1 rounded-full bg-white px-4 text-sm text-[#111b21] outline-none"
							/>
							<button disabled={ocupado} className="grid size-10 place-items-center rounded-full bg-wa-teal text-white disabled:opacity-40" aria-label="Enviar">
								➤
							</button>
						</form>

						{lista && (
							<div className="absolute inset-0 flex items-end bg-black/40" onClick={() => setLista(null)}>
								<div className="aparecer w-full rounded-t-2xl bg-white pb-3 text-[#111b21]" onClick={(e) => e.stopPropagation()}>
									<p className="px-5 pt-4 pb-2 font-semibold">{lista.o.titulo}</p>
									{lista.o.items.map((it) => (
										<button
											key={it}
											onClick={() => {
												const l = lista;
												setLista(null);
												elegir(l.id, it);
											}}
											className="block w-full border-t border-slate-100 px-5 py-3 text-left hover:bg-slate-50"
										>
											{it}
										</button>
									))}
								</div>
							</div>
						)}
					</div>
				</div>

				{/* Controles de la demo: solo el siguiente paso que ocurre fuera del chat */}
				<div className="flex flex-wrap items-center justify-center gap-2 text-sm">
					{etapa === "por_aprobar" && (
						<button onClick={aprobar} disabled={ocupado} className="rounded-full bg-yellow-300 px-4 py-2 font-semibold text-navy shadow disabled:opacity-50">
							Aprobar como inmobiliaria
						</button>
					)}
					{etapa === "aprobado" && (
						<button onClick={terminarVisita} disabled={ocupado} className="rounded-full bg-yellow-300 px-4 py-2 font-semibold text-navy shadow disabled:opacity-50">
							El técnico terminó la visita
						</button>
					)}
					<button onClick={() => setVerInmobiliaria((v) => !v)} className="rounded-full border border-white/30 px-4 py-2 text-white/90 hover:bg-white/10">
						{verInmobiliaria ? "Ocultar" : "Ver"} lo que recibe la inmobiliaria
					</button>
					{burbujas.length > 0 && (
						<button onClick={reiniciar} className="rounded-full px-3 py-2 text-white/60 hover:text-white">
							Reiniciar
						</button>
					)}
				</div>
			</div>

			{/* Vista de la inmobiliaria: oculta por defecto */}
			{verInmobiliaria && (
				<aside className="aparecer w-full max-w-md space-y-4">
					<Correo
						titulo={caso ? caso.borrador_correo_inmobiliaria.asunto : "Sin casos todavía"}
						etiqueta={etapa === "por_aprobar" ? "Por aprobar" : caso ? "Aprobado" : undefined}
					>
						{caso ? (
							<>
								<Fila k="Cliente" v={`${caso.resumen.propietario.nombre} · depto ${caso.resumen.depto ?? cliente?.depto ?? ""}`} />
								<Fila k="Falla" v={`${caso.resumen.descripcion}${caso.resumen.recinto ? ` (${caso.resumen.recinto})` : ""}`} />
								<Fila k="Garantía" v={`${caso.cobertura.cubierto ? "Cubierto" : "Vencido"} · ${caso.cobertura.plazo}; vence ${caso.cobertura.vence}`} />
								<Fila k="Responsable" v={caso.responsable?.nombre ?? "-"} />
								<Fila k="Visita" v={horario ?? "-"} />
								{etapa === "por_aprobar" && (
									<div className="flex gap-2 pt-3">
										<button onClick={aprobar} disabled={ocupado} className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50">
											Aprobar y enviar orden
										</button>
										<button disabled className="rounded-md border border-indigo-600 px-3 py-1.5 text-sm font-semibold text-indigo-600 opacity-50">
											Cambiar algo
										</button>
									</div>
								)}
							</>
						) : (
							<p className="text-sm text-slate-500">Cuando TopKey prepare un caso, aquí aparece el correo al encargado y al gerente de postventa.</p>
						)}
					</Correo>
					{nota && caso && (
						<Correo titulo={`Caso cerrado · Depto ${cliente?.depto ?? ""}`} etiqueta="Informe de cierre">
							<Fila k="Falla" v={caso.resumen.descripcion} />
							<Fila k="Reparó" v={caso.responsable?.nombre ?? "-"} />
							<Fila k="Visita" v={horario ?? "-"} />
							<Fila k="Conformidad" v="Sí, quedó bien" />
							<Fila k="Nota" v={nota} />
						</Correo>
					)}
				</aside>
			)}
		</div>
	);
}

function Correo({ titulo, etiqueta, children }: { titulo: string; etiqueta?: string; children: React.ReactNode }) {
	return (
		<div className="rounded-xl bg-white p-5 text-slate-800 shadow-xl">
			<div className="mb-3 border-b border-slate-200 pb-3">
				<p className="text-xs text-slate-500">Para: encargado y gerente de postventa</p>
				<div className="mt-1 flex items-start justify-between gap-2">
					<p className="font-semibold">{titulo}</p>
					{etiqueta && <span className="shrink-0 rounded bg-teal-100 px-2 py-0.5 text-xs font-semibold text-teal-800">{etiqueta}</span>}
				</div>
			</div>
			<div className="space-y-1.5">{children}</div>
		</div>
	);
}

function Fila({ k, v }: { k: string; v: string }) {
	return (
		<div className="grid grid-cols-[110px_1fr] gap-2 text-sm">
			<span className="text-slate-500">{k}</span>
			<span>{v}</span>
		</div>
	);
}
