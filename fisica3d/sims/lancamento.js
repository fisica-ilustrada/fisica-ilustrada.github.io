import { THREE, fmt, g0, grausParaRad } from '../comum/lab3d.js';

export const meta = {
  camera: [42, 24, 88], alvo: [42, 8, 0], chaoTamanho: 300, grade: 0, ambiente: 'ceu', chaoTextura: 'grama', chaoEscala: 22, sombra: 60, longe: 2000,
  equacoes: [
    '<i>v</i><sub>x</sub> = <i>v</i><sub>0</sub> cos θ <small>(constante)</small>',
    '<i>v</i><sub>y</sub> = <i>v</i><sub>0</sub> sen θ − <i>g</i><i>t</i>',
    '<i>x</i> = <i>v</i><sub>0</sub> cos θ · <i>t</i>',
    '<i>y</i> = <i>h</i><sub>0</sub> + <i>v</i><sub>0</sub> sen θ · <i>t</i> − ½<i>g</i><i>t</i>²',
    '<i>A</i> = <i>v</i><sub>0</sub>² sen 2θ / <i>g</i> <small>(h₀ = 0)</small>',
  ],
  observar: [
    'A componente horizontal da velocidade não muda (sem ar). Só a vertical sofre a ação da gravidade.',
    'No ponto mais alto, v<sub>y</sub> = 0 mas a velocidade não é zero.',
    'Ângulos complementares (30° e 60°) dão o mesmo alcance; 45° dá o alcance máximo (h₀ = 0).',
    'Com resistência do ar, a trajetória deixa de ser uma parábola e o alcance diminui.',
    'Use "Disparos em sequência" para comparar 30° e 60° (ou 15°…75°) lado a lado.',
    'Com o alvo móvel é preciso prever onde ele estará quando o projétil chegar.',
  ],
};

const CORES = [0xea580c, 0x2563eb, 0x16a34a, 0x9333ea, 0xdb2777, 0x0891b2];

export default function (lab) {
  const { cena, painel, medidas } = lab;

  // plataforma + canhão
  const plataforma = lab.malha(new THREE.BoxGeometry(4, 1, 4), lab.pbr('asfalto', { cor: 0xcbd5e1 }));
  const canhao = new THREE.Group();
  cena.add(canhao);
  const bronze = lab.mat(0x52525b, { metalness: 0.8, roughness: 0.35 });
  const madeira = lab.pbr('madeiraEscura');
  const carreta = lab.malha(new THREE.BoxGeometry(1.8, 0.5, 1.1), madeira, canhao);
  carreta.position.y = 0.55;
  for (const z of [-0.7, 0.7]) {
    const r = lab.malha(new THREE.CylinderGeometry(0.55, 0.55, 0.16, 24), madeira, canhao);
    r.rotation.x = Math.PI / 2;
    r.position.set(0, 0.55, z);
  }
  const pivo = new THREE.Group();
  pivo.position.y = 1.05;
  canhao.add(pivo);
  const cano = lab.malha(new THREE.CylinderGeometry(0.28, 0.4, 2.6, 24), bronze, pivo);
  cano.rotation.z = -Math.PI / 2;
  cano.position.x = 0.9;

  // alvo
  const alvo = new THREE.Group();
  cena.add(alvo);
  [[2.2, 0xdc2626], [1.5, 0xf8fafc], [0.8, 0xdc2626]].forEach(([r, c], i) => {
    const d = lab.malha(new THREE.CylinderGeometry(r, r, 0.1, 40), lab.mat(c), alvo);
    d.position.y = 0.05 + i * 0.02;
  });
  const rotAlvo = lab.rotulo('', '#dc2626', 'pequeno');
  rotAlvo.position.y = 1.2;
  alvo.add(rotAlvo);

  const bola = lab.malha(new THREE.SphereGeometry(0.45, 24, 16), lab.mat(0x111827, { metalness: 0.6, roughness: 0.3 }));
  const sV = lab.seta(0x111827, 0.1).comRotulo(lab, 'v', '#111827');
  const sVx = lab.seta(0x2563eb, 0.08).comRotulo(lab, 'v<sub>x</sub>', '#2563eb');
  const sVy = lab.seta(0x16a34a, 0.08).comRotulo(lab, 'v<sub>y</sub>', '#16a34a');
  cena.add(sV, sVx, sVy);
  const previsao = lab.linha(null, { cor: 0x64748b, largura: 1.5, tracejada: true, traco: 0.8, vao: 0.6 });
  const marcaHmax = lab.rotulo('', '#475569', 'pequeno');
  cena.add(marcaHmax);

  // controles
  painel.secao('Disparo');
  const v0 = painel.slider('Velocidade inicial v₀', { min: 5, max: 35, passo: 0.5, valor: 22, unidade: 'm/s' }, atualizarPrevisao);
  const ang = painel.slider('Ângulo θ', { min: 0, max: 90, passo: 1, valor: 45, unidade: '°' }, atualizarPrevisao);
  const h0 = painel.slider('Altura de lançamento h₀', { min: 0, max: 20, passo: 0.5, valor: 0, unidade: 'm' }, atualizarPrevisao);
  let ar = false;
  painel.caixa('Resistência do ar', false, (v) => { ar = v; });
  painel.botoes([['Disparar!', disparar, 'primario'], ['Limpar', limpar]]);
  painel.secao('Alvo');
  const posAlvo = painel.slider('Distância do alvo', { min: 10, max: 120, passo: 1, valor: 60, unidade: 'm' }, (v) => { alvo.position.x = v; });
  alvo.position.x = posAlvo.valor;
  let movel = false, dirAlvo = 1;
  painel.caixa('Alvo móvel', false, (v) => { movel = v; });
  const vAlvo = painel.slider('Velocidade do alvo', { min: 1, max: 10, passo: 0.5, valor: 4, unidade: 'm/s' });
  painel.secao('Disparos em sequência');
  painel.botoes([['θ e 90° − θ', () => sequencia([ang.valor, 90 - ang.valor])], ['15° → 75°', () => sequencia([15, 30, 45, 60, 75])]]);
  let fila = [];
  function sequencia(lista) { limpar(); fila = lista.slice(1); ang.set(lista[0]); disparar(); }
  let mostrarVet = true;
  painel.caixa('Vetores velocidade', true, (v) => { mostrarVet = v; });
  lab.vistas({ Lateral: [[40, 8, 75], [40, 8, 0]], Perspectiva: [[42, 24, 88], [42, 8, 0]], Canhão: [[-8, 5, 8], [10, 4, 0]] });

  medidas.secao('Previsão (sem ar)');
  const lT = medidas.leitura('Tempo de voo', 's', 2), lA = medidas.leitura('Alcance', 'm', 1), lH = medidas.leitura('Altura máxima', 'm', 1);
  medidas.secao('Projétil agora');
  const lx = medidas.leitura('x', 'm', 1), ly = medidas.leitura('y', 'm', 1);
  const lvx = medidas.leitura('v<sub>x</sub>', 'm/s', 1), lvy = medidas.leitura('v<sub>y</sub>', 'm/s', 1);
  const resultado = medidas.destaque('Ajuste e dispare');
  const gr = medidas.grafico({ titulo: 'Componentes da velocidade', y: 'v (m/s)', series: [{ nome: 'v<sub>x</sub>'.replace(/<[^>]+>/g, ''), cor: '#2563eb' }, { nome: 'vy', cor: '#16a34a' }] });

  const tiros = []; // {trilha, cor}
  let p = null, v = null, voando = false, nTiro = 0;

  function atualizarPrevisao() {
    const th = grausParaRad(ang.valor), H = h0.valor;
    plataforma.scale.y = Math.max(H, 0.001);
    plataforma.position.set(0, H / 2, 0);
    plataforma.visible = H > 0.01;
    canhao.position.y = H;
    pivo.rotation.z = th;
    const vx = v0.valor * Math.cos(th), vy = v0.valor * Math.sin(th);
    const T = (vy + Math.sqrt(vy * vy + 2 * g0 * H)) / g0;
    lT(T); lA(vx * T); lH(H + vy * vy / (2 * g0));
    const pts = [];
    const sx = Math.cos(th) * 2.2, sy = 1.05 + Math.sin(th) * 2.2; // boca do cano
    for (let i = 0; i <= 80; i++) {
      const t = T * i / 80;
      pts.push([vx * t, H + vy * t - g0 * t * t / 2, 0]);
    }
    previsao.definir(pts);
    marcaHmax.position.set(vx * vy / g0, H + vy * vy / (2 * g0) + 1.4, 0);
    marcaHmax.texto('h<sub>máx</sub> = ' + fmt(H + vy * vy / (2 * g0), 1) + ' m');
    if (!voando) { p = null; }
  }

  function disparar() {
    const th = grausParaRad(ang.valor);
    p = new THREE.Vector3(0, h0.valor, 0);
    v = new THREE.Vector3(v0.valor * Math.cos(th), v0.valor * Math.sin(th), 0);
    voando = true;
    const cor = CORES[nTiro++ % CORES.length];
    if (tiros.length >= 6) { const velho = tiros.shift(); cena.remove(velho.trilha.obj); velho.rot && cena.remove(velho.rot); }
    tiros.push({ trilha: lab.trilha(cor, 4000, { largura: 3 }), cor });
    lab.t = 0;
    gr.limpar();
    resultado('Em voo…');
    lab.som.estrondo(0.5 + v0.valor / 70);
    lab.pausar(false);
  }
  function limpar() {
    for (const t of tiros) { cena.remove(t.trilha.obj); t.rot && cena.remove(t.rot); }
    tiros.length = 0;
  }
  lab.aoReiniciar(() => { voando = false; p = null; atualizarPrevisao(); });

  const k = 0.012; // arrasto quadrático (1/m)
  lab.aoPasso((dt, t) => {
    if (!voando) return;
    const a = new THREE.Vector3(0, -g0, 0);
    if (ar) a.addScaledVector(v, -k * v.length());
    v.addScaledVector(a, dt);
    p.addScaledVector(v, dt);
    tiros[tiros.length - 1].trilha.add(p);
    gr.add(t + dt, v.x, v.y);
    if (p.y <= 0 && v.y < 0) {
      p.y = 0;
      voando = false;
      const tiro = tiros[tiros.length - 1];
      tiro.rot = lab.rotulo(fmt(p.x, 1) + ' m', '#' + tiro.cor.toString(16).padStart(6, '0'), 'pequeno');
      tiro.rot.position.set(p.x, 1.2, 0);
      cena.add(tiro.rot);
      const erro = Math.abs(p.x - alvo.position.x);
      lab.som.impacto(Math.min(1, v.length() / 30), 'baque');
      if (erro <= 2.2) setTimeout(() => { lab.som.sino(784); setTimeout(() => lab.som.sino(1175), 140); }, 150);
      if (fila.length) { const prox = fila.shift(); setTimeout(() => { ang.set(prox); disparar(); }, 500); }
      if (erro <= 2.2) resultado('🎯 Acertou o alvo! (' + fmt(p.x, 1) + ' m)', 'ok');
      else resultado('Caiu a ' + fmt(p.x, 1) + ' m — ' + (p.x < alvo.position.x ? 'faltaram ' : 'passou ') + fmt(erro, 1) + ' m', 'alerta');
    }
  });

  lab.aoQuadro((dtq) => {
    if (movel && !lab.pausado) { alvo.position.x += dirAlvo * vAlvo.valor * dtq; if (alvo.position.x > 110) dirAlvo = -1; if (alvo.position.x < 20) dirAlvo = 1; posAlvo.set(Math.round(alvo.position.x), false); }
    rotAlvo.texto(fmt(alvo.position.x, 0) + ' m');
    if (p) {
      bola.visible = true;
      bola.position.copy(p).y += 0.45;
      const mostra = mostrarVet && voando;
      sV.visible = sVx.visible = sVy.visible = mostra;
      if (mostra) {
        sV.apontar(bola.position, v, 0.35);
        sVx.apontar(bola.position, new THREE.Vector3(v.x, 0, 0), 0.35);
        sVy.apontar(bola.position, new THREE.Vector3(0, v.y, 0), 0.35);
      }
      lx(p.x); ly(p.y); lvx(v.x); lvy(v.y);
    } else {
      bola.visible = false; sV.visible = sVx.visible = sVy.visible = false;
    }
  });

  atualizarPrevisao();
}
