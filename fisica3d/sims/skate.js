import { THREE, fmt, g0 } from '../comum/lab3d.js';
import { pessoa } from '../comum/pecas.js';

export const meta = {
  camera: [0, 4, 15], alvo: [0, 2.5, 0], sombra: 12, grade: 0.5, gradeTamanho: 30, mini: [0, 3],
  equacoes: ['<i>E</i><sub>m</sub> = ½<i>m</i><i>v</i>² + <i>m</i><i>g</i><i>h</i>', 'Com atrito: <i>E</i><sub>m</sub> + <i>E</i><sub>térmica</sub> = constante', '<i>v</i> = √(2<i>g</i>(<i>h</i><sub>0</sub> − <i>h</i>))'],
  observar: [
    'Arraste os pontos amarelos para desenhar a pista do jeito que quiser.',
    'Sem atrito, o skatista sempre volta à altura de onde partiu, em qualquer formato de pista.',
    'A velocidade em cada ponto só depende de quanto ele desceu.',
    'Com atrito, a energia térmica cresce e a mecânica diminui: as subidas ficam cada vez mais baixas.',
  ],
};

const PRESETS = {
  U: [[-6, 5], [-4, 1.5], [-2, 0.4], [0, 0.3], [2, 0.4], [4, 1.5], [6, 5]],
  dupla: [[-6, 5], [-4, 0.8], [-2, 3], [0, 1], [2, 0.3], [4, 2.5], [6, 4.5]],
  degrau: [[-6, 5.5], [-4, 4], [-2, 1], [0, 2.5], [2, 2.5], [4, 0.5], [6, 6]],
};

export default function (lab) {
  const { cena, painel, medidas } = lab;
  const alcas = Array.from({ length: 7 }, () => { const m = lab.malha(new THREE.SphereGeometry(0.22, 16, 12), lab.mat(0xfacc15, { emissive: 0x854d0e, emissiveIntensity: 0.3 })); return m; });
  let pista = null;
  const sk = new THREE.Group(); cena.add(sk);
  lab.malha(new THREE.BoxGeometry(0.9, 0.06, 0.25), lab.mat(0x1f2937), sk).position.y = 0.12;
  const pes = pessoa(lab, 0x2563eb, { altura: 1.2, pai: sk }); pes.position.y = 0.15;
  const linhaH0 = lab.linha(null, { cor: 0xea580c, largura: 1.5, tracejada: true, traco: 0.3, vao: 0.2 });

  painel.secao('Pista');
  painel.botoes(Object.keys(PRESETS).map((k) => [k === 'U' ? 'Meia-pipa' : k === 'dupla' ? 'Dois vales' : 'Degrau', () => aplicar(PRESETS[k])]));
  const mu = painel.slider('Atrito', { min: 0, max: 0.1, passo: 0.005, valor: 0, casas: 3 });
  const m = painel.slider('Massa', { min: 20, max: 90, passo: 5, valor: 50, unidade: 'kg' });
  painel.botao('Recomeçar do alto', () => lab.reiniciar(), 'primario');

  medidas.secao('Energias (J)');
  const barras = medidas.barras([{ nome: 'Cinética', cor: '#16a34a' }, { nome: 'Potencial', cor: '#2563eb' }, { nome: 'Térmica', cor: '#ea580c' }, { nome: 'Total', cor: '#64748b' }], { casas: 0, unidade: 'J' });
  const lv = medidas.leitura('Velocidade', 'm/s', 2), lh = medidas.leitura('Altura', 'm', 2);
  const gr = medidas.grafico({ titulo: 'Energias × tempo', y: 'E (J)', janela: 20, series: [{ nome: 'Ec', cor: '#16a34a' }, { nome: 'Ep', cor: '#2563eb' }, { nome: 'Térm.', cor: '#ea580c' }] });
  const rodas = lab.som.continuo('ruido', { filtro: 'lowpass', Q: 1 });

  let P = [], S = [], tot = 0;
  function construir() {
    const c = new THREE.CatmullRomCurve3(alcas.map((a) => a.position.clone().setZ(0)), false, 'centripetal');
    P = c.getSpacedPoints(800); S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + P[i].distanceTo(P[i - 1])); tot = S[S.length - 1];
    if (pista) cena.remove(pista);
    pista = new THREE.Mesh(new THREE.TubeGeometry(c, 400, 0.08, 8), lab.mat(0x64748b, { metalness: 0.6 }));
    pista.castShadow = true; cena.add(pista);
  }
  function aplicar(pts) { pts.forEach(([x, y], i) => alcas[i].position.set(x, y, 0)); construir(); lab.reiniciar(); }
  const em = (s) => { const u = Math.max(0, Math.min(P.length - 1.001, s / tot * (P.length - 1))), i = Math.floor(u); return { p: P[i].clone().lerp(P[i + 1], u - i), t: P[i + 1].clone().sub(P[i]).normalize() }; };
  let s = 0, v = 0, term = 0, E0 = 0;
  lab.aoReiniciar(() => { s = 0.3; v = 0; term = 0; E0 = m.valor * g0 * em(s).p.y; });
  lab.aoPasso((dt, t) => {
    if (!P.length) return;
    const { t: tg } = em(s);
    let a = -g0 * tg.y;
    if (Math.abs(v) > 1e-3) a -= Math.sign(v) * mu.valor * g0 * Math.abs(tg.x);
    v += a * dt; const ds = v * dt; s += ds;
    term += m.valor * mu.valor * g0 * Math.abs(tg.x) * Math.abs(ds);
    if (s < 0.05) { s = 0.05; v = Math.abs(v) * 0.3; } if (s > tot - 0.05) { s = tot - 0.05; v = -Math.abs(v) * 0.3; }
    const h = em(s).p.y;
    gr.add(t + dt, 0.5 * m.valor * v * v, m.valor * g0 * h, term);
  });
  lab.arrastavel(alcas, new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), (o, p) => { o.position.set(THREE.MathUtils.clamp(p.x, -9, 9), THREE.MathUtils.clamp(p.y, 0.2, 8), 0); construir(); }, () => lab.reiniciar());
  lab.aoQuadro(() => {
    const { p, t } = em(s);
    sk.position.copy(p); sk.rotation.z = Math.atan2(t.y, t.x);
    const h = p.y, Ec = 0.5 * m.valor * v * v, Ep = m.valor * g0 * h;
    barras([Ec, Ep, term, Ec + Ep + term], Math.max(E0, Ec + Ep + term, 1));
    lv(Math.abs(v)); lh(h);
    linhaH0.definir([[-9, E0 / (m.valor * g0), -0.3], [9, E0 / (m.valor * g0), -0.3]]);
    rodas.set(Math.min(0.3, Math.abs(v) / 25), 150 + Math.abs(v) * 50);
  });
  aplicar(PRESETS.U);
}
