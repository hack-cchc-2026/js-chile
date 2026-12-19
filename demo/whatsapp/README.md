# Demo: Llave por WhatsApp

Simulador de WhatsApp para probar el agente de postventa **Llave** de punta a punta. El agente es Claude con las reglas de `data/agent/instructions.md` y usa las tools `postventa_*` y `conocimiento_buscar` del gateway js-chile. Si el conector no está disponible, usa una copia local de los mismos datos (la lógica de `mcps/postventa/src/postventa.ts` incrustada en la página).

Versión en vivo (artifact de Claude): https://claude.ai/artifact/Sgip9S6WsnymrgssytMuMa

## Archivos

- `template.html`: la interfaz (chat, botones y listas de WhatsApp, foto, panel con tools, correo a la inmobiliaria e informe de cierre).
- `build.mjs`: genera `index.html` incrustando la ficha del edificio, la lógica de postventa y la KB. Correr después de cambiar `mcps/postventa` o `data/knowledge/postventa`:

```
node demo/whatsapp/build.mjs
```

- `index.html`: generado. Funciona como artifact dentro de Claude, que le da acceso a Claude (`sample`) y al conector (`mcp`). Abierto fuera de Claude se ve la interfaz, pero el agente no responde.

## Camino feliz (depto 804, teléfono +56900000804)

1. "Hola, me gotea el agua bajo el lavaplatos".
2. Llave saluda a Francisca y pide foto y desde cuándo. Adjuntar foto o responder sin foto.
3. Llave usa `ficha_depto`, `consultar_cobertura`, `buscar_responsable` y `horarios_disponibles`: partida 5.1, instalaciones 5 años hasta 2033-09-26, Sanitarias del Sur, 3 horarios como botones.
4. Al elegir horario, `preparar_caso` arma el correo a la inmobiliaria. Aprobar desde el panel.
5. Llave confirma la visita. Simular "El técnico terminó la visita".
6. "Sí, quedó bien" → encuesta 1 a 5 → informe de cierre.

Nada se envía de verdad: el envío real de WhatsApp y correo lo hará el Worker de canales (pendiente).
