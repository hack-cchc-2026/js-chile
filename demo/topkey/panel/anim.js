/* ---------- animaciones con Motion (motion.dev, incrustada) ---------- */
(() => {
  const M = window.Motion; if (!M || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { animate, stagger, spring, press } = M;
  const RES = { type: spring, stiffness: 420, damping: 30 }, SUAVE = { type: spring, stiffness: 240, damping: 26 };
  const Q = (s) => document.querySelectorAll(s);
  press("button, .caso", (el) => { animate(el, { scale: 0.97 }, RES); return () => animate(el, { scale: 1 }, RES); });
  function contar() {
    Q(".kpi b").forEach((b) => {
      const t = b.textContent, n = parseFloat(t.replace(",", ".")); if (!Number.isFinite(n)) return;
      const dec = t.includes(",") ? 1 : 0, suf = t.endsWith("%") ? "%" : "";
      animate(0, n, { duration: 0.9, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => (b.textContent = v.toFixed(dec).replace(".", ",") + suf) });
    });
    animate(".kpi", { opacity: [0, 1], y: [14, 0] }, { delay: stagger(0.05), ...SUAVE });
  }
  function filas() { const r = Q("#lista > *"); if (r.length) animate(r, { opacity: [0, 1], y: [10, 0] }, { delay: stagger(0.04), duration: 0.35 }); }
  function mapa() {
    const c = [...Q(".cel:not([disabled])")]; if (c.length) animate(c, { opacity: [0, 1], scale: [0.6, 1] }, { delay: stagger(0.006, { from: "last" }), ...RES });
    const p = Q("#lado .caso"); if (p.length) animate(p, { opacity: [0, 1], x: [12, 0] }, { delay: stagger(0.06) });
  }
  function barras() {
    Q("#patron .bar i").forEach((i, k) => { const w = i.style.width; animate(i, { width: ["0%", w] }, { duration: 0.8, delay: 0.1 + k * 0.07, ease: [0.22, 1, 0.36, 1] }); });
    Q("#notas .bar i").forEach((i, k) => { const w = i.style.width; animate(i, { width: ["0%", w] }, { duration: 0.8, delay: 0.1 + k * 0.06, ease: [0.22, 1, 0.36, 1] }); });
    Q("#meses .mes i").forEach((i, k) => { const h = i.style.height; animate(i, { height: ["0%", h] }, { duration: 0.7, delay: 0.05 + k * 0.04, ease: [0.22, 1, 0.36, 1] }); });
    const ul = Q("#ultimos .ul, #rk > div"); if (ul.length) animate(ul, { opacity: [0, 1], y: [8, 0] }, { delay: stagger(0.04) });
    Q("#op .bar i, #esp .tr i").forEach((i, k) => { const w = i.style.width; animate(i, { width: ["0%", w] }, { duration: 0.8, delay: 0.15 + k * 0.05, ease: [0.22, 1, 0.36, 1] }); });
    const wf = Q("#waf .waf i"); if (wf.length) animate(wf, { opacity: [0, 1], scale: [0.4, 1] }, { delay: stagger(0.006), ...RES });
    Q("#linea .trazo").forEach((p) => animate(p, { strokeDasharray: ["0 1", "1 1"] }, { duration: 1.1, delay: 0.2, ease: [0.22, 1, 0.36, 1] }));
    Q("#ahorro .arco").forEach((c) => { const d = c.getAttribute("stroke-dasharray"); animate(c, { strokeDasharray: ["0 999", d] }, { duration: 1, delay: 0.2, ease: [0.22, 1, 0.36, 1] }); });
    const pp = Q("#pipe > div, #alertas .al, #visitas .al"); if (pp.length) animate(pp, { opacity: [0, 1], y: [8, 0] }, { delay: stagger(0.05) });
    const r = Q("#contr tbody tr"); if (r.length) animate(r, { opacity: [0, 1] }, { delay: stagger(0.03) });
  }
  const _todo = window.todo, _lista = window.lista, _abrir = window.abrir, _toast = window.toast;
  window.todo = function () { _todo(); contar(); filas(); mapa(); barras(); };
  window.lista = function () { _lista(); filas(); };
  window.abrir = function (c) {
    _abrir(c);
    animate(".drawer .dh > *", { opacity: [0, 1], y: [-8, 0] }, { delay: stagger(0.05) });
    const ms = Q("#wa > *"); animate(ms, { opacity: [0, 1], y: [10, 0], scale: [0.96, 1] }, { delay: stagger(0.045, { startDelay: 0.12 }), ...RES });
    animate("#info > *", { opacity: [0, 1], x: [16, 0] }, { delay: stagger(0.07, { startDelay: 0.2 }), ...SUAVE });
  };
  window.toast = function (m) { _toast(m); animate("#toast", { scale: [0.8, 1], opacity: [0, 1] }, RES); animate("#toast img", { rotate: [0, -12, 10, 0], y: [0, -6, 0] }, { duration: 0.7, delay: 0.1 }); };
  animate("header .hd > *", { opacity: [0, 1], y: [-8, 0] }, { delay: stagger(0.06) });
  animate(".seg button", { opacity: [0, 1], y: [8, 0] }, { delay: stagger(0.05, { startDelay: 0.15 }) });
  animate("main > .panel, main > .two > .panel, #op .panel", { opacity: [0, 1], y: [24, 0] }, { delay: stagger(0.08, { startDelay: 0.2 }), ...SUAVE });
  contar(); filas(); mapa(); barras();
})();
