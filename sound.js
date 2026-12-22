// Sonido opcional, apagado por defecto. Todo se genera con Web Audio (sin archivos).
// No es música de fondo: es el sonido de la experiencia.
// - un colchón de acordes cálidos que cambia de acorde en cada sección (inicio, proyectos, camino, contacto)
// - viento suave que sopla más cuando haces scroll rápido
// - Pato suena: pasos al caminar, golpe al caer, una campanita en cada año, la fogata crepita, la bola de cricket rueda
window.Sound = (() => {
  let ctx = null, master = null, on = false, tone = null, space = null, wind = null, windF = null, noise = null;
  let voices = [], sec = -1, fireT = 0;
  // acordes abiertos (Hz): inicio Cmaj9, proyectos Am9, camino Fmaj9, contacto G6/9
  const CHORDS = [[130.81, 196, 246.94, 293.66, 329.63], [110, 164.81, 196, 246.94, 261.63], [87.31, 130.81, 164.81, 196, 220], [98, 146.83, 164.81, 220, 246.94]];
  const BELL = [523.25, 587.33, 659.25, 783.99, 880, 1046.5]; // una nota por año del camino, subiendo
  const build = () => {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    tone = ctx.createBiquadFilter(); tone.type = "lowpass"; tone.frequency.value = 900; tone.Q.value = .5; tone.connect(master);
    // espacio: eco corto para campanas y golpes
    space = ctx.createGain(); const dl = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain();
    dl.delayTime.value = .33; fb.gain.value = .28; wet.gain.value = .3;
    space.connect(master); space.connect(dl); dl.connect(fb).connect(dl); dl.connect(wet).connect(master);
    // ruido de 2 s que sirve para viento, pasos, fogata y la bola
    const len = ctx.sampleRate * 2; noise = ctx.createBuffer(1, len, ctx.sampleRate); const d = noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
    windF = ctx.createBiquadFilter(); windF.type = "bandpass"; windF.frequency.value = 420; windF.Q.value = .7;
    wind = ctx.createGain(); wind.gain.value = .004; src.connect(windF).connect(wind).connect(master); src.start();
  };
  // colchón: cada nota es un triángulo con un seno apenas desafinado, entra y sale despacio
  const chord = k => {
    const t = ctx.currentTime;
    voices.forEach(v => { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, 1.1); v.o.forEach(o => o.stop(t + 6)); });
    voices = CHORDS[k].map((f, i) => {
      const g = ctx.createGain(); g.gain.value = 0; g.connect(tone);
      const o = [ctx.createOscillator(), ctx.createOscillator()]; o[0].type = "triangle"; o[1].type = "sine";
      o[0].frequency.value = f; o[1].frequency.value = f; o[1].detune.value = 7 + i;
      o.forEach(x => { x.connect(g); x.start(t); });
      g.gain.setTargetAtTime(i ? .016 : .022, t + .2, 1.4);
      return { g, o };
    });
  };
  const section = k => { if (!on || !ctx || k === sec) return; sec = k; chord(k); };
  const set = v => {
    on = v; if (on && !ctx) build();
    if (!ctx) return; if (on) ctx.resume();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(on ? .7 : 0, ctx.currentTime, on ? .6 : .2);
    if (!on) { sec = -1; clearInterval(fireT); fireT = 0; }
  };
  // ráfaga de ruido filtrado: base de pasos, chispas y golpes
  const burst = (dur, f, q, g, type = "bandpass", to = master) => {
    const t = ctx.currentTime, s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), a = ctx.createGain();
    s.buffer = noise; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(g, t + .004); a.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(fl).connect(a).connect(to); s.start(t, Math.random() * 1.5); s.stop(t + dur + .02);
  };
  const step = () => { if (on && ctx) burst(.05, 2400 + Math.random() * 900, 1.2, .018); };
  const land = () => { if (!on || !ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(), a = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(55, t + .12);
    a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(.08, t + .006); a.gain.exponentialRampToValueAtTime(.0001, t + .18);
    o.connect(a).connect(master); o.start(t); o.stop(t + .2); burst(.06, 900, .8, .02); };
  // campana: seno con un parcial inarmónico, cola larga en el eco
  const bell = (f, g = .045) => { const t = ctx.currentTime;
    [[1, g], [2.76, g * .25], [5.4, g * .08]].forEach(([m, v]) => { const o = ctx.createOscillator(), a = ctx.createGain();
      o.type = "sine"; o.frequency.value = f * m; a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(v, t + .006); a.gain.exponentialRampToValueAtTime(.0001, t + 2.4 / m);
      o.connect(a).connect(space); o.start(t); o.stop(t + 2.5); }); };
  const chime = j => { if (on && ctx) bell(BELL[Math.max(0, Math.min(BELL.length - 1, j))]); };
  // fogata: chispas al azar mientras Pato está sentado junto al fuego
  const crackle = v => { if (!on || !ctx) { clearInterval(fireT); fireT = 0; return; }
    if (v && !fireT) fireT = setInterval(() => { if (Math.random() < .55) burst(.012 + Math.random() * .03, 1400 + Math.random() * 3200, 2, .01 + Math.random() * .03); }, 90);
    if (!v && fireT) { clearInterval(fireT); fireT = 0; } };
  // la bola rueda: rumor grave que se apaga en lo que dura el recorrido
  const roll = dur => { if (!on || !ctx) return; const t = ctx.currentTime, s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), a = ctx.createGain();
    s.buffer = noise; s.loop = true; fl.type = "lowpass"; fl.frequency.value = 320;
    a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(.05, t + .05); a.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(fl).connect(a).connect(master); s.start(t); s.stop(t + dur + .05); bell(1318.5, .02); };
  // toque corto: una nota con caída rápida
  const blip = (f = 1400, g = .05, dur = .09) => { if (!on || !ctx) return;
    const o = ctx.createOscillator(), a = ctx.createGain(), t = ctx.currentTime; o.type = "sine"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .7, t + dur);
    a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(g, t + .005); a.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(a).connect(master); o.start(t); o.stop(t + dur + .02); };
  // barrido de aire al abrir o cerrar
  const whoosh = (up = true) => { if (!on || !ctx) return;
    const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = ctx.createGain();
    s.buffer = noise; f.type = "bandpass"; f.Q.value = 1.4;
    f.frequency.setValueAtTime(up ? 300 : 2200, t); f.frequency.exponentialRampToValueAtTime(up ? 2200 : 300, t + .7);
    a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(.1, t + .25); a.gain.exponentialRampToValueAtTime(.0001, t + .8);
    s.connect(f).connect(a).connect(master); s.start(t); s.stop(t + .85); };
  // la profundidad abre el colchón y la velocidad del scroll levanta el viento
  const feel = (k, v) => { if (!on || !ctx) return; const t = ctx.currentTime, s = Math.min(Math.abs(v), 3) / 3;
    tone.frequency.setTargetAtTime(700 + k * 900 + s * 600, t, .5);
    wind.gain.setTargetAtTime(.004 + s * .05, t, s > .05 ? .15 : .8); windF.frequency.setTargetAtTime(380 + s * 900, t, .3); };
  // dentro del clic: crea y despierta el contexto aunque el sonido arranque después (cuando Pato llega)
  const prime = () => { if (!ctx) build(); ctx.resume(); };
  // interruptor: dos notas que suben al prender y bajan al apagar (sale aunque el master esté en cero)
  const toggle = up => { if (!ctx) return; const t = ctx.currentTime;
    (up ? [660, 990] : [880, 587]).forEach((f, i) => { const o = ctx.createOscillator(), a = ctx.createGain(), s = t + i * .07;
      o.type = "sine"; o.frequency.setValueAtTime(f, s); a.gain.setValueAtTime(.0001, s); a.gain.exponentialRampToValueAtTime(.09, s + .008); a.gain.exponentialRampToValueAtTime(.001, s + .16);
      o.connect(a).connect(ctx.destination); o.start(s); o.stop(s + .18); }); };
  // al picarle a Pato: un resorte corto que sube y baja
  const boing = () => { if (!on || !ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(), a = ctx.createGain();
    o.type = "triangle"; o.frequency.setValueAtTime(240, t); o.frequency.exponentialRampToValueAtTime(720, t + .07); o.frequency.exponentialRampToValueAtTime(330, t + .22);
    a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(.1, t + .01); a.gain.exponentialRampToValueAtTime(.001, t + .26);
    o.connect(a).connect(master); o.start(t); o.stop(t + .28); };
  return { set, blip, whoosh, feel, prime, toggle, boing, section, step, land, chime, crackle, roll, get on() { return on; } };
})();
