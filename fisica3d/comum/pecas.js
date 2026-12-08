// Peças 3D reutilizáveis pelas simulações.
import { THREE } from './lab3d.js';

const sombra = (o) => { o.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };

export function mesa(lab, { larg = 2, prof = 1, alt = 0.8, esp = 0.05, pai = lab.cena } = {}) {
  const g = new THREE.Group();
  const tampo = new THREE.Mesh(new THREE.BoxGeometry(larg, esp, prof), lab.pbr('madeira', { repetir: [larg / 1.5, prof / 1.5] }));
  tampo.position.y = alt - esp / 2;
  g.add(tampo);
  const pernaMat = lab.pbr('madeiraEscura', { repetir: [0.2, 1] });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.06, alt - esp, 0.06), pernaMat);
    p.position.set(sx * (larg / 2 - 0.08), (alt - esp) / 2, sz * (prof / 2 - 0.08));
    g.add(p);
  }
  g.topo = alt;
  pai.add(sombra(g));
  return g;
}

export function bloco(lab, tam = 0.3, cor = 0x2563eb, rotulo = null, pai = lab.cena) {
  const [w, h, d] = Array.isArray(tam) ? tam : [tam, tam, tam];
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lab.mat(cor, { roughness: 0.4, metalness: 0.1 }));
  sombra(m);
  if (rotulo != null) {
    m.etiqueta = lab.rotulo(rotulo, null, 'pequeno');
    m.etiqueta.position.y = h / 2 + 0.12;
    m.add(m.etiqueta);
  }
  pai.add(m);
  return m;
}

// mola de comprimento 1 ao longo de −y (topo em y = 0); use .comprimento(L)
export function mola(lab, { raio = 0.06, espiras = 14, fio = 0.008, cor = 0x94a3b8, pai = lab.cena } = {}) {
  const pts = [];
  const n = espiras * 32;
  for (let i = 0; i <= n; i++) { const u = i / n, a = u * espiras * Math.PI * 2; pts.push(new THREE.Vector3(raio * Math.cos(a), -u, raio * Math.sin(a))); }
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, fio, 6), lab.mat(cor, { metalness: 0.9, roughness: 0.25 }));
  m.castShadow = true;
  m.comprimento = (L) => { m.scale.y = Math.max(L, 0.001); };
  pai.add(m);
  return m;
}

// mola horizontal entre dois pontos (eixo x)
export function molaEntre(lab, opts = {}) {
  const m = mola(lab, opts);
  m.entre = (a, b) => {
    const d = new THREE.Vector3().subVectors(b, a), L = d.length();
    m.position.copy(a);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize());
    m.scale.y = Math.max(L, 0.001);
  };
  return m;
}

export function polia(lab, raio = 0.12, { cor = 0x64748b, esp = 0.04, pai = lab.cena } = {}) {
  const g = new THREE.Group();
  const roda = new THREE.Group();
  g.add(roda);
  const disco = new THREE.Mesh(new THREE.CylinderGeometry(raio, raio, esp, 40), lab.mat(cor, { metalness: 0.7, roughness: 0.3 }));
  disco.rotation.x = Math.PI / 2;
  roda.add(disco);
  const sulco = new THREE.Mesh(new THREE.TorusGeometry(raio, esp * 0.3, 8, 40), lab.mat(0x334155, { metalness: 0.5 }));
  roda.add(sulco);
  for (let k = 0; k < 4; k++) {
    const raioV = new THREE.Mesh(new THREE.BoxGeometry(raio * 1.6, raio * 0.12, esp * 1.1), lab.mat(0x475569));
    raioV.rotation.z = k * Math.PI / 4;
    roda.add(raioV);
  }
  const eixo = new THREE.Mesh(new THREE.CylinderGeometry(raio * 0.15, raio * 0.15, esp * 2.2, 16), lab.mat(0xe2e8f0, { metalness: 0.9 }));
  eixo.rotation.x = Math.PI / 2;
  g.add(eixo);
  g.girar = (a) => { roda.rotation.z = a; };
  g.raio = raio;
  pai.add(sombra(g));
  return g;
}

export function tanque(lab, { larg = 0.6, alt = 0.6, prof = 0.4, nivel = 0.4, cor = 0x38bdf8, pai = lab.cena } = {}) {
  const g = new THREE.Group();
  const vidro = new THREE.Mesh(new THREE.BoxGeometry(larg, alt, prof), new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.14, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
  vidro.position.y = alt / 2;
  vidro.add(new THREE.LineSegments(new THREE.EdgesGeometry(vidro.geometry), new THREE.LineBasicMaterial({ color: 0x94a3b8 })));
  const liq = new THREE.Mesh(new THREE.BoxGeometry(larg * 0.995, 1, prof * 0.995), new THREE.MeshPhysicalMaterial({ color: cor, transparent: true, opacity: 0.45, roughness: 0.1, depthWrite: false }));
  g.add(vidro, liq);
  g.liquido = liq;
  g.nivel = (h) => { liq.visible = h > 0.001; liq.scale.y = Math.max(h, 0.001); liq.position.y = h / 2; };
  g.nivel(nivel);
  pai.add(g);
  return g;
}

export function pessoa(lab, cor = 0x2563eb, { altura = 1.7, pai = lab.cena } = {}) {
  const g = new THREE.Group();
  const k = altura / 1.7;
  const pele = lab.mat(0xf2c19b, { roughness: 0.7 }), roupa = lab.mat(cor, { roughness: 0.6 }), calca = lab.mat(0x334155, { roughness: 0.7 });
  const tronco = new THREE.Mesh(new THREE.CapsuleGeometry(0.17 * k, 0.45 * k, 6, 12), roupa); tronco.position.y = 1.15 * k;
  const cabeca = new THREE.Mesh(new THREE.SphereGeometry(0.12 * k, 20, 14), pele); cabeca.position.y = 1.58 * k;
  g.add(tronco, cabeca);
  for (const s of [-1, 1]) {
    const perna = new THREE.Mesh(new THREE.CapsuleGeometry(0.07 * k, 0.6 * k, 4, 8), calca); perna.position.set(0.09 * s * k, 0.42 * k, 0);
    const braco = new THREE.Mesh(new THREE.CapsuleGeometry(0.05 * k, 0.5 * k, 4, 8), roupa); braco.position.set(0.24 * s * k, 1.12 * k, 0);
    g.add(perna, braco);
    g[s < 0 ? 'bracoE' : 'bracoD'] = braco;
  }
  pai.add(sombra(g));
  return g;
}

export function suporte(lab, { alt = 1.2, base = 0.5, pai = lab.cena } = {}) {
  const g = new THREE.Group();
  const metal = lab.mat(0x475569, { metalness: 0.7, roughness: 0.35 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(base, 0.04, base * 0.6), lab.mat(0x1f2937));
  b.position.y = 0.02;
  const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, alt, 12), metal);
  haste.position.set(-base / 2 + 0.06, alt / 2, 0);
  const braco = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, base * 0.7, 12), metal);
  braco.rotation.z = Math.PI / 2;
  braco.position.set(-base / 2 + 0.06 + base * 0.35, alt - 0.02, 0);
  g.add(b, haste, braco);
  g.ponta = new THREE.Vector3(-base / 2 + 0.06 + base * 0.7, alt - 0.02, 0);
  pai.add(sombra(g));
  return g;
}

// textura em canvas com texto/escala (para mostradores e placas)
export function texturaCanvas(w, h, desenhar) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  desenhar(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.redesenhar = (f) => { f(cv.getContext('2d'), w, h); t.needsUpdate = true; };
  return t;
}

// mostrador analógico (balança, manômetro, voltímetro): retorna grupo com .valor(v)
export function mostrador(lab, { min = 0, max = 100, unidade = '', raio = 0.18, divisoes = 10, cor = 0xf8fafc, pai = lab.cena } = {}) {
  const g = new THREE.Group();
  const tex = texturaCanvas(512, 512, (c, W) => {
    c.fillStyle = '#f8fafc'; c.beginPath(); c.arc(W / 2, W / 2, W / 2, 0, 7); c.fill();
    c.strokeStyle = '#0f172a'; c.fillStyle = '#0f172a'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i <= divisoes * 5; i++) {
      const a = Math.PI * 0.75 + i / (divisoes * 5) * Math.PI * 1.5, R = W * 0.44, L = i % 5 ? 14 : 30;
      c.lineWidth = i % 5 ? 2 : 4;
      c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * R, W / 2 + Math.sin(a) * R); c.lineTo(W / 2 + Math.cos(a) * (R - L), W / 2 + Math.sin(a) * (R - L)); c.stroke();
      if (i % 5 === 0) { c.font = 'bold 34px Segoe UI'; const v = min + (max - min) * i / (divisoes * 5); c.fillText(+v.toFixed(2), W / 2 + Math.cos(a) * (R - 62), W / 2 + Math.sin(a) * (R - 62)); }
    }
    c.font = '30px Segoe UI'; c.fillText(unidade, W / 2, W * 0.72);
  });
  const face = new THREE.Mesh(new THREE.CircleGeometry(raio, 64), new THREE.MeshBasicMaterial({ map: tex }));
  const caixa = new THREE.Mesh(new THREE.CylinderGeometry(raio * 1.08, raio * 1.08, raio * 0.3, 48), lab.mat(0x1f2937));
  caixa.rotation.x = Math.PI / 2; caixa.position.z = -raio * 0.16;
  const agulha = new THREE.Mesh(new THREE.BoxGeometry(raio * 0.05, raio * 0.85, raio * 0.02), lab.mat(0xdc2626));
  agulha.geometry.translate(0, raio * 0.4, 0);
  agulha.position.z = 0.003;
  g.add(caixa, face, agulha);
  g.valor = (v) => { const u = THREE.MathUtils.clamp((v - min) / (max - min), -0.02, 1.02); agulha.rotation.z = Math.PI * 0.75 - u * Math.PI * 1.5 + Math.PI; agulha.rotation.z = -(u - 0.5) * Math.PI * 1.5; };
  pai.add(g);
  return g;
}
