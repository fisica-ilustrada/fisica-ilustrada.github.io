// Núcleo comum das simulações "Física 3D".
// Cada simulação é um módulo em sims/<id>.js que exporta `meta` (câmera, chão…) e
// uma função default(lab) que monta a cena usando as ferramentas abaixo.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { som } from './som.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';

export { THREE };
export const g0 = 9.8;

// ---------------------------------------------------------------- utilidades
export function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}
export function fmt(x, casas = 2) {
  if (x == null || !isFinite(x)) return '—';
  if (Math.abs(x) < 0.5 * 10 ** -casas) x = 0;
  return x.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
}
export function fmtCientifico(x, sig = 3) {
  if (x == null || !isFinite(x)) return '—';
  if (x === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(x)));
  if (e >= -2 && e < 4) return fmt(x, Math.max(0, sig - 1 - e));
  const m = x / 10 ** e;
  return fmt(m, sig - 1) + ' × 10<sup>' + e + '</sup>';
}
const casasDe = (passo) => {
  const s = String(passo);
  return s.includes('.') ? s.split('.')[1].length : 0;
};
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const grausParaRad = (g) => g * Math.PI / 180;
export const radParaGraus = (r) => r * 180 / Math.PI;

// comprimento de onda (nm) → cor aproximada
export function corDoComprimento(nm) {
  let r = 0, g = 0, b = 0;
  if (nm >= 380 && nm < 440) { r = -(nm - 440) / 60; b = 1; }
  else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
  else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
  else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
  else if (nm <= 780) { r = 1; }
  let f = 1;
  if (nm < 380 || nm > 780) return new THREE.Color(0.6, 0.6, 0.7);
  if (nm < 420) f = 0.35 + 0.65 * (nm - 380) / 40;
  else if (nm > 700) f = 0.35 + 0.65 * (780 - nm) / 80;
  return new THREE.Color(r * f, g * f, b * f);
}

// paleta segura para daltônicos (Okabe & Ito), usada nos gráficos quando o modo está ligado
const OKABE = ['#0072B2', '#E69F00', '#009E73', '#D55E00', '#CC79A7', '#56B4E9', '#000000', '#F0E442'];
const daltonico = () => document.body.classList.contains('daltonico');
export const corSerie = (i, cor) => (daltonico() ? OKABE[i % OKABE.length] : cor);
// ---------------------------------------------------------------- gráfico 2D
export class Grafico {
  constructor(o) {
    this.o = Object.assign({
      titulo: '', x: 't (s)', y: '', series: [], janela: null,
      xMin: null, xMax: null, yMin: null, yMax: null, zeroY: true, altura: 150, legenda: true,
    }, o);
    this.dados = this.o.series.map(() => []);
    this.pontos = [];   // destaques {x, y, cor}
    this.marcas = [];   // linhas verticais {x, cor, texto}
    this.barras = null; // {lista:[[x,y]], largura, cor}
    this.el = el('div', 'grafico');
    const cabG = el('div', 'titulo-g', this.o.titulo || '&nbsp;');
    const exp = el('span', 'exportar');
    const bCsv = el('button', '', 'CSV'), bPng = el('button', '', 'PNG');
    bCsv.title = 'Baixar os dados do gráfico (planilha)'; bPng.title = 'Baixar o gráfico como imagem';
    bCsv.onclick = () => this.baixarCSV(); bPng.onclick = () => this.baixarPNG();
    exp.append(bCsv, bPng); cabG.append(exp);
    this.el.append(cabG);
    this.canvas = el('canvas');
    this.el.append(this.canvas);
    this.sujo = true;
    this.ultimoX = null;
  }
  add(x, ...ys) {
    const res = this.o.janela ? this.o.janela / 600 : (this.o.resolucao ?? 0);
    if (this.ultimoX != null && Math.abs(x - this.ultimoX) < res) return;
    this.ultimoX = x;
    ys.forEach((y, i) => { if (y != null && isFinite(y) && this.dados[i]) this.dados[i].push([x, y]); });
    if (this.o.janela) {
      const corte = x - this.o.janela * 1.05;
      for (const d of this.dados) { let k = 0; while (k < d.length && d[k][0] < corte) k++; if (k) d.splice(0, k); }
    }
    for (const d of this.dados) if (d.length > 4000) d.splice(0, d.length - 4000);
    this.sujo = true;
  }
  definir(i, pts) { this.dados[i] = pts; this.sujo = true; }
  ponto(i, x, y, cor) { this.pontos[i] = x == null ? null : { x, y, cor }; this.sujo = true; }
  marca(i, x, cor, texto) { this.marcas[i] = x == null ? null : { x, cor, texto }; this.sujo = true; }
  definirBarras(lista, largura, cor) { this.barras = lista ? { lista, largura, cor } : null; this.sujo = true; }
  limpar() { this.dados = this.dados.map(() => []); this.ultimoX = null; this.sujo = true; }
  _nomeArquivo(ext) {
    const slug = (t) => String(t || '').replace(/<[^>]+>/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
    return slug(document.title.split(' · ')[0]).slice(0, 40) + '_' + (slug(this.o.titulo) || 'grafico') + '.' + ext;
  }
  _baixar(blob, nome) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
  baixarCSV() {
    // formato de planilha brasileira: ponto e vírgula e vírgula decimal
    const num = (v) => String(+(+v).toPrecision(8)).replace('.', ',');
    const limpa = (t) => String(t ?? '').replace(/<[^>]+>/g, '').replace(/;/g, ',');
    const linhas = ['série;' + limpa(this.o.x) + ';' + limpa(this.o.y || 'y')];
    this.dados.forEach((d, i) => { const nome = limpa(this.o.series[i]?.nome || 'série ' + (i + 1)); for (const [x, y] of d) linhas.push(nome + ';' + num(x) + ';' + num(y)); });
    if (this.barras) for (const [x, y] of this.barras.lista) linhas.push('barras;' + num(x) + ';' + num(y));
    this.pontos.forEach((q) => { if (q) linhas.push('ponto destacado;' + num(q.x) + ';' + num(q.y)); });
    this._baixar(new Blob(['\ufeff' + linhas.join('\r\n')], { type: 'text/csv;charset=utf-8' }), this._nomeArquivo('csv'));
  }
  baixarPNG() {
    const c = this.canvas, out = document.createElement('canvas'), pad = 28;
    out.width = c.width; out.height = c.height + pad;
    const g = out.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, out.width, out.height);
    g.fillStyle = '#0f172a'; g.font = 'bold ' + Math.round(pad * 0.55) + 'px Segoe UI'; g.fillText(String(this.o.titulo || '').replace(/<[^>]+>/g, ''), 8, pad * 0.7);
    g.drawImage(c, 0, pad);
    out.toBlob((b) => this._baixar(b, this._nomeArquivo('png')));
  }

  desenhar() {
    if (!this.sujo) return;
    const cv = this.canvas, o = this.o;
    const W = cv.clientWidth || 270, H = o.altura, dpr = Math.min(devicePixelRatio, 2);
    if (!W) return;
    this.sujo = false;
    if (cv.width !== W * dpr || cv.height !== H * dpr) { cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px'; }
    const c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    const css = getComputedStyle(document.body);
    const corTexto = css.getPropertyValue('--suave').trim(), corGrade = css.getPropertyValue('--grade').trim(),
      corFraco = css.getPropertyValue('--fraco').trim();

    // limites
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    const todos = [...this.dados.flat(), ...(this.barras ? this.barras.lista : []), ...this.pontos.filter(Boolean).map(p => [p.x, p.y])];
    for (const [x, y] of todos) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (o.janela) { x1 = Math.max(o.janela, isFinite(x1) ? x1 : 0); x0 = x1 - o.janela; }
    if (o.xMin != null) x0 = o.xMin;
    if (o.xMax != null) x1 = o.xMax;
    if (!isFinite(x0)) { x0 = 0; x1 = 1; }
    if (x1 - x0 < 1e-9) x1 = x0 + 1;
    if (o.yMin != null) y0 = o.yMin; else if (!isFinite(y0)) y0 = 0;
    if (o.yMax != null) y1 = o.yMax; else if (!isFinite(y1)) y1 = 1;
    if (o.zeroY && o.yMin == null && y0 > 0) y0 = 0;
    if (o.zeroY && o.yMax == null && y1 < 0) y1 = 0;
    if (y1 - y0 < 1e-9) { y1 += 1; if (o.yMin == null) y0 -= 1; }
    if (o.yMin == null) y0 -= (y1 - y0) * 0.06;
    if (o.yMax == null) y1 += (y1 - y0) * 0.06;

    const pl = 44, pr = 10, pt = 10, pb = 28;
    const X = (x) => pl + (x - x0) / (x1 - x0) * (W - pl - pr);
    const Y = (y) => H - pb - (y - y0) / (y1 - y0) * (H - pt - pb);

    c.font = '10.5px Segoe UI, sans-serif';
    c.lineWidth = 1;
    // grade e marcas
    const passo = (a, b, n) => { const r = (b - a) / n, p = 10 ** Math.floor(Math.log10(r)), m = r / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; };
    const nf = (v, p) => { const casas = Math.max(0, -Math.floor(Math.log10(p) + 1e-9)); return fmt(v, Math.min(casas, 4)); };
    const px = passo(x0, x1, 5), py = passo(y0, y1, 4);
    c.strokeStyle = corGrade; c.fillStyle = corFraco;
    c.textAlign = 'center'; c.textBaseline = 'top';
    for (let v = Math.ceil(x0 / px) * px; v <= x1 + 1e-9; v += px) {
      c.beginPath(); c.moveTo(X(v), pt); c.lineTo(X(v), H - pb); c.stroke();
      c.fillText(nf(v, px), X(v), H - pb + 3);
    }
    c.textAlign = 'right'; c.textBaseline = 'middle';
    for (let v = Math.ceil(y0 / py) * py; v <= y1 + 1e-9; v += py) {
      c.beginPath(); c.moveTo(pl, Y(v)); c.lineTo(W - pr, Y(v)); c.stroke();
      c.fillText(nf(v, py), pl - 4, Y(v));
    }
    // eixo zero
    c.strokeStyle = corFraco;
    if (y0 < 0 && y1 > 0) { c.beginPath(); c.moveTo(pl, Y(0)); c.lineTo(W - pr, Y(0)); c.stroke(); }
    c.beginPath(); c.moveTo(pl, pt); c.lineTo(pl, H - pb); c.lineTo(W - pr, H - pb); c.stroke();
    // rótulos dos eixos
    c.fillStyle = corTexto; c.textAlign = 'right'; c.textBaseline = 'bottom';
    c.fillText(o.x, W - pr, H - 1);
    c.save(); c.translate(10, pt); c.rotate(-Math.PI / 2); c.textAlign = 'right'; c.textBaseline = 'top';
    c.fillText(o.y, 0, -2); c.restore();

    c.save();
    c.beginPath(); c.rect(pl, pt - 2, W - pl - pr, H - pt - pb + 4); c.clip();
    if (this.barras) {
      const { lista, largura, cor } = this.barras;
      c.fillStyle = cor;
      for (const [x, y] of lista) {
        const xa = X(x - largura / 2), xb = X(x + largura / 2);
        c.fillRect(xa + 0.5, Y(Math.max(y, 0)), Math.max(1, xb - xa - 1), Math.abs(Y(0) - Y(y)));
      }
    }
    for (const m of this.marcas) {
      if (!m) continue;
      c.strokeStyle = m.cor; c.setLineDash([4, 3]);
      c.beginPath(); c.moveTo(X(m.x), pt); c.lineTo(X(m.x), H - pb); c.stroke();
      c.setLineDash([]);
      if (m.texto) { c.fillStyle = m.cor; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(m.texto, X(m.x) + 3, pt + 2); }
    }
    this.dados.forEach((d, i) => {
      const s = o.series[i];
      if (!d.length || !s) return;
      c.strokeStyle = corSerie(i, s.cor); c.lineWidth = s.largura || 2;
      c.setLineDash(s.tracejada ? [5, 4] : []);
      c.beginPath();
      d.forEach(([x, y], k) => (k ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y))));
      c.stroke();
    });
    c.setLineDash([]);
    for (const p of this.pontos) {
      if (!p) continue;
      c.fillStyle = p.cor || o.series[0]?.cor || '#ea580c';
      c.beginPath(); c.arc(X(p.x), Y(p.y), 4.5, 0, 7); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke();
    }
    c.restore();
    // legenda
    if (o.legenda && o.series.length > 1) {
      c.textAlign = 'left'; c.textBaseline = 'middle';
      let lx = pl + 6, ly = pt + 6;
      for (const [si, s] of o.series.entries()) {
        if (!s.nome) continue;
        const w = c.measureText(s.nome).width + 22;
        if (lx + w > W - pr) { lx = pl + 6; ly += 13; }
        c.fillStyle = corSerie(si, s.cor); c.fillRect(lx, ly - 1.5, 12, 3);
        if (s.tracejada && daltonico()) { c.fillStyle = corTexto; c.fillRect(lx + 4, ly - 1.5, 3, 3); }
        c.fillStyle = corTexto; c.fillText(s.nome, lx + 15, ly);
        lx += w;
      }
    }
  }
}

// ---------------------------------------------------------------- painel de controles
export class Painel {
  constructor(raiz, lab) { this.raiz = raiz; this.alvo = raiz; this.lab = lab; }
  secao(titulo) {
    const s = el('div', 'secao');
    if (titulo) s.setAttribute('aria-label', String(titulo).replace(/<[^>]+>/g, ''));
    if (titulo) s.append(el('div', 'rotulo-secao', titulo));
    this.raiz.append(s);
    this.raiz.classList.remove('vazio');
    this.alvo = s;
    return this;
  }
  _add(e) { if (this.alvo === this.raiz) this.secao(); this.alvo.append(e); return e; }
  _registrar(tipo, rotulo, api) { (this.lab._controles ??= []).push({ tipo, rotulo: String(rotulo).replace(/<[^>]+>/g, ''), api }); }
  slider(rotulo, o, cb) {
    const casas = o.casas ?? casasDe(o.passo ?? 0.01);
    const w = el('div', 'controle'), topo = el('div', 'topo'), val = el('span', 'valor');
    topo.append(el('span', '', rotulo), val);
    const inp = el('input'); inp.type = 'range';
    inp.min = o.min; inp.max = o.max; inp.step = o.passo ?? 0.01; inp.value = o.valor;
    const fmtv = o.formato || ((v) => fmt(v, casas) + (o.unidade ? ' ' + o.unidade : ''));
    const mostrar = () => { val.innerHTML = fmtv(+inp.value); };
    inp.addEventListener('input', () => { mostrar(); cb && cb(+inp.value); });
    inp.setAttribute('aria-label', String(rotulo).replace(/<[^>]+>/g, ''));
    mostrar();
    inp.setAttribute('aria-valuetext', val.textContent);
    inp.addEventListener('input', () => inp.setAttribute('aria-valuetext', val.textContent));
    w.append(topo, inp);
    this._add(w);
    const api = {
      get valor() { return +inp.value; },
      set(v, disparar = true) { inp.value = v; mostrar(); inp.setAttribute('aria-valuetext', val.textContent); if (disparar && cb) cb(+inp.value); },
      desativar(b) { inp.disabled = b; w.classList.toggle('off', b); },
      el: w,
    };
    this._registrar('s', rotulo, api);
    return api;
  }
  escolha(rotulo, opcoes, valor, cb) {
    if (rotulo) this._add(el('div', 'seg-rotulo', rotulo));
    const seg = this._add(el('div', 'seg'));
    const ops = opcoes.map((o) => (Array.isArray(o) ? o : [o, o]));
    let atual = valor;
    const bts = ops.map(([v, t]) => {
      const b = el('button', '', t);
      b.onclick = () => { api.set(v); };
      seg.append(b);
      return [v, b];
    });
    const marcar = () => bts.forEach(([v, b]) => { b.classList.toggle('ativo', v === atual); b.setAttribute('aria-pressed', String(v === atual)); });
    seg.setAttribute('role', 'group'); if (rotulo) seg.setAttribute('aria-label', String(rotulo).replace(/<[^>]+>/g, ''));
    const api = {
      get valor() { return atual; },
      set(v, disparar = true) { atual = v; marcar(); if (disparar && cb) cb(v); },
      el: seg,
    };
    marcar();
    this._registrar('e', rotulo || ops.map((o) => o[1]).join('|'), api);
    return api;
  }
  botoes(lista) {
    const linha = this._add(el('div', 'linha-botoes'));
    return lista.map(([t, cb, cls]) => {
      const b = el('button', 'b ' + (cls || ''), t);
      b.onclick = cb;
      linha.append(b);
      return b;
    });
  }
  botao(t, cb, cls) { return this.botoes([[t, cb, cls]])[0]; }
  caixa(rotulo, valor, cb) {
    const l = el('label', 'caixa'), i = el('input');
    i.type = 'checkbox'; i.checked = valor;
    i.onchange = () => cb && cb(i.checked);
    l.append(i, el('span', '', rotulo));
    this._add(l);
    const api = { get valor() { return i.checked; }, set(v, disparar = true) { i.checked = v; if (disparar && cb) cb(v); } };
    this._registrar('c', rotulo, api);
    return api;
  }
  texto(html, cls = 'texto') {
    const d = this._add(el('div', cls, html));
    return (novo) => { d.innerHTML = novo; };
  }
  destaque(html = '') {
    const d = this._add(el('div', 'destaque', html));
    return (novo, tipo = '') => { d.innerHTML = novo; d.className = 'destaque ' + tipo; };
  }
  leitura(rotulo, unidade = '', casas = 2) {
    let grade = this.alvo.lastElementChild;
    if (!grade || !grade.classList.contains('leituras')) grade = this._add(el('div', 'leituras'));
    const r = el('span', '', rotulo), v = el('b', '', '—');
    grade.append(r, v);
    return (x, c = casas) => {
      v.innerHTML = typeof x === 'string' ? x : fmt(x, c) + (unidade ? ' ' + unidade : '');
    };
  }
  grafico(o) {
    const gr = new Grafico(o);
    this._add(gr.el);
    this.lab._graficos.push(gr);
    return gr;
  }
  barras(lista, opts = {}) {
    // lista: [{nome, cor}] → retorna set(valores[])
    const caixa = this._add(el('div', 'barras-e'));
    const itens = lista.map((b) => {
      const linha = el('div', 'barra-e'), tr = el('div', 'trilho'), en = el('div', 'enchimento'), v = el('b', '', '—');
      en.style.background = b.cor; en.dataset.cor = b.cor;
      tr.append(en);
      linha.append(el('span', '', b.nome), tr, v);
      caixa.append(linha);
      return { en, v };
    });
    return (valores, max) => {
      const m = max ?? Math.max(1e-9, ...valores.map(Math.abs));
      valores.forEach((x, i) => {
        itens[i].en.style.width = clamp(100 * Math.abs(x) / m, 0, 100) + '%';
        itens[i].v.textContent = fmt(x, opts.casas ?? 0) + (opts.unidade ? ' ' + opts.unidade : '');
      });
    };
  }
}

// ---------------------------------------------------------------- objetos 3D auxiliares
const EIXO_Y = new THREE.Vector3(0, 1, 0);
export class Seta extends THREE.Group {
  constructor(cor = 0xe11d48, raio = 0.03, opacidade = 1) {
    super();
    this.mat = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.45, metalness: 0.05, transparent: opacidade < 1, opacity: opacidade });
    this.haste = new THREE.Mesh(new THREE.CylinderGeometry(raio, raio, 1, 12), this.mat);
    this.ponta = new THREE.Mesh(new THREE.ConeGeometry(raio * 2.7, 1, 18), this.mat);
    this.haste.castShadow = this.ponta.castShadow = opacidade === 1;
    this.add(this.haste, this.ponta);
    this.raio = raio;
    this._dir = new THREE.Vector3();
    this.etiqueta = null;
  }
  apontar(origem, vetor, escala = 1) {
    const L = vetor.length() * escala;
    if (L < 1e-5) { this.visible = false; return this; }
    this.visible = true;
    const cab = Math.min(L * 0.45, this.raio * 8);
    this.position.copy(origem);
    this.quaternion.setFromUnitVectors(EIXO_Y, this._dir.copy(vetor).normalize());
    this.haste.scale.set(1, Math.max(L - cab, 1e-4), 1);
    this.haste.position.y = (L - cab) / 2;
    this.ponta.scale.set(1, cab, 1);
    this.ponta.position.y = L - cab / 2;
    if (this.etiqueta) this.etiqueta.position.set(0, L + this.raio * 6, 0);
    return this;
  }
  comRotulo(lab, html, cor) {
    this.etiqueta = lab.rotulo(html, cor, 'sem-fundo');
    this.add(this.etiqueta);
    return this;
  }
}

export function criarCarro(cor = 0x2563eb) {
  const g = new THREE.Group();
  const m = new THREE.MeshPhysicalMaterial({ color: cor, roughness: 0.3, metalness: 0.2, clearcoat: 1 });
  const vidro = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.1, metalness: 0.6 });
  const pneu = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.8 });
  const aro = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.8 });
  const corpo = new THREE.Mesh(new THREE.BoxGeometry(4, 0.7, 1.8), m);
  corpo.position.y = 0.75;
  const cabine = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.6, 1.6), vidro);
  cabine.position.set(-0.25, 1.38, 0);
  const teto = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 1.62), m);
  teto.position.set(-0.25, 1.7, 0);
  g.add(corpo, cabine, teto);
  const farol = new THREE.MeshStandardMaterial({ color: 0xfff7d6, emissive: 0xfff2b0, emissiveIntensity: 0.8 });
  for (const z of [-0.6, 0.6]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.35), farol);
    f.position.set(2.01, 0.85, z);
    g.add(f);
  }
  g.rodas = [];
  for (const x of [-1.3, 1.3]) for (const z of [-0.9, 0.9]) {
    const r = new THREE.Group();
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 24), pneu);
    p.rotation.x = Math.PI / 2;
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.3), aro);
    r.add(p, a);
    r.position.set(x, 0.38, z);
    g.add(r);
    g.rodas.push(r);
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.rodar = (dist) => g.rodas.forEach((r) => { r.rotation.z = -dist / 0.38; });
  return g;
}

// ---------------------------------------------------------------- texturas (texturas/, ver CREDITOS.md)
const CONJUNTOS = {
  madeira: 'plywood', madeiraEscura: 'wood_table_001', compensado: 'plywood', asfalto: 'asphalt_02', grama: 'aerial_grass_rock',
};
const carregador = new THREE.TextureLoader();
const cacheTex = new Map();
export function textura(arquivo, { repetir = [1, 1], cor = true } = {}) {
  let base = cacheTex.get(arquivo);
  if (!base) {
    base = carregador.load('texturas/' + arquivo);
    cacheTex.set(arquivo, base);
  }
  const t = base.clone();
  t.source = base.source; // compartilha a imagem
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repetir);
  t.anisotropy = 8;
  t.colorSpace = cor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}
// material PBR a partir de um conjunto do Poly Haven (cor + normal + rugosidade)
export function materialPBR(nome, o = {}) {
  const a = CONJUNTOS[nome] ?? nome, rep = o.repetir ?? [1, 1];
  const m = new THREE.MeshStandardMaterial({
    map: textura(a + '_diff.jpg', { repetir: rep }),
    normalMap: textura(a + '_nor_gl.jpg', { repetir: rep, cor: false }),
    color: o.cor ?? 0xffffff, metalness: o.metal ?? 0, roughness: o.rugosidade ?? 1,
  });
  if (nome !== 'grama') m.roughnessMap = textura(a + '_rough.jpg', { repetir: rep, cor: false });
  m.normalScale.set(o.relevo ?? 1, o.relevo ?? 1);
  return m;
}

// ---------------------------------------------------------------- iniciar
export function iniciar(meta) {
  const m = Object.assign({
    camera: [6, 4, 8], alvo: [0, 1, 0], fov: 40, chao: true, chaoTamanho: 40, grade: 1, gradeTamanho: 20,
    sombra: 6, espaco: false, perto: 0.05, longe: 2000, exposicao: 1,
  }, meta);
  document.title = m.titulo + ' · Física 3D';

  const temaSalvo = localStorage.getItem('fisica3d-tema');
  const lab = {
    THREE, meta: m, t: 0, velocidade: 1, pausado: false, hMax: 1 / 240,
    _passos: [], _quadros: [], _reinicios: [], _temas: [], _graficos: [], _linhas: [], _trilhasGrossas: [],
    escuro: temaSalvo === 'escuro',
  };
  if (lab.escuro) document.body.classList.add('escuro');

  // renderizador
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = m.exposicao;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = 'cena3d';
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute('aria-label', 'Cena 3D da simulação "' + (m.titulo || '') + '". ' + (m.resumo || '') + ' Use o painel de controles à esquerda; as medidas aparecem no painel à direita.');
  renderer.domElement.tabIndex = 0;
  document.body.append(renderer.domElement);

  const rotulosR = new CSS2DRenderer();
  rotulosR.setSize(innerWidth, innerHeight);
  Object.assign(rotulosR.domElement.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: 2 });
  document.body.append(rotulosR.domElement);

  const cena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  cena.environmentIntensity = m.espaco ? 0.15 : 0.4;
  // HDRI do Poly Haven: estúdio (padrão) ou céu aberto (meta.ambiente = 'ceu', que também vira o fundo)
  const ambiente = m.espaco ? 'nenhum' : (m.ambiente ?? 'estudio');
  let fundoCeu = null;
  if (ambiente !== 'nenhum') {
    new HDRLoader().load('texturas/' + (ambiente === 'ceu' ? 'ceu_1k.hdr' : 'studio_small_09_1k.hdr'), (hdr) => {
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      cena.environment = pmrem.fromEquirectangular(hdr).texture;
      cena.environmentIntensity = ambiente === 'ceu' ? 0.55 : 0.45;
      if (ambiente === 'ceu') { fundoCeu = hdr; cena.background = hdr; cena.backgroundIntensity = 0.9; }
    });
  }
  if (m.espaco) {
    const via = textura('2k_stars_milky_way.jpg');
    via.mapping = THREE.EquirectangularReflectionMapping;
    via.wrapS = via.wrapT = THREE.ClampToEdgeWrapping;
    via.repeat.set(1, 1);
    lab._viaLactea = via;
  }

  const camera = new THREE.PerspectiveCamera(m.fov, innerWidth / innerHeight, m.perto, m.longe);
  // tela em pé (celular): afasta a câmera para caber a cena na largura
  { const asp = innerWidth / innerHeight; if (asp < 0.9 && !new URLSearchParams(location.search).has('mini')) { const f = Math.min(3, Math.pow(0.9 / asp, 1.5)); m.camera = m.camera.map((c, i) => m.alvo[i] + (c - m.alvo[i]) * f); } }
  camera.position.set(...m.camera);
  const controles = new OrbitControls(camera, renderer.domElement);
  controles.target.set(...m.alvo);
  controles.enableDamping = true;
  controles.dampingFactor = 0.08;
  if (!m.espaco && m.chao) controles.maxPolarAngle = Math.PI * 0.495;

  // luzes
  const hemi = new THREE.HemisphereLight(0xdbe7ff, 0x3a3326, m.espaco ? 0.12 : 0.9);
  cena.add(hemi);
  const sol = new THREE.DirectionalLight(0xffffff, m.espaco ? 0 : 2.2);
  const s = m.sombra;
  sol.position.set(s * 0.6, s * 1.6, s * 0.9);
  sol.castShadow = !m.espaco;
  sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.1, far: s * 6 });
  sol.shadow.bias = -0.0003;
  sol.shadow.normalBias = 0.02;
  sol.target.position.set(m.alvo[0], 0, m.alvo[2]);
  cena.add(sol, sol.target);

  // chão + grade
  let chao = null, grade = null;
  if (m.chao && !m.espaco) {
    chao = new THREE.Mesh(new THREE.CircleGeometry(m.chaoTamanho, 96),
      m.chaoTextura ? materialPBR(m.chaoTextura, { repetir: [m.chaoTamanho / (m.chaoEscala ?? 6), m.chaoTamanho / (m.chaoEscala ?? 6)] }) : new THREE.MeshStandardMaterial({ roughness: 0.95 }));
    chao.rotation.x = -Math.PI / 2;
    chao.position.y = m.chaoY ?? 0;
    chao.receiveShadow = true;
    cena.add(chao);
    if (m.grade) {
      const n = Math.round(m.gradeTamanho / m.grade);
      grade = new THREE.GridHelper(m.gradeTamanho, n);
      grade.position.y = (m.chaoY ?? 0) + 0.002;
      grade.material.transparent = true;
      cena.add(grade);
    }
  }
  if (m.espaco) {
    const n = 3000, pos = new Float32Array(n * 3), cores = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(m.longe * 0.8);
      pos.set([v.x, v.y, v.z], i * 3);
      const b = 0.5 + Math.random() * 0.5;
      cores.set([b, b, b * (0.9 + Math.random() * 0.2)], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cores, 3));
    cena.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true })));
  }

  function aplicarTema() {
    document.body.classList.toggle('escuro', lab.escuro);
    if (m.espaco) { cena.background = lab._viaLactea; cena.backgroundIntensity = 0.32; }
    else if (fundoCeu) { cena.background = fundoCeu; cena.backgroundIntensity = lab.escuro ? 0.35 : 0.9; }
    else cena.background = new THREE.Color(lab.escuro ? 0x0d1117 : 0xe9eef5);
    if (chao) chao.material.color.set(m.chaoTextura ? (lab.escuro ? 0x8a8f98 : 0xffffff) : lab.escuro ? 0x151b25 : 0xf6f8fb);
    if (grade) {
      const c1 = new THREE.Color(lab.escuro ? 0x334155 : 0xc3ccd9), c2 = new THREE.Color(lab.escuro ? 0x1e2633 : 0xdfe5ee);
      const cor = grade.geometry.attributes.color;
      const n = Math.round(m.gradeTamanho / m.grade);
      for (let i = 0; i < cor.count; i++) {
        const linha = Math.floor(i / 4), c = linha === n / 2 ? c1 : c2;
        cor.setXYZ(i, c.r, c.g, c.b);
      }
      cor.needsUpdate = true;
    }
    hemi.intensity = m.espaco ? 0.12 : lab.escuro ? 0.55 : 0.9;
    lab._temas.forEach((f) => f(lab.escuro));
    lab._graficos.forEach((gr) => { gr.sujo = true; });
  }

  // ---------------------------------------------------------------- interface
  const esq = el('div', 'lab-painel esq');
  const cab = el('div', 'cabeca');
  cab.append(el('a', 'voltar', '← Todas as simulações'));
  cab.firstChild.href = 'index.html';
  const anoTxt = m.ano ? (m.ano < 4 ? m.ano + 'º ano · ' : 'Temas gerais · ') : '';
  cab.append(el('div', 'kicker', anoTxt + (m.area || '')), el('h1', '', m.titulo));
  if (m.deckNome) cab.append(el('div', 'deck', '📑 Slides: deck ' + m.deck + ' · ' + m.deckNome));
  if (m.resumo) cab.append(el('p', 'resumo', m.resumo));
  const rec = el('button', 'recolher', '▾');
  rec.title = 'Recolher painel';
  rec.setAttribute('aria-label', 'Recolher ou abrir o painel de controles');
  const alternarEsq = (forca) => { esq.classList.toggle('recolhido', forca); rec.textContent = esq.classList.contains('recolhido') ? '▸' : '▾'; rec.setAttribute('aria-expanded', String(!esq.classList.contains('recolhido'))); };
  rec.onclick = () => alternarEsq();
  cab.append(rec);
  esq.append(cab);
  esq.setAttribute('role', 'region'); esq.setAttribute('aria-label', 'Controles da simulação');
  document.body.append(esq);
  const dir = el('div', 'lab-painel dir vazio');
  const cabD = el('div', 'cabeca cabeca-dir', '<b>Medidas e gráficos</b>');
  const recD = el('button', 'recolher', '▾');
  recD.title = 'Recolher painel'; recD.setAttribute('aria-label', 'Recolher ou abrir o painel de medidas');
  const alternarDir = (forca) => { dir.classList.toggle('recolhido', forca); recD.textContent = dir.classList.contains('recolhido') ? '◂' : '▾'; recD.setAttribute('aria-expanded', String(!dir.classList.contains('recolhido'))); };
  recD.onclick = () => alternarDir();
  cabD.append(recD); dir.append(cabD);
  dir.setAttribute('role', 'region'); dir.setAttribute('aria-label', 'Medidas e gráficos'); dir.setAttribute('aria-live', 'off');
  document.body.append(dir);
  const qs = new URLSearchParams(location.search);
  const compacto = qs.has('comparar') || matchMedia('(max-width: 720px), (max-height: 520px)').matches;
  if (compacto) { document.body.classList.add('compacto'); alternarEsq(true); alternarDir(true); }
  if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('toque');

  lab.painel = new Painel(esq, lab);
  lab.medidas = new Painel(dir, lab);

  // barra de reprodução
  const barra = el('div', 'lab-barra');
  const btPlay = el('button', '', '❚❚');
  btPlay.title = 'Pausar / continuar (espaço)';
  const btReset = el('button', '', '↺');
  btReset.title = 'Reiniciar (R)';
  const relogio = el('span', 'relogio', 't = 0,00 s');
  barra.append(btPlay, btReset, el('span', 'sep'));
  const vels = [0.1, 0.25, 0.5, 1, 2, 4].map((v) => {
    const b = el('button', v === 1 ? 'ativo' : '', v < 1 ? (v === 0.25 ? '¼×' : v === 0.5 ? '½×' : '0,1×') : v + '×');
    b.onclick = () => { lab.velocidade = v; vels.forEach(([, bb]) => bb.classList.toggle('ativo', bb === b)); };
    barra.append(b);
    return [v, b];
  });
  barra.append(el('span', 'sep'), relogio, el('span', 'sep'));
  const btTema = el('button', '', lab.escuro ? '☀' : '☾');
  btTema.title = 'Tema claro / escuro';
  btTema.onclick = () => {
    lab.escuro = !lab.escuro;
    localStorage.setItem('fisica3d-tema', lab.escuro ? 'escuro' : 'claro');
    btTema.textContent = lab.escuro ? '☀' : '☾';
    aplicarTema();
  };
  const btCam = el('button', '', '⌖');
  btCam.title = 'Voltar à câmera inicial';
  btCam.onclick = () => lab.voar(m.camera, m.alvo);
  const btSom = el('button', '', som.ligado ? '🔊' : '🔇');
  btSom.title = 'Som liga/desliga';
  btSom.onclick = () => { btSom.textContent = som.alternar() ? '🔊' : '🔇'; };
  const btProj = el('button', '', '⛶');
  btProj.title = 'Modo projetor: tela cheia, letras e linhas maiores (P)';
  const projetor = (ligar) => {
    document.body.classList.toggle('projetor', ligar);
    lab._linhas.forEach((mm) => { mm.userData.base ??= mm.linewidth; mm.linewidth = mm.userData.base * (ligar ? 1.7 : 1); });
    lab._graficos.forEach((gr) => { gr.sujo = true; });
    if (ligar && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    if (!ligar && document.fullscreenElement) document.exitFullscreen?.();
    btProj.classList.toggle('ativo', ligar);
  };
  btProj.onclick = () => projetor(!document.body.classList.contains('projetor'));
  addEventListener('keydown', (e) => { if (e.code === 'KeyP' && e.target.tagName !== 'INPUT') projetor(!document.body.classList.contains('projetor')); });
  const idSim = new URLSearchParams(location.search).get('s');
  const btLink = el('button', '', '🔗');
  btLink.title = 'Copiar um link que abre a simulação nesta configuração';
  btLink.onclick = async () => {
    const url = location.origin + location.pathname + '?s=' + idSim + '#e=' + lab.estado();
    try { await navigator.clipboard.writeText(url); aviso('Link copiado! Ele abre a simulação com estes mesmos ajustes.'); } catch { prompt('Copie o link:', url); }
  };
  const btComp = el('button', '', '⧉');
  btComp.title = 'Comparar lado a lado (duas cópias da simulação)';
  btComp.onclick = () => { location.href = 'comparar.html?s=' + idSim + '#e=' + lab.estado(); };
  if (new URLSearchParams(location.search).has('comparar')) btComp.style.display = 'none';
  const btDalt = el('button', '', '◐');
  btDalt.title = 'Cores para daltônicos nos gráficos e barras (D)';
  const modoDalt = (ligar) => {
    document.body.classList.toggle('daltonico', ligar); btDalt.classList.toggle('ativo', ligar);
    localStorage.setItem('fisica3d-daltonico', ligar ? '1' : '0');
    lab._graficos.forEach((gr) => { gr.sujo = true; });
    document.querySelectorAll('.barra-e .enchimento').forEach((e, i) => { e.style.background = ligar ? OKABE[i % OKABE.length] : e.dataset.cor; });
  };
  btDalt.onclick = () => modoDalt(!document.body.classList.contains('daltonico'));
  addEventListener('keydown', (e) => { if (e.code === 'KeyD' && !/INPUT|TEXTAREA/.test(e.target.tagName)) modoDalt(!document.body.classList.contains('daltonico')); });
  if (localStorage.getItem('fisica3d-daltonico') === '1') setTimeout(() => modoDalt(true), 0);
  [btPlay, btReset, btCam, btSom, btTema, btProj, btLink, btComp, btDalt].forEach((b) => b.setAttribute('aria-label', b.title));
  barra.setAttribute('role', 'toolbar'); barra.setAttribute('aria-label', 'Controles de reprodução');
  barra.append(btCam, btSom, btTema, btProj, btLink, btComp, btDalt);
  // câmera pelo teclado quando a cena 3D está em foco: setas giram, + e − aproximam
  renderer.domElement.addEventListener('keydown', (e) => {
    const alvo = controles.target, rel = camera.position.clone().sub(alvo), sph = new THREE.Spherical().setFromVector3(rel);
    if (e.key === 'ArrowLeft') sph.theta -= 0.08; else if (e.key === 'ArrowRight') sph.theta += 0.08;
    else if (e.key === 'ArrowUp') sph.phi = Math.max(0.05, sph.phi - 0.06); else if (e.key === 'ArrowDown') sph.phi = Math.min(Math.PI - 0.05, sph.phi + 0.06);
    else if (e.key === '+' || e.key === '=') sph.radius *= 0.9; else if (e.key === '-') sph.radius *= 1.1;
    else return;
    e.preventDefault(); camera.position.copy(alvo).add(new THREE.Vector3().setFromSpherical(sph)); controles.update();
  });
  const aviso = (txt) => { const a = el('div', 'aviso-lab', txt); a.setAttribute('role', 'status'); document.body.append(a); setTimeout(() => a.remove(), 2600); };
  document.body.append(barra);
  btPlay.onclick = () => lab.pausar(!lab.pausado);
  btReset.onclick = () => lab.reiniciar();
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' && e.target.type !== 'range' && e.target.type !== 'checkbox') return;
    if (e.code === 'Space') { e.preventDefault(); lab.pausar(!lab.pausado); }
    if (e.code === 'KeyR' && !e.ctrlKey) lab.reiniciar();
  });

  // ---------------------------------------------------------------- API
  Object.assign(lab, {
    cena, camera, renderer, controles, chao, grade, sol, hemi, pbr: materialPBR, textura,
    aoPasso(f) { lab._passos.push(f); },
    aoQuadro(f) { lab._quadros.push(f); },
    aoReiniciar(f) { lab._reinicios.push(f); },
    aoTema(f) { lab._temas.push(f); f(lab.escuro); },
    pausar(p) { lab.pausado = p; btPlay.textContent = p ? '▶' : '❚❚'; som.pausar(p); },
    som,
    reiniciar() {
      lab.t = 0;
      lab._graficos.forEach((gr) => { if (!gr.o.fixo) gr.limpar(); });
      lab._reinicios.forEach((f) => f());
    },
    ocultarRelogio() { relogio.style.display = 'none'; },
    formatarRelogio: (t) => 't = ' + fmt(t, 2) + ' s',
    rotulo(html, cor, cls = '') {
      const d = el('div', 'rotulo3d ' + cls, html);
      if (cor) d.style.color = typeof cor === 'number' ? '#' + cor.toString(16).padStart(6, '0') : cor;
      const o = new CSS2DObject(d);
      o.texto = (h) => { d.innerHTML = h; };
      o.div = d;
      return o;
    },
    seta(cor, raio, opacidade) { return new Seta(cor, raio, opacidade); },
    mat(cor, extra = {}) { return new THREE.MeshStandardMaterial(Object.assign({ color: cor, roughness: 0.5, metalness: 0.05 }, extra)); },
    malha(geo, mat, pai = cena) {
      const o = new THREE.Mesh(geo, mat);
      o.castShadow = o.receiveShadow = true;
      if (pai) pai.add(o);
      return o;
    },
    // linha "grossa" (Line2). pontos: array de Vector3 ou [x,y,z]
    linha(pontos, o = {}) {
      const mat = new LineMaterial({
        color: o.cor ?? 0x111827, linewidth: o.largura ?? 3, worldUnits: !!o.mundo, dashed: !!o.tracejada,
        dashSize: o.traco ?? 0.15, gapSize: o.vao ?? 0.1, transparent: (o.opacidade ?? 1) < 1, opacity: o.opacidade ?? 1,
        vertexColors: !!o.cores,
      });
      mat.resolution.set(innerWidth, innerHeight);
      lab._linhas.push(mat);
      const geo = new LineGeometry();
      const obj = new Line2(geo, mat);
      obj.frustumCulled = false;
      obj.definir = (pts, cores) => {
        const arr = [];
        for (const p of pts) p.isVector3 ? arr.push(p.x, p.y, p.z) : arr.push(p[0], p[1], p[2]);
        if (arr.length < 6) { obj.visible = false; return obj; }
        obj.visible = true;
        const novo = new LineGeometry();
        novo.setPositions(arr);
        if (cores) novo.setColors(cores);
        obj.geometry.dispose();
        obj.geometry = novo;
        if (o.tracejada) obj.computeLineDistances();
        return obj;
      };
      if (pontos) obj.definir(pontos);
      (o.pai === undefined ? cena : o.pai)?.add(obj);
      return obj;
    },
    // muitos segmentos numa única malha: pares de pontos
    segmentos(o = {}) {
      const mat = new LineMaterial({
        color: o.cor ?? 0xffffff, linewidth: o.largura ?? 2, vertexColors: !!o.cores,
        transparent: (o.opacidade ?? 1) < 1, opacity: o.opacidade ?? 1, worldUnits: !!o.mundo,
      });
      mat.resolution.set(innerWidth, innerHeight);
      lab._linhas.push(mat);
      const obj = new LineSegments2(new LineSegmentsGeometry(), mat);
      obj.frustumCulled = false;
      obj.definir = (arr, cores) => {
        const novo = new LineSegmentsGeometry();
        if (arr.length >= 6) {
          novo.setPositions(arr);
          if (cores) novo.setColors(cores);
        }
        obj.visible = arr.length >= 6;
        obj.geometry.dispose();
        obj.geometry = novo;
        return obj;
      };
      (o.pai === undefined ? cena : o.pai)?.add(obj);
      return obj;
    },
    // rastro de pontos (linha fina que cresce)
    trilha(cor = 0xea580c, max = 3000, o = {}) {
      if (o.largura) {
        // versão grossa (Line2), reconstruída no máximo uma vez por quadro
        const pts = [];
        const obj = lab.linha(null, { cor, largura: o.largura, opacidade: o.opacidade ?? 1, pai: o.pai ?? cena });
        const t = {
          obj, sujo: false,
          add(v) { pts.push(v.x, v.y, v.z); if (pts.length > max * 3) pts.splice(0, 3); t.sujo = true; },
          limpar() { pts.length = 0; obj.visible = false; t.sujo = false; },
          flush() {
            if (!t.sujo) return;
            t.sujo = false;
            if (pts.length < 6) { obj.visible = false; return; }
            const g = new LineGeometry();
            g.setPositions(pts);
            obj.geometry.dispose();
            obj.geometry = g;
            obj.visible = true;
          },
          get n() { return pts.length / 3; },
        };
        obj.visible = false;
        lab._trilhasGrossas.push(t);
        return t;
      }
      const pos = new Float32Array(max * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setDrawRange(0, 0);
      const mat = new THREE.LineBasicMaterial({ color: cor, transparent: true, opacity: o.opacidade ?? 0.9 });
      const obj = new THREE.Line(geo, mat);
      obj.frustumCulled = false;
      (o.pai ?? cena).add(obj);
      let n = 0;
      return {
        obj,
        add(v) {
          if (n >= max) { pos.copyWithin(0, 3); n = max - 1; }
          pos[n * 3] = v.x; pos[n * 3 + 1] = v.y; pos[n * 3 + 2] = v.z;
          n++;
          geo.setDrawRange(0, n);
          geo.attributes.position.needsUpdate = true;
        },
        limpar() { n = 0; geo.setDrawRange(0, 0); },
        get n() { return n; },
      };
    },
    voar(pos, alvo, dur = 1.1) {
      lab._voo = {
        p0: camera.position.clone(), a0: controles.target.clone(),
        p1: pos.isVector3 ? pos.clone() : new THREE.Vector3(...pos),
        a1: alvo.isVector3 ? alvo.clone() : new THREE.Vector3(...alvo), s: 0, dur,
      };
    },
    vistas(mapa) {
      lab.painel.secao('Câmera');
      lab.painel.botoes(Object.entries(mapa).map(([nome, [p, a]]) => [nome, () => lab.voar(p, a)]));
    },
    // arrastar objetos sobre um plano (ex.: cargas). alvos: array de Object3D; cb(obj, ponto)
    arrastavel(alvos, plano, cb, aoSoltar) {
      const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), hit = new THREE.Vector3();
      let pego = null;
      const atualizarPtr = (e) => { ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ptr, camera); };
      renderer.domElement.addEventListener('pointerdown', (e) => {
        atualizarPtr(e);
        const lista = typeof alvos === 'function' ? alvos() : alvos;
        const r = ray.intersectObjects(lista, true)[0];
        if (!r) return;
        let o = r.object;
        while (o && !lista.includes(o)) o = o.parent;
        if (!o) return;
        pego = o;
        controles.enabled = false;
        renderer.domElement.setPointerCapture(e.pointerId);
      });
      renderer.domElement.addEventListener('pointermove', (e) => {
        atualizarPtr(e);
        if (!pego) {
          const lista = typeof alvos === 'function' ? alvos() : alvos;
          renderer.domElement.style.cursor = ray.intersectObjects(lista, true).length ? 'grab' : '';
          return;
        }
        if (ray.ray.intersectPlane(plano, hit)) cb(pego, hit.clone());
      });
      const soltar = () => { if (pego && aoSoltar) aoSoltar(pego); pego = null; controles.enabled = true; };
      renderer.domElement.addEventListener('pointerup', soltar);
      renderer.domElement.addEventListener('pointercancel', soltar);
    },
    // clique simples num objeto
    clicavel(alvos, cb) {
      const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
      let x0 = 0, y0 = 0;
      renderer.domElement.addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; });
      renderer.domElement.addEventListener('pointerup', (e) => {
        if (Math.hypot(e.clientX - x0, e.clientY - y0) > 5) return;
        ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
        ray.setFromCamera(ptr, camera);
        const lista = typeof alvos === 'function' ? alvos() : alvos;
        const r = ray.intersectObjects(lista, true)[0];
        if (r) cb(r.object, r.point, r);
      });
    },
    // avança a simulação sem depender da animação (testes e miniaturas)
    avancar(segundos, quadro = 1 / 60) {
      let resto = segundos;
      while (resto > 1e-9) {
        const dt = Math.min(quadro, resto);
        resto -= dt;
        const n = Math.max(1, Math.ceil(dt / lab.hMax));
        for (let i = 0; i < n; i++) { for (const f of lab._passos) f(dt / n, lab.t); lab.t += dt / n; }
        for (const f of lab._quadros) f(dt, lab.t);
      }
      controles.update();
      for (const t of lab._trilhasGrossas) t.flush();
      renderer.render(cena, camera);
      rotulosR.render(cena, camera);
      for (const gr of lab._graficos) gr.desenhar();
    },
    // chamado pelo sim.html depois que a simulação montou a cena
    // estado dos controles (sliders, escolhas e caixas) <-> texto compacto para a URL
    estado() {
      const v = (lab._controles || []).map((c) => c.api.valor);
      return btoa(unescape(encodeURIComponent(JSON.stringify(v)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    },
    aplicarEstado(txt) {
      try {
        const b = txt.replace(/-/g, '+').replace(/_/g, '/');
        const v = JSON.parse(decodeURIComponent(escape(atob(b + '==='.slice((b.length + 3) % 4)))));
        (lab._controles || []).forEach((c, i) => { if (i < v.length && v[i] !== undefined && v[i] !== null && v[i] !== c.api.valor) c.api.set(v[i]); });
        lab.reiniciar();
        return true;
      } catch (e) { console.warn('estado inválido', e); return false; }
    },
    pronto() {
      const p = lab.painel;
      if (m.equacoes?.length) {
        p.secao('Equações');
        const box = p._add(el('div', 'equacoes'));
        m.equacoes.forEach((e) => box.append(el('div', 'eq', e)));
      }
      if (m.observar?.length) {
        p.secao('Para observar');
        const ul = p._add(el('ul', 'observar'));
        m.observar.forEach((o) => ul.append(el('li', '', o)));
      }
      if (m.espaco) { p.secao(); p.texto('<small>Imagens do espaço: Solar System Scope (CC BY 4.0).</small>'); }
      aplicarTema();
      lab.reiniciar();
    },
  });

  // ---------------------------------------------------------------- laço
  const relogioT = new THREE.Clock();
  // qualidade adaptativa: se o aparelho não sustenta ~30 quadros/s, reduz resolução e sombras
  let qN = 0, qSoma = 0, qNivel = 0;
  const qualidade = (dtq) => {
    if (document.hidden || qNivel >= 2) return;
    qN++; qSoma += dtq;
    if (qN < 90) return;
    const medio = qSoma / qN; qN = 0; qSoma = 0;
    if (medio > 1 / 28) {
      qNivel++;
      if (qNivel === 1) renderer.setPixelRatio(1);
      if (qNivel === 2) { renderer.setPixelRatio(0.75); renderer.shadowMap.enabled = false; cena.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); }
      renderer.setSize(innerWidth, innerHeight);
    }
  };
  lab.qualidade = () => qNivel;
  renderer.setAnimationLoop(() => {
    const dtBruto = relogioT.getDelta();
    if (!new URLSearchParams(location.search).has('mini')) qualidade(Math.min(dtBruto, 0.5));
    const dt = Math.min(dtBruto, 1 / 20);
    if (!lab.pausado && lab._passos.length) {
      const h = dt * lab.velocidade;
      const n = Math.max(1, Math.ceil(h / lab.hMax));
      for (let i = 0; i < n; i++) {
        for (const f of lab._passos) f(h / n, lab.t);
        lab.t += h / n;
      }
    }
    for (const f of lab._quadros) f(dt, lab.t);
    if (lab._voo) {
      const v = lab._voo;
      v.s = Math.min(1, v.s + dt / v.dur);
      const e = v.s * v.s * (3 - 2 * v.s);
      camera.position.lerpVectors(v.p0, v.p1, e);
      controles.target.lerpVectors(v.a0, v.a1, e);
      if (v.s === 1) lab._voo = null;
    }
    controles.update();
    for (const t of lab._trilhasGrossas) t.flush();
    renderer.render(cena, camera);
    rotulosR.render(cena, camera);
    for (const gr of lab._graficos) gr.desenhar();
    relogio.textContent = lab.formatarRelogio(lab.t);
  });
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    rotulosR.setSize(innerWidth, innerHeight);
    lab._linhas.forEach((mm) => mm.resolution.set(innerWidth, innerHeight));
    lab._graficos.forEach((gr) => { gr.sujo = true; });
  });
  return lab;
}
