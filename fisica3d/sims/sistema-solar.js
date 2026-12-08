import { THREE, fmt } from '../comum/lab3d.js';

export const meta = {
  espaco: true, camera: [0, 60, 90], alvo: [0, 0, 0], fov: 45, longe: 20000, mini: [0, 0.1],
  equacoes: ['1ª lei: órbitas elípticas com o Sol num foco', '2ª lei: áreas iguais em tempos iguais', '3ª lei: <i>T</i>² / <i>a</i>³ = 1 ano²/UA³ para todos os planetas', 'Vis-viva: <i>v</i>² = <i>GM</i>(2/<i>r</i> − 1/<i>a</i>)'],
  observar: [
    'Posições calculadas com os elementos orbitais reais (época J2000) — a data começa hoje.',
    'Clique num planeta para acompanhá-lo e ver distância e velocidade.',
    'Mercúrio corre: 48 km/s em média. Netuno se arrasta a 5,4 km/s.',
    'Na escala real de distâncias, os planetas externos ficam muito longe — por isso a escala comprimida.',
    'Os tamanhos dos planetas estão sempre aumentados: em escala real seriam pontos invisíveis.',
  ],
};

// a (UA), e, i (°), L0 média (°), ϖ (°), Ω (°), raio (km), período (anos), textura, cor
const PL = [
  ['Mercúrio', 0.387, 0.2056, 7.0, 252.25, 77.46, 48.33, 2440, 0.2408, '2k_mercury.jpg', 0x9ca3af],
  ['Vênus', 0.723, 0.0068, 3.39, 181.98, 131.6, 76.68, 6052, 0.6152, '2k_venus_atmosphere.jpg', 0xfde68a],
  ['Terra', 1.0, 0.0167, 0.0, 100.46, 102.94, 0, 6371, 1.0, '2k_earth_daymap.jpg', 0x60a5fa],
  ['Marte', 1.524, 0.0934, 1.85, 355.45, 336.04, 49.56, 3390, 1.8809, '2k_mars.jpg', 0xf87171],
  ['Júpiter', 5.203, 0.0484, 1.30, 34.40, 14.75, 100.46, 69911, 11.862, '2k_jupiter.jpg', 0xfdba74],
  ['Saturno', 9.537, 0.0539, 2.49, 49.94, 92.43, 113.67, 58232, 29.457, '2k_saturn.jpg', 0xfde047],
  ['Urano', 19.19, 0.0473, 0.77, 313.23, 170.96, 74.0, 25362, 84.01, '2k_uranus.jpg', 0x67e8f9],
  ['Netuno', 30.07, 0.0086, 1.77, 304.88, 44.97, 131.78, 24622, 164.8, '2k_neptune.jpg', 0x818cf8],
];
const RAD = Math.PI / 180, J2000 = Date.UTC(2000, 0, 1, 12);

export default function (lab) {
  const { cena, painel, medidas } = lab;
  const sol = new THREE.Mesh(new THREE.SphereGeometry(3, 48, 32), new THREE.MeshBasicMaterial({ map: lab.textura('2k_sun.jpg'), color: 0xffe2a8 }));
  cena.add(sol);
  cena.add(new THREE.PointLight(0xffffff, 3, 0, 0));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho(), color: 0xffb347, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.setScalar(16); cena.add(halo);
  let escala = 'comprimida', tamanho = 1, seguir = null;
  const dist = (a) => escala === 'real' ? a * 30 : 14 * Math.sqrt(a) + (a < 1 ? 0 : 0);
  const planetas = PL.map(([nome, a, e, i, L0, w, O, R, T, tex, cor]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshStandardMaterial({ map: lab.textura(tex), roughness: 0.9 }));
    m.userData.nome = nome; cena.add(m);
    if (nome === 'Saturno') {
      const g = new THREE.RingGeometry(1.25, 2.3, 96, 1), uv = g.attributes.uv, pos = g.attributes.position;
      for (let k = 0; k < uv.count; k++) { const r = Math.hypot(pos.getX(k), pos.getY(k)); uv.setXY(k, (r - 1.25) / 1.05, 0.5); }
      const anel = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: lab.textura('2k_saturn_ring_alpha.png'), transparent: true, side: THREE.DoubleSide, roughness: 1 }));
      anel.rotation.x = -Math.PI / 2 + 26.7 * RAD; m.add(anel);
    }
    const orb = lab.linha(null, { cor, largura: 1.2, opacidade: 0.55 });
    const rot = lab.rotulo(nome, '#' + cor.toString(16).padStart(6, '0'), 'pequeno sem-fundo'); cena.add(rot);
    return { nome, a, e, i: i * RAD, L0: L0 * RAD, w: w * RAD, O: O * RAD, R, T, m, orb, rot, cor, pos: new THREE.Vector3(), r: 1 };
  });

  // posição heliocêntrica (UA, eclíptica) após d dias desde J2000
  function posicao(p, d) {
    const M = p.L0 - p.w + 2 * Math.PI * d / (365.25 * p.T);
    let E = M; for (let k = 0; k < 12; k++) E = M + p.e * Math.sin(E);
    const xo = p.a * (Math.cos(E) - p.e), yo = p.a * Math.sqrt(1 - p.e * p.e) * Math.sin(E), om = p.w - p.O;
    const co = Math.cos(om), so = Math.sin(om), cO = Math.cos(p.O), sO = Math.sin(p.O), ci = Math.cos(p.i), si = Math.sin(p.i);
    const x = (cO * co - sO * so * ci) * xo + (-cO * so - sO * co * ci) * yo;
    const y = (sO * co + cO * so * ci) * xo + (-sO * so + cO * co * ci) * yo;
    const z = (so * si) * xo + (co * si) * yo;
    return new THREE.Vector3(x, y, z);
  }
  const paraCena = (v) => { const r = v.length(), k = dist(r) / Math.max(r, 1e-9); return new THREE.Vector3(v.x * k, v.z * k, -v.y * k); };
  function desenharOrbitas() {
    for (const p of planetas) { const pts = []; for (let k = 0; k <= 240; k++) pts.push(paraCena(posicao(p, k / 240 * p.T * 365.25))); p.orb.definir(pts); }
  }

  painel.secao('Tempo');
  const vel = painel.escolha('Velocidade', [[1, '1 dia/s'], [10, '10 dias/s'], [60, '2 meses/s'], [365, '1 ano/s'], [3650, '10 anos/s']], 60);
  painel.botoes([['Hoje', () => { dias = (Date.now() - J2000) / 864e5; }], ['−1 ano', () => { dias -= 365.25; }], ['+1 ano', () => { dias += 365.25; }]]);
  painel.secao('Escalas');
  painel.escolha('Distâncias', [['comprimida', 'Comprimida (√)'], ['real', 'Proporcional']], 'comprimida', (v) => { escala = v; desenharOrbitas(); lab.voar(v === 'real' ? [0, 500, 800] : [0, 60, 90], [0, 0, 0]); });
  painel.escolha('Tamanho dos planetas', [[1, 'Bem aumentado'], [0.3, 'Pouco aumentado']], 1, (v) => { tamanho = v; });
  painel.secao('Acompanhar');
  painel.botoes([['Sol', () => { seguir = null; lab.voar([0, 60, 90], [0, 0, 0]); }], ...planetas.slice(0, 4).map((p) => [p.nome, () => { seguir = p; }])]);
  painel.botoes(planetas.slice(4).map((p) => [p.nome, () => { seguir = p; }]));
  lab.clicavel(planetas.map((p) => p.m), (o) => { seguir = planetas.find((p) => p.m === o || p.m === o.parent) ?? null; });

  medidas.secao('Data');
  const lData = medidas.destaque('');
  medidas.secao('Planeta selecionado');
  const lN = medidas.leitura('Planeta', ''), lr = medidas.leitura('Distância ao Sol', 'UA', 3), lv = medidas.leitura('Velocidade orbital', 'km/s', 1), lt = medidas.leitura('Distância à Terra', 'UA', 2), lk = medidas.leitura('T² / a³', 'ano²/UA³', 3);
  medidas.secao('3ª lei de Kepler');
  const gr = medidas.grafico({ fixo: true, titulo: 'T² × a³ (log-log)', x: 'log a³', y: 'log T²', xMin: -1.5, xMax: 4.6, yMin: -1.5, yMax: 4.6, series: [{ nome: 'reta T² = a³', cor: '#94a3b8', tracejada: true }] });
  gr.definir(0, [[-1.5, -1.5], [4.6, 4.6]]);
  planetas.forEach((p, k) => gr.ponto(k + 1, Math.log10(p.a ** 3), Math.log10(p.T ** 2), '#' + p.cor.toString(16).padStart(6, '0')));

  let dias = (Date.now() - J2000) / 864e5;
  lab.ocultarRelogio();
  desenharOrbitas();
  const terra = planetas[2];
  let seguido = null;
  lab.aoPasso((dt) => { dias += vel.valor * dt; });
  lab.aoQuadro((dt) => {
    for (const p of planetas) {
      const h = posicao(p, dias); p.h = h; p.pos.copy(paraCena(h));
      const s = Math.max(0.25, (escala === 'real' ? 0.5 : 1) * tamanho * (0.35 + 0.42 * Math.log10(p.R / 1000 + 1) * 2.2));
      p.m.scale.setScalar(s); p.m.position.copy(p.pos); p.m.rotation.y += dt * 0.3;
      p.rot.position.copy(p.pos).add(new THREE.Vector3(0, s * 1.6 + 0.6, 0));
    }
    const dt0 = new Date(J2000 + dias * 864e5);
    lData('<b>' + dt0.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }) + '</b>');
    const p = seguir ?? terra;
    const r = p.h.length(), v = 29.78 * Math.sqrt(2 / r - 1 / p.a);
    lN(p.nome); lr(r); lv(v); lt(p === terra ? '—' : p.h.distanceTo(terra.h)); lk(p.T ** 2 / p.a ** 3);
    if (seguir) {
      if (seguido !== seguir) { const sc = seguir.m.scale.x; lab.camera.position.copy(seguir.pos).add(new THREE.Vector3(sc * 3, sc * 2.5, sc * 7)); lab.controles.target.copy(seguir.pos); seguido = seguir; }
      const d = new THREE.Vector3().subVectors(seguir.pos, lab.controles.target);
      lab.controles.target.add(d); lab.camera.position.add(d);
    } else seguido = null;
  });

  function brilho() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,220,150,1)'); g.addColorStop(0.3, 'rgba(255,170,60,0.4)'); g.addColorStop(1, 'rgba(255,140,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
  }
}
