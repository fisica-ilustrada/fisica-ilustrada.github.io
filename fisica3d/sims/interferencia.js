import { THREE, fmt } from '../comum/lab3d.js';

export const meta = {
  camera: [0, 9, 9.5], alvo: [0, 0, 0.6], sombra: 9, grade: 0, chaoTamanho: 30,
  equacoes: [
    'Δ<i>r</i> = |<i>r</i><sub>1</sub> − <i>r</i><sub>2</sub>|',
    'Construtiva: Δ<i>r</i> = <i>n</i> · λ',
    'Destrutiva: Δ<i>r</i> = (<i>n</i> + ½) · λ',
    '<i>v</i> = λ · <i>f</i>',
  ],
  observar: [
    'Onde uma crista encontra um vale as ondas se anulam: são as linhas nodais (água parada).',
    'Aproximar as fontes ou aumentar λ diminui o número de linhas nodais.',
    'As linhas nodais são hipérboles com focos nas duas fontes.',
    'Clique na água para colocar a sonda e medir a diferença de caminho.',
    'Defasar as fontes de 180° troca as linhas construtivas pelas destrutivas.',
  ],
};

const VERT = /* glsl */`
uniform float uT, uK, uW, uFase, uA, uDuas, uV;
uniform vec2 uS1, uS2;
varying float vH;
varying vec3 vN;
varying vec2 vP;
float onda(vec2 p, vec2 s, float fase) {
  float r = length(p - s);
  float frente = clamp((uV * uT - r) * uK / 6.2832, 0.0, 1.0);
  return uA * sin(uK * r - uW * uT + fase) / sqrt(r + 0.35) * frente;
}
float h(vec2 p) { return onda(p, uS1, 0.0) + uDuas * onda(p, uS2, uFase); }
void main() {
  vec2 p = position.xz;
  float e = 0.03;
  float h0 = h(p);
  float hx = h(p + vec2(e, 0.0)), hz = h(p + vec2(0.0, e));
  vN = normalize(vec3(-(hx - h0) / e, 1.0, -(hz - h0) / e));
  vH = h0; vP = p;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x, h0, p.y, 1.0);
}`;
const FRAG = /* glsl */`
uniform float uK, uFase, uNodal, uDuas, uA;
uniform vec2 uS1, uS2;
varying float vH;
varying vec3 vN;
varying vec2 vP;
void main() {
  vec3 fundo = vec3(0.03, 0.22, 0.42), claro = vec3(0.55, 0.85, 1.0);
  float t = clamp(vH / (uA * 1.6) * 0.5 + 0.5, 0.0, 1.0);
  vec3 cor = mix(fundo, claro, t);
  vec3 L = normalize(vec3(0.4, 1.0, 0.3));
  float dif = clamp(dot(vN, L), 0.0, 1.0);
  vec3 H = normalize(L + vec3(0.0, 0.7, 0.7));
  float spec = pow(clamp(dot(vN, H), 0.0, 1.0), 60.0);
  cor = cor * (0.45 + 0.65 * dif) + spec * 0.5;
  if (uNodal > 0.5 && uDuas > 0.5) {
    float lam = 6.2832 / uK;
    float q = (length(vP - uS1) - length(vP - uS2)) / lam - uFase / 6.2832;
    float d = abs(fract(q) - 0.5) * lam;          // distância (em caminho) à condição destrutiva
    float linha = 1.0 - smoothstep(0.02, 0.06, d);
    cor = mix(cor, vec3(1.0, 0.25, 0.3), linha * 0.85);
  }
  gl_FragColor = vec4(cor, 1.0);
}`;

export default function (lab) {
  const { cena, painel, medidas } = lab;
  const LADO = 12, V = 3;

  const borda = lab.mat(0x334155, { roughness: 0.5 });
  for (const [w, d, x, z] of [[LADO + 0.4, 0.2, 0, -LADO / 2 - 0.1], [LADO + 0.4, 0.2, 0, LADO / 2 + 0.1], [0.2, LADO, -LADO / 2 - 0.1, 0], [0.2, LADO, LADO / 2 + 0.1, 0]]) {
    lab.malha(new THREE.BoxGeometry(w, 0.6, d), borda).position.set(x, -0.1, z);
  }
  const uni = {
    uT: { value: 0 }, uK: { value: 1 }, uW: { value: 1 }, uFase: { value: 0 }, uA: { value: 0.12 }, uDuas: { value: 1 },
    uV: { value: V }, uS1: { value: new THREE.Vector2() }, uS2: { value: new THREE.Vector2() }, uNodal: { value: 0 },
  };
  const geo = new THREE.PlaneGeometry(LADO, LADO, 380, 380);
  geo.rotateX(-Math.PI / 2);
  const agua = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VERT, fragmentShader: FRAG }));
  agua.frustumCulled = false;
  cena.add(agua);

  const fontes = [0, 1].map((i) => {
    const g = new THREE.Group();
    lab.malha(new THREE.SphereGeometry(0.12, 20, 14), lab.mat(0xfacc15, { metalness: 0.4, roughness: 0.3 }), g);
    lab.malha(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 8), lab.mat(0x64748b, { metalness: 0.7 }), g).position.y = 0.7;
    const r = lab.rotulo('F' + (i + 1), '#ca8a04', 'pequeno');
    r.position.y = 1.6;
    g.add(r);
    cena.add(g);
    return g;
  });
  const sonda = new THREE.Group();
  lab.malha(new THREE.ConeGeometry(0.12, 0.3, 16), lab.mat(0x16a34a), sonda).rotation.x = Math.PI;
  sonda.position.set(2, 0, 3);
  cena.add(sonda);
  const linhas = lab.segmentos({ cor: 0x16a34a, largura: 2 });

  painel.secao('Fontes');
  const modo = painel.escolha('', [['uma', 'Uma fonte'], ['duas', 'Duas fontes']], 'duas');
  const d = painel.slider('Distância entre as fontes d', { min: 0.5, max: 6, passo: 0.1, valor: 2.4, unidade: 'cm' });
  const lam = painel.slider('Comprimento de onda λ', { min: 0.4, max: 2.5, passo: 0.05, valor: 0.9, unidade: 'cm' });
  const fase = painel.slider('Diferença de fase', { min: 0, max: 360, passo: 15, valor: 0, unidade: '°' });
  let nodal = false, ouvir = false;
  const tomSonda = lab.som.continuo('tom', { forma: 'sine' });
  painel.caixa('Destacar linhas nodais', false, (v) => { nodal = v; });
  painel.caixa('🔊 Ouvir a sonda (volume = amplitude da onda ali)', false, (v) => { ouvir = v; });
  painel.botao('Reiniciar as ondas', () => lab.reiniciar(), 'primario');
  lab.vistas({ Perspectiva: [[0, 9, 9.5], [0, 0, 0.6]], 'De cima': [[0, 15, 0.01], [0, 0, 0]], Rasante: [[0, 1.2, 8], [0, 0, 0]] });
  painel.texto('Velocidade das ondas: 3 cm/s (escala de laboratório).');

  medidas.secao('Sonda (verde)');
  const lr1 = medidas.leitura('r₁', 'cm', 2), lr2 = medidas.leitura('r₂', 'cm', 2), ldr = medidas.leitura('Δr', 'cm', 2), ldl = medidas.leitura('Δr / λ', '', 2);
  const tipo = medidas.destaque('');
  medidas.secao('Onda');
  const lf = medidas.leitura('Frequência f = v/λ', 'Hz', 2), lnod = medidas.leitura('Linhas nodais (cada lado)', '', 0);
  const gr = medidas.grafico({ titulo: 'Oscilação da água na sonda', y: 'altura', janela: 8, series: [{ nome: 'h', cor: '#16a34a' }] });

  const S1 = new THREE.Vector2(), S2 = new THREE.Vector2();
  const hCPU = (p, t) => {
    const k = 2 * Math.PI / lam.valor, w = k * V, A = uni.uA.value;
    const onda = (s, f) => { const r = p.distanceTo(s); return A * Math.sin(k * r - w * t + f) / Math.sqrt(r + 0.35) * THREE.MathUtils.clamp((V * t - r) * k / (2 * Math.PI), 0, 1); };
    return onda(S1, 0) + (modo.valor === 'duas' ? onda(S2, fase.valor * Math.PI / 180) : 0);
  };

  lab.clicavel([agua], (obj, ponto) => { sonda.position.x = ponto.x; sonda.position.z = ponto.z; gr.limpar(); });
  lab.aoPasso((dt, t) => { const p = new THREE.Vector2(sonda.position.x, sonda.position.z); gr.add(t + dt, hCPU(p, t + dt)); });

  lab.aoQuadro(() => {
    const duas = modo.valor === 'duas';
    S1.set(duas ? -d.valor / 2 : 0, -3); S2.set(d.valor / 2, -3);
    uni.uS1.value.copy(S1); uni.uS2.value.copy(S2);
    uni.uDuas.value = duas ? 1 : 0;
    uni.uK.value = 2 * Math.PI / lam.valor; uni.uW.value = uni.uK.value * V;
    uni.uFase.value = fase.valor * Math.PI / 180; uni.uT.value = lab.t; uni.uNodal.value = nodal ? 1 : 0;
    fontes[0].position.set(S1.x, hCPU(S1.clone().add(new THREE.Vector2(0.15, 0)), lab.t) * 0.6, S1.y);
    fontes[1].visible = duas;
    fontes[1].position.set(S2.x, hCPU(S2.clone().add(new THREE.Vector2(0.15, 0)), lab.t) * 0.6, S2.y);
    const p = new THREE.Vector2(sonda.position.x, sonda.position.z);
    sonda.position.y = hCPU(p, lab.t) + 0.2;
    const r1 = p.distanceTo(S1), r2 = p.distanceTo(S2);
    lr1(r1); lr2(duas ? r2 : '—'); ldr(duas ? Math.abs(r1 - r2) : '—');
    const q = (r1 - r2) / lam.valor - fase.valor / 360;
    ldl(duas ? Math.abs((r1 - r2) / lam.valor) : '—');
    if (!duas) tipo('Uma fonte: ondas circulares');
    else {
      const frac = Math.abs(q - Math.round(q));
      tipo(frac < 0.12 ? 'Interferência construtiva' : frac > 0.38 ? 'Interferência destrutiva (nó)' : 'Interferência intermediária', frac < 0.12 ? 'ok' : frac > 0.38 ? 'alerta' : '');
    }
    linhas.visible = duas;
    if (duas) linhas.definir([S1.x, 0.05, S1.y, p.x, 0.05, p.y, S2.x, 0.05, S2.y, p.x, 0.05, p.y]);
    lf(V / lam.valor);
    {
      const k = 2 * Math.PI / lam.valor, a1 = 1 / Math.sqrt(r1 + 0.35), a2 = duas ? 1 / Math.sqrt(r2 + 0.35) : 0;
      const chegou1 = V * lab.t > r1, chegou2 = V * lab.t > r2;
      const A1 = chegou1 ? a1 : 0, A2 = chegou2 ? a2 : 0;
      const res = Math.sqrt(Math.max(0, A1 * A1 + A2 * A2 + 2 * A1 * A2 * Math.cos(k * (r1 - r2) - fase.valor * Math.PI / 180)));
      tomSonda.set(ouvir ? 0.22 * res / (a1 + a2) : 0, 330);
    }
    lnod(duas && fase.valor % 360 === 0 ? Math.floor(d.valor / lam.valor + 0.5) : '—', 0);
  });
}
