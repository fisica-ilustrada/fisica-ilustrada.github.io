import { THREE, fmt } from '../comum/lab3d.js';
import { texturaCanvas } from '../comum/pecas.js';

export const meta = {
  camera: [0.05, 0.75, 0.55], alvo: [0.05, 0.05, 0], sombra: 1, grade: 0, perto: 0.01, mini: [0, 0.3],
  equacoes: ['Corda presa nas pontas: λ<sub>n</sub> = 2<i>L</i>/<i>n</i> · <i>f</i><sub>n</sub> = <i>n</i> <i>v</i>/(2<i>L</i>)', 'Velocidade da onda na corda: <i>v</i> = √(<i>T</i>/μ)', 'Cada traste encurta a corda: <i>f</i> sobe 2<sup>1/12</sup> (um semitom)', '12º traste = metade da corda = uma oitava acima'],
  observar: [
    'Clique numa corda para tocá-la. Escolha a casa para "apertar" a corda no traste.',
    'Quanto menor a parte que vibra, mais aguda a nota: f é inversamente proporcional a L.',
    'Harmônico natural: encostando o dedo de leve na metade, terço ou quarto da corda, só sobram os modos com nó ali.',
    'Tocar perto do cavalete deixa o som mais "metálico": mais harmônicos agudos.',
    'Animação da vibração em câmera lenta (a corda real vibra centenas de vezes por segundo).',
  ],
};

const CORDAS = [['Mi', 82.41], ['Lá', 110.0], ['Ré', 146.83], ['Sol', 196.0], ['Si', 246.94], ['Mi', 329.63]];
const NOTAS = ['Dó', 'Dó♯', 'Ré', 'Ré♯', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Lá♯', 'Si'];
const nota = (f) => { const n = Math.round(12 * Math.log2(f / 440)) + 9 + 48; return NOTAS[((n % 12) + 12) % 12] + Math.floor(n / 12); };
const ACORDES = { 'Dó': [-1, 3, 2, 0, 1, 0], 'Sol': [3, 2, 0, 0, 0, 3], 'Ré': [-1, -1, 0, 2, 3, 2], 'Mi m': [0, 2, 2, 0, 0, 0], 'Lá m': [-1, 0, 2, 2, 1, 0] };

export default function (lab) {
  const { cena, painel, medidas } = lab;
  const Lc = 0.65, xB = 0.33, xN = xB - Lc, Y = 0.06;
  const xT = (n) => xN + Lc * (1 - 2 ** (-n / 12));
  // corpo: dois círculos fundidos
  const forma = new THREE.Shape(); forma.absarc(0.43, 0, 0.19, -Math.PI * 0.85, Math.PI * 0.85, false); forma.absarc(0.17, 0, 0.15, Math.PI * 0.3, Math.PI * 1.7, false);
  const tampo = texturaCanvas(512, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#d9a15b'); g.addColorStop(1, '#c58b45'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,70,20,0.25)'; for (let i = 0; i < 60; i++) { c.beginPath(); c.moveTo(0, i * 9 + Math.random() * 4); c.bezierCurveTo(w / 3, i * 9 + 6, 2 * w / 3, i * 9 - 4, w, i * 9 + 2); c.stroke(); } });
  tampo.wrapS = tampo.wrapT = THREE.RepeatWrapping; tampo.repeat.set(4, 4);
  const corpo = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, { depth: 0.1, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, curveSegments: 48 }), [new THREE.MeshStandardMaterial({ map: tampo, roughness: 0.45 }), lab.mat(0x7c2d12, { roughness: 0.4 })]);
  corpo.rotation.x = -Math.PI / 2; corpo.position.y = -0.06; corpo.castShadow = corpo.receiveShadow = true; cena.add(corpo);
  const boca = new THREE.Mesh(new THREE.CircleGeometry(0.045, 48), new THREE.MeshBasicMaterial({ color: 0x1c1008 })); boca.rotation.x = -Math.PI / 2; boca.position.set(0.17, 0.046, 0); cena.add(boca);
  const roseta = new THREE.Mesh(new THREE.RingGeometry(0.047, 0.055, 48), lab.mat(0x3f2a14)); roseta.rotation.x = -Math.PI / 2; roseta.position.set(0.17, 0.046, 0); cena.add(roseta);
  const braco = lab.malha(new THREE.BoxGeometry(0.47, 0.02, 0.055), lab.mat(0x3f2a14, { roughness: 0.5 })); braco.position.set(xN + 0.2, Y - 0.017, 0);
  lab.malha(new THREE.BoxGeometry(0.16, 0.02, 0.075), lab.mat(0x7c2d12), cena).position.set(xN - 0.08, Y - 0.02, 0);
  lab.malha(new THREE.BoxGeometry(0.01, 0.012, 0.06), lab.mat(0xf5f5f4), cena).position.set(xN, Y - 0.004, 0);
  lab.malha(new THREE.BoxGeometry(0.02, 0.012, 0.09), lab.mat(0x1c1008), cena).position.set(xB + 0.01, Y - 0.008, 0);
  for (let n = 1; n <= 19; n++) lab.malha(new THREE.BoxGeometry(0.002, 0.004, 0.055), lab.mat(0xd6d3d1, { metalness: 0.9 }), cena).position.set(xT(n), Y - 0.005, 0);
  for (const n of [3, 5, 7, 9, 12, 15]) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.004, 16), lab.mat(0xf5f5f4)); m.rotation.x = -Math.PI / 2; m.position.set((xT(n) + xT(n - 1)) / 2, Y - 0.0065, n === 12 ? 0.012 : 0); cena.add(m); }
  const zC = (i) => (2.5 - i) * 0.0095;
  const cordas = CORDAS.map(([nome, f0], i) => {
    const l = lab.linha(null, { cor: i < 3 ? 0xb45309 : 0xe7e5e4, largura: 1 + (5 - i) * 0.35 });
    const alvo = new THREE.Mesh(new THREE.BoxGeometry(Lc, 0.012, 0.008), new THREE.MeshBasicMaterial({ visible: false })); alvo.position.set(xN + Lc / 2, Y, zC(i)); alvo.userData.i = i; cena.add(alvo);
    return { nome, f0, l, alvo, casa: 0, amp: 0, t0: 0, harm: 1, pos: 0.15 };
  });
  const dedos = cordas.map(() => { const m = lab.malha(new THREE.SphereGeometry(0.006, 12, 8), lab.mat(0xf2c19b)); m.visible = false; return m; });

  painel.secao('Mão esquerda');
  const casa = painel.slider('Casa apertada (todas as cordas)', { min: 0, max: 12, passo: 1, valor: 0, formato: (v) => v ? v + 'ª casa' : 'solta' }, (v) => { cordas.forEach((c) => { c.casa = v; }); });
  const harm = painel.escolha('Toque leve (harmônico natural)', [[1, 'Nenhum'], [2, '½ (12ª casa)'], [3, '⅓ (7ª casa)'], [4, '¼ (5ª casa)']], 1);
  painel.secao('Acordes');
  painel.botoes(Object.keys(ACORDES).map((a) => [a, () => acorde(ACORDES[a])]));
  painel.secao('Mão direita');
  const pos = painel.slider('Onde tocar (distância ao cavalete)', { min: 0.03, max: 0.5, passo: 0.01, valor: 0.15, formato: (v) => fmt(v * 100, 0) + '% da corda' });
  painel.botoes(cordas.map((c, i) => [c.nome + (i === 5 ? '′' : ''), () => tocar(i)]));
  medidas.secao('Última corda tocada');
  const ln = medidas.destaque(''), lf = medidas.leitura('Frequência fundamental', 'Hz', 1), lL = medidas.leitura('Comprimento que vibra', 'cm', 1), lv = medidas.leitura('Velocidade da onda (v = 2Lf)', 'm/s', 0), llam = medidas.leitura('Comprimento de onda do som no ar', 'm', 2);
  const gr = medidas.grafico({ fixo: true, titulo: 'Espectro (amplitude dos harmônicos)', x: 'n', y: '', xMin: 0, xMax: 13, yMin: 0, yMax: 1, series: [] });

  const amplitudes = (c) => { const a = []; for (let n = 1; n <= 12; n++) a.push((c.harm > 1 && n % c.harm !== 0) ? 0 : Math.abs(Math.sin(n * Math.PI * c.pos)) / n); const mx = Math.max(...a, 1e-9); return a.map((x) => x / mx); };
  function tocar(i, casaI) {
    const c = cordas[i];
    if (casaI !== undefined) c.casa = casaI;
    if (c.casa < 0) return;
    c.harm = harm.valor; c.pos = pos.valor; c.amp = 1; c.t0 = lab.t;
    const f = c.f0 * 2 ** (c.casa / 12) * c.harm;
    lab.som.corda(f / c.harm, 0.4, 3, c.harm > 1 ? 0.5 / c.harm : c.pos, c.harm);
    const Lv = Lc * 2 ** (-c.casa / 12);
    ln(c.nome + ' → ' + nota(f)); lf(f); lL(Lv * 100); lv(2 * Lv * f / c.harm); llam(343 / f);
    gr.definirBarras(amplitudes(c).map((a, n) => [n + 1, a]), 0.6, '#b45309');
    lab.pausar(false);
  }
  function acorde(casas) { casas.forEach((cs, i) => setTimeout(() => { if (cs >= 0) tocar(i, cs); else cordas[i].casa = -1; }, i * 35)); }
  lab.clicavel(cordas.map((c) => c.alvo), (o) => tocar(o.userData.i));
  lab.aoQuadro((dt) => {
    cordas.forEach((c, i) => {
      const casaV = Math.max(0, c.casa), x0 = casaV ? xT(casaV) : xN, Lv = xB - x0;
      const idade = lab.t - c.t0, A = c.amp * Math.exp(-idade * 0.8) * 0.006;
      const pts = [[xN, Y, zC(i)]], a = amplitudes(c);
      for (let k = 0; k <= 80; k++) {
        const u = k / 80, x = x0 + u * Lv; let y = 0;
        for (let n = 1; n <= 8; n++) y += a[n - 1] * Math.sin(n * Math.PI * u) * Math.cos(2 * Math.PI * (2 + n * 1.5) * idade) / n;
        pts.push([x, Y + A * y, zC(i)]);
      }
      c.l.definir(pts);
      dedos[i].visible = c.casa > 0; if (c.casa > 0) dedos[i].position.set((xT(c.casa) + xT(c.casa - 1)) / 2 + 0.005, Y + 0.004, zC(i));
    });
  });
}
