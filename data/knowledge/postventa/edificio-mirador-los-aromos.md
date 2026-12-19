---
type: Reference
title: Edificio Mirador Los Aromos (proyecto de la demo)
description: Qué datos del paquete de la CChC usa el agente de postventa, qué se simuló y hallazgos que afectan el recupero.
tags: [postventa, proyecto, datos, cchc]
status: draft
generated: { by: human:js-chile, at: 2026-12-19T00:00:00Z }
sources:
  - { id: cchc, resource: Hack2026_CChC_Documentacion_Tipo/, title: "Hack 2026 CChC – Documentación tipo de proyectos (ficticia)" }
---

# El proyecto

Edificio habitacional en Ñuñoa de 14 pisos y 2 subterráneos, 108 deptos (26 de 1D1B, 56 de 2D2B y 26 de 3D2B), 8 por piso en la planta tipo (X01 a X08). Mandante Inmobiliaria Aromos SpA, constructora Constructora Cordillera Ltda., arquitectura Oficina RQ Arquitectos, cálculo Ingeniería Estructural Andes. Recepción final programada el 26-09-2028. Todo es ficticio.[^cchc]

# De dónde sale la ficha digital

- **Planos DXF:** códigos de depto, tipología y recintos con m² (ARQ-01); artefactos, agua, alcantarillado y shaft (SAN-01); tableros y circuitos (ELE-01/02); tipos de muro y la prohibición de perforar sin el calculista (EST-01).
- **Presupuesto:** 71 partidas con precio unitario; la categoría legal se deriva del capítulo.
- **Carta Gantt:** fecha de término de pinturas y ventanas en cada piso, con su holgura.
- **Evaluación inmobiliaria:** escrituración 40/30/20/10% en los 4 meses después de la recepción, retención y provisión de postventa.

Lo genera `scripts/postventa/generar_edificio.py`.

# Qué se simuló

El paquete no trae personas ni operación de postventa. Se simuló, de forma determinista:

- Propietarios (nombres marcados como ficticios) y teléfonos `+569000` + número de depto.
- Fecha de escritura e inscripción en el Conservador por depto, según el calendario de escrituración.
- 11 subcontratos asignados a las partidas.
- 60 casos previos, con un patrón a propósito: más fallas de ventanas en la fachada norte de los pisos 10 a 14.
- Que el piso 1 tiene los deptos X05 a X08.
- La fecha "hoy" de la demo (tool `postventa_proyecto`).

# Hallazgos para postventa

- **La retención de 5% se libera en la recepción municipal**: en postventa ya no hay retención de la que descontar. El recupero debe salir de una boleta de garantía, de otro contrato vigente con el subcontrato o de un cobro directo.
- **El contrato incluye 12 meses de postventa de la constructora** (ítem 7.6, 1.100 UF).
- **La provisión de postventa de la inmobiliaria es 0,5% de las ventas**, unas 2.914 UF.

Ver también: [Garantía legal](/knowledge/postventa/garantia-legal.md) y [MCP Postventa](/mcps/postventa.md).

[^cchc]: Hack 2026 CChC – Documentación tipo de proyectos (ficticia)
