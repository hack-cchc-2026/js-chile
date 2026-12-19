---
type: MCP Server
title: MCP Postventa
description: Servidor MCP de dominio con la ficha digital del edificio y las tools de postventa (cliente, cobertura legal, responsable, agenda, valorización, calidad).
tags: [mcp, postventa, garantia]
status: draft
generated: { by: human:js-chile, at: 2026-12-19T00:00:00Z }
# Extensiones del equipo
transport: streamable-http
auth: service-binding (sin URL pública)
server_id: postventa
owner: equipo
code: mcps/postventa/
---

Servidor de dominio detrás del [JS Chile MCP Gateway](/mcps/gateway.md). No tiene URL pública. Usa la ficha digital del [Edificio Mirador Los Aromos](/knowledge/postventa/edificio-mirador-los-aromos.md), generada por `scripts/postventa/generar_edificio.py` desde los planos DXF, el presupuesto, la carta Gantt y la evaluación de la CChC, más datos simulados.

# Cuándo usarlo

- Atender un reclamo de postventa de un propietario.
- Decidir si una falla está cubierta por la [garantía legal](/knowledge/postventa/garantia-legal.md) y quién la repara.
- Valorizar y cobrar una reparación, o buscar patrones de calidad.

# Tools

Todas son de solo lectura: ninguna envía mensajes ni guarda datos.

| Tool (en el gateway) | Qué hace | Ejemplo |
|---|---|---|
| `postventa_proyecto` | Datos del proyecto y la fecha "hoy" de la demo | `postventa_proyecto()` |
| `postventa_buscar_vivienda` | Cliente, vivienda, fechas y casos previos por teléfono o depto | `postventa_buscar_vivienda(telefono="+56900000804")` |
| `postventa_ficha_depto` | Recintos y elementos con partida y subcontrato | `postventa_ficha_depto(depto="804", recinto="Cocina")` |
| `postventa_consultar_cobertura` | Plazo legal, desde cuándo corre, vence, vigente, quién ejecuta | `postventa_consultar_cobertura(depto="804", partida="ventana")` |
| `postventa_buscar_responsable` | Subcontrato de la partida, historial y forma de recupero | `postventa_buscar_responsable(partida="calefont")` |
| `postventa_valorizar_reparacion` | Costo con el precio unitario del contrato | `postventa_valorizar_reparacion(partida="4.8", cantidad=12)` |
| `postventa_horarios_disponibles` | 3 bloques de visita del subcontrato | `postventa_horarios_disponibles(subcontrato="S08")` |
| `postventa_patrones_calidad` | Fallas por partida, subcontrato, fachada y altura | `postventa_patrones_calidad()` |
| `postventa_preparar_caso` | Borrador del caso: correo a la inmobiliaria y WhatsApp al cliente | `postventa_preparar_caso(depto="804", descripcion="Filtración bajo lavaplatos", partida="5.1")` |

# Notas

- Los datos son estáticos (JSON en el Worker). Los casos nuevos, el envío por WhatsApp y el correo quedan para el Worker de canales (con D1 y R2).
- Teléfonos de prueba: `+569000` + número de depto con 4 dígitos (depto 804 → `+56900000804`).
- La clasificación de ventanas, impermeabilización, aislación y terrazas como "elementos constructivos" (5 años) es un supuesto a validar.
