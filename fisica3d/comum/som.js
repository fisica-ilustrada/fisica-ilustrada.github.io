// Sons sintetizados com Web Audio (nenhum arquivo de áudio).
// O contexto só é criado depois do primeiro clique/tecla (regra de autoplay dos navegadores).
let ctx = null, mestre = null, pausa = null, ruidoBuf = null;
let ligado = localStorage.getItem('fisica3d-som') !== 'off';
const continuos = [];

function criar() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  ctx = new AudioContext();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4;
  mestre = ctx.createGain();
  mestre.gain.value = ligado ? 0.9 : 0;
  pausa = ctx.createGain();
  pausa.gain.value = 1;
  pausa.connect(mestre);
  mestre.connect(comp).connect(ctx.destination);
  ruidoBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = ruidoBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  continuos.forEach((c) => c.montar());
}
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, criar, { capture: true });
const pronto = () => ctx && ctx.state === 'running' && ligado;

function envelope(g, t0, ataque, pico, queda) {
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(pico, t0 + ataque);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + ataque + queda);
}
function ruido({ dur = 0.3, filtro = 'bandpass', f0 = 1000, f1 = null, Q = 1, pico = 0.3, ataque = 0.003, saida = mestre }) {
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = ruidoBuf;
  const fl = ctx.createBiquadFilter();
  fl.type = filtro; fl.Q.value = Q;
  fl.frequency.setValueAtTime(f0, t);
  if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain();
  envelope(g, t, ataque, pico, dur);
  src.connect(fl).connect(g).connect(saida);
  src.start(t, Math.random() * 1.5);
  src.stop(t + ataque + dur + 0.05);
}
function tom({ f0 = 440, f1 = null, dur = 0.3, pico = 0.2, tipo = 'sine', ataque = 0.004 }) {
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  o.type = tipo;
  o.frequency.setValueAtTime(f0, t);
  if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain();
  envelope(g, t, ataque, pico, dur);
  o.connect(g).connect(mestre);
  o.start(t);
  o.stop(t + ataque + dur + 0.05);
}

export const som = {
  get ligado() { return ligado; },
  get estado() { return ctx ? ctx.state : 'sem contexto'; },
  alternar() {
    ligado = !ligado;
    localStorage.setItem('fisica3d-som', ligado ? 'on' : 'off');
    criar();
    mestre.gain.setTargetAtTime(ligado ? 0.9 : 0, ctx.currentTime, 0.05);
    return ligado;
  },
  pausar(p) { if (ctx) pausa.gain.setTargetAtTime(p ? 0 : 1, ctx.currentTime, 0.04); },

  // batida: forca 0…1; tipo: 'madeira' | 'metal' | 'baque' | 'leve'
  impacto(forca = 0.5, tipo = 'madeira') {
    if (!pronto() || forca < 0.02) return;
    const f = Math.min(1, forca);
    if (tipo === 'metal') {
      ruido({ dur: 0.05, filtro: 'highpass', f0: 2500, pico: 0.35 * f });
      tom({ f0: 1850, dur: 0.25, pico: 0.12 * f, tipo: 'triangle' });
      tom({ f0: 2780, dur: 0.18, pico: 0.06 * f });
    } else if (tipo === 'baque') {
      tom({ f0: 110, f1: 45, dur: 0.35, pico: 0.7 * f });
      ruido({ dur: 0.18, filtro: 'lowpass', f0: 700, pico: 0.4 * f });
    } else if (tipo === 'leve') {
      ruido({ dur: 0.05, filtro: 'bandpass', f0: 2200, Q: 2, pico: 0.25 * f });
    } else {
      ruido({ dur: 0.09, filtro: 'bandpass', f0: 900, Q: 1.5, pico: 0.45 * f });
      tom({ f0: 260, f1: 180, dur: 0.12, pico: 0.25 * f });
    }
  },
  estrondo(intensidade = 1) {
    if (!pronto()) return;
    ruido({ dur: 1.3, filtro: 'lowpass', f0: 900, f1: 120, Q: 0.7, pico: 0.9 * intensidade, ataque: 0.004 });
    tom({ f0: 95, f1: 32, dur: 0.7, pico: 0.8 * intensidade });
  },
  sino(freq = 880, pico = 0.22, dur = 1.4) {
    if (!pronto()) return;
    tom({ f0: freq, dur, pico, ataque: 0.002 });
    tom({ f0: freq * 2.01, dur: dur * 0.5, pico: pico * 0.35, ataque: 0.002 });
    tom({ f0: freq * 3.02, dur: dur * 0.3, pico: pico * 0.15, ataque: 0.002 });
  },
  // toca amostras geradas em JS: gerar(dados Float32Array, taxa)
  amostras(gerar, dur = 1, pico = 0.3) {
    if (!pronto()) return;
    const sr = ctx.sampleRate, n = Math.max(1, Math.floor(sr * dur)), buf = ctx.createBuffer(1, n, sr);
    gerar(buf.getChannelData(0), sr);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const g = ctx.createGain(); g.gain.value = pico;
    src.connect(g).connect(mestre); src.start();
  },
  // corda dedilhada (Karplus-Strong); pos = ponto do dedilhado (0–0,5) muda o timbre; harm = toque de harmônico
  corda(freq = 196, pico = 0.35, dur = 2.5, pos = 0.2, harm = 0) {
    this.amostras((d, sr) => {
      const N = Math.max(2, Math.round(sr / freq)), b = new Float32Array(N);
      for (let i = 0; i < N; i++) b[i] = Math.random() * 2 - 1;
      const P = Math.max(1, Math.round(N * pos)); // filtro pente do ponto de dedilhado
      for (let i = N - 1; i >= P; i--) b[i] -= b[i - P];
      if (harm > 1) for (let i = 0; i < N; i++) b[i] = Math.sin(2 * Math.PI * harm * i / N) * (0.6 + 0.4 * (Math.random() - 0.5));
      let k = 0, ant = 0;
      for (let i = 0; i < d.length; i++) { const x = b[k]; d[i] = x; const y = 0.996 * 0.5 * (x + ant); ant = x; b[k] = y; k = (k + 1) % N; }
    }, dur, pico);
  },
  clique(pico = 0.25) {
    if (!pronto()) return;
    ruido({ dur: 0.012, filtro: 'highpass', f0: 2500, pico, ataque: 0.0005 });
  },
  respingo(intensidade = 0.6) {
    if (!pronto()) return;
    ruido({ dur: 0.7, filtro: 'bandpass', f0: 3200, f1: 500, Q: 0.9, pico: 0.55 * intensidade, ataque: 0.01 });
    for (let i = 0; i < 4; i++) setTimeout(() => som.bolha(0.5 * intensidade), 80 + Math.random() * 400);
  },
  bolha(pico = 0.1) {
    if (!pronto()) return;
    const f = 350 + Math.random() * 600;
    tom({ f0: f, f1: f * (1.8 + Math.random()), dur: 0.05 + Math.random() * 0.04, pico, ataque: 0.002 });
  },

  // som contínuo controlado a cada quadro: tipo 'ruido' | 'motor' | 'tom'
  continuo(tipo, o = {}) {
    const c = {
      g: null, ctrl: null,
      montar() {
        if (c.g || !ctx) return;
        c.g = ctx.createGain(); c.g.gain.value = 0;
        if (tipo === 'ruido') {
          const src = ctx.createBufferSource(); src.buffer = ruidoBuf; src.loop = true;
          const fl = ctx.createBiquadFilter(); fl.type = o.filtro ?? 'bandpass'; fl.Q.value = o.Q ?? 0.8; fl.frequency.value = 800;
          src.connect(fl).connect(c.g); src.start();
          c.ctrl = fl.frequency;
        } else if (tipo === 'motor') {
          const a = ctx.createOscillator(), b = ctx.createOscillator();
          a.type = 'sawtooth'; b.type = 'square'; b.detune.value = -1200 + 7;
          const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 600; fl.Q.value = 2;
          const gb = ctx.createGain(); gb.gain.value = 0.5;
          a.connect(fl); b.connect(gb).connect(fl); fl.connect(c.g);
          a.start(); b.start();
          c.ctrl = { setTargetAtTime: (v, t, k) => { a.frequency.setTargetAtTime(v, t, k); b.frequency.setTargetAtTime(v, t, k); fl.frequency.setTargetAtTime(v * 6, t, k); } };
        } else {
          const a = ctx.createOscillator(); a.type = o.forma ?? 'triangle';
          a.connect(c.g); a.start();
          c.ctrl = a.frequency;
        }
        c.g.connect(o.semPausa ? mestre : pausa);
      },
      set(volume, param) {
        if (!ctx) return;
        c.montar();
        const t = ctx.currentTime;
        c.g.gain.setTargetAtTime(Math.max(0, volume), t, o.suave ?? 0.06);
        if (param != null && isFinite(param)) c.ctrl.setTargetAtTime(param, t, o.suaveParam ?? 0.05);
      },
    };
    continuos.push(c);
    c.montar();
    return c;
  },
};
