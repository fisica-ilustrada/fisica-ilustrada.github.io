import { THREE, fmt } from '../comum/lab3d.js';
import { texturaCanvas } from '../comum/pecas.js';

export const meta = {
  camera: [0.5, 1.0, 1.5], alvo: [0.35, 0.4, 0], sombra: 1.5, grade: 0, mini: [0, 0.2],
  equacoes: ['Atenuação: <i>I</i> = <i>I</i><sub>0</sub> e<sup>−μ<i>x</i></sup>', 'Osso (cálcio) absorve muito mais que músculo e gordura: μ<sub>osso</sub> ≫ μ<sub>tecido</sub>', 'Tensão do tubo maior → raios X mais energéticos e penetrantes (menos contraste)', 'Tomografia: muitas projeções em ângulos diferentes → reconstrução da fatia (retroprojeção filtrada)'],
  observar: [
    'Na radiografia, os ossos aparecem claros: absorvem os raios X e o detector recebe menos.',
    'O anel de metal é quase opaco: aparece totalmente branco.',
    'Aumentando a tensão do tubo, tudo fica mais transparente e o contraste diminui.',
    'Na tomografia, o tubo gira em volta do paciente; cada ângulo dá uma linha do sinograma.',
    'Somando as projeções "espalhadas de volta" (com um filtro), a imagem da fatia aparece.',
  ],
};

export default function (lab) {
  const { cena, painel, medidas } = lab;
  lab.hMax = 1 / 60;
  // ---------------- radiografia
  const grpR = new THREE.Group(); cena.add(grpR);
  const tubo = lab.malha(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 24).rotateZ(Math.PI / 2), lab.mat(0x475569, { metalness: 0.7 }), grpR); tubo.position.set(0, 1.25, 0);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.05, 4, 1, true).rotateY(Math.PI / 4), new THREE.MeshBasicMaterial({ color: 0xc4b5fd, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false })); cone.position.set(0, 0.66, 0); grpR.add(cone);
  const S = new THREE.Vector3(0, 1.18, 0), DW = 0.5, NPIX = 96;
  const tex = texturaCanvas(NPIX, NPIX, (c) => { c.fillStyle = '#111'; c.fillRect(0, 0, NPIX, NPIX); }); tex.magFilter = THREE.LinearFilter;
  const det = new THREE.Mesh(new THREE.PlaneGeometry(DW, DW), new THREE.MeshBasicMaterial({ map: tex })); det.rotation.x = -Math.PI / 2; det.position.set(0, 0.051, 0); grpR.add(det);
  lab.malha(new THREE.BoxGeometry(DW + 0.04, 0.05, DW + 0.04), lab.mat(0x1f2937), grpR).position.y = 0.025;
  const monitor = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshBasicMaterial({ map: tex })); monitor.position.set(0.75, 0.55, -0.2); monitor.rotation.y = -0.5; grpR.add(monitor);
  lab.malha(new THREE.BoxGeometry(0.66, 0.66, 0.03), lab.mat(0x111827), grpR).position.set(0.75 + 0.015 * Math.sin(0.5), 0.55, -0.2 - 0.016); grpR.children[grpR.children.length - 1].rotation.y = -0.5;
  const rMon = lab.rotulo('imagem no detector', '#334155', 'pequeno'); rMon.position.set(0.75, 0.92, -0.2); grpR.add(rMon);
  // mão: cápsulas (a, b, raio do osso, raio do tecido)
  const segs = [];
  const dedo = (x0, z0, ang, Ls) => { let p = new THREE.Vector3(x0, 0.12, z0); const d = new THREE.Vector3(Math.sin(ang), 0, -Math.cos(ang)); for (const L of Ls) { const q = p.clone().addScaledVector(d, L); segs.push([p.clone(), q.clone(), 0.009, 0.019]); p = q.addScaledVector(d, 0.006); } };
  for (let k = 0; k < 4; k++) { const x = -0.06 + k * 0.04; segs.push([new THREE.Vector3(x * 0.6, 0.12, 0.12), new THREE.Vector3(x, 0.12, 0.02), 0.008, 0.024]); dedo(x, 0.0, (k - 1.5) * 0.06, [0.05, 0.03, 0.022]); }
  segs.push([new THREE.Vector3(-0.07, 0.12, 0.12), new THREE.Vector3(-0.11, 0.12, 0.05), 0.01, 0.024]); dedo(-0.115, 0.04, -0.6, [0.04, 0.03]);
  segs.push([new THREE.Vector3(-0.03, 0.12, 0.2), new THREE.Vector3(-0.03, 0.12, 0.13), 0.022, 0.05], [new THREE.Vector3(0.03, 0.12, 0.2), new THREE.Vector3(0.03, 0.12, 0.13), 0.018, 0.05]);
  const pele = lab.mat(0xf2c19b, { roughness: 0.7, transparent: true, opacity: 0.85 });
  segs.forEach(([a, b, , rt]) => { const L = a.distanceTo(b); const m = new THREE.Mesh(new THREE.CapsuleGeometry(rt, L, 6, 12), pele); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); m.castShadow = true; grpR.add(m); });
  const anelC = new THREE.Vector3(0.0208, 0.12, -0.025); const anel = lab.malha(new THREE.TorusGeometry(0.021, 0.004, 8, 24), lab.mat(0xfacc15, { metalness: 1, roughness: 0.2 }), grpR); anel.position.copy(anelC); anel.rotation.x = 0.05;
  const SG = segs.map(([a, b, ro, rt]) => { const ab = b.clone().sub(a); return [a.x, a.y, a.z, ab.x, ab.y, ab.z, ab.lengthSq(), ro * ro, rt * rt]; });
  const d2Seg = (px, py, pz, g) => { const wx = px - g[0], wy = py - g[1], wz = pz - g[2]; let t = (wx * g[3] + wy * g[4] + wz * g[5]) / g[6]; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = wx - t * g[3], dy = wy - t * g[4], dz = wz - t * g[5]; return dx * dx + dy * dy + dz * dz; };
  // ---------------- tomografia
  const grpT = new THREE.Group(); cena.add(grpT); grpT.visible = false;
  const gantry = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 24, 64), lab.mat(0xf1f5f9, { roughness: 0.4 })); gantry.position.set(0, 0.5, 0); grpT.add(gantry);
  const rotor = new THREE.Group(); rotor.position.copy(gantry.position); grpT.add(rotor);
  lab.malha(new THREE.BoxGeometry(0.08, 0.06, 0.08), lab.mat(0x475569), rotor).position.set(0, 0.36, 0);
  lab.malha(new THREE.BoxGeometry(0.3, 0.03, 0.08), lab.mat(0x1f2937), rotor).position.set(0, -0.36, 0);
  const feixe = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xc4b5fd, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })); feixe.rotation.z = Math.PI; rotor.add(feixe);
  const cabeca = new THREE.Mesh(new THREE.SphereGeometry(0.13, 32, 24), lab.mat(0xf2c19b)); cabeca.scale.set(1, 1.15, 1.2); cabeca.position.set(0, 0.5, 0); grpT.add(cabeca);
  const maca = lab.malha(new THREE.BoxGeometry(0.4, 0.04, 1.4), lab.mat(0x94a3b8), grpT); maca.position.set(0, 0.33, 0.6);
  const N = 96, NA = 90;
  const fantasma = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i - N / 2) / (N / 2), y = (j - N / 2) / (N / 2); const e = (x / 0.8) ** 2 + (y / 0.95) ** 2; let v = 0; if (e < 1) v = e > 0.82 ? 1.0 : 0.25; if ((x - 0.25) ** 2 + (y + 0.2) ** 2 < 0.012) v = 0.6; if ((x + 0.3) ** 2 + (y - 0.15) ** 2 < 0.02) v = 0.1; if (x * x + (y - 0.45) ** 2 < 0.006) v = 0.8; fantasma[j * N + i] = v; }
  const sino = new Float32Array(NA * N), recon = new Float32Array(N * N);
  const tSino = texturaCanvas(N, NA, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, N, NA); }), tRec = texturaCanvas(N, N, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, N, N); });
  const painelS = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.42), new THREE.MeshBasicMaterial({ map: tSino })); painelS.position.set(-0.75, 0.75, -0.3); grpT.add(painelS);
  const painelR = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.45), new THREE.MeshBasicMaterial({ map: tRec })); painelR.position.set(0.75, 0.75, -0.3); grpT.add(painelR);
  const rS = lab.rotulo('sinograma', '#334155', 'pequeno'); rS.position.set(-0.75, 1.02, -0.3); grpT.add(rS);
  const rR = lab.rotulo('reconstrução', '#334155', 'pequeno'); rR.position.set(0.75, 1.02, -0.3); grpT.add(rR);

  painel.secao('Exame');
  const modo = painel.escolha('', [['rad', 'Radiografia da mão'], ['tc', 'Tomografia da cabeça']], 'rad', (v) => { grpR.visible = v === 'rad'; grpT.visible = v === 'tc'; lab.voar(v === 'rad' ? [0.5, 1.0, 1.5] : [0.2, 1.0, 1.9], v === 'rad' ? [0.35, 0.4, 0] : [0, 0.6, 0]); if (v === 'tc') lab.reiniciar(); });
  const kV = painel.slider('Tensão do tubo', { min: 30, max: 120, passo: 5, valor: 50, unidade: 'kV' }, () => radiografar());
  let filtro = true;
  painel.caixa('Filtro na reconstrução (tomografia)', true, (v) => { filtro = v; lab.reiniciar(); });
  medidas.secao('Atenuação (1 cm)');
  const lT = medidas.leitura('Passa pelo tecido mole', '%', 0), lO = medidas.leitura('Passa pelo osso', '%', 0), lM = medidas.leitura('Passa pelo metal', '%', 1), lA = medidas.leitura('Ângulos da tomografia', '', 0);
  const mu = () => { const f = (50 / kV.valor) ** 2.2; return { t: 10 * f, o: 110 * f, m: 900 * f }; }; // por metro

  function radiografar() {
    const m = mu(), img = new Uint8ClampedArray(NPIX * NPIX * 4);
    const ray = new THREE.Vector3(), p = new THREE.Vector3();
    for (let j = 0; j < NPIX; j++) for (let i = 0; i < NPIX; i++) {
      const P = new THREE.Vector3((i / (NPIX - 1) - 0.5) * DW, 0.052, (j / (NPIX - 1) - 0.5) * DW);
      ray.subVectors(P, S); const Ltot = ray.length(); ray.normalize();
      let Lt = 0, Lo = 0, Lm = 0;
      const passos = 40;
      const ta = (0.2 - S.y) / ray.y, tb = (0.05 - S.y) / ray.y, ds = (tb - ta) / passos;
      for (let k = 0; k < passos; k++) {
        p.copy(S).addScaledVector(ray, ta + (k + 0.5) * ds);
        let osso = false, tec = false;
        for (const g of SG) { const d2 = d2Seg(p.x, p.y, p.z, g); if (d2 < g[7]) { osso = true; break; } if (d2 < g[8]) tec = true; }
        const metal = Math.abs(Math.hypot(p.x - anelC.x, p.y - anelC.y) - 0.021) < 0.005 && Math.abs(p.z - anelC.z) < 0.005;
        if (metal) Lm += ds; else if (osso) Lo += ds; else if (tec) Lt += ds;
      }
      const I = Math.exp(-m.t * Lt - m.o * Lo - m.m * Lm), v = Math.round(255 * Math.pow(1 - I, 0.7) * 1.1 + 12);
      const k2 = ((NPIX - 1 - j) * NPIX + i) * 4; img[k2] = img[k2 + 1] = img[k2 + 2] = Math.min(255, v); img[k2 + 3] = 255;
    }
    tex.redesenhar((c) => c.putImageData(new ImageData(img, NPIX, NPIX), 0, 0));
    lT(Math.exp(-m.t * 0.01) * 100); lO(Math.exp(-m.o * 0.01) * 100); lM(Math.exp(-m.m * 0.01) * 100);
  }
  radiografar();
  // tomografia: uma projeção por passo
  let ia = 0, acc = 0;
  const projetar = (k) => { const th = k / NA * Math.PI, c = Math.cos(th), s = Math.sin(th); for (let b = 0; b < N; b++) { const sb = (b - N / 2 + 0.5); let soma = 0; for (let q = 0; q < N; q++) { const tq = q - N / 2 + 0.5, x = sb * c - tq * s + N / 2, y = sb * s + tq * c + N / 2, xi = x | 0, yi = y | 0; if (xi >= 0 && yi >= 0 && xi < N && yi < N) soma += fantasma[yi * N + xi]; } sino[k * N + b] = soma; } };
  const filtrar = (lin) => { if (!filtro) return lin; const out = new Float32Array(N); for (let b = 0; b < N; b++) { let s = 0; for (let k = -N / 2; k < N / 2; k++) { const bb = b - k; if (bb < 0 || bb >= N) continue; const h = k === 0 ? 0.25 : (k % 2 ? -1 / (Math.PI * Math.PI * k * k) : 0); s += h * lin[bb]; } out[b] = s; } return out; };
  const retro = (k) => { const th = k / NA * Math.PI, c = Math.cos(th), s = Math.sin(th), f = filtrar(sino.subarray(k * N, k * N + N)); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i - N / 2 + 0.5, y = j - N / 2 + 0.5, sb = x * c + y * s + N / 2 - 0.5, b0 = Math.floor(sb), w = sb - b0; if (b0 < 0 || b0 >= N - 1) continue; recon[j * N + i] += f[b0] * (1 - w) + f[b0 + 1] * w; } };
  const pintar = () => {
    let mx = 1e-9; for (const v of sino) mx = Math.max(mx, v);
    tSino.redesenhar((c) => { const d = c.createImageData(N, NA); for (let k = 0; k < NA * N; k++) { const v = sino[k] / mx * 255; d.data[k * 4] = d.data[k * 4 + 1] = d.data[k * 4 + 2] = v; d.data[k * 4 + 3] = 255; } c.putImageData(d, 0, 0); });
    let rm = 1e-9, rn = 0; for (const v of recon) { rm = Math.max(rm, v); rn = Math.min(rn, v); }
    tRec.redesenhar((c) => { const d = c.createImageData(N, N); for (let k = 0; k < N * N; k++) { const v = Math.max(0, (recon[k] - Math.max(rn, 0)) / (rm - Math.max(rn, 0))) * 255; d.data[k * 4] = d.data[k * 4 + 1] = d.data[k * 4 + 2] = v; d.data[k * 4 + 3] = 255; } c.putImageData(d, 0, 0); });
  };
  lab.aoReiniciar(() => { ia = 0; sino.fill(0); recon.fill(0); pintar(); });
  lab.aoPasso((dt) => {
    if (modo.valor !== 'tc' || ia >= NA) return;
    acc += dt; if (acc < 0.06) return; acc = 0;
    projetar(ia); retro(ia); ia++; pintar();
  });
  lab.aoQuadro(() => { rotor.rotation.z = ia / NA * Math.PI; lA(ia + ' / ' + NA); });
}
