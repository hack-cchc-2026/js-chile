# Demo: TopKey por WhatsApp (Next.js + Tailwind)

Simulador de WhatsApp para mostrar el agente de postventa **TopKey** en la demo. El propietario escribe en el teléfono; TopKey (Claude, `claude-opus-5-5`) usa las tools de postventa del repo para identificar el depto, aplicar la garantía legal, encontrar al subcontrato y ofrecer horarios. La vista de la inmobiliaria (correo para aprobar e informe de cierre) está oculta por defecto y se abre con un botón.

La lógica y los datos no se duplican: `npm run dev` y `npm run build` copian `mcps/postventa/src/postventa.ts`, la ficha del edificio y `data/knowledge/postventa/` a `lib/generated/` (no se comitea).

## Correr

```
cd demo/whatsapp
npm install
cp .env.example .env.local   # y pon tu ANTHROPIC_API_KEY (o usa `ant auth login`)
npm run dev                   # http://localhost:3000
```

La key solo vive en `.env.local` (ignorado por git) y se usa en el servidor (`app/api/chat/route.ts`); nunca llega al navegador.

## Camino feliz (depto 804, Francisca)

1. Toca "Hola, me gotea el agua bajo el lavaplatos".
2. TopKey saluda por el nombre y pide foto y desde cuándo. Adjunta una foto con 📷 o responde "desde ayer".
3. TopKey revisa ficha, garantía y responsable, dice que está cubierto (instalaciones, hasta 26-09-2033), que va Sanitarias del Sur y ofrece 3 horarios. Elige uno.
4. Aparece **Aprobar como inmobiliaria** bajo el teléfono (es el botón del correo). Tócalo.
5. TopKey confirma la visita. Toca **El técnico terminó la visita**.
6. Responde **Sí, quedó bien** y elige la nota. Con **Ver lo que recibe la inmobiliaria** se ve el correo y el informe de cierre.

## Archivos

- `components/Chat.tsx`: la interfaz (burbujas, botones y listas de WhatsApp, foto, controles de la demo y vista de la inmobiliaria).
- `lib/agente.ts`: system prompt, tools y loop con la API de Claude (con fallback del servidor si el modelo rechaza).
- `app/api/chat/route.ts`: endpoint que recibe el historial y el mensaje nuevo.
- `scripts/sync.mjs`: copia la lógica y los datos de postventa.

Nada se envía a WhatsApp ni a correos reales: eso lo hará el Worker de canales (pendiente).
