"""Genera la ficha digital del Edificio Mirador Los Aromos para el MCP postventa.

Lee el paquete de la Cámara (Hack 2026 CChC, documentación tipo FICTICIA) y le suma datos
simulados que el paquete no trae (propietarios, escrituras, subcontratos, casos previos).

Uso:  pip install ezdxf openpyxl
      python scripts/postventa/generar_edificio.py <carpeta A_Edificio_Mirador_Los_Aromos_14p>
Sale: mcps/postventa/src/edificio.generated.json
"""
import json, random, re, sys
from datetime import date, timedelta
from pathlib import Path

import ezdxf, openpyxl

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else "A_Edificio_Mirador_Los_Aromos_14p")
OUT = Path(__file__).resolve().parents[2] / "mcps/postventa/src/edificio.generated.json"
rnd = random.Random(2026)  # determinista: mismo resultado en cada corrida

# ---------- 1. Partidas del presupuesto ----------
wb = openpyxl.load_workbook(SRC / "01_Presupuesto_A_Edificio_Mirador_Los_Aromos.xlsx", data_only=True)
ws = wb["Presupuesto"]
partidas, capitulos = {}, {}
for r in ws.iter_rows(min_row=6, values_only=True):
    item = str(r[0]) if r[0] is not None else ""
    if re.fullmatch(r"\d+", item):
        capitulos[item] = r[1]
    elif re.fullmatch(r"\d+\.\d+", item) and r[2]:
        partidas[item] = {"item": item, "descripcion": r[1], "unidad": r[2], "cantidad": round(float(r[3]), 2),
                          "pu_uf": round(float(r[4]), 4), "capitulo": capitulos[item.split(".")[0]]}
total_uf = sum(p["pu_uf"] * p["cantidad"] for p in partidas.values())
# valor UF usado por el presupuesto (Total $ / Total UF de la hoja Resumen)
res = openpyxl.load_workbook(SRC / "01_Presupuesto_A_Edificio_Mirador_Los_Aromos.xlsx", data_only=True)["Resumen"]
fila = next(r for r in res.iter_rows(min_row=6, values_only=True) if str(r[0]) == "1")
valor_uf = round(fila[3] / fila[2])

# Categoría legal (art. 18 LGUC). Supuesto a validar con el abogado de la inmobiliaria.
ELEMENTO_CONSTRUCTIVO = {"4.10", "4.16", "4.20", "4.21"}  # ventanas, impermeabilización, aislación, terrazas
def categoria(item):
    cap = item.split(".")[0]
    if cap in ("2", "3"):
        return "estructura"
    if cap in ("5", "6", "7"):
        return "instalaciones"
    if item in ELEMENTO_CONSTRUCTIVO:
        return "elementos_constructivos"
    if cap == "4":
        return "terminaciones"
    return "no_aplica"
for it, p in partidas.items():
    p["categoria_legal"] = categoria(it)
    p["validar_legal"] = it in ELEMENTO_CONSTRUCTIVO

# ---------- 2. Subcontratos (SIMULADOS: el paquete no los nombra) ----------
SUBS = [
    ("S01", "Constructora Cordillera (obra gruesa propia)", "Obra gruesa", ["2.", "3."]),
    ("S02", "Sanitarias del Sur SpA", "Agua potable, alcantarillado y artefactos", ["5.1", "5.2", "5.3", "5.6", "5.7", "5.8", "4.15"]),
    ("S03", "Gas y Calefont Andino Ltda.", "Gas y calefont", ["5.4", "5.5"]),
    ("S04", "Electricidad Pehuén SpA", "Eléctricas y corrientes débiles", ["6."]),
    ("S05", "Tabiques y Cielos Maule SpA", "Tabiquería, cielos y aislación", ["4.1", "4.3", "4.20"]),
    ("S06", "Pinturas Litoral Ltda.", "Pinturas y fachada", ["4.2", "4.8", "4.9"]),
    ("S07", "Cerámicos y Pisos Biobío SpA", "Pisos y revestimientos", ["4.4", "4.5", "4.6", "4.7", "4.19"]),
    ("S08", "Ventanas PVC Austral SpA", "Ventanas", ["4.10"]),
    ("S09", "Carpintería Nativo Ltda.", "Puertas, muebles y closets", ["4.11", "4.12", "4.13", "4.14"]),
    ("S10", "Impermeabilizaciones Altiplano SpA", "Impermeabilización y terrazas", ["4.16", "4.21"]),
    ("S11", "Ascensores Cumbre SpA", "Ascensores", ["7.1"]),
]
subcontratos = []
for i, (sid, nombre, esp, pref) in enumerate(SUBS):
    subcontratos.append({"id": sid, "nombre": nombre, "especialidad": esp,
                         "telefono": f"+5690000{9000 + i:04d}", "correo": f"postventa@{sid.lower()}.ficticio.cl"})
    for it, p in partidas.items():
        if any(it == x or (x.endswith(".") and it.startswith(x)) for x in pref):
            p["subcontrato"] = sid
for p in partidas.values():
    p.setdefault("subcontrato", "S01")

# ---------- 3. Planta tipo desde el DXF ARQ-01 ----------
msp = ezdxf.readfile(SRC / "planos/ARQ-01_Planta_Tipo.dxf").modelspace()
textos = [(e.dxf.text, e.dxf.insert.x, e.dxf.insert.y) for e in msp.query("TEXT") if e.dxf.layer == "A-TEXTO"]
tipos, pendientes, ultimo = {}, [], None
for t, x, y in textos:
    m = re.match(r"DEPTO (X\d\d) · (\w+) · ([\d,]+) m²", t)
    if m:
        cod, tip, m2 = m.group(1), m.group(2), float(m.group(3).replace(",", "."))
        tipos[cod] = {"codigo": cod, "tipologia": tip, "m2_eje": m2, "fachada": "norte" if y > 9 else "sur", "recintos": pendientes}
        pendientes = []
    elif re.match(r"[\d,]+ m²$", t) and ultimo:
        ultimo["m2"] = float(t.split()[0].replace(",", "."))
    elif t not in ("PASILLO COMÚN",) and not t.startswith("PLANTA") and len(t) > 2 and y < 19:
        ultimo = {"nombre": t}
        pendientes.append(ultimo)

# Elementos por tipo de recinto, con su partida (planos SAN/ELE + memorias).
ELEM = {
    "Baño": [("WC", "4.15"), ("Lavamanos", "4.15"), ("Ducha y grifería", "4.15"), ("Agua fría/caliente PPR", "5.1"),
             ("Desagüe PVC", "5.2"), ("Cerámica muros h=2,0 m", "4.7"), ("Porcelanato piso", "4.4"),
             ("Cielo yeso-cartón RH", "4.3"), ("Extractor forzado", "6.6"), ("Puerta interior", "4.12")],
    "Cocina": [("Lavaplatos y grifería", "4.15"), ("Alimentación agua fría/caliente", "5.1"), ("Desagüe y sifón", "5.2"),
               ("Muebles base y mural, cubierta cuarzo", "4.13"), ("Encimera de inducción (circuito C5)", "6.1"),
               ("Porcelanato piso", "4.4"), ("Cielo yeso-cartón RH", "4.3")],
    "Acceso/Logia": [("Calefont ionizado 11 L", "5.5"), ("Red de gas interior", "5.4"), ("Conexión lavadora", "5.1"),
                     ("Tablero eléctrico TD (C1 a C6, diferencial 30 mA)", "6.1"), ("Puerta de acceso", "4.11"),
                     ("Citófono IP", "6.3")],
    "Estar-Comedor": [("Ventana PVC termopanel DVH 4-12-4", "4.10"), ("Piso fotolaminado", "4.5"),
                      ("Pintura muros", "4.8"), ("Terraza (impermeabilización y cerámica)", "4.21"),
                      ("Muro perimetral H.A. + aislación EPS 40 mm", "4.20"), ("Enchufes y alumbrado", "6.1")],
    "Dormitorio": [("Ventana PVC termopanel DVH 4-12-4", "4.10"), ("Piso fotolaminado", "4.5"), ("Pintura muros", "4.8"),
                   ("Closet", "4.14"), ("Puerta interior", "4.12"), ("Tabique yeso-cartón", "4.1"), ("Enchufes y alumbrado", "6.1")],
}
def elementos(nombre):
    base = "Baño" if nombre.startswith("Baño") else "Dormitorio" if nombre.startswith("Dorm") else nombre
    return [{"elemento": e, "partida": p} for e, p in ELEM.get(base, [])]
for t in tipos.values():
    for r in t["recintos"]:
        r["elementos"] = elementos(r["nombre"])

# ---------- 4. Fechas: Gantt (terminaciones por piso) y recepción ----------
gantt = openpyxl.load_workbook(SRC / "02_Carta_Gantt_A_Edificio_Mirador_Los_Aromos.xlsx", data_only=True)["Programa"]
pisos, recepcion = {}, None
for r in gantt.iter_rows(min_row=7, values_only=True):
    act = str(r[2] or "")
    m = re.search(r"(Cielos, revestimientos y pinturas|Ventanas, puertas, muebles y artefactos) piso (\d+)", act)
    if m:
        k = "pinturas_fin" if m.group(1).startswith("Cielos") else "ventanas_fin"
        pisos.setdefault(m.group(2), {})[k] = r[6].date().isoformat()
        pisos[m.group(2)]["holgura_dias"] = r[7]
    if "Recepción municipal" in act:
        recepcion = r[5].date()

# ---------- 5. Unidades y propietarios (SIMULADOS) ----------
NOMBRES = "María Paz,José,Camila,Felipe,Valentina,Matías,Fernanda,Diego,Javiera,Tomás,Catalina,Ignacio,Constanza,Benjamín,Francisca,Joaquín,Antonia,Sebastián,Isidora,Vicente".split(",")
APELLIDOS = "Rojas,González,Muñoz,Díaz,Soto,Contreras,Silva,Martínez,Sepúlveda,Morales,Rodríguez,López,Fuentes,Hernández,Torres,Araya,Flores,Espinoza,Valenzuela,Castillo".split(",")
mes = lambda d, n: date(d.year + (d.month - 1 + n) // 12, (d.month - 1 + n) % 12 + 1, 1)
unidades = []
for piso in range(1, 15):
    for cod, t in sorted(tipos.items()):
        if piso == 1 and cod not in ("X05", "X06", "X07", "X08"):
            continue  # supuesto: el piso 1 tiene hall al norte y 4 deptos al sur
        num = f"{piso}{cod[1:]}"
        k = rnd.choices([1, 2, 3, 4], weights=[40, 30, 20, 10])[0]  # escrituración R+1..R+4 (evaluación)
        escritura = mes(recepcion, k) + timedelta(days=rnd.randint(0, 25))
        unidades.append({
            "depto": num, "piso": piso, "codigo_planta": cod, "tipologia": t["tipologia"], "m2_eje": t["m2_eje"],
            "fachada": t["fachada"],
            "propietario": {"nombre": f"{rnd.choice(NOMBRES)} {rnd.choice(APELLIDOS)} (ficticio)",
                            "telefono": f"+5690000{int(num):04d}"},
            "escritura": escritura.isoformat(),
            "inscripcion_cbr": (escritura + timedelta(days=rnd.randint(25, 50))).isoformat(),
        })

# ---------- 6. Casos previos (SIMULADOS, con patrones a propósito) ----------
TIPOS_CASO = [  # (descripción, recinto, elemento, partida, peso)
    ("Filtración en sello perimetral de ventana con lluvia", "Estar-Comedor", "Ventana PVC termopanel DVH 4-12-4", "4.10", 8),
    ("Fisura en unión de placas de tabique", "Dormitorio", "Tabique yeso-cartón", "4.1", 5),
    ("Pintura soplada por humedad en baño", "Baño 1", "Cielo yeso-cartón RH", "4.3", 4),
    ("Goteo en llave de paso bajo lavaplatos", "Cocina", "Alimentación agua fría/caliente", "5.1", 4),
    ("Calefont se apaga al abrir dos llaves", "Acceso/Logia", "Calefont ionizado 11 L", "5.5", 3),
    ("Bisagra descolgada en mueble de cocina", "Cocina", "Muebles base y mural, cubierta cuarzo", "4.13", 3),
    ("Diferencial salta al usar encimera", "Cocina", "Encimera de inducción (circuito C5)", "6.1", 2),
    ("Condensación en ventanas en invierno (uso)", "Dormitorio", "Ventana PVC termopanel DVH 4-12-4", None, 4),
    ("Piso fotolaminado levantado junto a terraza", "Estar-Comedor", "Piso fotolaminado", "4.5", 2),
    ("Puerta interior roza el piso", "Dormitorio", "Puerta interior", "4.12", 2),
]
casos = []
fecha0 = recepcion + timedelta(days=45)
for n in range(1, 61):
    u = rnd.choice(unidades)
    desc, rec, elem, part, _ = rnd.choices(TIPOS_CASO, weights=[c[4] for c in TIPOS_CASO])[0]
    # Patrón: las ventanas de fachada norte en pisos altos fallan más.
    if part == "4.10" and rnd.random() < 0.6:
        u = rnd.choice([x for x in unidades if x["fachada"] == "norte" and x["piso"] >= 10])
    if rec == "Baño 1" and u["tipologia"] == "1D1B":
        rec = "Baño"
    fecha = max(fecha0 + timedelta(days=rnd.randint(0, 540)), date.fromisoformat(u["escritura"]) + timedelta(days=rnd.randint(10, 60)))
    dias = rnd.choice([3, 5, 7, 9, 12, 15, 21]) if part else 0
    casos.append({
        "id": f"C{n:04d}", "depto": u["depto"], "fecha": fecha.isoformat(), "descripcion": desc, "recinto": rec,
        "elemento": elem, "partida": part, "subcontrato": partidas[part]["subcontrato"] if part else None,
        "resultado": "uso y mantención, sin visita" if not part else rnd.choice(["reparado", "reparado", "reparado", "reabierto y reparado"]),
        "dias_solucion": dias, "nota": rnd.choice([5, 5, 4, 4, 3]) if part else rnd.choice([5, 4]),
    })
casos.sort(key=lambda c: c["fecha"])
for n, c in enumerate(casos, 1):
    c["id"] = f"C{n:04d}"

# ---------- 7. Proyecto ----------
ev = openpyxl.load_workbook(SRC / "03_Evaluacion_Inmobiliaria_A_Edificio_Mirador_Los_Aromos.xlsx", data_only=True)
ventas = next(r[1] for r in ev["Resultados"].iter_rows(values_only=True) if r[0] == "Ventas netas de descuento")
prov = next(r[2] for r in ev["Supuestos"].iter_rows(values_only=True) if r[0] == "post")
out = {
    "_nota": "Generado por scripts/postventa/generar_edificio.py desde el paquete FICTICIO de la CChC. Propietarios, escrituras, subcontratos y casos son SIMULADOS.",
    "proyecto": {
        "id": "mirador-los-aromos", "nombre": "Edificio Mirador Los Aromos", "direccion": "Los Aromos 1450, Ñuñoa (ficticia)",
        "mandante": "Inmobiliaria Aromos SpA (ficticia)", "constructora": "Constructora Cordillera Ltda. (ficticia)",
        "arquitectura": "Oficina RQ Arquitectos (ficticia)", "calculo_estructural": "Ingeniería Estructural Andes (ficticia)",
        "recepcion_final": recepcion.isoformat(), "postventa_constructora_meses": 12,
        "retencion_contrato": "5%, se libera en la recepción municipal (no queda para postventa)",
        "provision_postventa_uf": round(ventas * prov), "valor_uf_clp": valor_uf,
        "fecha_demo": (recepcion + timedelta(days=620)).isoformat(),
    },
    "tipologias": tipos, "pisos": pisos, "unidades": unidades, "partidas": partidas,
    "subcontratos": subcontratos, "casos_previos": casos,
}
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1))
print(f"{OUT}: {len(unidades)} unidades, {len(partidas)} partidas, {len(casos)} casos")
