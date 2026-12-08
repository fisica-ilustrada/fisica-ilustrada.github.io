import { THREE, fmt } from '../comum/lab3d.js';

export const meta = {
  camera: [0, 1.75, 1.15], alvo: [0, 0, 0.05], chaoY: -0.05, sombra: 2, grade: 0, mini: [0, 1],
  equacoes: ['Lei de Ohm: <i>U</i> = <i>R</i><i>i</i>', '1ª lei de Kirchhoff (nós): Σ<i>i</i> que entra = Σ<i>i</i> que sai', '2ª lei (malhas): Σ<i>U</i> = 0 numa volta fechada', 'Potência: <i>P</i> = <i>U</i><i>i</i> = <i>R</i><i>i</i>² (brilho da lâmpada)'],
  observar: [
    'Escolha uma peça no painel e clique numa ligação entre dois pinos da placa para colocá-la.',
    'Clique de novo numa bateria para inverter a polaridade; com a "Mão", clique na chave para abrir/fechar.',
    'As bolinhas mostram o sentido convencional da corrente; a velocidade é proporcional à intensidade.',
    'O amperímetro entra EM SÉRIE (resistência quase nula); o voltímetro, EM PARALELO (resistência enorme).',
    'Ligar um fio direto nos polos da bateria é um curto-circuito: corrente enorme e aquecimento!',
  ],
};

const NX = 7, NY = 5, D = 0.25;
const TIPOS = {
  fio: { nome: 'Fio', R: 1e-3 }, resistor: { nome: 'Resistor' }, lampada: { nome: 'Lâmpada (6 V · 3 W)', R: 12 },
  bateria: { nome: 'Bateria' }, chave: { nome: 'Chave' }, amperimetro: { nome: 'Amperímetro', R: 0.01 }, voltimetro: { nome: 'Voltímetro', R: 1e7 },
};

export default function (lab) {
  const { cena, painel, medidas } = lab;
  const placa = lab.malha(new THREE.BoxGeometry(NX * D + 0.1, 0.03, NY * D + 0.1), lab.pbr('compensado', { repetir: [3, 2] })); placa.position.y = -0.015;
  const pos = (i, j) => new THREE.Vector3((i - (NX - 1) / 2) * D, 0, (j - (NY - 1) / 2) * D);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) lab.malha(new THREE.CylinderGeometry(0.012, 0.012, 0.025, 12), lab.mat(0xd4d4d8, { metalness: 0.9, roughness: 0.3 })).position.copy(pos(i, j)).setY(0.012);
  // ligações
  const arestas = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { if (i < NX - 1) arestas.push({ a: j * NX + i, b: j * NX + i + 1 }); if (j < NY - 1) arestas.push({ a: j * NX + i, b: (j + 1) * NX + i }); }
  const alvos = arestas.map((e, k) => {
    const pa = pos(e.a % NX, Math.floor(e.a / NX)), pb = pos(e.b % NX, Math.floor(e.b / NX));
    const m = new THREE.Mesh(new THREE.BoxGeometry(pa.x !== pb.x ? D * 0.7 : 0.06, 0.05, pa.z !== pb.z ? D * 0.7 : 0.06), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0 }));
    m.position.copy(pa).lerp(pb, 0.5).setY(0.03); m.userData.k = k; cena.add(m);
    e.pa = pa; e.pb = pb; e.comp = null; e.obj = null; e.I = 0; e.fase = 0; e.alvo = m;
    return m;
  });
  const NPT = 6, pontos = new THREE.InstancedMesh(new THREE.SphereGeometry(0.008, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfacc15 }), arestas.length * NPT); pontos.frustumCulled = false; cena.add(pontos);

  painel.secao('Peças');
  const ferr = painel.escolha('', Object.entries(TIPOS).map(([k, t]) => [k, t.nome.split(' (')[0]]).concat([['mao', '✋ Mão'], ['apagar', '🗑 Apagar']]), 'fio');
  const Rv = painel.slider('Valor do próximo resistor', { min: 1, max: 100, passo: 1, valor: 10, unidade: 'Ω' });
  const Ev = painel.slider('Tensão da próxima bateria', { min: 1.5, max: 12, passo: 1.5, valor: 6, unidade: 'V' });
  painel.secao('Montagens prontas');
  painel.botoes([['Série', () => pronta('serie')], ['Paralelo', () => pronta('paralelo')], ['Misto', () => pronta('misto')], ['Curto!', () => pronta('curto')], ['Limpar', () => pronta('')]]);
  medidas.secao('Circuito');
  const lP = medidas.leitura('Corrente na bateria', 'A', 3), lPt = medidas.leitura('Potência total', 'W', 2), est = medidas.destaque('');
  const lista = medidas.texto('');

  // ---------------- peças 3D
  function criarObj(e) {
    const g = new THREE.Group(), c = e.comp, dir = new THREE.Vector3().subVectors(e.pb, e.pa), L = dir.length();
    g.position.copy(e.pa).lerp(e.pb, 0.5); g.rotation.y = -Math.atan2(dir.z, dir.x);
    const fio = (x0, x1) => { const m = lab.malha(new THREE.CylinderGeometry(0.004, 0.004, x1 - x0, 8).rotateZ(Math.PI / 2), lab.mat(0xb45309, { metalness: 0.8, roughness: 0.3 }), g); m.position.set((x0 + x1) / 2, 0.025, 0); };
    if (c.tipo === 'fio') fio(-L / 2, L / 2);
    else {
      fio(-L / 2, -0.06); fio(0.06, L / 2);
      if (c.tipo === 'resistor') { const r = lab.malha(new THREE.CapsuleGeometry(0.018, 0.08, 6, 12).rotateZ(Math.PI / 2), lab.mat(0xe7c9a0), g); r.position.y = 0.025; [0x7c2d12, 0x111827, 0xdc2626].forEach((cor, i) => lab.malha(new THREE.CylinderGeometry(0.0195, 0.0195, 0.008, 16).rotateZ(Math.PI / 2), lab.mat(cor), g).position.set(-0.03 + i * 0.02, 0.025, 0)); }
      if (c.tipo === 'lampada') { lab.malha(new THREE.CylinderGeometry(0.02, 0.022, 0.03, 16), lab.mat(0x9ca3af, { metalness: 0.8 }), g).position.y = 0.02; const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 24, 16), new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfacc15, emissiveIntensity: 0, transparent: true, opacity: 0.85 })); b.position.y = 0.065; g.add(b); g.userData.bulbo = b; const l = new THREE.PointLight(0xffd27a, 0, 0.6); l.position.y = 0.07; g.add(l); g.userData.luz = l; fio(-0.06, -0.015); fio(0.015, 0.06); }
      if (c.tipo === 'bateria') { const b = lab.malha(new THREE.CylinderGeometry(0.025, 0.025, 0.11, 20).rotateZ(Math.PI / 2), lab.mat(0x111827, { metalness: 0.3 }), g); b.position.y = 0.03; const t = lab.malha(new THREE.CylinderGeometry(0.0255, 0.0255, 0.03, 20).rotateZ(Math.PI / 2), lab.mat(0xea580c), g); t.position.set(c.s * 0.04, 0.03, 0); lab.malha(new THREE.CylinderGeometry(0.008, 0.008, 0.01, 12).rotateZ(Math.PI / 2), lab.mat(0xd4d4d8, { metalness: 0.9 }), g).position.set(c.s * 0.06, 0.03, 0); const r = lab.rotulo(fmt(c.E, 1) + ' V', '#111827', 'pequeno'); r.position.y = 0.09; g.add(r); }
      if (c.tipo === 'chave') { lab.malha(new THREE.BoxGeometry(0.12, 0.008, 0.04), lab.mat(0x1f2937), g).position.y = 0.004; const al = lab.malha(new THREE.BoxGeometry(0.1, 0.006, 0.012), lab.mat(0xd4d4d8, { metalness: 0.9 }), g); al.geometry.translate(0.05, 0, 0); al.position.set(-0.05, 0.02, 0); g.userData.alavanca = al; }
      if (c.tipo === 'amperimetro' || c.tipo === 'voltimetro') { lab.malha(new THREE.BoxGeometry(0.1, 0.04, 0.07), lab.mat(c.tipo === 'amperimetro' ? 0xdc2626 : 0x2563eb), g).position.y = 0.02; const r = lab.rotulo('', c.tipo === 'amperimetro' ? '#b91c1c' : '#1d4ed8', 'pequeno'); r.position.y = 0.08; g.add(r); g.userData.visor = r; const l = lab.rotulo(c.tipo === 'amperimetro' ? 'A' : 'V', '#ffffff', 'pequeno sem-fundo'); l.position.y = 0.045; g.add(l); }
    }
    cena.add(g); return g;
  }
  function colocar(e, comp) { if (e.obj) cena.remove(e.obj); e.comp = comp; e.obj = comp ? criarObj(e) : null; resolver(); }
  lab.clicavel(alvos, (o) => {
    const e = arestas[o.userData.k], f = ferr.valor;
    if (f === 'apagar') { colocar(e, null); lab.som.clique(0.2); return; }
    if (f === 'mao') { if (e.comp?.tipo === 'chave') { e.comp.fechada = !e.comp.fechada; lab.som.clique(0.4); resolver(); } else if (e.comp?.tipo === 'bateria') { colocar(e, { ...e.comp, s: -e.comp.s }); } return; }
    if (f === 'bateria' && e.comp?.tipo === 'bateria') { colocar(e, { ...e.comp, s: -e.comp.s }); lab.som.clique(0.3); return; }
    colocar(e, { tipo: f, R: f === 'resistor' ? Rv.valor : TIPOS[f].R, E: Ev.valor, s: 1, fechada: true });
    lab.som.clique(0.3);
  });

  // ---------------- solução (análise nodal)
  let curto = false, Pt = 0, Ibat = 0;
  function resolver() {
    const N = NX * NY, A = Array.from({ length: N }, () => new Float64Array(N)), b = new Float64Array(N);
    const G = (a, c, g) => { A[a][a] += g; A[c][c] += g; A[a][c] -= g; A[c][a] -= g; };
    for (let n = 0; n < N; n++) A[n][n] += 1e-9;
    let terra = -1;
    for (const e of arestas) {
      const c = e.comp; if (!c) continue;
      if (c.tipo === 'chave' && !c.fechada) continue;
      if (c.tipo === 'bateria') { const r = 0.05, J = c.E / r; G(e.a, e.b, 1 / r); const mais = c.s > 0 ? e.b : e.a, menos = c.s > 0 ? e.a : e.b; b[mais] += J; b[menos] -= J; if (terra < 0) terra = menos; }
      else G(e.a, e.b, 1 / (c.tipo === 'chave' ? 1e-3 : c.R));
    }
    if (terra >= 0) { A[terra].fill(0); A[terra][terra] = 1; b[terra] = 0; }
    // eliminação de Gauss
    const M = A.map((r, i) => [...r, b[i]]);
    for (let i = 0; i < N; i++) { let p = i; for (let k = i + 1; k < N; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k; [M[i], M[p]] = [M[p], M[i]]; const d = M[i][i] || 1e-30; for (let k = i + 1; k < N; k++) { const f = M[k][i] / d; if (f) for (let c2 = i; c2 <= N; c2++) M[k][c2] -= f * M[i][c2]; } }
    const V = new Float64Array(N); for (let i = N - 1; i >= 0; i--) { let s = M[i][N]; for (let k = i + 1; k < N; k++) s -= M[i][k] * V[k]; V[i] = s / (M[i][i] || 1e-30); }
    curto = false; Pt = 0; Ibat = 0;
    const linhas = [];
    for (const e of arestas) {
      const c = e.comp; e.I = 0; if (!c) continue;
      const U = V[e.a] - V[e.b];
      if (c.tipo === 'bateria') { e.I = (U + c.s * c.E) / 0.05; Ibat = Math.max(Ibat, Math.abs(e.I)); if (Math.abs(e.I) > 20) curto = true; Pt += c.E * Math.abs(e.I); }
      else if (!(c.tipo === 'chave' && !c.fechada)) e.I = U / (c.tipo === 'chave' ? 1e-3 : c.R);
      e.U = U;
      if (c.tipo === 'lampada' || c.tipo === 'resistor') linhas.push(`${c.tipo === 'lampada' ? '💡' : '▭'} ${c.tipo === 'resistor' ? fmt(c.R, 0) + ' Ω' : 'lâmpada'}: ${fmt(Math.abs(U), 2)} V · ${fmt(Math.abs(e.I), 3)} A · ${fmt(U * e.I, 2)} W`);
    }
    lista('<small>' + (linhas.join('<br>') || 'Monte um circuito fechado com uma bateria.') + '</small>');
    lP(Ibat); lPt(Pt);
    est(curto ? 'CURTO-CIRCUITO! Corrente enorme: a bateria esquenta e pode estragar' : Ibat > 1e-4 ? 'Circuito fechado' : 'Circuito aberto: não há corrente', curto ? 'alerta' : Ibat > 1e-4 ? 'ok' : '');
  }
  // ---------------- montagens prontas
  const k = (i, j, h) => arestas.findIndex((e) => e.a === j * NX + i && e.b === (h ? j * NX + i + 1 : (j + 1) * NX + i));
  function pronta(nome) {
    arestas.forEach((e) => colocar(e, null));
    const P = (i, j, h, tipo, extra = {}) => { const e = arestas[k(i, j, h)]; colocar(e, { tipo, R: TIPOS[tipo].R ?? 10, E: 6, s: 1, fechada: true, ...extra }); };
    if (!nome) return;
    if (nome === 'serie') {
      P(1, 1, false, 'bateria', { s: -1 }); P(1, 2, false, 'fio');
      P(1, 1, true, 'fio'); P(2, 1, true, 'lampada'); P(3, 1, true, 'amperimetro'); P(4, 1, true, 'lampada');
      P(5, 1, false, 'fio'); P(5, 2, false, 'fio');
      P(1, 3, true, 'fio'); P(2, 3, true, 'chave'); P(3, 3, true, 'fio'); P(4, 3, true, 'fio');
      P(2, 0, false, 'fio'); P(2, 0, true, 'voltimetro'); P(3, 0, false, 'fio');
    }
    if (nome === 'paralelo') {
      P(1, 1, false, 'bateria', { s: -1 });
      P(1, 1, true, 'amperimetro'); P(2, 1, true, 'fio'); P(3, 1, true, 'fio');
      P(1, 2, true, 'fio'); P(2, 2, true, 'fio'); P(3, 2, true, 'fio');
      P(2, 1, false, 'lampada'); P(3, 1, false, 'lampada'); P(4, 1, false, 'voltimetro');
    }
    if (nome === 'misto') {
      P(1, 1, false, 'bateria', { s: -1, E: 9 }); P(1, 1, true, 'lampada'); P(2, 1, true, 'fio');
      P(1, 2, true, 'fio'); P(2, 2, true, 'fio');
      P(2, 1, false, 'resistor', { R: 20 }); P(3, 1, false, 'lampada');
    }
    if (nome === 'curto') {
      P(2, 1, false, 'bateria', { s: -1 }); P(2, 1, true, 'fio'); P(3, 1, false, 'lampada'); P(2, 2, true, 'fio');
      P(1, 1, true, 'fio'); P(1, 1, false, 'fio'); P(1, 2, true, 'fio');
    }
    lab.pausar(false);
  }
  pronta('serie');
  const Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), U1 = new THREE.Vector3(1, 1, 1), FORA = new THREE.Vector3(0, -9, 0), P0 = new THREE.Vector3();
  const zumbido = lab.som.continuo('tom', { forma: 'sawtooth' });
  lab.aoQuadro((dt, t) => {
    arestas.forEach((e, ke) => {
      e.fase = (e.fase + Math.max(-3, Math.min(3, e.I * 2)) * dt) % 1;
      for (let n = 0; n < NPT; n++) {
        let u = (n / NPT + e.fase) % 1; if (u < 0) u += 1;
        const vis = e.comp && Math.abs(e.I) > 1e-4;
        Mx.compose(vis ? P0.copy(e.pa).lerp(e.pb, u).setY(0.045) : FORA, Q, U1); pontos.setMatrixAt(ke * NPT + n, Mx);
      }
      const o = e.obj; if (!o) return;
      if (o.userData.bulbo) { const P = Math.abs(e.U * e.I), f = Math.min(1.5, P / 3); o.userData.bulbo.material.emissiveIntensity = f * 3; o.userData.luz.intensity = f * 1.5; }
      if (o.userData.alavanca) o.userData.alavanca.rotation.z = e.comp.fechada ? 0 : 0.5;
      if (o.userData.visor) o.userData.visor.texto(e.comp.tipo === 'amperimetro' ? fmt(Math.abs(e.I), 3) + ' A' : fmt(Math.abs(e.U), 2) + ' V');
    });
    pontos.instanceMatrix.needsUpdate = true;
    zumbido.set(curto ? 0.06 : 0, 100);
    alvos.forEach((m) => { m.material.opacity = 0; });
  });
}
