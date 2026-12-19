import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { crearPostventa, type Edificio } from "../src/postventa.ts";

const ed: Edificio = JSON.parse(readFileSync(new URL("../src/edificio.generated.json", import.meta.url), "utf8"));
const pv = crearPostventa(ed);

// Datos del paquete de la Cámara
assert.equal(ed.unidades.length, 108, "108 deptos como dice la ficha");
assert.equal(ed.proyecto.recepcion_final, "2028-09-26");
assert.equal(ed.tipologias.X04.tipologia, "3D2B");

// Identificar al cliente por teléfono o depto
const v = pv.buscarVivienda({ telefono: "+56 9 0000 0804" })!;
assert.equal(v.depto, "804");
assert.equal(pv.buscarVivienda({ depto: "depto 804" })!.depto, "804");
assert.equal(pv.buscarVivienda({ telefono: "123" }), null);

// Ficha: la cocina del 804 tiene calefont? no: está en la logia; la cocina tiene lavaplatos
const cocina = pv.fichaDepto("804", "cocina")!;
assert.equal(cocina.recintos.length, 1);
assert.ok(cocina.recintos[0].elementos.some((e) => e.elemento.startsWith("Lavaplatos")));

// Cobertura: instalaciones 5 años desde recepción; terminaciones 3 años desde inscripción
const inst = pv.consultarCobertura("804", "5.1", "2030-01-01") as any;
assert.equal(inst.vence, "2033-09-26");
assert.equal(inst.cubierto, true);
assert.match(inst.quien_ejecuta, /Inmobiliaria/);
const temprano = pv.consultarCobertura("804", "5.1", "2029-03-01") as any;
assert.match(temprano.quien_ejecuta, /Constructora/, "dentro de los 12 meses de postventa de la constructora");
const term = pv.consultarCobertura("804", "4.8", "2033-01-01") as any;
assert.equal(term.desde, v.inscripcion_cbr, "terminaciones cuentan desde la inscripción");
assert.equal(term.cubierto, false);
assert.ok((pv.consultarCobertura("804", "ventana") as any).advertencia, "ventanas: clasificación a validar");
assert.ok("error" in pv.consultarCobertura("9999", "4.8"));

// Responsable, valorización y agenda
assert.equal(pv.buscarResponsable("calefont")!.subcontrato!.id, "S03");
assert.equal(pv.valorizar("4.8", 10)!.total_uf, 2.7);
assert.equal(pv.horarios("S08", "2030-06-07")!.horarios.length, 3);
assert.ok(!pv.horarios("S08", "2030-06-07")!.horarios.some((h) => h.startsWith("2030-06-08") || h.startsWith("2030-06-09")), "sin fines de semana");

// Calidad: el patrón simulado de ventanas aparece primero
assert.equal(pv.patrones().por_partida[0].clave.split(" ")[0], "4.10");

// Caso en borrador
const caso = pv.prepararCaso({ depto: "804", descripcion: "Filtración bajo el lavaplatos", partida: "5.1", recinto: "Cocina", cantidad: 1 }) as any;
assert.equal(caso.cobertura.cubierto, true);
assert.equal(caso.horarios.length, 3);
assert.match(caso.borrador_correo_inmobiliaria.cuerpo, /CUBIERTO/);
assert.equal(caso.requiere_aprobacion, true);
console.log("postventa OK");
