import { THREE, fmt } from '../comum/lab3d.js';

export const meta = {
  camera: [0.3, 0.24, 0.38], alvo: [0, 0.14, 0], sombra: 0.8, grade: 0, perto: 0.005, mini: [0, 1.3],
  equacoes: ['Ciclo de Otto: admissão → compressão → explosão/expansão → escape', 'Compressão e expansão adiabáticas: <i>p</i><i>V</i><sup>γ</sup> = constante (γ = 1,4)', 'Rendimento ideal: η = 1 − 1/<i>r</i><sup>γ−1</sup> (<i>r</i> = taxa de compressão)', 'Trabalho por ciclo = área dentro da curva no diagrama <i>p</i> × <i>V</i>'],
  observar: [
    'Cada ciclo leva DUAS voltas do virabrequim: só um tempo em quatro produz trabalho.',
    'As válvulas são abertas por cames que giram na metade da rotação do virabrequim.',
    'A vela solta a faísca um pouco antes do pistão chegar ao topo.',
    'Aumentar a taxa de compressão aumenta o rendimento — até o combustível detonar sozinho (batida de pino).',
    'A área amarela no diagrama p × V é o trabalho útil de cada ciclo.',
  ],
};

export default function (lab) {
  const { cena, painel, medidas } = lab;
  const r = 0.035, Lb = 0.11, D = 0.07, A = Math.PI * D * D / 4;
  const Ycil = 0.1155; // base do cilindro (cabeçote a 8 mm do pistão no PMS)
  const metal = lab.mat(0x94a3b8, { metalness: 0.85, roughness: 0.3 });
  const bloco = new THREE.Mesh(new THREE.CylinderGeometry(D / 2 + 0.008, D / 2 + 0.008, 0.11, 48, 1, true, Math.PI * 0.25, Math.PI * 1.5), lab.mat(0x475569, { metalness: 0.5, roughness: 0.5, side: THREE.DoubleSide }));
  bloco.position.y = Ycil + 0.055; cena.add(bloco);
  const cabecote = lab.malha(new THREE.BoxGeometry(0.11, 0.02, 0.09), lab.mat(0x334155, { metalness: 0.5 })); cabecote.position.y = Ycil + 0.12;
  const gas = new THREE.Mesh(new THREE.CylinderGeometry(D / 2 - 0.001, D / 2 - 0.001, 1, 40), new THREE.MeshStandardMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.5, emissive: 0x000000, depthWrite: false })); cena.add(gas);
  const pistao = lab.malha(new THREE.CylinderGeometry(D / 2 - 0.0015, D / 2 - 0.0015, 0.035, 40), metal);
  for (const dy of [0.008, 0.002]) lab.malha(new THREE.TorusGeometry(D / 2 - 0.0015, 0.001, 6, 40).rotateX(Math.PI / 2), lab.mat(0x1f2937), pistao).position.y = dy;
  const biela = lab.malha(new THREE.BoxGeometry(0.012, 1, 0.008), lab.mat(0x64748b, { metalness: 0.8 }));
  const vira = new THREE.Group(); vira.position.set(0, 0, 0); cena.add(vira);
  vira.position.y = 0.05;
  lab.malha(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 16).rotateX(Math.PI / 2), metal, vira);
  for (const z of [-0.012, 0.012]) { const c = lab.malha(new THREE.BoxGeometry(0.02, r + 0.02, 0.006), lab.mat(0x475569, { metalness: 0.7 }), vira); c.position.set(0, r / 2, z); }
  lab.malha(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 24).rotateX(Math.PI / 2), lab.mat(0x1f2937, { metalness: 0.6 }), vira).position.set(0, -0.01, 0.025);
  const volante = lab.malha(new THREE.CylinderGeometry(0.07, 0.07, 0.012, 48).rotateX(Math.PI / 2), lab.mat(0x334155, { metalness: 0.7 }), vira); volante.position.z = 0.055;
  lab.malha(new THREE.BoxGeometry(0.01, 0.06, 0.013), lab.mat(0xfacc15), volante).position.y = 0.035;
  // válvulas (admissão à esquerda, escape à direita)
  const valv = [-1, 1].map((s) => { const g = new THREE.Group(); lab.malha(new THREE.CylinderGeometry(0.012, 0.012, 0.003, 24), metal, g); lab.malha(new THREE.CylinderGeometry(0.0025, 0.0025, 0.06, 8), metal, g).position.y = 0.03; g.position.set(s * 0.018, Ycil + 0.108, 0); g.rotation.z = -s * 0.15; cena.add(g); return g; });
  const vela = lab.malha(new THREE.CylinderGeometry(0.005, 0.005, 0.04, 12), lab.mat(0xf8fafc)); vela.position.set(0, Ycil + 0.13, 0.012);
  const faisca = new THREE.PointLight(0x93c5fd, 0, 0.2); faisca.position.set(0, Ycil + 0.105, 0.012); cena.add(faisca);
  const tubos = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 16), lab.mat(s < 0 ? 0x2563eb : 0x57534e, { metalness: 0.5 })); m.rotation.z = s * 1.1; m.position.set(s * 0.06, Ycil + 0.135, 0); cena.add(m); return m; });
  const rots = [['admissão', '#2563eb', -0.11], ['escape', '#57534e', 0.11]].map(([t, c, x]) => { const r = lab.rotulo(t, c, 'pequeno'); r.position.set(x, Ycil + 0.17, 0); cena.add(r); return r; });
  const rTempo = lab.rotulo('', '#111827', 'grande'); rTempo.position.set(0, Ycil + 0.21, 0); cena.add(rTempo);

  painel.secao('Motor');
  const rpm = painel.slider('Rotação (câmera lenta)', { min: 5, max: 200, passo: 5, valor: 30, unidade: 'rpm' });
  const rc = painel.slider('Taxa de compressão r', { min: 6, max: 14, passo: 0.5, valor: 10, formato: (v) => fmt(v, 1) + ' : 1' }, () => lab.reiniciar());
  painel.caixa('Gás colorido', true, (v) => { gas.visible = v; });
  medidas.secao('Agora');
  const lt = medidas.destaque(''), lang = medidas.leitura('Ângulo do virabrequim', '°', 0), lp = medidas.leitura('Pressão', 'bar', 1), lTg = medidas.leitura('Temperatura do gás', '°C', 0);
  medidas.secao('Ciclo');
  const leta = medidas.leitura('Rendimento ideal (Otto)', '%', 1);
  const gr = medidas.grafico({ fixo: true, titulo: 'Diagrama p × V', x: 'V (cm³)', y: 'p (bar)', xMin: 0, xMax: 320, yMin: 0, yMax: 130, series: [{ nome: 'ciclo', cor: '#ea580c' }] });
  const ronco = lab.som.continuo('motor', {});
  const g = 1.4, Vd = A * 2 * r;
  let Vc, ang = 0, ultimo = -1;
  const xPist = (th) => r * Math.cos(th) + Math.sqrt(Lb * Lb - (r * Math.sin(th)) ** 2); // th = 0 no PMS
  const volume = (th) => Vc + A * (r + Lb - xPist(th));
  function estado(th) {
    const a = ((th % (4 * Math.PI)) + 4 * Math.PI) % (4 * Math.PI), V = volume(a), V1 = Vc + Vd;
    const T1 = 300, p1 = 1, fator = 3.2;
    if (a < Math.PI) return { tempo: 1, nome: '1º tempo: ADMISSÃO', p: p1, T: T1, V, cor: 0x60a5fa };
    if (a < 2 * Math.PI) { const p = p1 * (V1 / V) ** g; return { tempo: 2, nome: '2º tempo: COMPRESSÃO', p, T: T1 * (V1 / V) ** (g - 1), V, cor: 0x3b82f6 }; }
    if (a < 3 * Math.PI) { const p3 = p1 * (V1 / Vc) ** g * fator; const p = p3 * (Vc / V) ** g; return { tempo: 3, nome: '3º tempo: EXPLOSÃO E EXPANSÃO', p, T: T1 * (V1 / Vc) ** (g - 1) * fator * (Vc / V) ** (g - 1), V, cor: 0xf97316 }; }
    return { tempo: 4, nome: '4º tempo: ESCAPE', p: 1.05, T: 600, V, cor: 0x78716c };
  }
  function desenharCiclo() { const c = []; for (let k = 0; k <= 720; k += 2) { const e = estado(k * Math.PI / 180); c.push([e.V * 1e6, e.p]); } gr.definir(0, c); }
  lab.aoReiniciar(() => { Vc = Vd / (rc.valor - 1); ang = 0; desenharCiclo(); });
  lab.aoPasso((dt) => { ang += rpm.valor / 60 * 2 * Math.PI * dt; });
  lab.aoQuadro(() => {
    const th = ang, e = estado(th), a = ((th % (4 * Math.PI)) + 4 * Math.PI) % (4 * Math.PI);
    vira.rotation.z = -th;
    const pino = new THREE.Vector3(r * Math.sin(th), vira.position.y + r * Math.cos(th), 0.0);
    const yPist = vira.position.y + xPist(th);
    pistao.position.set(0, yPist, 0);
    const meio = pino.clone().add(new THREE.Vector3(0, yPist, 0)).multiplyScalar(0.5); biela.position.copy(meio); biela.scale.y = Lb; biela.rotation.z = Math.atan2(pino.x, yPist - pino.y);
    const topoPist = yPist + 0.0175, teto = Ycil + 0.105;
    gas.scale.y = Math.max(0.001, teto - topoPist); gas.position.y = (teto + topoPist) / 2;
    gas.material.color.setHex(e.cor); gas.material.emissive.setHex(e.tempo === 3 ? 0x7c2d12 : 0); gas.material.emissiveIntensity = e.tempo === 3 ? Math.max(0, 1 - (a - 2 * Math.PI) / Math.PI) * 2 : 0;
    // cames: abertura senoidal durante admissão e escape
    const abre = (ini) => { const u = (a - ini) / Math.PI; return u > 0 && u < 1 ? Math.sin(u * Math.PI) * 0.008 : 0; };
    valv[0].position.y = Ycil + 0.108 - abre(0); valv[1].position.y = Ycil + 0.108 - abre(3 * Math.PI);
    const ciclo = Math.floor(th / (4 * Math.PI));
    if (a > 2 * Math.PI - 0.15 && a < 2 * Math.PI + 0.3) { faisca.intensity = 2; if (ultimo !== ciclo) { ultimo = ciclo; lab.som.impacto(0.25 + rpm.valor / 400, 'metal'); } } else faisca.intensity = 0;
    rTempo.texto(e.nome.split(': ')[1]);
    lt(e.nome, e.tempo === 3 ? 'alerta' : ''); lang(((th * 180 / Math.PI) % 720)); lp(e.p); lTg(e.T - 273);
    leta((1 - 1 / rc.valor ** (g - 1)) * 100);
    gr.ponto(1, e.V * 1e6, e.p, '#dc2626');
    ronco.set(Math.min(0.12, rpm.valor / 800), 30 + rpm.valor * 0.6);
  });
}
