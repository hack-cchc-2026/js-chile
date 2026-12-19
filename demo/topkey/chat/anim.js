/* ---------- animaciones con Motion (motion.dev, incrustada) ---------- */
(() => {
  const M = window.Motion; if (!M || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { animate, stagger, spring, press } = M;
  const RES = { type: spring, stiffness: 420, damping: 30 };
  const SUAVE = { type: spring, stiffness: 260, damping: 26 };
  // entrada de la página
  animate(".hero > *", { opacity: [0, 1], y: [14, 0] }, { delay: stagger(0.07), duration: 0.5, ease: [0.22, 1, 0.36, 1] });
  animate(".phone", { opacity: [0, 1], y: [40, 0], scale: [0.97, 1] }, { ...SUAVE, delay: 0.15 });
  animate(".acts > *", { opacity: [0, 1], y: [10, 0] }, { delay: stagger(0.05, { startDelay: 0.35 }) });
  // botones: se hunden al presionar
  press("button", (el) => { animate(el, { scale: 0.95 }, RES); return () => animate(el, { scale: 1 }, RES); });
  // Toki rebota mientras escribe
  const av = document.querySelector(".av img"); let bote = null;
  function entrar(n) {
    if (!(n instanceof HTMLElement)) return;
    if (n.id === "typingEl") { animate(n, { opacity: [0, 1], scale: [0.9, 1] }, RES); if (av && !bote) bote = animate(av, { y: [0, -4, 0], rotate: [0, -6, 0] }, { duration: 0.7, repeat: Infinity }); return; }
    if (n.classList.contains("m")) {
      const der = n.classList.contains("c");
      n.style.transformOrigin = der ? "100% 100%" : "0% 100%";
      animate(n, { opacity: [0, 1], x: [der ? 18 : -18, 0], scale: [0.92, 1] }, RES);
      if (n.classList.contains("aviso")) animate(n, { rotate: [0, -2, 2, -1, 0] }, { duration: 0.6, delay: 0.25 });
      if (n.classList.contains("card")) {
        const partes = n.querySelectorAll(".gar, .mt, .fi-res, .fi-bt, .cadena > div, svg.plano");
        if (partes.length) animate(partes, { opacity: [0, 1], y: [8, 0] }, { delay: stagger(0.08, { startDelay: 0.12 }), duration: 0.35 });
        const hi = n.querySelector('svg.plano rect[fill="#fde68a"]');
        if (hi) animate(hi, { opacity: [0.25, 1, 0.45, 1] }, { duration: 1.4, delay: 0.4 });
        const an = n.querySelector(".anillo");
        if (an) { const p = Number(an.style.getPropertyValue("--p")) || 0, b = an.querySelector("b"); animate(0, p, { duration: 1.1, delay: 0.2, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => { an.style.setProperty("--p", v); b.textContent = Math.round(v) + "%"; } }); }
      }
      return;
    }
    if (n.classList.contains("bts")) { animate(n.children, { opacity: [0, 1], y: [10, 0], scale: [0.96, 1] }, { delay: stagger(0.06), ...RES }); return; }
    if (n.classList.contains("sysm")) { animate(n, { opacity: [0, 1], scale: [0.85, 1] }, RES); return; }
  }
  new MutationObserver((ms) => ms.forEach((m) => {
    m.addedNodes.forEach(entrar);
    m.removedNodes.forEach((n) => { if (n.id === "typingEl" && bote) { bote.stop(); bote = null; if (av) animate(av, { y: 0, rotate: 0 }, RES); } });
  })).observe(document.getElementById("chat"), { childList: true });
  new MutationObserver(() => { const s = document.getElementById("sugs"); if (s.children.length) animate(s.children, { opacity: [0, 1], x: [16, 0] }, { delay: stagger(0.05) }); }).observe(document.getElementById("sugs"), { childList: true });
  // hoja de opciones y ficha completa
  const sheet = document.getElementById("sheet"), web = document.getElementById("web");
  new MutationObserver(() => {
    if (sheet.classList.contains("open")) { animate(sheet, { opacity: [0, 1] }, { duration: 0.2 }); animate(sheet.querySelector(".in"), { y: ["100%", "0%"] }, SUAVE); animate(sheet.querySelectorAll("#sheetL button"), { opacity: [0, 1], x: [-10, 0] }, { delay: stagger(0.035, { startDelay: 0.1 }) }); }
  }).observe(sheet, { attributes: true, attributeFilter: ["class"] });
  new MutationObserver(() => {
    if (!web.classList.contains("open")) return;
    animate(web, { y: ["100%", "0%"], opacity: [0.6, 1] }, SUAVE);
    animate(web.querySelectorAll("section"), { opacity: [0, 1], y: [16, 0] }, { delay: stagger(0.07, { startDelay: 0.15 }) });
    web.querySelectorAll(".gbar i").forEach((i, k) => { const w = i.style.width; animate(i, { width: ["0%", w] }, { duration: 0.9, delay: 0.35 + k * 0.08, ease: [0.22, 1, 0.36, 1] }); });
  }).observe(web, { attributes: true, attributeFilter: ["class"] });
  // la vista de la inmobiliaria se despliega
  const inmo = document.getElementById("inmo");
  new MutationObserver(() => { if (!inmo.hidden) animate(inmo.children, { opacity: [0, 1], x: [24, 0] }, { delay: stagger(0.08), ...SUAVE }); }).observe(inmo, { attributes: true, attributeFilter: ["hidden"] });
  ["correo", "informe"].forEach((id) => new MutationObserver(() => { const c = document.getElementById(id).firstElementChild; if (c) animate(c, { opacity: [0, 1], y: [12, 0], scale: [0.98, 1] }, RES); }).observe(document.getElementById(id), { childList: true }));
})();
