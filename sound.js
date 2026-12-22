// Sonido opcional, apagado por defecto. Todo se genera con Web Audio (sin archivos):
// una melodía tranquila que nunca se repite igual y toques cortos al pasar el cursor o abrir un caso.
window.Sound = (() => {
  let ctx = null, master = null, on = false, depth = null, bus = null, timer = 0, last = -1;
  // escala pentatónica (do, re, mi, sol, la): cualquier combinación suena bien, nunca desafina
  const NOTES = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];
  const build = () => {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    // todo pasa por un filtro suave (se abre con la profundidad del scroll) y un eco corto que da espacio
    depth = ctx.createBiquadFilter(); depth.type = "lowpass"; depth.frequency.value = 1800; depth.Q.value = .4; depth.connect(master);
    const dl = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain();
    dl.delayTime.value = .42; fb.gain.value = .32; wet.gain.value = .35;
    bus = ctx.createGain(); bus.connect(depth); bus.connect(dl); dl.connect(fb).connect(dl); dl.connect(wet).connect(depth);
  };
  // una nota de cajita de música: ataque suave, cola larga
  const note = (f, g = .05, len = 2.6) => { const t = ctx.currentTime, o = ctx.createOscillator(), o2 = ctx.createOscillator(), a = ctx.createGain();
    o.type = "sine"; o2.type = "triangle"; o.frequency.value = f; o2.frequency.value = f * 2; o2.detune.value = 4;
    const a2 = ctx.createGain(); a2.gain.value = .18;
    a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(g, t + .03); a.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(a); o2.connect(a2).connect(a); a.connect(bus); o.start(t); o2.start(t); o.stop(t + len + .05); o2.stop(t + len + .05); };
  // melodía generativa: pasos cortos por la escala, pausas que respiran, a veces un acorde de dos notas
  const tick = () => { if (!on) return;
    let i = last < 0 ? 2 : last + [-2, -1, -1, 1, 1, 2, 0][Math.floor(Math.random() * 7)];
    i = Math.max(0, Math.min(NOTES.length - 1, i)); last = i;
    note(NOTES[i], .045 + Math.random() * .02);
    if (Math.random() < .22) note(NOTES[Math.max(0, i - 2)] / 2, .03, 3.4); // bajo suave de vez en cuando
    timer = setTimeout(tick, (Math.random() < .2 ? 2400 : 700) + Math.random() * 900); };
  const set = v => {
    on = v; if (on && !ctx) build();
    if (!ctx) return; if (on) ctx.resume();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(on ? .55 : 0, ctx.currentTime, on ? .8 : .2);
    clearTimeout(timer); if (on) timer = setTimeout(tick, 600);
  };
  // toque corto: una nota con caída rápida
  const blip = (f = 1400, g = .05, dur = .09) => { if (!on || !ctx) return;
    const o = ctx.createOscillator(), a = ctx.createGain(), t = ctx.currentTime; o.type = "sine"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .7, t + dur);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .005); a.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(a).connect(master); o.start(t); o.stop(t + dur + .02); };
  // barrido de aire al abrir o cerrar
  const whoosh = (up = true) => { if (!on || !ctx) return;
    const t = ctx.currentTime, s = ctx.createBufferSource(), len = ctx.sampleRate, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    s.buffer = b; const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.4;
    f.frequency.setValueAtTime(up ? 300 : 2200, t); f.frequency.exponentialRampToValueAtTime(up ? 2200 : 300, t + .7);
    const a = ctx.createGain(); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.12, t + .25); a.gain.exponentialRampToValueAtTime(.0001, t + .8);
    s.connect(f).connect(a).connect(master); s.start(t); s.stop(t + .85); };
  // la profundidad abre el filtro (0..1) y la velocidad mueve el viento
  const feel = (k, v) => { if (!on || !ctx) return; depth.frequency.setTargetAtTime(1200 + k * 1600 + Math.min(Math.abs(v), 3) * 300, ctx.currentTime, .4); };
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
  return { set, blip, whoosh, feel, prime, toggle, boing, get on() { return on; } };
})();
