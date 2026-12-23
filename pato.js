// Pato: el personaje que recorre la página. Un solo trazo (brazos y piernas "rubber hose"),
// física de resorte: salta en arcos, se agacha antes de saltar, se aplasta al caer y se inclina con la velocidad.
// Recibe cada cuadro un objetivo (dónde pararse y en qué modo) y él decide cómo llegar.
window.Pato = (() => {
  const NS = "http://www.w3.org/2000/svg";
  const rad = d => d * Math.PI / 180;
  const at = (p, deg, len) => [p[0] + Math.sin(rad(deg)) * len, p[1] + Math.cos(rad(deg)) * len];
  const f = n => n.toFixed(2);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  // curva que pasa por la rodilla/codo: control = 2B - (A+C)/2
  const hose = (A, B, C) => { const q = [2 * B[0] - (A[0] + C[0]) / 2, 2 * B[1] - (A[1] + C[1]) / 2];
    return `M ${f(A[0])} ${f(A[1])} Q ${f(q[0])} ${f(q[1])} ${f(C[0])} ${f(C[1])}`; };

  const ONE = [[20, -20], [27, -26], [29, -26], [29, -3], [32, -3], [32, 0], [22, 0], [22, -3], [25, -3], [25, -21], [21, -18]];
  const SQ = [[20, -14], [25, -14], [34, -14], [34, -8], [34, -3], [34, 0], [27, 0], [20, 0], [20, -3], [20, -8], [20, -11]];
  const BASE = { hl: 12, kl: 0, hr: -12, kr: 0, sl: 24, el: 22, sr: -24, er: -22, lean: 0, head: 0 };

  class Pato {
    constructor(layer, { size = 110 } = {}) {
      this.size = size; this.k = size / 84;           // px por unidad del dibujo
      this.pos = { x: -200, y: -200 }; this.vel = { x: 0, y: 0 };
      this.hop = null; this.grounded = true; this.mode = "stand";
      this.sq = 0; this.sqv = 0;                       // squash & stretch (resorte)
      this.lean = 0; this.wob = 0; this.wobDir = 0;                                    // inclinación con inercia
      this.aim = null; this.aimK = 0;                   // a dónde señala (px de ventana) y cuánto
      this.lastAct = -1; this.idleWait = 10;
      this.phase = 0; this.walk = 0; this.facing = 1; this.t = 0;
      this.look = { x: 0, y: 0 }; this.blink = 1;
      this.act = { sl: 0, el: 0, sr: 0, er: 0, head: 0, kr: 0, hr: 0, lean: 0, eyeX: 0, y: 0, spin: 0, pf: 0, b: 0, cape: 0, scr: 0, z: 0, q: 0, sp: 0, ph: 0, ry: 0, fl: 0 }; this.angry = 0; this.cond = 0; // capas de actuación
      this.busy = false; this.idleFor = 0; this.visible = false;

      const svg = document.createElementNS(NS, "svg");
      svg.setAttribute("class", "pato"); svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("viewBox", "-60 -100 120 110");
      svg.style.width = 120 * this.k + "px"; svg.style.height = 110 * this.k + "px";
      svg.innerHTML = `<g class="pato-rig">
        <path class="pato-hit" d="" fill="none" stroke="transparent" stroke-width="16" stroke-linecap="round"/>
        <path class="pato-prop" d="" fill="var(--accent)" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
        <path class="pato-line" d="" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/>
        <ellipse class="pato-eye" rx="1.3" ry="1.5" fill="currentColor"/><ellipse class="pato-eye" rx="1.3" ry="1.5" fill="currentColor"/></g>`;
      const bubble = document.createElement("div"); bubble.className = "pato-say"; bubble.setAttribute("role", "status");
      layer.append(svg, bubble);
      this.svg = svg; this.rig = svg.querySelector(".pato-rig"); this.line = svg.querySelector(".pato-line"); this.prop = svg.querySelector(".pato-prop"); this.hit = svg.querySelector(".pato-hit");
      this.eyes = svg.querySelectorAll(".pato-eye"); this.bubble = bubble;
      this.drawn = 0; // 0..1, para dibujarse solo al aparecer
      this.hat = null; this.fx = null; this.sitting = false; // utilería de cada año del camino
      this.tool = null; this.roll = 0; this.cphase = 0; this.handy = false; this.scale = 1; this.back = false;
      svg.style.transformOrigin = `${60 * this.k}px ${100 * this.k}px`; // escala desde los pies
    }

    // ---------- actuación ----------
    play(tl) {
      // un gesto a la vez: el anterior se corta y arranca el nuevo desde la pose actual
      if (this.cur && this.cur !== tl) this.cur.kill();
      this.cur = tl; this.busy = true;
      tl.timeScale(.75); tl.eventCallback("onComplete", () => { this.busy = false; this.idleFor = 0; this.cur = null; }); return tl; }
    say(text, dur = 2.2) {
      const b = this.bubble; b.textContent = text;
      gsap.killTweensOf(b);
      gsap.timeline().fromTo(b, { opacity: 0, scale: .6, y: 6 }, { opacity: 1, scale: 1, y: 0, duration: .45, ease: "back.out(2.2)" })
        .to(b, { opacity: 0, scale: .9, y: -4, duration: .25, ease: "power2.in" }, `+=${dur}`);
    }
    wave(n = 3) {
      this.cur?.kill(); const a = this.act, tl = gsap.timeline();
      tl.to(a, { sr: -71, er: -43, head: 8, duration: .32, ease: "back.out(1.8)" });
      for (let i = 0; i < Math.min(n, 2); i++) tl.to(a, { er: -56, duration: .22, ease: "sine.inOut" }).to(a, { er: -14, duration: .22, ease: "sine.inOut" });
      return this.play(tl.to(a, { sr: 0, er: 0, head: 0, duration: .5, ease: "elastic.out(1, .6)" }));
    }
    scratch() {
      this.cur?.kill(); const a = this.act, tl = gsap.timeline();
      tl.to(a, { sr: -168, er: -150, head: -10, duration: .35, ease: "power3.out" });
      for (let i = 0; i < 4; i++) tl.to(a, { er: -130, duration: .09 }).to(a, { er: -155, duration: .09 });
      return this.play(tl.to(a, { sr: 0, er: 0, head: 0, duration: .5, ease: "elastic.out(1, .7)" }));
    }
    lookAround() {
      this.cur?.kill(); const a = this.act, tl = gsap.timeline();
      tl.to(a, { eyeX: -2, head: -8, duration: .25, ease: "power2.out" }).to({}, { duration: .5 })
        .to(a, { eyeX: 2, head: 8, duration: .3, ease: "power2.inOut" }).to({}, { duration: .5 })
        .to(a, { eyeX: 0, head: 0, duration: .3, ease: "power2.out" });
      return this.play(tl);
    }
    tap() {
      this.cur?.kill(); const a = this.act, tl = gsap.timeline();
      tl.to(a, { sl: 36, el: -120, sr: -36, er: 120, duration: .25 }); // manos a la cintura
      for (let i = 0; i < 4; i++) tl.to(a, { kr: -26, hr: -6, duration: .1, ease: "power2.out" }).to(a, { kr: 0, hr: 0, duration: .12, ease: "power2.in" });
      return this.play(tl.to(a, { sl: 0, el: 0, sr: 0, er: 0, duration: .4, ease: "back.out(2)" }));
    }
    stretch() {
      this.cur?.kill(); const a = this.act, tl = gsap.timeline();
      tl.to(a, { sl: 71, el: 43, sr: -71, er: -43, y: -3, head: 0, duration: .55, ease: "power2.inOut" })
        .to(a, { sl: 62, sr: -62, duration: .5, ease: "sine.inOut" })
        .to(a, { sl: 0, sr: 0, y: 0, duration: .45, ease: "back.out(1.6)" });
      return this.play(tl);
    }
    startle() {
      if (this.busy || !this.grounded) return;
      this.sqv -= .35; this.vel.y = -2;
      this.cur?.kill(); const a = this.act, tl = gsap.timeline();
      tl.to(a, { y: -16, sl: 130, sr: -130, el: 30, er: -30, duration: .14, ease: "power3.out" })
        .to(a, { y: 0, duration: .25, ease: "bounce.out" })
        .to(a, { sl: 0, sr: 0, el: 0, er: 0, duration: .4, ease: "elastic.out(1, .6)" }, "-=.1");
      this.play(tl); this.say("Whoa.", 1);
    }
    // cosquillas: se tapa la panza con los dos brazos y se dobla de risa
    tickle() {
      this.cur?.kill(); const a = this.act, tl = gsap.timeline();
      tl.to(a, { sl: -4, el: -132, sr: 4, er: 132, head: -6, duration: .14, ease: "power2.out" })
        .to(this, { blink: .3, duration: .1 }, "<");
      for (let i = 0; i < 7; i++) tl.to(a, { lean: i % 2 ? 4 : -10, y: i % 2 ? 0 : -3, duration: .07, ease: "sine.inOut" });
      tl.to(a, { sl: 0, el: 0, sr: 0, er: 0, head: 0, lean: 0, y: 0, duration: .45, ease: "elastic.out(1, .6)" }).to(this, { blink: 1, duration: .15 }, "<");
      return this.play(tl);
    }
    // ya fueron muchas: se enoja, cejas fruncidas, guardia de boxeo y suelta golpes hacia la pantalla
    box(onPunch) {
      this.cur?.kill(); const a = this.act, tl = gsap.timeline();
      tl.set(this, { angry: 1 }).to(a, { sl: 16, el: 98, sr: 44, er: 162, hr: -13, kr: -15, lean: 8, head: 4, duration: .25, ease: "back.out(2)" });
      for (let i = 0; i < 6; i++) { const f = i % 2 === 0, k = f ? { sl: 66, el: -22 } : { sr: 114, er: 22 }, g = f ? { sl: 16, el: 98 } : { sr: 44, er: 162 };
        tl.to(a, { ...k, z: .16, lean: 16, duration: .09, ease: "power3.out" }).add(() => { onPunch?.(); this.sqv += .06; })
          .to(a, { ...g, z: 0, lean: 8, duration: .16, ease: "power2.inOut" }).to({}, { duration: .06 }); }
      tl.to(a, { sl: 0, el: 0, sr: 0, er: 0, hr: 0, kr: 0, lean: 0, head: 0, duration: .5, ease: "elastic.out(1, .6)" }, "+=.25").set(this, { angry: 0 });
      return this.play(tl);
    }
    flip() {
      this.cur?.kill(); const a = this.act, tl = gsap.timeline();
      tl.to(a, { y: 4, duration: .1 }).to(a, { y: -30, spin: 360, duration: .5, ease: "power2.out" })
        .to(a, { y: 0, duration: .3, ease: "power2.in" }).set(a, { spin: 0 }).add(() => { this.sqv += .5; });
      return this.play(tl);
    }
    hammer() {
      // saca un martillo y le da tres golpes a la tarjeta en la que está parado
      this.cur?.kill(); const a = this.act, tl = gsap.timeline();
      tl.set(this, { tool: "hammer" }).to(a, { y: 6, lean: 18, duration: .3, ease: "power2.out" });
      for (let i = 0; i < 3; i++) tl.to(a, { sl: 120, el: 40, duration: .22, ease: "power2.out" }).to(a, { sl: 20, el: 30, duration: .1, ease: "power3.in" })
        .add(() => { this.sqv += .08; });
      tl.to(a, { sl: 0, el: 0, y: 0, lean: 0, duration: .4, ease: "back.out(1.6)" }).set(this, { tool: null });
      return this.play(tl);
    }
    // ---------- un gesto por año del camino (la utilería se queda hasta que se vuelve a mover) ----------
    clearProps() {
      this.cur?.kill(); this.cur = null; this.busy = false;
      this.hat = this.tool = this.fx = null; this.sitting = false;
      gsap.to(this.act, { sl: 0, el: 0, sr: 0, er: 0, head: 0, lean: 0, y: 0, pf: 0, b: 0, cape: 0, scr: 0, duration: .3, ease: "power2.out" });
    }
    // 2016, dark kitchens: gorro de chef y voltea la hamburguesa
    chef() {
      this.cur?.kill(); const a = this.act, tl = gsap.timeline(); this.hat = "chef"; this.tool = "pan"; a.pf = 0;
      tl.to({}, { duration: .3 });
      for (let i = 0; i < 2; i++) tl.to(a, { pf: 18, el: -40, duration: .3, ease: "power2.out" }).to(a, { pf: 0, el: 0, duration: .28, ease: "power2.in" }).add(() => { this.sqv += .05; }).to({}, { duration: .25 });
      return this.play(tl);
    }
    // 2022, finanzas y Power BI: crecen tres barras y las señala
    // 2022, el que cuadra los números: con martillo y cincel le da a un 1 hasta dejarlo cuadrado
    chart(onHit) {
      this.cur?.kill(); const a = this.act, tl = gsap.timeline(); this.fx = "one"; this.tool = "chisel"; a.b = 0; a.q = 0; a.sp = 0;
      tl.to(a, { b: 1, duration: .6, ease: "back.out(1.8)" })
        .to(a, { sr: 84, er: -38, sl: 126, el: -2, head: 8, lean: 6, duration: .35, ease: "power2.out" }, "-=.3");
      for (let i = 1; i <= 4; i++) tl.to(a, { sl: 126, el: -2, duration: .22, ease: "power2.out" })
        .to(a, { sl: 16, el: -32, duration: .08, ease: "power3.in" })
        .add(() => { onHit?.(); this.sqv += .05; a.sp = 1; gsap.to(a, { sp: 0, duration: .3 }); })
        .to(a, { q: i / 4, duration: .14, ease: "back.out(2)" }, "<");
      tl.to(a, { sl: 0, el: 0, sr: 0, er: 0, head: 0, lean: 0, duration: .5, ease: "elastic.out(1, .6)" }, "+=.3").set(this, { tool: null });
      return this.play(tl);
    }
    // 2023, Mumbai: cricket. onHit avisa cuando le pega a la bola
    cricket(onHit) {
      this.cur?.kill(); const a = this.act, tl = gsap.timeline(); this.tool = "bat";
      tl.to(a, { sl: -170, el: 10, lean: -8, duration: .5, ease: "power2.out" }).to({}, { duration: .2 })
        .to(a, { sl: 70, el: 0, lean: 10, duration: .16, ease: "power3.in" }).add(() => { this.sqv += .1; onHit?.(); })
        .to(a, { sl: 120, lean: 4, duration: .3, ease: "power2.out" }).to({}, { duration: .5 })
        .to(a, { sl: 10, lean: 0, duration: .5, ease: "back.out(1.6)" });
      return this.play(tl);
    }
    // 2024, Barcelona: boina y capa roja, dos pases
    torero() {
      this.cur?.kill(); const a = this.act, tl = gsap.timeline(); this.hat = "beret"; this.fx = "cape"; a.cape = 0;
      for (let i = 0; i < 2; i++) tl.to(a, { cape: 1, lean: -6, duration: .45, ease: "sine.inOut" }).to(a, { cape: -1, lean: 6, duration: .45, ease: "sine.inOut" });
      tl.to(a, { cape: 0, lean: 0, duration: .4, ease: "back.out(1.5)" }).add(() => this.say("Olé.", 1));
      return this.play(tl);
    }
    // 2026, Xertica: aparece una pantalla con play y la señala con un puntero
    // 2026, el que orquesta: con la batuta en un movimiento continuo (como director) marca 5 tiempos; en cada uno el robotcito
    // naranja pone una pieza de la nave. Al final, ¡ta-da!, enciende motores y la nave despega
    demo(onBeat, onLaunch) {
      this.cur?.kill(); const a = this.act, tl = gsap.timeline(), B = .62; this.fx = "build"; this.tool = "pointer"; this.cond = 0;
      Object.assign(a, { b: 0, q: 0, sp: 0, ph: .5, ry: 0, fl: 0 });
      const hop = (v, d) => { a.sp = v; gsap.to(a, { sp: 0, duration: d, ease: "power2.out" }); };
      tl.to(a, { b: 1, duration: .45, ease: "back.out(2)" }).to(this, { cond: 1, duration: .45, ease: "power2.out" }, "<.1").addLabel("go")
        .to(a, { ph: 5, duration: 4.5 * B, ease: "none" }, "go");
      for (let i = 1; i <= 5; i++) { const at = `go+=${((i - .5) * B).toFixed(2)}`;
        tl.add(() => { onBeat?.(i); hop(1, .35); this.sqv += .03; }, at).to(a, { q: i / 5, duration: .25, ease: "back.out(2.4)" }, at); }
      tl.to(this, { cond: 0, duration: .35, ease: "power2.out" }, "+=.1")
        .to(a, { sl: 144, el: -22, sr: -144, er: 22, head: 6, duration: .35, ease: "back.out(2)" }, "<").add(() => hop(2.2, .6), "<")
        .to(a, { fl: 1, duration: .3 }, "+=.25").to(a, { ry: -1.5, duration: .05, repeat: 7, yoyo: true }, "<")
        .add(() => onLaunch?.()).to(a, { ry: -900, duration: 1.6, ease: "power2.in" }).to(a, { head: -10, duration: .5 }, "<")
        .add(() => hop(1.6, .5), "<.3")
        .to(a, { sl: 0, el: 0, sr: 0, er: 0, head: 0, duration: .6, ease: "elastic.out(1, .6)" }, "-=.4").set(this, { tool: null }).set(a, { fl: 0 });
      return this.play(tl);
    }
    // hoy, Navana: se sienta junto a una fogata
    campfire() {
      this.cur?.kill(); const a = this.act, tl = gsap.timeline(); this.fx = "fire"; this.sitting = true; this.facing = -1; // de espaldas a la orilla de la pantalla: fogata y cabaña quedan a la vista
      a.b = 0; tl.to(a, { b: 1, duration: .9, ease: "power2.out" }) // detrás, la silueta de una cabaña Navana
        .to(a, { sl: 22, el: -22, sr: 84, er: 78, duration: .6, ease: "power2.out" }, "<") // las dos manos hacia el fuego.to(a, { head: 6, duration: .4 });
      return this.play(tl);
    }
    // quieto mucho rato: mira alrededor o se estira, nunca lo mismo dos veces seguidas
    idleAct() {
      const acts = [() => this.lookAround(), () => this.stretch()];
      let i = Math.floor(Math.random() * acts.length); if (i === this.lastAct) i = (i + 1) % acts.length;
      this.lastAct = i; acts[i]();
    }
    // señala un punto de la pantalla con el brazo de enfrente (null para soltar)
    point(x, y) { this.aim = x == null ? null : { x, y }; }

    // ---------- física ----------
    // target: { x, y } en px de la ventana (donde van los pies), mode: stand | sit | hide
    update(dt, target, mode) {
      this.t += dt; this.mode = mode;
      const k = this.k;
      if (!target) return this.render();
      const dx = target.x - this.pos.x, dy = target.y - this.pos.y, dist = Math.hypot(dx, dy);
      const px = this.pos.x;

      this.cphase = target.phase ?? 0;
      this.roll += ((target.roll ?? 0) - this.roll) * clamp(dt * 8, 0, 1);
      if (target.rail) {
        this.hop = null; this.windup = 0; this.grounded = true;
        this.pos.x += dx * clamp(dt * 10, 0, 1); this.pos.y += dy * clamp(dt * 10, 0, 1);
      } else if (this.hop) {
        const h = this.hop; h.t += dt; h.to = target;
        const u = clamp(h.t / h.dur, 0, 1), e = u * u * (3 - 2 * u); // x lineal, y parabólica: se lee como salto real
        this.pos.x = lerp(h.from.x, h.to.x, e);
        this.pos.y = lerp(h.from.y, h.to.y, e) - h.arc * 4 * u * (1 - u);
        if (u >= 1) { this.hop = null; this.grounded = true; this.sqv += clamp(h.arc / 320, .15, .45); } // aterriza y se aplasta
      } else if (dist > 110 * Math.max(1, k * .9) && !this.windup) {
        // se agacha (anticipación) y luego sale en arco
        this.windup = .2; this.sqv += .22; this.grounded = false;
        this.pending = { from: { ...this.pos }, dist };
      } else if (this.windup) {
        this.windup -= dt;
        if (this.windup <= 0) {
          this.windup = 0; const d = this.pending.dist;
          this.hop = { from: { ...this.pos }, to: target, t: 0, dur: clamp(.55 + d / 1100, .65, 1.4), arc: clamp(50 + d * .2, 60, 220) };
          this.sqv -= .3; // se estira al despegar
        }
      } else {
        // caminar: sigue al objetivo con resorte suave
        this.pos.x += dx * clamp(dt * 3.6, 0, 1); this.pos.y += dy * clamp(dt * 6, 0, 1);
      }
      const vx = (this.pos.x - px) / Math.max(dt, 1e-3);
      this.vel.x = lerp(this.vel.x, vx, .3);
      if (Math.abs(this.vel.x) > 25) this.facing = this.vel.x > 0 ? 1 : -1;
      const air = !!this.hop || !!this.windup, posed = ["climb", "hang", "slide"].includes(mode);
      const speed = air || posed ? 0 : Math.abs(this.vel.x) / k;
      if (target.walk != null) { this.walk = lerp(this.walk, clamp(target.walk, 0, 1), .08); this.phase += dt * this.walk * 9; }
      else { this.walk = lerp(this.walk, clamp(speed / 120, 0, 1), .07); this.phase += dt * clamp(speed / 14, 0, 8); }
      this.scale += ((target.scale ?? 1) - this.scale) * clamp(dt * 8, 0, 1);
      this.back = !!target.back;
      // resortes: squash, inclinación, remolino
      this.sqv += (-this.sq * 180) * dt; this.sqv *= Math.pow(.0009, dt); this.sq += this.sqv * dt * 10;
      const leanT = clamp(this.vel.x / k / 22, -14, 14);
      this.lean = lerp(this.lean, leanT, .05);
      this.aimK += ((this.aim && !air ? 1 : 0) - this.aimK) * clamp(dt * 7, 0, 1);
      if (this.aim && !air) this.facing = this.aim.x >= this.pos.x ? 1 : -1;
      // aburrimiento: si está quieto un rato, actúa
      if (!air && this.walk < .05 && mode === "stand" && !this.busy && !this.tool && !this.back && !this.aim) { this.idleFor += dt; if (this.idleFor > this.idleWait) { this.idleFor = 0; this.idleWait = 12 + Math.random() * 10; this.idleAct(); } }
      else if (air || this.walk > .2) this.idleFor = 0;
      this.render(air);
    }

    render(air = false) {
      const a = this.act, w = this.walk, ph = this.phase, sit = this.mode === "sit" || this.sitting ? 1 : 0;
      const b = { ...BASE };
      // caminata
      const sw = Math.sin(ph) * 34 * w;
      let hl = b.hl * (1 - w) + sw, hr = b.hr * (1 - w) - sw;
      let kl = -Math.max(0, Math.sin(ph + 1.3)) * 50 * w, kr = -Math.max(0, Math.sin(ph + Math.PI + 1.3)) * 50 * w;
      let sl = b.sl - sw * .9, sr = b.sr + sw * .9, el = b.el + w * 30, er = b.er - w * 30;
      // en el aire: piernas recogidas, brazos agitándose
      if (air) { const up = this.hop ? 1 - this.hop.t / this.hop.dur : .5; hl = 40; kl = -80; hr = -5; kr = -60; sl = 70 + up * 70; el = 20; sr = -70 - up * 70; er = -20; }
      // sentado: columpia las piernas
      if (sit) { const s = (Math.sin(this.t * .9) + Math.sin(this.t * .37)) * .5; hl = 88; kl = -80 + s * 7; hr = 84; kr = -84 - s * 5; sl = 40; el = 50; sr = -34; er = -48; }
      const m = this.mode, cp = this.cphase, s2 = Math.sin(cp);
      // escalera: manos y pies alternados, el ritmo lo da el avance del scroll
      if (m === "climb") { hl = 22 + s2 * 22; kl = -55 - Math.max(0, s2) * 35; hr = -22 + s2 * 22; kr = -55 - Math.max(0, -s2) * 35;
        sl = 160 + s2 * 18; el = -20; sr = -160 + s2 * 18; er = 20; }
      // colgado de un gancho: brazos arriba, piernas que se columpian
      if (m === "hang") { const sw2 = Math.sin(this.t * 3) * 8; hl = 8 + sw2; kl = -14; hr = -8 + sw2; kr = -10; sl = 172; el = -4; sr = -172; er = 4; }
      // resbaladilla: sentado, piernas al frente, brazos arriba
      if (m === "slide") { hl = 86; kl = -14; hr = 82; kr = -20; sl = 150; el = 25; sr = -150; er = -25; }
      // pintando: el brazo de enfrente sostiene el rodillo contra el piso
      if (this.tool === "roller") { sl = 52; el = -12; }
      // en la compu: sentado, las dos manos al teclado
      if (this.tool === "laptop") { sl = 62; el = -48; sr = 30; er = 32; }
      // tambaleo sobre algo que se mueve: brazos como molino; si se sacude fuerte, se agacha y se agarra
      const wb = this.mode === "hang" ? 0 : this.wob || 0, grab = false;
      if (wb > .04 && !air && !sit) { if (grab) { hl = 60; kl = -120; hr = 50; kr = -105; sl = 14; el = -6; sr = -6; er = 6; }
        else { const s = Math.sin(this.t * 13) * 40 * wb; sl = 100 + s; el = -10; sr = -100 + Math.sin(this.t * 13 + 2) * 40 * wb; er = 10; hl = 14; hr = -16; kl = kr = 0; } }
      let condLean = 0;
      if (this.cond > .01 && !air) { const ph = this.act.ph, u = ph - Math.floor(ph), bt = Math.floor(ph) % 4, h = (1 - Math.cos(u * 2 * Math.PI)) / 2;
        const lat = [0, -1, 1, .5][bt] * Math.sin(u * Math.PI), c = this.cond;
        sl = lerp(sl, 62 + 82 * h + 16 * lat, c); el = lerp(el, -28 + 34 * h, c); sr = lerp(sr, -58 - 64 * h + 10 * lat, c); er = lerp(er, 30 - 22 * h, c); condLean = c * (5 - 7 * h); }
      if (this.tool === "pan") { sl = 68; el = -24; }
      if (this.fx === "cape") { sl = 92; el = -8; }
      if (this.tool === "pointer") { sl = 118; el = -6; }
      // respiración leve solo cuando está quieto
      const breathe = Math.sin(this.t * 2.1) * .6 * (1 - w) * (air ? 0 : 1);
      hr += a.hr; kr += a.kr; sl += a.sl; el += a.el; sr += a.sr; er += a.er;
      if (this.aimK > .01 && this.aim) { const k = this.k * this.scale, dx = Math.abs(this.aim.x - this.pos.x) / k, dy = (this.aim.y - (this.pos.y - 52 * k)) / k;
        const ang = clamp(Math.atan2(dx, dy) * 180 / Math.PI, 25, 165); sl = lerp(sl, ang, this.aimK); el = lerp(el, 0, this.aimK); }
      const bob = -Math.abs(Math.cos(ph)) * 2.6 * w;
      const hip = [0, m === "slide" ? -3 : -32 + bob + (sit ? 15 : 0) + (grab ? 16 : 0)]; // en la resbaladilla las pompas van sobre la línea
      const lk = at(hip, hl, 16), lf = at(lk, hl + kl, 16), rk = at(hip, hr, 16), rf = at(rk, hr + kr, 16);
      const leanAll = this.lean * .5 + a.lean + (sit ? -6 : 0) + (m === "slide" ? -14 : 0)
        + condLean + (grab ? 32 : wb > .04 && !air && !sit ? (-(this.wobDir || 0) * this.facing * 22 + Math.sin(this.t * 8) * 10) * wb : 0);
      const neck = at(hip, 180 + leanAll, 21 + breathe);
      const sh = at(neck, leanAll, 2.5);
      const le = at(sh, sl, 12), lh = at(le, sl + el, 12), re = at(sh, sr, 12), rh = at(re, sr + er, 12); this._rh = rh;
      const hc = at(neck, 180 + leanAll + a.head * .6, 12);
      const R = 10.5;
      // cabeza ligeramente ovalada
      const d = [hose(lf, lk, hip), hose(hip, rk, rf),
        `M ${f(hip[0])} ${f(hip[1])} Q ${f(lerp(hip[0], neck[0], .5) + this.lean * .15)} ${f(lerp(hip[1], neck[1], .5))} ${f(neck[0])} ${f(neck[1])}`,
        hose(lh, le, sh), hose(sh, re, rh),
        `M ${f(hc[0] - R)} ${f(hc[1])} A ${R} ${R * 1.06} 0 1 1 ${f(hc[0] + R)} ${f(hc[1])} A ${R} ${R * 1.06} 0 1 1 ${f(hc[0] - R)} ${f(hc[1])}`,
        this.toolPath(lh, sl + el, hip), this.hatPath(hc), this.fxPath(),
        this.angry ? `M ${f(hc[0] - 7)} ${f(hc[1] - 5.5)} L ${f(hc[0] - 1.6)} ${f(hc[1] - 2.4)} M ${f(hc[0] + 7)} ${f(hc[1] - 5.5)} L ${f(hc[0] + 1.6)} ${f(hc[1] - 2.4)}` : ""].join(" ");
      this.prop.setAttribute("d", this.propPath(lh));
      this.line.setAttribute("d", d); this.hit.setAttribute("d", d);
      if (this.drawn < 1) { const L = 420; this.line.style.strokeDasharray = L; this.line.style.strokeDashoffset = L * (1 - this.drawn); }
      else this.line.style.strokeDasharray = "";
      const ex = clamp(this.look.x + a.eyeX, -3, 3), ey = clamp(this.look.y, -2, 2);
      this.eyes.forEach((e, i) => { e.setAttribute("cx", f(hc[0] + (i ? 3.4 : -3.4) + ex)); e.setAttribute("cy", f(hc[1] + 1 + ey));
        e.setAttribute("ry", f(1.5 * this.blink)); e.style.opacity = this.drawn > .9 && !this.back ? 1 : 0; });
      // squash & stretch con el pie como ancla
      const sy = clamp(1 - this.sq, .72, 1.3), sx = 1 / Math.sqrt(sy);
      this.rig.setAttribute("transform", `translate(0 ${f(a.y)}) rotate(${f(this.lean * .35 + a.spin + this.roll)} 0 ${this.mode === "slide" ? -3 : -40}) scale(${f(sx * this.facing)} ${f(sy)})`);
      const k = this.k;
      const sc = this.scale * (1 + this.act.z);
      this.svg.style.transform = `translate3d(${(this.pos.x - 60 * k).toFixed(1)}px, ${(this.pos.y - 100 * k).toFixed(1)}px, 0) scale(${sc.toFixed(3)})`;
      // la burbuja va a su derecha; si no cabe en pantalla, a su izquierda
      const bw = this.bubble.offsetWidth, right = this.pos.x + 16 * k * sc + bw < innerWidth - 8;
      const bx = right ? this.pos.x + 16 * k * sc : this.pos.x - 16 * k * sc - bw;
      this.bubble.classList.toggle("left", !right);
      this.bubble.style.transform = `translate3d(${bx.toFixed(1)}px, ${(this.pos.y - 98 * k * sc).toFixed(1)}px, 0)`;
    }
    // herramientas en la mano de enfrente, con el mismo trazo
    toolPath(h, ang, hip) {
      const t = this.tool; if (!t) return "";
      if (t === "roller") { const p1 = [h[0] + 4, h[1] + 4], p2 = [p1[0] + 3, -3.5];
        return `M ${f(h[0])} ${f(h[1])} L ${f(p1[0])} ${f(p1[1])} L ${f(p2[0])} ${f(p2[1])} M ${f(p2[0] - 5)} ${f(p2[1] - 2.5)} h 10 v 5 h -10 Z`; }
      if (t === "hammer") { const e = at(h, ang, 10), a1 = at(e, ang + 90, 4.5), a2 = at(e, ang - 90, 3);
        return `M ${f(h[0])} ${f(h[1])} L ${f(e[0])} ${f(e[1])} M ${f(a1[0])} ${f(a1[1])} L ${f(a2[0])} ${f(a2[1])}`; }
      if (t === "pan") { const e = at(h, ang, 7), y = e[1] - this.act.pf;
        return `M ${f(h[0])} ${f(h[1])} L ${f(e[0])} ${f(e[1])} M ${f(e[0])} ${f(e[1] - 2)} L ${f(e[0] + 2)} ${f(e[1])} L ${f(e[0] + 13)} ${f(e[1])} L ${f(e[0] + 15)} ${f(e[1] - 2)}`
          + ` M ${f(e[0] + 5)} ${f(y - 2)} a 3.5 1.8 0 1 0 7 0 a 3.5 1.8 0 1 0 -7 0`; }
      if (t === "bat") { const m = at(h, ang, 6), e = at(h, ang, 22), o = at(e, ang + 90, 2.2), o2 = at(m, ang + 90, 1);
        return `M ${f(h[0])} ${f(h[1])} L ${f(e[0])} ${f(e[1])} M ${f(o2[0])} ${f(o2[1])} L ${f(o[0])} ${f(o[1])} L ${f(e[0])} ${f(e[1])}`; }
      // martillo en la mano de enfrente; el cincel en la otra, siempre apuntando a la orilla de arriba del número
      if (t === "chisel") { const e = at(h, ang, 10), a1 = at(e, ang + 90, 4.5), a2 = at(e, ang - 90, 3), r = this._rh || h, tp = this.oneTop();
        const ca = Math.atan2(tp[0] - r[0], tp[1] - r[1]) * 180 / Math.PI, L = Math.min(14, Math.hypot(tp[0] - r[0], tp[1] - r[1]) - 1);
        const c0 = at(r, ca + 180, 3), c1 = at(r, ca, L);
        return `M ${f(h[0])} ${f(h[1])} L ${f(e[0])} ${f(e[1])} M ${f(a1[0])} ${f(a1[1])} L ${f(a2[0])} ${f(a2[1])} M ${f(c0[0])} ${f(c0[1])} L ${f(c1[0])} ${f(c1[1])}`; }
      if (t === "pointer") { const e = at(h, ang, 16); return `M ${f(h[0])} ${f(h[1])} L ${f(e[0])} ${f(e[1])}`; }
      if (t === "laptop") { const y = hip[1] - 1;
        return `M 3 ${f(y)} L 17 ${f(y)} M 17 ${f(y)} L 14 ${f(y - 11)}`; }
      return "";
    }
    hatPath(hc) {
      const [x, y] = hc, top = y - 10.5;
      if (this.hat === "chef") return `M ${f(x - 7)} ${f(top + 2)} L ${f(x - 7)} ${f(top - 5)} A 4.5 4.5 0 0 1 ${f(x - 3)} ${f(top - 12)} A 4.5 4.5 0 0 1 ${f(x + 4)} ${f(top - 12)} A 4.5 4.5 0 0 1 ${f(x + 7)} ${f(top - 5)} L ${f(x + 7)} ${f(top + 2)} Z M ${f(x - 7)} ${f(top - 2)} L ${f(x + 7)} ${f(top - 2)}`;
      if (this.hat === "beret") return `M ${f(x - 11)} ${f(top + 4)} Q ${f(x - 2)} ${f(top - 8)} ${f(x + 12)} ${f(top + 2)} Q ${f(x)} ${f(top + 2)} ${f(x - 11)} ${f(top + 4)} Z M ${f(x + 1)} ${f(top - 2)} l 1 -3`;
      return "";
    }
    fxPath() {
      const a = this.act;
      if (this.fx === "bars") return [[16, 10], [23, 17], [30, 26]].map(([x, h]) => `M ${x} 0 v ${f(-h * a.b)} h 5 v ${f(h * a.b)}`).join(" ");
      if (this.fx === "screen") { const s = a.scr, cx = 34, cy = -62, w = 26 * s, h = 17 * s;
        return s < .05 ? "" : `M ${f(cx - w / 2)} ${f(cy - h / 2)} h ${f(w)} v ${f(h)} h ${f(-w)} Z M ${f(cx - 3 * s)} ${f(cy - 4 * s)} l ${f(7 * s)} ${f(4 * s)} l ${f(-7 * s)} ${f(4 * s)} Z M ${cx} ${f(cy + h / 2)} v ${f(6 * s)}`; }
      if (this.fx === "fire") { const b = a.b, g = Math.min(1, b * 1.1), c = (x, y) => `${f(100 + (x - 100) * g)} ${f(y * b)}`, L = (x1, y1, x2, y2) => ` M ${c(x1, y1)} L ${c(x2, y2)}`;
        // cabaña Navana detrás de la fogata (Pato voltea hacia ella): techo plano largo con vigas, terraza, dos módulos con duela en las orillas y el paso abierto al centro
        let cab = "";
        if (b > .02) { cab = L(52, -44, 148, -44) + L(54, -41, 146, -41) + L(52, -44, 54, -41) + L(148, -44, 146, -41) + L(54, 0, 146, 0) + L(56, -3, 144, -3);
          for (let x = 60; x <= 140; x += 13) cab += L(x, -41, x, -38); // vigas
          cab += L(60, -3, 60, -41) + L(88, -3, 88, -41) + L(106, -3, 106, -41) + L(140, -3, 140, -41); // muros y postes
          for (const x of [64, 68, 72, 128, 132, 136]) cab += L(x, -37, x, -6); // duela en las orillas
          cab += ` M ${c(93, -3)} L ${c(93, -30)} L ${c(101, -30)} L ${c(101, -3)}`; } // la puerta del fondo, en el paso abierto
        // tronco donde se sienta y la fogata enfrente, sin meter los pies
        return "M 24 -1 L 42 -5 M 24 -5 L 42 -1 M -6 0 L -6 -15 L 6 -15 L 6 0 M -6 -12 L 6 -12" + cab; }
      if (this.fx === "build") { const s = i => clamp(a.q * 5 - i, 0, 1), y = -a.sp * 3, r = a.ry, p = [], R = (x, yy) => `${f(x)} ${f(yy + r)}`;
        // la nave: patas, cuerpo, punta, ventana y aletas; sube con a.ry y echa flama con a.fl
        if (s(0)) p.push(`M ${R(40, 0)} L ${R(42 + s(0), -7 * s(0))} M ${R(54, 0)} L ${R(52 - s(0), -7 * s(0))}`);
        if (s(1)) p.push(`M ${R(42, -7)} L ${R(52, -7)} L ${R(52, -7 - 22 * s(1))} L ${R(42, -7 - 22 * s(1))} Z`);
        if (s(2)) p.push(`M ${R(42, -29)} L ${R(47, -29 - 9 * s(2))} L ${R(52, -29)}`);
        if (s(3)) { const w = 2.2 * s(3); p.push(`M ${R(47 - w, -20)} Q ${R(47 - w, -20 - w)} ${R(47, -20 - w)} Q ${R(47 + w, -20 - w)} ${R(47 + w, -20)} Q ${R(47 + w, -20 + w)} ${R(47, -20 + w)} Q ${R(47 - w, -20 + w)} ${R(47 - w, -20)}`); }
        if (s(4)) p.push(`M ${R(42, -11)} L ${R(42 - 3 * s(4), -6)} M ${R(52, -11)} L ${R(52 + 3 * s(4), -6)}`);
        if (a.fl > .02) { const fl = (8 + Math.sin(this.t * 40) * 2) * a.fl; p.push(`M ${R(44, -7)} L ${R(47, -7 + fl)} L ${R(50, -7)} M ${R(45.5, -7)} L ${R(47, -7 + fl * .55)} L ${R(48.5, -7)}`); }
        // brazo del robot: a cada tiempo le da a la nave
        if (a.b > .5) { const sw = Math.min(1, a.sp); p.push(`M 31 ${f(-11 + y)} L ${f(36 + 2 * sw)} ${f(-16 + y + 8 * sw)} M 23 ${f(-11 + y)} L 20 ${f(-7 + y)}`); }
        return p.join(" "); }
      if (this.fx === "one" && a.sp > .05) { const [x, y] = this.oneTop(), s = a.sp * 4; // chispas donde pega el cincel
        return [-60, -20, 20].map(d => { const p = at([x, y - 1], 180 + d, 2), q = at([x, y - 1], 180 + d, 2 + s); return `M ${f(p[0])} ${f(p[1])} L ${f(q[0])} ${f(q[1])}`; }).join(" "); }
      return "";
    }
    // el 1 y el cuadrado tienen los mismos 11 vértices: se pasa de uno a otro con a.q (a.b: qué tanto ha salido)
    onePts() { const a = this.act, b = a.b, q = a.q;
      return ONE.map(([x, y], i) => { const [sx, sy] = SQ[i]; return [27 + (x + (sx - x) * q - 27) * b, (y + (sy - y) * q) * b]; }); }
    oneTop() { const p = this.onePts(); return [(p[1][0] + p[2][0]) / 2 - 2, Math.min(p[1][1], p[2][1])]; }
    propPath(h) {
      if (this.fx === "build") { const b = this.act.b, y = -this.act.sp * 3, cx = 27, hw = 4 * b; if (b < .05) return "";
        // robotcito: cuerpo, cabeza con antena y piernitas; brinca a cada compás
        return `M ${f(cx - hw)} ${f(-4 * b + y)} h ${f(hw * 2)} v ${f(-9 * b)} h ${f(-hw * 2)} Z M ${f(cx - 3 * b)} ${f(-14 * b + y)} h ${f(6 * b)} v ${f(-5 * b)} h ${f(-6 * b)} Z`
          + ` M ${f(cx - 2 * b)} ${f(-4 * b + y)} V 0 M ${f(cx + 2 * b)} ${f(-4 * b + y)} V 0 M ${cx} ${f(-19 * b + y)} v ${f(-3 * b)}`; }
      if (this.fx === "one") return "M " + this.onePts().map(([x, y]) => `${f(x)} ${f(y)}`).join(" L ") + " Z";
      if (this.fx === "cape") { const s = this.act.cape * 8, [x, y] = h;
        return `M ${f(x)} ${f(y)} L ${f(x + 22)} ${f(y - 1)} Q ${f(x + 25 + s)} ${f(y + 12)} ${f(x + 20 + s * 1.6)} ${f(y + 25)} L ${f(x + 3 + s * .6)} ${f(y + 23)} Q ${f(x - 2)} ${f(y + 11)} ${f(x)} ${f(y)} Z`; }
      if (this.fx === "fire") { const fl = Math.sin(this.t * 13) * 1.6 + Math.sin(this.t * 7.3) * 1.2;
        return `M 27 -4 Q 26 -11 ${f(32 + fl * .4)} ${f(-18 - fl)} Q 35 -12 ${f(33.5 + fl * .3)} -9 Q 37 -9 37 -4 Z`; }
      return "";
    }
    blinker() {
      const go = () => gsap.timeline({ onComplete: () => gsap.delayedCall(2 + Math.random() * 3.5, go) })
        .to(this, { blink: .1, duration: .05 }).to(this, { blink: 1, duration: .09 });
      gsap.delayedCall(1.5, go);
    }
  }
  return Pato;
})();
