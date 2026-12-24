// Portafolio de Pato. Un solo mundo 3D:
//  - Trabajo: las pantallas flotan en un espacio y avanzas entre ellas (o las ves en el índice).
//  - Al abrir una, la cámara vuela hacia ella, el mundo se oscurece y el caso se cuenta encima, en el mismo lugar.
//  - "Siguiente" vuela de una pantalla a la otra sin salir. Cerrar te regresa a donde ibas.
import * as THREE from "three";

const P = window.PROJECTS || [], T9 = window.I18N || {}, S = window.Sound;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const pad = n => String(n).padStart(2, "0");
const root = document.documentElement;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(pointer: fine)").matches;
const webgl = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } })();
const live = !reduce && webgl && !!window.gsap;
if (!live) root.classList.add("static");
const n = P.length;
const isTbd = v => !v || /^TBD/.test(v);
// los demos abren con el nombre en letras y cierran con un outro: en miniaturas se repite solo la parte de la app
const trimLoop = v => { v.loop = false; const IN = 3.2, OUT = 2.4;
  const fix = () => { if (!v.duration || v.dataset.raw) return; if (v.currentTime < IN || v.currentTime > v.duration - OUT) v.currentTime = IN; };
  v.addEventListener("loadedmetadata", fix); v.addEventListener("timeupdate", fix); v.addEventListener("ended", () => { v.currentTime = v.dataset.raw ? 0 : IN; v.play().catch(() => {}); }); return v; };
// un video pausado se queda con su conexión y Chrome solo abre 6 por servidor: al dejar de verse la suelta (la caché la reusa)
const vPlay = (v, src) => { if (v.getAttribute("src") !== src) v.src = src; v.play().catch(() => {}); };
const vStop = v => { v.pause(); v.removeAttribute("src"); v.load(); };

// ---------- idioma ----------
let lang = (() => { try { return localStorage.getItem("lang"); } catch { return null; } })() || "es";
const t = k => (T9[lang] || T9.es || {})[k] ?? "";
const tp = (p, k) => (lang === "es" && p.es?.[k]) || p[k];
const fitAll = () => $$(".fit, .fit-case").forEach(el => {
  const s = el.firstElementChild; if (!s) return; el.style.fontSize = "100px";
  const box = el.closest(".beat, .case-hero"), cs = box && getComputedStyle(box);
  const w = innerWidth - (cs ? parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) : 32);
  el.style.fontSize = Math.min(100 * w / s.scrollWidth * .995, el.classList.contains("fit-case") ? innerHeight * .34 : 9999).toFixed(2) + "px";
});
const applyLang = () => {
  root.lang = lang;
  document.title = t("title"); $('meta[name="description"]').content = t("desc");
  $$("[data-t]").forEach(el => { const v = t(el.dataset.t); if (typeof v === "string") el.textContent = v; });
  $$("[data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
  $("#snd").setAttribute("aria-label", t(S?.on ? "soundMute" : "soundAct"));
  $("#lamp").setAttribute("aria-label", t(root.dataset.theme === "dark" ? "lightOn" : "lightOff"));
  $(".where .tip").dataset.tip = t("citizen");
  $("#about").innerHTML = (t("about") || []).map(([h, l], ci) => `<div style="--c:${ci}"><h3><span>${h}</span><sup>${String(l.length).padStart(2, "0")}</sup></h3><ul>${l.map((x, k) => `<li style="--k:${k}"><span>${x}</span></li>`).join("")}</ul></div>`).join("");
  buildSteps(); buildRows(); fitAll();
  if (cur >= 0) fillCase(cur);
};

// ---------- camino ----------
const buildSteps = () => {
  const L = t("path") || [];
  $("#steps").innerHTML = L.map(([y, ti, tx]) => `<li><p class="s-year">${esc(y)}</p><div class="s-t"><p class="s-title">${esc(ti)}</p><p class="s-text">${esc(tx)}</p></div></li>`).join("");
  $("#path-n").textContent = pad(L.length);
  $("#rail").innerHTML = `<i class="rail-fill"></i>` + L.map(([y], j) => `<button type="button" class="tick" data-j="${j}" style="left:${(L.length > 1 ? j / (L.length - 1) * 100 : 0).toFixed(3)}%"><span>${esc(y)}</span></button>`).join("");
};

// ---------- índice ----------
const index = $("#index"), peek = $(".peek"), peekImg = $("img", peek), peekVid = trimLoop($("video", peek));
const buildRows = () => {
  $("#rows").innerHTML = P.map((p, i) => `<li><button type="button" data-i="${i}"><span class="r-n">${pad(i + 1)}</span><span class="r-name">${esc(p.name)}</span>
    <span class="r-kind">${esc(tp(p, "kind") || "")}</span><span class="r-org">${esc(p.org || "")}</span></button></li>`).join("");
  $$("#rows button").forEach(b => {
    const i = +b.dataset.i;
    b.addEventListener("click", () => open(i));
    b.addEventListener("pointerenter", () => { const p = P[i]; peekImg.src = p.cover; peekVid.hidden = !p.video;
      if (p.video) { peekVid.dataset.raw = p.raw ? "1" : ""; vPlay(peekVid, p.video); } peek.classList.add("on"); S?.blip(1500, .03); });
    b.addEventListener("pointerleave", () => { peek.classList.remove("on"); vStop(peekVid); });
  });
};
$("#work-n").textContent = pad(n);
let view = "space";
const setView = v => {
  view = v; $$("[data-view]").forEach(b => b.setAttribute("aria-pressed", b.dataset.view === v));
  if (!live) return;
  if (v === "index") { index.hidden = false; lenis?.stop(); gsap.fromTo(index, { clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)", duration: .8, ease: "expo.inOut" });
    gsap.fromTo(".r-name", { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .8, stagger: .04, delay: .25, ease: "expo.out" }); S?.whoosh(true); }
  else if (!index.hidden) { gsap.to(index, { clipPath: "inset(0 0 100% 0)", duration: .7, ease: "expo.inOut", onComplete: () => { index.hidden = true; gsap.set(index, { clipPath: "none" }); if (cur < 0) lenis?.start(); } }); S?.whoosh(false); }
};
$$("[data-view]").forEach(b => b.addEventListener("click", () => setView(b.dataset.view)));

// ---------- caso (contenido) ----------
const box = $("#case"), cscroll = $("#case-scroll");
let cur = -1, lenis = null, lastFocus = null;
const fillCase = i => {
  const p = P[i], nx = P[(i + 1) % n];
  $("#case-n").textContent = `${pad(i + 1)} / ${pad(n)}`;
  $("#case-kind").textContent = [tp(p, "kind"), p.org].filter(Boolean).join(" — ");
  $("#case-name span").textContent = p.name;
  $("#case-line").textContent = tp(p, "line");
  const row = (k, v) => `<section class="cs reveal"><p class="eyebrow">${t(k)}</p><p class="cs-t${isTbd(v) ? " tbd" : ""}">${esc(isTbd(v) ? t("tbd") : v)}</p></section>`;
  const why = tp(p, "why"), stack = p.stack ? `<section class="cs reveal"><p class="eyebrow">${t("caseStack")}</p><ul class="chips">${p.stack.split(" · ").map(s => `<li>${esc(s)}</li>`).join("")}</ul></section>` : "";
  const media = [p.video && `<figure class="cs-media reveal"><video src="${p.video}" muted loop playsinline autoplay preload="metadata"></video></figure>`,
    ...(p.gallery || []).map(g => `<figure class="cs-media reveal"><img src="${g}" alt="" loading="lazy"></figure>`)].filter(Boolean);
  // un proyecto con partes (Navana): cada herramienta con su nombre, su video y su ficha corta
  const parts = (p.parts || []).map((q, k, all) => [`<section class="cs-part reveal" id="cp-${k + 1}"><p class="eyebrow">${t("casePart")} ${k + 1} ${t("of")} ${all.length}</p>
      <h3 class="giant-s">${esc(q.name)}</h3><p class="cs-part-line">${esc(tp(q, "line"))}</p></section>`,
    q.video ? `<figure class="cs-media reveal"><video src="${q.video}" muted loop playsinline autoplay preload="metadata"></video></figure>` : "",
    row("caseProblem", tp(q, "problem")), row("caseBuilt", tp(q, "built")),
    q.stack ? `<section class="cs reveal"><p class="eyebrow">${t("caseStack")}</p><ul class="chips">${q.stack.split(" · ").map(s => `<li>${esc(s)}</li>`).join("")}</ul></section>` : "",
    isTbd(tp(q, "result")) ? "" : row("caseResult", tp(q, "result"))].join("")).join("");
  // primero lo del proyecto completo, luego cada herramienta: así el stack y el rol no parecen de la última parte
  $("#case-body").innerHTML = [media[0] || "", why ? row("caseWhy", why) : row("caseProblem", tp(p, "problem")), row("caseBuilt", tp(p, "built")),
    stack, row("caseRole", tp(p, "role")), ...media.slice(1), row("caseResult", tp(p, "result")), parts].join("");
  // índice fijo arriba en proyectos con partes: dónde estás y salto a cada herramienta
  const nav = $("#case-parts"); nav.hidden = !p.parts;
  nav.innerHTML = p.parts ? [p.name, ...p.parts.map(q => q.name)].map((m, k) => `<button type="button" data-k="${k}"${k ? "" : ' aria-current="true"'}>${esc(m)}</button>`).join("") : "";
  $$("button", nav).forEach(b => b.addEventListener("click", () => { const k = +b.dataset.k, el = k && $("#cp-" + k);
    cscroll.scrollTo({ top: el ? el.offsetTop - 120 : 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }));
  const a = $(".case-link"); a.hidden = !p.url; if (p.url) a.href = p.url;
  $("#case-next-name").textContent = nx.name;
  // nunca agrandar una foto o video más allá de su tamaño real (el material de Navana es de 1280-1600 px)
  $$("#case-body img").forEach(m => { m.onload = () => { m.style.maxWidth = m.naturalWidth + "px"; }; });
  $$("#case-body video").forEach(m => { m.onloadedmetadata = () => { m.style.maxWidth = m.videoWidth + "px"; }; });
  fitAll();
  if (!live) return;
  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target);
    gsap.to(e.target, { opacity: 1, y: 0, duration: 1, ease: "expo.out" }); }), { root: cscroll, threshold: .15 });
  $$(".reveal", box).forEach(el => io.observe(el));
};
let world = null; // lo llena boot(): vuelos de cámara
let errand = null, patoReady = () => false, patoFree = () => {}; // mandado de Pato a la grabadora
cscroll.addEventListener("scroll", () => { const nav = $("#case-parts"); if (nav.hidden) return;
  let k = 0; $$(".cs-part", box).forEach((el, j) => { if (el.getBoundingClientRect().top < innerHeight * .45) k = j + 1; });
  $$("button", nav).forEach((b, j) => b.toggleAttribute("aria-current", j === k)); }, { passive: true });
const open = i => {
  if (cur === i) return;
  const first = cur < 0; if (first) lastFocus = document.activeElement;
  cur = i; hover = -1; showLabel(-1); fillCase(i);
  box.hidden = false; cscroll.scrollTop = 0; root.classList.add("in-case"); lenis?.stop(); fitAll();
  if (!index.hidden) { index.hidden = true; view = "space"; $$("[data-view]").forEach(b => b.setAttribute("aria-pressed", b.dataset.view === "space")); }
  peek.classList.remove("on");
  S?.whoosh(true);
  if (live) {
    world?.fly(i);
    const chars = $("#case-name span"); chars.innerHTML = [...chars.textContent].map(c => c === " " ? " " : `<span class="ch">${esc(c)}</span>`).join("");
    gsap.fromTo(box, { opacity: 0 }, { opacity: 1, duration: .6, delay: first ? .5 : .2 });
    gsap.fromTo("#case-name .ch", { yPercent: 110 }, { yPercent: 0, duration: 1.1, stagger: .03, delay: first ? .9 : .5, ease: "expo.out" });
    gsap.fromTo(".case-kind, .case-line", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .8, stagger: .08, delay: first ? 1.1 : .7, ease: "power3.out" });
  }
  $(".case-close").focus({ preventScroll: true });
};
const close = () => {
  if (cur < 0) return; cur = -1; S?.whoosh(false);
  const done = () => { box.hidden = true; root.classList.remove("in-case"); $("#case-body").innerHTML = ""; lenis?.start(); lastFocus?.focus?.({ preventScroll: true }); };
  if (!live) return done();
  world?.back();
  gsap.to(box, { opacity: 0, duration: .45, onComplete: done });
};
$(".case-close").addEventListener("click", close);
$("#case-next").addEventListener("click", () => open((cur + 1) % n));
box.addEventListener("keydown", e => {
  if (e.key !== "Tab") return;
  const f = $$("a:not([hidden]), button", box); const a = f[0], z = f[f.length - 1];
  if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
  else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
});

// ---------- contacto, idioma, sonido ----------
const contact = $("#contact"), contactBtn = $("#contact-btn");
const setContact = o => { contact.hidden = !o; contactBtn.setAttribute("aria-expanded", o); };
contactBtn.addEventListener("click", e => { e.stopPropagation(); setContact(contact.hidden); });
document.addEventListener("click", e => { if (!contact.hidden && !e.target.closest("#contact")) setContact(false); });
addEventListener("keydown", e => { if (e.key !== "Escape") return; if (cur >= 0) close(); else if (!index.hidden) setView("space"); else if (!contact.hidden) setContact(false); });
$(".copy").addEventListener("click", async e => {
  const btn = e.currentTarget, s = btn.querySelector(".copy-state");
  try { await navigator.clipboard.writeText(btn.dataset.copy); s.textContent = t("copied"); }
  catch { location.href = "mailto:" + btn.dataset.copy; }
  setTimeout(() => s.textContent = t("copy"), 1600);
});
$$("[data-lang]").forEach(b => b.addEventListener("click", () => {
  if (b.dataset.lang === lang) return; lang = b.dataset.lang;
  try { localStorage.setItem("lang", lang); } catch {}
  applyLang();
}));
// la grabadora: al prenderla, Pato brinca hasta ella, la presiona y arranca la música
const boom = $("#snd");
const sndSet = on => { if (!on) S?.toggle(false); S?.set(on); if (on) S?.toggle(true);
  boom.setAttribute("aria-pressed", on); boom.setAttribute("aria-label", t(on ? "soundMute" : "soundAct"));
  boom.classList.remove("press"); void boom.offsetWidth; boom.classList.add("press"); };
// mandado: Pato brinca hasta el objeto, lo presiona y entonces pasa lo que pediste (si no está a la vista, pasa directo)
const sendPato = (el, act, msg, kind) => {
  if (!patoReady()) return act();
  const end = () => { if (!errand) return; clearTimeout(errand.to); errand.off?.(); errand = null; patoFree(); };
  errand = { el, msg, at: 0, lamp: kind === "lamp" ? {} : null, chute: kind === "chute" ? {} : null, end, to: setTimeout(() => { if (!errand.at) act(); end(); }, kind ? 9000 : 3500), // por si no llega
    hit: () => { if (errand.at) return; errand.at = 1; act(); errand.say(); },
    arrive: () => { if (errand.at) return; clearTimeout(errand.to); errand.hit(); setTimeout(end, 1300); } };
};
boom.addEventListener("click", () => {
  if (errand) return;
  const on = !S?.on; if (on) S?.prime();
  sendPato(boom, () => sndSet(on), t(on ? "soundHi" : "soundBye"), "chute");
});
// el foco: Pato jala el cordón y se apaga o prende la luz
const lamp = $("#lamp"), theme = { v: root.dataset.theme === "dark" ? 1 : 0 };
const themeSet = dark => {
  root.dataset.theme = dark ? "dark" : ""; if (!dark) delete root.dataset.theme;
  try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch {}
  $('meta[name="theme-color"]').content = dark ? "#121211" : "#e7e6e2";
  gsap.to(theme, { v: dark ? 1 : 0, duration: .7, ease: "power2.inOut" });
  lamp.setAttribute("aria-pressed", dark); lamp.setAttribute("aria-label", t(dark ? "lightOn" : "lightOff"));
  lamp.classList.remove("pull"); void lamp.offsetWidth; lamp.classList.add("pull"); S?.blip(dark ? 520 : 780, .05, .12); };
if (theme.v) { lamp.setAttribute("aria-pressed", true); lamp.setAttribute("aria-label", t("lightOn")); }
lamp.addEventListener("click", () => {
  if (errand) return;
  const dark = root.dataset.theme !== "dark";
  sendPato(lamp, () => themeSet(dark), t(dark ? "darkHi" : "lightHi"), "lamp");
});
$$("a, button").forEach(el => el.addEventListener("pointerenter", () => S?.blip(2200, .012, .05)));

// ---------- cursor y etiqueta ----------
const cursor = $(".cursor"), label = $(".label");
let hover = -1, mx = innerWidth / 2, my = innerHeight / 2;
if (fine) {
  let cx = mx, cy = my, lx = mx, ly = my;
  addEventListener("pointermove", e => { mx = e.clientX; my = e.clientY; cursor.classList.add("on"); });
  document.addEventListener("pointerleave", () => cursor.classList.remove("on"));
  const follow = () => {
    cx += (mx - cx) * .22; cy += (my - cy) * .22; lx += (mx - lx) * .12; ly += (my - ly) * .12;
    cursor.classList.toggle("big", hover >= 0 && cur < 0);
    cursor.style.transform = `translate3d(${cx}px,${cy}px,0)`;
    label.style.transform = `translate3d(${lx + 46}px,${ly - 20}px,0)`;
    if (!index.hidden) peek.style.transform = `translate3d(${Math.min(mx + 30, innerWidth - peek.offsetWidth - 16)}px,${clamp(my - peek.offsetHeight / 2, 16, innerHeight - peek.offsetHeight - 16)}px,0)`;
    requestAnimationFrame(follow);
  };
  follow();
}
const showLabel = i => {
  label.classList.toggle("on", i >= 0 && cur < 0); if (i < 0) return;
  const p = P[i]; $(".l-n").textContent = `${pad(i + 1)} / ${pad(n)}`; $(".l-name").textContent = p.name; $(".l-kind").textContent = [tp(p, "kind"), p.org].filter(Boolean).join(" — ");
};

if (!live) { applyLang(); } else { document.fonts.ready.then(boot); }

// =====================================================================
function boot() {
  applyLang();
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  scrollTo(0, 0);
  const mobile = () => innerWidth < 760;

  // ---------- capítulos ----------
  const nSteps = (t("path") || []).length;
  const W = [1, 1 + n * .5, nSteps * .55, 1.1], sumW = W.reduce((a, b) => a + b, 0);
  const CH = { hero: 0, work: 1, path: 2, contact: 3 };
  // camino: una parada por año entre PA y PB (antes entra el título, después sale hacia Platiquemos)
  const PA = CH.path + .3, PB = CH.path + .86, pathP = j => PA + (nSteps > 1 ? j / (nSteps - 1) : 0) * (PB - PA);
  const pathG = p => clamp((p - PA) / ((PB - PA) / Math.max(1, nSteps - 1)), 0, nSteps - 1);
  const cum = W.reduce((a, w, i) => (a.push(a[i] + w / sumW), a), [0]);
  const track = $(".track"); const size = () => { track.style.height = sumW * innerHeight + "px"; }; size();
  lenis = window.Lenis ? new Lenis({ lerp: .08, wheelMultiplier: .9, syncTouch: true, syncTouchLerp: .12, touchInertiaExponent: 1.5 }) /* en el cel el dedo también va suavizado: antes el scroll nativo y el imán de las tarjetas se peleaban */ : null;
  if (lenis) { lenis.stop(); gsap.ticker.add(time => lenis.raf(time * 1000)); gsap.ticker.lagSmoothing(0); }
  const maxY = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const pAt = y => { const u = clamp(y / maxY()); for (let i = 0; i < W.length; i++) if (u <= cum[i + 1] || i === W.length - 1) return i + clamp((u - cum[i]) / (W[i] / sumW)); return W.length; };
  const yAt = p => { const i = clamp(Math.floor(p), 0, W.length - 1); return (cum[i] + (p - i) * W[i] / sumW) * maxY(); };
  let snapT = 0, touchNav = false;
  addEventListener("touchstart", () => { touchNav = true; }, { passive: true }); addEventListener("wheel", () => { touchNav = false; }, { passive: true });
  lenis?.on("scroll", () => { clearTimeout(snapT); snapT = setTimeout(() => {
    if (cur >= 0 || !index.hidden) return; const p = pAt(lenis.animatedScroll);
    // con el dedo, el imán va a la siguiente tarjeta (o año) en la dirección del gesto; antes un deslizón corto regresaba a la misma
    let tgt; const dir = lenis.direction || 0, pick = v => touchNav && dir ? (dir > 0 ? Math.ceil(v - .06) : Math.floor(v + .06)) : Math.round(v);
    if (p >= CH.work - .3 && p <= CH.work + .99) tgt = stopP(clamp(pick((p - CH.work) * n - .5), 0, n - 1));
    else if (p >= PA - .12 && p <= PB + .06) tgt = pathP(clamp(pick(pathG(p)), 0, nSteps - 1));
    else return;
    if (Math.abs(yAt(tgt) - lenis.animatedScroll) > 4) lenis.scrollTo(yAt(tgt), { duration: .9, easing: s => 1 - Math.pow(1 - s, 3) });
  }, 160); });
  const goTo = p => { if (cur >= 0) close(); if (!index.hidden) setView("space"); lenis ? lenis.scrollTo(yAt(p), { duration: 2.2, easing: s => 1 - Math.pow(1 - s, 4) }) : scrollTo(0, yAt(p)); };
  const NAV = { "#top": 0, "#work": CH.work + .5 / n, "#path": PA };
  $$('.nav a[href^="#"], .name, .skip').forEach(a => a.addEventListener("click", e => {
    const p = NAV[a.getAttribute("href")]; if (p == null) return; e.preventDefault(); goTo(p); }));

  // ---------- escena ----------
  const PAPER = new THREE.Color(0xe7e6e2), DARKP = new THREE.Color(0x121211), NIGHT = new THREE.Color(0x070707), bg = new THREE.Color();
  const canvas = $("#world");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile() ? 1.5 : 2));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(); scene.background = bg.copy(PAPER);
  scene.fog = new THREE.Fog(PAPER, 18, 60);
  const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, .05, 400);

  // pantallas con shader: esquinas redondeadas, curva y separación de color con la velocidad, gris al no estar enfocadas, oscurecer en el caso
  const SW = mobile() ? 3.4 : 4.2, SH = SW * 9 / 16, GAP = mobile() ? 8 : 7, Z0 = -14;
  const VERT = `uniform float uBend; varying vec2 vUv;
    void main(){ vUv = uv; vec3 p = position; p.z -= sin(uv.x * 3.14159) * uBend; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
  const FRAG = `uniform sampler2D map; uniform float uO, uShift, uR, uGray, uDim; varying vec2 vUv;
    float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
    void main(){
      vec2 p = (vUv - .5) * vec2(uR, 1.); float a = 1. - smoothstep(-.0015, .0015, box(p, vec2(uR * .5, .5), .02));
      vec2 s = vec2(uShift, 0.);
      vec3 c = vec3(texture2D(map, vUv + s).r, texture2D(map, vUv).g, texture2D(map, vUv - s).b);
      c = mix(c, vec3(dot(c, vec3(.299, .587, .114))), uGray) * (1. - uDim);
      gl_FragColor = vec4(c, a * uO);
      #include <colorspace_fragment>
    }`;
  const manager = new THREE.LoadingManager(), loader = new THREE.TextureLoader(manager);
  const lay = i => { // un anillo flojo alrededor del camino de la cámara
    const a = i * 2.39996 + .6, r = (mobile() ? 1.7 : 3.1) + (i % 3) * (mobile() ? .25 : .55);
    return new THREE.Vector3(Math.cos(a) * r * (mobile() ? .7 : 1.45), Math.sin(a) * r * .62 + .2, Z0 - i * GAP);
  };
  // todas las pantallas empiezan iguales: tarjeta negra con número, nombre y tipo; el color llega con el video al enfocar
  const cardTex = (p, i) => { const c = document.createElement("canvas"), w = c.width = 1280, h = c.height = 720, x = c.getContext("2d"), m = 64;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const draw = () => { x.fillStyle = "#0c0c0c"; x.fillRect(0, 0, w, h); x.fillStyle = "#84827d"; x.font = "500 26px Archivo"; x.textBaseline = "alphabetic";
      x.fillText(`${pad(i + 1)} / ${pad(n)}`, m, m + 26);
      const kind = [tp(p, "kind"), p.org].filter(Boolean).join(" — "); x.textAlign = "right"; x.fillText(kind, w - m, m + 26); x.textAlign = "left";
      x.fillStyle = "#ff4a1c"; x.beginPath(); x.arc(w - m - x.measureText(kind).width - 18, m + 17, 5, 0, 7); x.fill();
      // nombre grande abajo a la izquierda, en una o dos líneas, condensado como los títulos del sitio
      x.fillStyle = "#e7e6e2"; x.fontStretch = "extra-condensed"; let fs = 150, lines;
      const fit = () => { x.font = `800 ${fs}px Archivo`; const words = p.name.toUpperCase().split(" "); lines = [""];
        words.forEach(wd => { const t = lines.at(-1) ? lines.at(-1) + " " + wd : wd; if (x.measureText(t).width > w - 2 * m && lines.at(-1)) lines.push(wd); else lines[lines.length - 1] = t; }); };
      for (fit(); (lines.length > 2 || lines.some(l => x.measureText(l).width > w - 2 * m)) && fs > 60; fs -= 6) fit();
      lines.forEach((l, k) => x.fillText(l, m - fs * .03, h - m - (lines.length - 1 - k) * fs * .88));
      x.fontStretch = "normal"; tex.needsUpdate = true; };
    draw(); document.fonts.load("800 150px Archivo").then(draw); document.fonts.ready.then(draw); return tex; };
  const screens = P.map((p, i) => {
    const map = cardTex(p, i);
    const u = { map: { value: map }, uO: { value: 0 }, uShift: { value: 0 }, uR: { value: SW / SH }, uBend: { value: 0 }, uGray: { value: 0 }, uDim: { value: 0 } };
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH, 24, 1), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, transparent: true, depthWrite: false }));
    const home = lay(i); mesh.position.copy(home); mesh.userData.i = i; scene.add(mesh);
    let video = null, vtex = null;
    if (p.video) { video = trimLoop(Object.assign(document.createElement("video"), { muted: true, playsInline: true, preload: "none" }));
      if (p.raw) video.dataset.raw = "1";
      vtex = new THREE.VideoTexture(video); vtex.colorSpace = THREE.SRGBColorSpace; }
    return { mesh, u, map, home, video, vtex, src: p.video, playing: false, h: 0, q: new THREE.Quaternion() };
  });
  const ZEND = Z0 - (n - 1) * GAP;
  let seed = 11; const rnd = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
  const dust = [];
  for (let i = 0; i < 700; i++) { const a = rnd() * Math.PI * 2, r = 1.5 + Math.pow(rnd(), .6) * 16; dust.push(Math.cos(a) * r, Math.sin(a) * r * .7, 30 - rnd() * (n * GAP + 140)); }
  const dustMat = new THREE.PointsMaterial({ color: 0x8a8984, size: 1.4, sizeAttenuation: false, fog: true, transparent: true, opacity: .85 });
  scene.add(new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(dust, 3)), dustMat));

  // ---------- cámara con paradas: hero → una parada por proyecto → camino hacia el fondo ----------
  // la cámara se detiene frente a cada pantalla (centrada, grande); entre paradas viaja a la siguiente
  const th = () => Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const stopD = () => mobile() ? Math.max(SW / (2 * th() * camera.aspect * .88), SH / (2 * th() * .4))
                               : Math.max(SW / (2 * th() * camera.aspect * .58), SH / (2 * th() * .52));
  const stopPose = i => { const h = screens[i].home; return { pos: [h.x, h.y, h.z + stopD()], at: [h.x, h.y, h.z] }; };
  const HERO = { pos: [0, .2, Z0 + 18], at: [0, .2, Z0 - 2] };
  const mix = (a, b, k) => ({ pos: a.pos.map((v, j) => lerp(v, b.pos[j], k)), at: a.at.map((v, j) => lerp(v, b.at[j], k)) });
  // g: en qué proyecto va la cámara (entero = detenida en él); se queda quieta la mitad del tramo de cada uno
  const gAt = p => { const u = clamp((p - CH.work) * n - .5, 0, n - 1), f = Math.floor(u); return mobile() ? u : f >= n - 1 ? n - 1 : f + sstep(.3, .7, u - f); };
  // en el cel los proyectos van en una rueda 3D (tipo rolodex) que gira con el pulgar; la cámara se queda fija frente a ella
  const WR = 2.6, WSTEP = (SH + .3) / WR, WY = .2, XA = new THREE.Vector3(1, 0, 0), wv = new THREE.Vector3(), wq = new THREE.Quaternion();
  const wheelPose = () => ({ pos: [0, WY, Z0 + stopD()], at: [0, WY, Z0] });
  const stopP = i => CH.work + (i + .5) / n;
  const home = p => {
    const M = mobile();
    if (p < CH.work) return mix(HERO, M ? wheelPose() : stopPose(0), sstep(CH.work - .75, CH.work, p));
    if (p < CH.work + 1) { if (M) return wheelPose(); const g = gAt(p), i = Math.floor(g); return i >= n - 1 ? stopPose(n - 1) : mix(stopPose(i), stopPose(i + 1), g - i); }
    const a = M ? wheelPose() : stopPose(n - 1), q = p - CH.work - 1, k = sstep(0, .5, q), z = a.pos[2] - q * 14;
    return { pos: [lerp(a.pos[0], 0, k), lerp(a.pos[1], .2, k), z], at: [lerp(a.at[0], 0, k), lerp(a.at[1], .2, k), z - 20] };
  };
  // pose dentro del caso: la pantalla llena la vista; al bajar por la historia se aleja y sube
  const caseD = () => { const th = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); return Math.min(SW / (2 * th * camera.aspect), SH / (2 * th)) * .96; };
  let cs = 0; // avance del scroll del caso en la primera pantalla
  const caseAt = i => { const m = screens[i].mesh.position, D = caseD() * (1 + cs * 1.6);
    return { pos: [m.x, m.y - cs * SH * .5, m.z + D], at: [m.x, m.y - cs * SH * .5, m.z] }; };
  // vuelo: interpola de una foto fija de la cámara a una pose viva
  const fly = { k: 1, from: null, to: null };
  const snap = () => ({ pos: camera.position.toArray(), at: look.toArray() });
  const look = new THREE.Vector3(0, 0, -20);
  let dark = { v: 0 };
  world = {
    fly: i => { fly.from = snap(); fly.to = () => caseAt(i); fly.k = 0; gsap.killTweensOf(fly); gsap.to(fly, { k: 1, duration: 1.5, ease: "expo.inOut" });
      gsap.to(dark, { v: 1, duration: 1.1, ease: "power2.inOut" }); },
    back: () => { fly.from = snap(); fly.to = () => home(sm); fly.k = 0; gsap.killTweensOf(fly); gsap.to(fly, { k: 1, duration: 1.3, ease: "expo.inOut" });
      gsap.to(dark, { v: 0, duration: 1, ease: "power2.inOut" }); }
  };
  cscroll.addEventListener("scroll", () => { cs = clamp(cscroll.scrollTop / innerHeight); }, { passive: true });

  // ---------- capas de texto ----------
  const B = { hero: $(".hero"), work: $(".work"), path: $(".path"), contact: $(".contact-beat") };
  const setBeat = (el, o, sc) => { el.style.opacity = o.toFixed(3); el.style.visibility = o > .01 ? "visible" : "hidden";
    el.classList.toggle("on", o > .5); if (sc != null) el.style.transform = `scale(${sc.toFixed(4)})`; };
  const depth = (k, a, b, p, last) => { const inn = a === 0 ? 1 : sstep(a - .3, a + .15, p), out = last ? 0 : sstep(b - .35, b - .02, p);
    setBeat(B[k], inn * (1 - out), .88 + .12 * inn + .7 * out * out); };
  const views = $(".views");

  // ---------- puntero ----------
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const pick = (x, y) => { ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    const h = ray.intersectObjects(screens.map(s => s.mesh), false).find(h => h.object.material.uniforms.uO.value > .4); return h ? h.object.userData.i : -1; };
  addEventListener("pointermove", e => { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = e.clientY / innerHeight * 2 - 1;
    const inWork = sm < CH.work + .99;
    const h = inWork && cur < 0 && index.hidden && (e.target === canvas || e.target.closest?.(".beats")) ? pick(e.clientX, e.clientY) : -1;
    if (h !== hover) { hover = h; showLabel(sm >= CH.work - .3 && h === Math.round(gAt(sm)) ? -1 : h); if (h >= 0) S?.blip(1300, .03); }
    canvas.style.cursor = hover >= 0 ? "pointer" : ""; });
  addEventListener("click", e => { if (cur >= 0 || !index.hidden || e.target.closest("a, button, .case, .index, .contact")) return;
    if (!(sm < CH.work + .99)) return; const i = pick(e.clientX, e.clientY); if (i < 0) return;
    if (sm >= CH.work - .3 && i !== Math.round(gAt(sm))) lenis ? lenis.scrollTo(yAt(stopP(i)), { duration: 1.4, easing: s => 1 - Math.pow(1 - s, 4) }) : open(i); else open(i); });

  // ---------- cuadro a cuadro ----------
  let sm = 0, prev = 0, vel = 0, stopShown = -1, patoTick = null; const intro = { k: 0 };
  // al cambiar de idioma la línea se reconstruye (buildSteps): se leen los nodos en vivo, si no se congela con los viejos
  const railEl = $("#rail"), ticks = railEl.getElementsByClassName("tick"), stepEls = $("#steps").children;
  railEl.addEventListener("click", e => { const b = e.target.closest(".tick"); if (b) goTo(pathP(+b.dataset.j)); });
  const stop = $(".stop"), stN = $(".st-n"), stName = $(".st-name"), stKind = $(".st-kind");
  const tq = new THREE.Quaternion(), m4 = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
  window.__world = { screens, pAt, yAt, goTo, open, close, jump: p => lenis ? lenis.scrollTo(yAt(p), { immediate: true, force: true }) : scrollTo(0, yAt(p)), get p() { return sm; } };
  const frame = (time, dtMs) => {
    const dt = Math.min(dtMs / 1000, 1 / 30) || 1 / 60;
    if (cur < 0) sm += (pAt(lenis ? lenis.animatedScroll : scrollY) - sm) * (1 - Math.exp(-6 * dt));
    const p = sm;
    vel += ((p - prev) / dt - vel) * (1 - Math.exp(-10 * dt)); prev = p;
    ptr.sx += (ptr.x - ptr.sx) * (1 - Math.exp(-4 * dt)); ptr.sy += (ptr.y - ptr.sy) * (1 - Math.exp(-4 * dt));

    // fondo: papel en casa, noche en el caso
    bg.copy(PAPER).lerp(DARKP, theme.v).lerp(NIGHT, dark.v); scene.fog.color.copy(bg);
    scene.fog.near = lerp(18, 30, dark.v); scene.fog.far = lerp(60, 120, dark.v);
    dustMat.opacity = .85 * (1 - dark.v); // dentro de un caso el polvo ensucia el video

    // cámara
    const inCase = cur >= 0, ik = 1 - intro.k;
    let c = inCase ? caseAt(cur) : home(p);
    if (fly.k < 1 && fly.to) { const g = fly.to(), e = fly.k; c = { pos: fly.from.pos.map((v, k) => lerp(v, g.pos[k], e)), at: fly.from.at.map((v, k) => lerp(v, g.at[k], e)) }; }
    const par = inCase ? .08 : 1;
    camera.position.set(c.pos[0] + ptr.sx * .7 * par + ik * 4, c.pos[1] - ptr.sy * .4 * par + Math.sin(time * .6) * .03, c.pos[2] + ik * 16);
    look.set(c.at[0] + ptr.sx * .3 * par, c.at[1] - ptr.sy * .15 * par, c.at[2]);
    camera.lookAt(look);
    S?.feel(clamp(p / 4), vel); S?.section(Math.min(3, Math.round(p)));

    // pantallas: miran a la cámara, se agrandan al pasar el cursor, se van al cruzarlas
    const inWork = !inCase && p > CH.work - .3 && p < CH.work + 1, g = gAt(p), wk = sstep(CH.work - .6, CH.work - .1, p) * (1 - sstep(CH.work + 1, CH.work + 1.2, p));
    screens.forEach((s, i) => {
      const m = s.mesh, focus = inCase && i === cur, fw = inCase ? 0 : (1 - clamp(Math.abs(g - i))) * wk;
      s.h += ((i === hover ? 1 : 0) - s.h) * (1 - Math.exp(-8 * dt));
      const d = camera.position.z - m.position.z;
      let o = sstep(-.5, 3, d) * (1 - sstep(48, 60, d)) * intro.k * (1 - sstep(CH.path, CH.path + .25, p)) * lerp(1, lerp(.5, 1, fw), wk);
      const kW = mobile() ? sstep(CH.work - .6, CH.work - .1, p) : 0, wt = (i - g) * WSTEP;
      if (kW) o *= 1 - sstep(1.2, 1.7, Math.abs(wt)) * kW;
      if (inCase || fly.k < 1 && dark.v > .01) o *= focus ? 1 : 1 - dark.v;
      s.u.uO.value = o; m.visible = o > .002;
      // flotar suave en casa; quieta y de frente en el caso
      const fl = focus ? 0 : 1 - fw;
      m.position.set(s.home.x, s.home.y + Math.sin(time * .7 + i * 1.7) * .08 * fl, s.home.z);
      if (focus) tq.identity(); else { m4.lookAt(camera.position, m.position, up); tq.setFromRotationMatrix(m4); tq.slerp(new THREE.Quaternion(), .55 + .45 * fw); }
      m.quaternion.slerp(tq, 1 - Math.exp(-5 * dt));
      if (kW) { wv.set(0, WY - Math.sin(wt) * WR, Z0 - WR + Math.cos(wt) * WR); m.position.lerp(wv, kW); wq.setFromAxisAngle(XA, wt); m.quaternion.slerp(wq, kW); }
      m.scale.setScalar(1 + s.h * .07 * (1 - fw));
      s.u.uBend.value = focus ? 0 : clamp(vel * .5, -.6, .6);
      s.u.uShift.value = focus ? 0 : clamp(vel * .004, -.01, .01);
      s.u.uGray.value = focus ? 0 : Math.max(hover >= 0 && i !== hover ? .7 : 0, .8 * wk * (1 - fw) * (i === hover ? 0 : 1)) * (1 - dark.v);
      s.u.uDim.value = focus ? cs * .65 : 0;
      const lowres = s.video && s.video.videoWidth > 0 && s.video.videoWidth < 1600; // a pantalla completa se ve mejor la foto
      const near = !!s.video && (focus ? !lowres : (!inCase && (i === hover || fw > .5)));
      if (near && !s.playing) { s.playing = true; s.u.map.value = s.vtex; vPlay(s.video, s.src); }
      else if (!near && s.playing) { s.playing = false; vStop(s.video); s.u.map.value = s.map; }
      // Chrome no avisa cuadros nuevos (requestVideoFrameCallback) de un video fuera de la página: se sube a mano
      if (s.playing && s.video.readyState >= 2) s.vtex.needsUpdate = true;
      else if (s.playing) s.u.map.value = s.map; // mientras carga, la portada en vez de un cuadro vacío
      if (s.playing && s.video.readyState >= 2 && s.u.map.value !== s.vtex) s.u.map.value = s.vtex;
    });

    // texto
    depth("hero", 0, 1, p); depth("contact", CH.contact + .25, 9, p, true);
    setBeat(B.path, sstep(CH.path + .14, CH.path + .3, p) * (1 - sstep(PB + .05, PB + .14, p)), 1);
    setBeat(B.work, sstep(CH.work - .5, CH.work - .1, p) * (1 - sstep(CH.work + .99, CH.work + 1.12, p)), 1);
    // la parada: número, nombre y tipo del proyecto al frente; se desvanece mientras la cámara viaja
    const si = Math.round(g);
    if (si !== stopShown) { if (mobile() && stopShown >= 0 && cur < 0 && p > CH.work - .1 && p < CH.work + 1) { S?.blip(1900, .025, .03); navigator.vibrate?.(4); }
      stopShown = si; const q = P[si];
      stN.textContent = `${pad(si + 1)} / ${pad(n)}`; stName.textContent = q.name; stKind.textContent = [tp(q, "kind"), q.org].filter(Boolean).join(" — ");
      gsap.fromTo([stName, stKind, stN], { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .7, stagger: .05, ease: "expo.out", overwrite: true }); }
    stop.style.opacity = (1 - sstep(.08, .32, Math.abs(g - si))).toFixed(3);
    if (inCase) Object.values(B).forEach(el => { el.style.visibility = "hidden"; });
    views.classList.toggle("show", !inCase && p > CH.work - .15 && p < CH.work + .99);
    if (hover >= 0 && !(p < CH.work + .99)) { hover = -1; showLabel(-1); }
    // camino: la línea se llena hasta el año en curso; el año sube mientras el siguiente entra por abajo
    const pg = pathG(p);
    railEl.firstElementChild.style.transform = `scaleX(${(nSteps > 1 ? pg / (nSteps - 1) : 1).toFixed(4)})`;
    [...ticks].forEach((b, j) => { b.classList.toggle("on", j <= pg + .5); b.classList.toggle("cur", Math.round(pg) === j); });
    [...stepEls].forEach((li, j) => { const d = pg - j;
      li.style.opacity = (1 - sstep(.12, .4, Math.abs(d))).toFixed(3); li.style.transform = `translateY(${(-d * 48).toFixed(1)}px)`; });

    patoTick?.(dt, p);
    renderer.render(scene, camera);
  };
  gsap.ticker.add((time, dtMs) => frame(time, dtMs));
  addEventListener("resize", () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); size(); fitAll(); });

  // ---------- entrada ----------
  // ---------- Pato: camina sobre la línea de carga, saluda, brinca a tu nombre; reaparece en Platiquemos ----------
  let pato = null, stage = "load";
  const lineY = () => innerHeight * .64, cnt = { v: 0 }; let ldV = 0, ldS = 0, ldD = 0; const DROP = 1.1; // ldD: bajada por la resbaladilla (0..1), por tiempo, ya no atada al % // ldS: avance suavizado que sigue Pato (el % real avanza a tirones)
  // resbaladilla de carga: 0-30% se dibuja la escalera y Pato sube; 30-100% se dibuja el tobogán y Pato baja deslizándose
  const slide = (() => {
    const svg = $(".ld-slide"), lad = svg.querySelector(".ld-ladder"), ch = svg.querySelector(".ld-chute"), clip = svg.querySelector("rect");
    let G = null;
    const build = () => {
      const e = parseFloat(getComputedStyle(root).getPropertyValue("--edge")) || 24, W = innerWidth, y0 = lineY();
      const H = clamp(innerHeight * .24, 110, 230), gap = 18, lx = e + 10, top = y0 - H, x0 = lx + gap + 30;
      const x1 = Math.min(W - e - 40, x0 + Math.max(H * 1.8, (W - e - x0) * .45));
      let d = `M${lx} ${y0}V${top - 18}M${lx + gap} ${y0}V${top - 18}`;
      for (let y = y0 - 22; y > top + 4; y -= 24) d += `M${lx} ${y}H${lx + gap}`;
      lad.setAttribute("d", d);
      ch.setAttribute("d", `M${lx + gap} ${top}H${x0}C${x0 + (x1 - x0) * .5} ${top} ${x0 + (x1 - x0) * .35} ${y0} ${x1} ${y0}H${W - e}`);
      const Lc = ch.getTotalLength();
      ch.style.strokeDasharray = Lc;
      G = { lx, gap, top, y0, Lc, plat: x0 - lx - gap, run: W - e - x1 };
    };
    // v en 0..1: dibuja hasta v y devuelve dónde va Pato (pies), su pose y su inclinación
    const set = (v, d = 0) => {
      if (!G) build();
      const u = clamp(v / .3, 0, 1), q = clamp((v - .3) / .7, 0, 1);
      clip.setAttribute("x", G.lx - 6); clip.setAttribute("width", G.gap + 12);
      clip.setAttribute("y", G.y0 - (G.y0 - G.top + 20) * u); clip.setAttribute("height", (G.y0 - G.top + 20) * u + 2);
      ch.style.strokeDashoffset = G.Lc * (1 - q);
      if (v < .3) return { tg: { x: G.lx + G.gap / 2, y: G.y0 - (G.y0 - G.top) * u, phase: u * 18 }, mode: "climb" };
      // camina hasta la orilla y espera sentado a que cargue; al 100% se avienta: acelera como con gravedad y frena abajo
      const end = G.Lc - G.run + 90, g = d < .72 ? (d / .72) ** 2 * .85 : .85 + .15 * (1 - (1 - (d - .72) / .28) ** 2);
      const sl = d > 0 ? G.plat + (end - G.plat) * g : Math.min(G.Lc * q, G.plat), a = ch.getPointAtLength(Math.max(0, sl - 2)), b = ch.getPointAtLength(Math.min(G.Lc, sl + 2));
      const tip = ch.getPointAtLength(sl), ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
      if (sl < G.plat - 4) return { tg: { x: tip.x, y: tip.y }, face: 1, mode: "stand", walk: 1 };
      return { tg: { x: tip.x, y: tip.y, roll: d > 0 ? ang : 0 }, face: 1, mode: d < 1 ? "slide" : "stand" };
    };
    addEventListener("resize", () => { G = null; });
    if (location.search.includes("debug")) window.__ld = v => { ldV = v; if (pato) { pato.drawn = 1; window.__pato = pato; } return set(v); }; // para revisar poses a mano
    return { set };
  })();
  if (window.Pato) {
    const layer = document.createElement("div"); layer.className = "pato-layer"; document.body.append(layer);
    // el apagador: Pato pone una escalera, sube, lo mueve y baja por una cuerda
    const rig = layer.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "svg")); rig.setAttribute("class", "pato-rig"); rig.setAttribute("aria-hidden", "true");
    rig.innerHTML = '<path class="rig-lad"/><path class="rig-rope"/><path class="rig-chute"/>'; const [rLad, rRope, rChute] = rig.children;
    // la grabadora: Pato brinca y se cuelga de ella, la prende y baja en paracaídas hasta donde le toca estar
    const chuteD = (x, y, o, sw) => { const k = pato.k, w = 40 * k * o, cx = x + sw, cy = y - 34 * k - 40 * k * o;
      return `M${cx - w} ${cy}Q${cx} ${cy - 46 * k * o} ${cx + w} ${cy}Q${cx + w * .5} ${cy - 7 * k} ${cx} ${cy}Q${cx - w * .5} ${cy - 7 * k} ${cx - w} ${cy}`
        + `M${cx - w} ${cy}L${x} ${y}M${cx + w} ${cy}L${x} ${y}M${cx} ${cy}L${x} ${y}`; };
    const chuteRun = (dt, C, home) => {
      const r = errand.el.getBoundingClientRect(), k = pato.k; C.t = (C.t || 0) + dt;
      if (!C.ph) { C.ph = "go"; C.t = 0; errand.say = () => pato.say(errand.msg, 1.2); errand.off = () => rChute.setAttribute("d", ""); }
      const hx = r.left + r.width / 2, hy = r.bottom + 78 * k, to = ph => { C.ph = ph; C.t = 0; };
      if (C.ph === "go") { if (!pato.hop && !pato.windup && Math.hypot(hx - pato.pos.x, hy - pato.pos.y) < 6) { errand.hit(); to("hold"); }
        return { tg: { x: hx, y: hy } }; }
      if (C.ph === "hold") { if (C.t > .55) { C.from = { ...pato.pos }; S?.whoosh(false); to("fall"); } return { tg: { x: hx, y: hy }, mode: "hang", rail: 1 }; }
      if (C.ph === "fall") { const D = clamp(Math.hypot(home.x - C.from.x, home.y - C.from.y) / 240, 1.6, 2.8), u = Math.min(1, C.t / D);
        const ey = 1 - (1 - u) ** 1.6, ex = u * u * (3 - 2 * u), sw = Math.sin(C.t * 3.2) * 18 * k * (1 - u * u), o = Math.min(1, C.t / .35);
        const x = C.from.x + (home.x - C.from.x) * ex + sw, y = C.from.y + (home.y - C.from.y) * ey;
        rChute.setAttribute("d", chuteD(x, y - 80 * k, o, -sw * .6)); pato.pos.x = x; pato.pos.y = y;
        if (u >= 1) { S?.land(); pato.sqv += .3; to("pack"); }
        return { tg: { x, y }, mode: "hang", rail: 1 }; }
      const u = Math.min(1, C.t / .35); rChute.setAttribute("d", chuteD(home.x - 10 * k * u, home.y - 80 * k + 60 * k * u, 1 - u, 0)); if (u >= 1) errand.end();
      return { tg: home, rail: 1 }; };
    const ladD = (x, y0, y1, w) => { let d = `M${x - w} ${y0}V${y1}M${x + w} ${y0}V${y1}`; for (let y = y0 - 16; y > y1 + 6; y -= 18) d += `M${x - w} ${y}H${x + w}`; return d; };
    const lampRun = (dt, L) => {
      const r = errand.el.getBoundingClientRect(), k = pato.k; L.t = (L.t || 0) + dt;
      if (!L.g) { const y0 = Math.min(Math.max(pato.pos.y, r.bottom + 160 * k), innerHeight - 20);
        L.g = { x: r.left + r.width / 2 - 18 * k, y0, top: r.top + r.height / 2 + 52 * k, ph: "go" }; L.t = 0;
        errand.say = () => pato.say(errand.msg, 1.2);
        errand.off = () => { rLad.setAttribute("d", ""); rRope.setAttribute("d", ""); rLad.style.opacity = ""; }; }
      const g = L.g, H = g.y0 - g.top, to = ph => { g.ph = ph; L.t = 0; }, hook = r.bottom + 3;
      const rope = (y, sw = 0) => rRope.setAttribute("d", `M${g.x} ${hook}Q${g.x + sw} ${(hook + y) / 2} ${g.x} ${y}`);
      if (g.ph === "go") { if (!pato.hop && !pato.windup && Math.hypot(g.x - pato.pos.x, g.y0 - pato.pos.y) < 6) to("lad");
        return { tg: { x: g.x, y: g.y0 } }; }
      if (g.ph === "lad") { const u = Math.min(1, L.t / .4); rLad.setAttribute("d", ladD(g.x, g.y0, g.y0 - (H + 30 * k) * (1 - (1 - u) ** 3), 8 * k)); if (u >= 1) to("up");
        return { tg: { x: g.x, y: g.y0 } }; }
      if (g.ph === "up") { const u = Math.min(1, L.t / clamp(H / 340, .6, 2)), ph = H * u / 9, st = Math.floor(ph / Math.PI);
        if (st !== g.st) { g.st = st; S?.step(); } if (u >= 1) { pato.facing = 1; errand.hit(); to("flip"); }
        return { tg: { x: g.x, y: g.y0 - H * u, phase: ph }, mode: "climb", rail: 1 }; }
      if (g.ph === "flip") { if (L.t > .45) { rLad.style.opacity = 0; g.hy = hook + 78 * k; to("wait"); }
        return { tg: { x: g.x, y: g.top, phase: H / 9 }, mode: "climb", rail: 1 }; }
      if (g.ph === "wait") { const u = clamp((L.t - .5) / .3, 0, 1); if (u > 0) rope(hook + (g.y0 - hook) * (1 - (1 - u) ** 2));
        if (L.t > .95) { S?.whoosh(false); to("down"); }
        return { tg: { x: g.x, y: g.hy }, mode: "hang", rail: 1 }; }
      if (g.ph === "down") { const D = g.y0 - g.hy, u = Math.min(1, L.t / clamp(Math.sqrt(D) / 24, .45, 1)); rope(g.y0, Math.sin(L.t * 14) * 4 * (1 - u));
        if (u >= 1) { S?.land(); to("off"); }
        return { tg: { x: g.x, y: g.hy + D * u * u }, mode: "hang", rail: 1 }; }
      const u = Math.min(1, L.t / .35); rope(g.y0 - (g.y0 - hook) * u * u); if (u >= 1) errand.end();
      return { tg: { x: g.x, y: g.y0 } };
    };
    pato = new Pato(layer, { size: mobile() ? 64 : 84 }); pato.blinker();
    pato.idleWait = 1e9; // sin gestos de aburrimiento: solo actúa cuando hay razón
    pato.pos = { x: parseFloat(getComputedStyle(root).getPropertyValue("--edge")) || 24, y: lineY() };
    let li = 0;
    // un pique: cosquillas y risa; muchos seguidos (5 en 2.5 s): se enoja y tira golpes hacia la pantalla
    let picks = [];
    pato.hit.addEventListener("click", () => { if (pato.angry) return; const now = performance.now(); picks = picks.filter(q => now - q < 2500); picks.push(now);
      if (picks.length >= 5) { picks = []; pato.box(() => S?.land()); pato.say(t("mad"), 1.6); return; }
      pato.tickle(); [880, 760, 900, 700].forEach((hz, j) => setTimeout(() => S?.blip(hz, .05, .1), j * 90)); const ls = t("laugh"); pato.say(ls[li++ % ls.length], 1.1); });
    addEventListener("pointermove", ev => { const hy = pato.pos.y - 70 * pato.k;
      pato.look.x = clamp((ev.clientX - pato.pos.x) / 120, -2.6, 2.6) * pato.facing; pato.look.y = clamp((ev.clientY - hy) / 160, -1.8, 1.8); });
    // parado sobre la última letra: línea base real (sonda) menos la altura de mayúscula de Archivo (~.70 em)
    const probe = document.createElement("i"); probe.setAttribute("aria-hidden", "true"); probe.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
    // la sonda queda al final del texto (última línea, aunque el nombre se parta o se corte con …)
    const onWord = el => { el.append(probe); const pr = probe.getBoundingClientRect(), r = el.getBoundingClientRect();
      const fs = parseFloat(getComputedStyle(el).fontSize) * (el.offsetWidth ? r.width / el.offsetWidth : 1); // con la escala de la capa
      // letras todavía entrando (yPercent): sus cajas engañan al detector de renglones, así que se usa solo la sonda, que no se mueve
      const ch = el.querySelectorAll(".ch"); if (ch.length && gsap.getProperty(ch[ch.length - 1], "yPercent") > 1) return { x: Math.min(pr.left, r.right) - fs * .2, y: pr.top - fs * .7 };
      // si el nombre se parte en dos líneas, se para al final de la primera
      const rg = document.createRange(); rg.selectNodeContents(el); const rs = [...rg.getClientRects()].filter(q => q.width > 0);
      const top0 = rs.length ? rs[0].top : pr.top, first = rs.filter(q => Math.abs(q.top - top0) < 4), lastTop = rs.length ? rs[rs.length - 1].top : top0;
      const endX = first.length && lastTop - top0 > 4 ? Math.max(...first.map(q => q.right)) : pr.left;
      return { x: Math.min(endX, r.right) - fs * .2, y: pr.top - (lastTop - top0) - fs * .7 }; };
    // parado sobre el acento de la Í: la altura y el centro del acento salen del glifo real, medido en un canvas
    const acc = {};
    const accGlyph = (fs, fam) => { const key = fs.toFixed(1); if (acc.k === key) return acc;
      const W = Math.ceil(fs), Hh = Math.ceil(fs * 1.3), c = document.createElement("canvas"); c.width = W; c.height = Hh; const g = c.getContext("2d", { willReadFrequently: true });
      g.font = `800 ${fs}px ${fam}`; g.fontStretch = "extra-condensed"; g.fillText("Í", 0, fs * 1.1);
      const d = g.getImageData(0, 0, W, Hh).data; let top = -1, xs = 0, n = 0;
      for (let y = 0; y < Hh && (top < 0 || y < top + fs * .03); y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 128) { if (top < 0) top = y; xs += x; n++; }
      if (top < 0) return null;
      if (document.fonts.status === "loaded") acc.k = key; // con la fuente de respaldo no se guarda
      acc.x = xs / n; acc.up = fs * 1.1 - top; return acc; };
    const onAccent = el => { const i = [...el.querySelectorAll(".ch")].find(q => q.textContent.toLowerCase() === "í");
      if (!i || gsap.getProperty(i, "yPercent") > 1) return onWord(el);
      el.append(probe); const pr = probe.getBoundingClientRect(), r = el.getBoundingClientRect();
      const fs = parseFloat(getComputedStyle(el).fontSize) * (el.offsetWidth ? r.width / el.offsetWidth : 1), a = accGlyph(fs, getComputedStyle(el).fontFamily);
      if (!a) return onWord(el);
      return { x: i.getBoundingClientRect().left + a.x, y: pr.top - a.up }; };
    const hero = $(".hero .giant"); let hung = false, onAcc = false, accPrev = 0;
    let wrote = false, yearDone = -1;
    // 2016 negocios: martillo · 2022 corporativo: se rasca la cabeza con los números · 2023 Hult Prize: marometa
    // 2024 Barcelona: mira alrededor · 2026 Xertica: manos a la cintura, listo · hoy Navana: saluda
    // la bola de cricket: sale del bate y rueda por la línea del tiempo hasta el final (si te mueves, desaparece)
    let ball = null;
    let taj = null;
    const dropBall = () => { if (taj) { const q = taj; taj = null; gsap.killTweensOf(q); gsap.to(q, { opacity: 0, duration: .25, onComplete: () => q.remove() }); }
      if (!ball) return; const b = ball; ball = null; gsap.killTweensOf(b); gsap.to(b, { opacity: 0, duration: .25, onComplete: () => b.remove() }); };
    // el Taj Mahal: plataforma, cuerpo con arco, domo con remate, domos chicos y dos minaretes
    const TAJ = "M0 46H60M14 46V26H46V46M26 46V36Q30 30 34 36V46M20 26Q20 14 30 8Q40 14 40 26M30 8V3M15 26Q17 21 19 26M41 26Q43 21 45 26M5 46V14M55 46V14M3 14Q5 9 7 14ZM53 14Q55 9 57 14Z";
    const rollBall = () => { dropBall(); const r = railEl.getBoundingClientRect(), b = document.createElement("i"); b.className = "pato-ball"; $(".pato-layer").append(b); ball = b;
      const k = pato.k, W = 60 * k, tx = r.right - W, x0 = pato.pos.x + 22 * k, y = r.top - 4, d = Math.max(0, tx - 4 - x0);
      gsap.set(b, { x: x0, y: y - 30 * k });
      // al llegar al final choca con la pared y sale algo de la India
      gsap.timeline().to(b, { x: tx - 4, duration: 1 + d / 520, ease: "power2.out" }).to(b, { x: tx - 14 * k, duration: .3, ease: "power2.out" })
        .add(() => { const t = document.createElementNS("http://www.w3.org/2000/svg", "svg"); t.setAttribute("class", "pato-taj"); t.setAttribute("viewBox", "-2 0 64 47"); t.setAttribute("aria-hidden", "true");
          t.innerHTML = `<path d="${TAJ}"/>`; $(".pato-layer").append(t); taj = t;
          gsap.set(t, { x: tx, y: y + 4 - 47 * k, width: W + 2 * k, height: 47 * k, transformOrigin: "50% 100%" });
          gsap.fromTo(t, { scaleY: 0, opacity: 0 }, { scaleY: 1, opacity: 1, duration: .7, ease: "back.out(1.6)" }); S?.chime(5); }, "<")
        .to(b, { keyframes: [{ y, duration: .25, ease: "power2.in" }, { y: y - 14, duration: .2, ease: "power2.out" }, { y, duration: .2, ease: "power2.in" }, { y: y - 5, duration: .12 }, { y, duration: .12 }] }, 0);
      S?.roll(1 + d / 520); };
    const YEAR = [() => pato.chef(), () => pato.chart(() => S?.blip(1500, .03, .08)), () => pato.cricket(rollBall), () => pato.torero(), () => pato.demo(i => S?.blip([523, 587, 659, 784, 1047][i - 1], .09, .1), () => S?.whoosh(true)), () => pato.campfire()];
    patoFree = () => pato.point(null);
    patoReady = () => stage !== "load" && !root.classList.contains("in-case") && +pato.svg.style.opacity > .5;
    let lastStep = 0, wasHop = false;
    patoTick = (dt, p) => {
      let tg, vis = 1, walk, mode = "stand", rig = 0;
      if (stage === "load") { ldS += (ldV - ldS) * Math.min(1, dt * 6); if (ldV >= 1 && ldS > .97) ldD = Math.min(1, ldD + dt / DROP); const s = slide.set(ldS, ldD); tg = s.tg; mode = s.mode; walk = s.walk ?? 0; if (s.face) pato.facing = s.face; }
      else if (p < .75) { tg = onAccent($(".hero .giant > span"));
        // si las persianas mueven el acento, Pato se va con él: se tambalea y, si se sacude fuerte, se agacha y se agarra
        const [ox, vx] = hero.smearAt?.(tg.y) || [0, 0]; tg = { x: tg.x + ox, y: tg.y };
        // ya parado en el acento: va pegado a él cuadro por cuadro, sin resorte ni retraso
        // el sacudón se mide con lo que de verdad se corre el acento (cuadro a cuadro) y con qué tan lejos está de su lugar
        const d = (ox - accPrev) / Math.max(dt * 60, .5) / pato.k; accPrev = ox; if (Math.abs(d) > .2) pato.wobDir = Math.sign(d);
        pato.wob = Math.max(pato.wob - dt * .9, clamp(Math.max(Math.abs(d) / 7, Math.abs(ox) / pato.k / 70), 0, 1));
        hung = pato.wob > .5 || (hung && pato.wob > .15);
        const ty = tg.y + (hung ? 78 * pato.k : 0); if (hung) mode = "hang";
        // ya parado en el acento: va pegado a él (x exacta) mientras siga ahí; solo la altura se acomoda suave al colgarse o subirse
        if (!errand && !pato.hop && !pato.windup && (onAcc || Math.hypot(tg.x - pato.pos.x, ty - pato.pos.y) < 8 * pato.k)) { onAcc = true; pato.pos.x = tg.x; pato.pos.y += (ty - pato.pos.y) * Math.min(1, dt * 12); rig = 1; }
        tg = { x: tg.x, y: ty }; }
      else if (p < CH.work + 1.04) { tg = onWord(stName); vis = index.hidden ? 1 : 0; } // brinca al nombre de cada proyecto
      else if (p >= CH.work + 1.04 && p < PB + .1) { const r = railEl.getBoundingClientRect(); // camina sobre la línea del tiempo
        tg = { x: r.left + r.width * (nSteps > 1 ? pathG(p) / (nSteps - 1) : 0), y: r.top }; walk = Math.abs(vel) > .02 ? 1 : 0;
        const pg = pathG(p), j = Math.round(pg); // al detenerse en un año, hace su gesto una vez
        if (Math.abs(vel) > .02 || Math.abs(pg - j) > .25) { if (yearDone >= 0) { pato.clearProps(); dropBall(); } yearDone = -1; } // al moverse guarda la utilería
        else if (Math.abs(vel) < .004 && Math.abs(pg - j) < .06 && j !== yearDone && !pato.busy && index.hidden) { yearDone = j; pato.facing = 1; YEAR[j % YEAR.length]?.(); S?.chime(j); }
        vis = sstep(CH.path + .1, CH.path + .22, p) * (1 - sstep(PB + .03, PB + .1, p)) * (index.hidden ? 1 : 0); }
      else if (p > CH.contact + .05) { tg = onWord($(".talk > span")); vis = sstep(CH.contact + .1, CH.contact + .3, p);
        if (!wrote && vis > .9) { wrote = true; pato.say(t("write"), 2.4); pato.wave(2); } }
      else { tg = { x: pato.pos.x, y: pato.pos.y }; vis = 0; }
      if (p < CH.contact - .2) wrote = false;
      if (p >= .75 || errand) { pato.wob = 0; hung = onAcc = false; }
      if (yearDone >= 0 && (p < PA - .12 || p > PB + .1)) { pato.clearProps(); dropBall(); yearDone = -1; }
      if (errand?.chute) { const o = chuteRun(dt, errand.chute, tg && isFinite(tg.x) ? { x: tg.x, y: tg.y } : { ...pato.pos }); tg = o.tg; mode = o.mode || "stand"; rig = o.rail; walk = undefined; vis = 1; }
      else if (errand?.lamp) { const o = lampRun(dt, errand.lamp); tg = o.tg; mode = o.mode || "stand"; rig = o.rail; walk = undefined; vis = 1; }
      else if (errand) { const r = errand.el.getBoundingClientRect(), left = r.left > innerWidth / 2; // se para del lado que tenga espacio
        const up = r.top < innerHeight * .25; // arriba (móvil: en el encabezado): se para abajo y la alcanza con el brazo
        tg = up ? { x: r.left + r.width / 2 - 14 * pato.k, y: r.bottom + 62 * pato.k } : { x: left ? r.left - 10 * pato.k : r.right + 10 * pato.k, y: r.bottom - 1 };
        pato.point(up ? r.left + r.width / 2 : null, r.top + r.height / 2); walk = undefined; mode = "stand"; vis = 1;
        errand.say ||= () => { pato.facing = left ? 1 : -1; pato.say(errand.msg, 1.2); };
        if (!pato.hop && !pato.windup && Math.hypot(tg.x - pato.pos.x, tg.y - pato.pos.y) < 6) errand.arrive(); }
      // escondido se mueve sin saltar; a la vista, brinca con su física
      pato.update(dt, { ...tg, walk, rail: rig || stage === "load" || vis < .3 || (p > CH.work + 1.04 && p < PB + .1) }, mode);
      // sonidos de Pato: un paso por zancada, un golpe al caer y la fogata mientras está sentado junto al fuego
      const stp = Math.floor(pato.phase / Math.PI); if (stp !== lastStep && pato.walk > .35 && !pato.hop) S?.step(); lastStep = stp;
      if (wasHop && !pato.hop) S?.land(); wasHop = !!pato.hop; S?.crackle(pato.fx === "fire");
      pato.svg.style.opacity = vis.toFixed(3);
    };
  }
  const ld = $(".loader"), num = $(".ld-n");
  let loaded = 0; manager.onProgress = (u, a, b) => { loaded = a / b; };
  const giant = $(".hero .giant > span");
  giant.innerHTML = [...giant.textContent].map(c => c === " " ? " " : `<span class="ch">${esc(c)}</span>`).join("");
  fitAll();
  gsap.set(".hero .giant", { clipPath: "inset(0 0 -10% 0)" });
  gsap.set(".hero .giant .ch", { yPercent: 110 });
  gsap.set(".top > *, .kicker, .hint", { opacity: 0, y: 10 });
  if (pato) gsap.to(pato, { drawn: 1, duration: .7, ease: "power2.out" });
  gsap.to(cnt, { v: 100, duration: location.search.includes("debug") ? 12 : 2.4, ease: "power1.inOut",
    onUpdate: () => { const v = cnt.v; /* avance continuo por tiempo: antes se topaba en 40% esperando el 3D y luego brincaba */ num.textContent = Math.round(v); ldV = v / 100; if (!pato) slide.set(ldV); },
    onComplete: () => {
      num.textContent = "100"; ldV = 1; if (!pato) slide.set(1);
      if (pato) gsap.delayedCall(DROP + .15, () => { pato.say(t("hi"), 1.2); pato.wave(2); }); // saluda ya abajo
      const tl = gsap.timeline({ onComplete: () => lenis?.start(), delay: pato ? DROP + .95 : 0 });
      tl.add(() => { stage = "hero"; }) // brinca a tu nombre mientras sube la cortina
        .to(ld, { clipPath: "inset(0 0 100% 0)", duration: 1, ease: "expo.inOut" })
        .to(intro, { k: 1, duration: 2.4, ease: "expo.out" }, "-=.55")
        .to(".hero .giant .ch", { yPercent: 0, duration: 1.1, stagger: .035, ease: "expo.out" }, "<.1")
        .to(".top > *, .kicker, .hint", { opacity: 1, y: 0, duration: .8, stagger: .06, ease: "power3.out" }, "<.4")
        .add(() => { ld.remove(); gsap.set(".hero .giant", { clipPath: "none" }); });
    } });
}

// persianas en el nombre: al pasar el cursor, franjas horizontales nítidas se corren con la velocidad del mouse y regresan con resorte
(() => {
  const h1 = document.querySelector(".hero .giant");
  if (!h1 || matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(pointer: fine)").matches) return;
  document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="smear" x="-8%" y="-30%" width="116%" height="160%" color-interpolation-filters="sRGB"><feImage id="smear-map" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`);
  const fe = document.getElementById("smear-map"), dm = fe.nextElementSibling;
  const N = 14, H = 182, c = document.createElement("canvas"); c.width = 1; c.height = H; // una columna: cada renglón es una franja, sin bordes borrosos
  const g = c.getContext("2d"), pos = new Float32Array(N), vel = new Float32Array(N), MAX = .06; // corrimiento máximo: 6% del ancho
  let last = null, run = false;
  addEventListener("pointermove", e => {
    const r = h1.getBoundingClientRect(), v = (e.clientY - r.top) / r.height, vr = (v + .3) / 1.6; // vr: altura dentro de la región del filtro
    if (e.clientX < r.left || e.clientX > r.right || v < -.1 || v > 1.1) { last = null; return; }
    if (last) { const dx = (e.clientX - last) / r.width;
      for (let k = 0; k < N; k++) { const f = Math.max(0, 1 - Math.abs((k + .5) / N - vr) * 3.84); vel[k] += dx * 2.2 * f * f; } }
    last = e.clientX;
    if (!run) { run = true; h1.style.filter = "url(#smear)"; requestAnimationFrame(tick); }
  });
  // el filtro toma el pixel de x + escala·(mapa − .5): el contenido se ve corrido −pos·ancho
  h1.smearAt = y => { if (!run) return [0, 0]; const r = h1.getBoundingClientRect(), k = Math.min(N - 1, Math.max(0, ((y - r.top + .3 * r.height) / (1.6 * r.height) * N) | 0)); return [-pos[k] * r.width, -vel[k] * r.width]; };
  function tick() {
    let e = 0;
    for (let k = 0; k < N; k++) { vel[k] += -pos[k] * .09; vel[k] *= .8; pos[k] = Math.max(-MAX, Math.min(MAX, pos[k] + vel[k])); e += Math.abs(pos[k]) + Math.abs(vel[k]); }
    const img = g.createImageData(1, H), d = img.data;
    for (let y = 0; y < H; y++) { const k = Math.min(N - 1, (y / H * N) | 0), i = y * 4; d[i] = 128 + 127 * pos[k] / MAX; d[i + 1] = 128; d[i + 2] = 128; d[i + 3] = 255; }
    g.putImageData(img, 0, 0); fe.setAttribute("href", c.toDataURL());
    const w = h1.getBoundingClientRect().width; dm.setAttribute("scale", (w * MAX * 2).toFixed(1));
    if (e > .0004) requestAnimationFrame(tick); else { run = false; h1.style.filter = ""; pos.fill(0); vel.fill(0); }
  }
})();
