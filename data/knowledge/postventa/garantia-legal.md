---
type: Reference
title: Garantía legal de la vivienda nueva en Chile
description: Quién responde por las fallas de construcción frente al comprador, contra quién se repite y en qué plazos.
tags: [postventa, garantia, ley, lguc]
status: draft
generated: { by: human:js-chile, at: 2026-12-19T00:00:00Z }
sources:
  - { id: cde, resource: https://www.cde.cl/estudiosybiblioteca/wp-content/uploads/sites/15/2023/03/Rev-23_6-responsabilidades-establecidas-en-la-ley-general-de-urbanismo-y-construcciones.pdf, title: "CDE: responsabilidades en la Ley General de Urbanismo y Construcciones" }
  - { id: minvu, resource: https://www.minvu.gob.cl/preguntas-frecuentes/calidad-de-la-construccion/cual-es-el-periodo-de-garantia-de-una-vivienda/, title: "Minvu: período de garantía de una vivienda" }
---

# Quién responde ante el comprador

El **propietario primer vendedor** (la inmobiliaria) responde por todos los daños y perjuicios que provengan de fallas o defectos de la construcción, durante su ejecución o después de terminada (art. 18 LGUC, modificado por la Ley 20.016).[^cde]

La inmobiliaria puede **repetir** contra los responsables: los constructores por fallas de ejecución y los proyectistas por errores de su especialidad (arquitecto, calculista). Las personas jurídicas responden solidariamente con el profesional que actúa por ellas. La escritura debe incluir la lista de proyectistas y constructores.[^cde]

# Plazos

| Falla que afecta a… | Plazo | Desde |
|---|---|---|
| Estructura soportante | 10 años | Recepción definitiva de la Dirección de Obras Municipales |
| Elementos constructivos o instalaciones (y fallas no comprendidas en los otros dos) | 5 años | Recepción definitiva municipal |
| Terminaciones o acabados (pintura, estucos, cerrajería…) | 3 años | Inscripción del inmueble a nombre del comprador en el Conservador de Bienes Raíces |

El plazo de terminaciones **no** cuenta desde la recepción final, aunque algunas guías lo simplifiquen así.[^cde][^minvu]

# Cómo lo aplica el agente

- Clasifica cada partida del presupuesto: obra gruesa → estructura; capítulos de instalaciones → instalaciones; ventanas, impermeabilización, aislación y terrazas → elementos constructivos (supuesto a validar); resto de terminaciones → terminaciones.
- La falla por uso o falta de mantención no está cubierta aunque el plazo esté vigente: ver el [Manual del propietario](/knowledge/postventa/manual-propietario.md).
- El contrato de construcción puede obligar a la constructora a una postventa propia (en el Edificio Mirador Los Aromos, 12 meses desde la recepción). Durante ese período ejecuta la constructora; después ejecuta la inmobiliaria y repite.
- El cálculo lo hace la tool `postventa_consultar_cobertura` del [MCP Postventa](/mcps/postventa.md).

[^cde]: CDE: responsabilidades en la Ley General de Urbanismo y Construcciones
[^minvu]: Minvu: período de garantía de una vivienda
