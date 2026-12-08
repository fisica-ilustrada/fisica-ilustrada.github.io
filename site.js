import { CONTATO, EBOOKS, PAGAMENTO } from './config.js?v=4';
import { brcode, valorPix } from './pix.js?v=4';
import { LIVROS } from './ebooks/dados.js';

// ------------------------------------------------------------------ dados
const SIMS = [
  { id: 'sistema-solar', titulo: 'Sistema Solar com dados reais', area: 'Gravitação', resumo: 'Os oito planetas nas posições de hoje, com as leis de Kepler e as velocidades orbitais.' },
  { id: 'montador-circuitos', titulo: 'Montador de circuitos', area: 'Eletricidade', resumo: 'Monte circuitos com baterias, lâmpadas, resistores e medidores. A corrente é calculada de verdade.' },
  { id: 'raios-x', titulo: 'Raios X e tomografia', area: 'Física médica', resumo: 'Radiografia da mão por atenuação e uma tomografia reconstruída passo a passo.' },
  { id: 'violao', titulo: 'Violão virtual', area: 'Acústica', resumo: 'Cordas, trastes, acordes e harmônicos naturais, com som sintetizado de corda dedilhada.' },
  { id: 'skate', titulo: 'Pista de skate', area: 'Energia', resumo: 'Desenhe a pista arrastando os pontos e acompanhe a energia cinética, potencial e térmica.' },
  { id: 'motor-4-tempos', titulo: 'Motor a 4 tempos', area: 'Termodinâmica', resumo: 'Pistão, válvulas e vela em ação, com o ciclo de Otto desenhado no diagrama p × V.' },
  { id: 'lancamento', titulo: 'Lançamento oblíquo', area: 'Cinemática', resumo: 'Ajuste velocidade e ângulo do canhão, veja os vetores e tente acertar o alvo.' },
  { id: 'interferencia', titulo: 'Interferência na cuba de ondas', area: 'Ondas', resumo: 'Duas fontes na água: linhas nodais, diferença de caminho e uma sonda que você pode ouvir.' },
];

const VIDEOS_H = [
  { id: 'mercurio', titulo: 'A precessão de Mercúrio', tag: 'Blender · relatividade', resumo: 'A órbita calculada pela geodésica de Schwarzschild sobre a curvatura do espaço-tempo: a elipse gira e desenha uma roseta.', total: '1 min' },
  { id: 'fenda-dupla', titulo: 'Fenda dupla num tanque de ondas', tag: 'three.js · shader de água', resumo: 'Simulação de ondas em tempo real: difração em uma fenda e o padrão de interferência com duas.', total: '55 s' },
  { id: 'fenda-particulas', titulo: 'Fenda dupla com bolinhas', tag: 'three.js', resumo: 'O mesmo experimento com um canhão de partículas: duas faixas, sem interferência.', total: '55 s' },
  { id: 'motor-stirling', titulo: 'Motor Stirling em raio-X', tag: 'Blender · termodinâmica', resumo: 'O gás por dentro do motor, o diagrama p × V e para onde vai cada joule.', total: '2 min' },
];

const VIDEOS_V = [
  { id: 'tunel-terra', titulo: 'E se…? Um túnel através da Terra', tag: 'Reel', total: '49 s' },
  { id: 'pi-colisoes', titulo: 'Calculando π com colisões', tag: 'Blender', total: '42 s' },
  { id: 'taca-reversa', titulo: 'A taça que se remonta', tag: 'Blender · Cycles', total: '23 s' },
  { id: 'onda-pendulos', titulo: 'Onda de pêndulos', tag: 'Blender', total: '34 s' },
];

const SLIDES = [
  { arq: 'energia-capa', alt: 'Capa do tema Trabalho, energia e potência' },
  { arq: 'energia-chatelet', alt: 'Slide sobre Émilie du Châtelet e a energia cinética' },
  { arq: 'energia-conservacao', alt: 'Slide de conservação da energia mecânica com gráfico de barras' },
  { arq: 'energia-braquistocrona', alt: 'Slide escuro sobre a braquistócrona, o caminho mais rápido' },
  { arq: 'energia-exercicio', alt: 'Exercício resolvido da montanha-russa' },
  { arq: 'musica-cordas', alt: 'Slide de cordas que vibram e harmônicos' },
  { arq: 'musica-timbre', alt: 'Slide de timbre com formas de onda e espectros' },
  { arq: 'musica-batimentos', alt: 'Slide de batimentos para afinar instrumentos' },
];

// ------------------------------------------------------------------ utilitários
const $ = (s) => document.querySelector(s);
const el = (tag, attrs = {}, html = '') => { const e = document.createElement(tag); Object.assign(e, attrs); if (html) e.innerHTML = html; return e; };
const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const mouseFino = matchMedia('(hover: hover) and (pointer: fine)').matches;
const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ------------------------------------------------------------------ janela
const janela = $('#janela');
const corpo = $('#janela-corpo');
const abrir = $('#janela-abrir');
function mostrar({ titulo, html, link, classe = '' }) {
  $('#janela-titulo').textContent = titulo;
  corpo.innerHTML = html;
  abrir.hidden = !link;
  if (link) abrir.href = link;
  janela.className = classe;
  janela.showModal();
}
function fechar() { janela.close(); }
// o evento 'close' chega depois; só limpa se nada foi aberto nesse meio-tempo
janela.addEventListener('close', () => { if (!janela.open) corpo.innerHTML = ''; });
$('#janela-fechar').addEventListener('click', fechar);
janela.addEventListener('click', (e) => { if (e.target === janela) fechar(); });

// ------------------------------------------------------------------ simulações
const gradeSims = $('#grade-sims');
for (const s of SIMS) {
  const url = `fisica3d/sim.html?s=${s.id}`;
  const c = el('button', { className: 'cartao', type: 'button' }, `
    <div class="midia"><img src="fisica3d/miniaturas/${s.id}.jpg" alt="" loading="lazy"><span class="play" aria-hidden="true">▶</span></div>
    <div class="info"><span class="etiqueta">${esc(s.area)}</span><h3>${esc(s.titulo)}</h3><p>${esc(s.resumo)}</p></div>`);
  c.setAttribute('aria-label', `Abrir a simulação ${s.titulo}`);
  c.addEventListener('click', () => {
    // no celular a simulação fica melhor ocupando a tela toda
    if (innerWidth < 760) { location.href = url; return; }
    mostrar({ titulo: s.titulo, html: `<iframe src="${url}" title="${esc(s.titulo)}" allow="fullscreen; autoplay"></iframe>`, link: url });
  });
  gradeSims.append(c);
}

// ------------------------------------------------------------------ vídeos
function cartaoVideo(v, vertical) {
  const c = el('button', { className: 'cartao', type: 'button' }, `
    <div class="midia">
      <video src="videos/${v.id}.mp4" poster="videos/${v.id}.jpg" muted loop playsinline preload="none"></video>
      <span class="duracao" title="duração do vídeo completo">${vertical ? '' : 'vídeo de '}${esc(v.total)}</span>
      <span class="play" aria-hidden="true">▶</span>
    </div>
    <div class="info"><span class="etiqueta">${esc(v.tag)}</span><h3>${esc(v.titulo)}</h3>${v.resumo ? `<p>${esc(v.resumo)}</p>` : ''}</div>`);
  c.setAttribute('aria-label', `Assistir: ${v.titulo}`);
  const video = c.querySelector('video');
  if (mouseFino) {
    c.addEventListener('mouseenter', () => video.play().catch(() => {}));
    c.addEventListener('mouseleave', () => video.pause());
  } else if (!semMovimento) {
    visivel.observe(video);
  }
  c.addEventListener('click', () => {
    video.pause();
    mostrar({
      titulo: v.titulo, classe: vertical ? 'vertical' : '',
      html: `<video src="videos/${v.id}.mp4" poster="videos/${v.id}.jpg" controls autoplay playsinline></video>`,
    });
  });
  return c;
}
// em telas de toque não há "passar o mouse": toca sozinho quando aparece na tela
const visivel = new IntersectionObserver((itens) => {
  for (const it of itens) {
    if (it.isIntersecting) it.target.play().catch(() => {}); else it.target.pause();
  }
}, { threshold: 0.6 });
VIDEOS_H.forEach((v) => $('#grade-h').append(cartaoVideo(v, false)));
VIDEOS_V.forEach((v) => $('#grade-v').append(cartaoVideo(v, true)));

// ------------------------------------------------------------------ slides
for (const s of SLIDES) {
  const b = el('button', { type: 'button' }, `<img src="slides/${s.arq}.webp" alt="${esc(s.alt)}" loading="lazy">`);
  b.addEventListener('click', () => mostrar({ titulo: s.alt, classe: 'imagem', html: `<img src="slides/${s.arq}.webp" alt="${esc(s.alt)}">` }));
  $('#galeria').append(b);
}

// ------------------------------------------------------------------ ebooks
const fmt = (n) => n.toLocaleString('pt-BR');
const numeroWhats = (CONTATO.whatsapp || '').replace(/\D/g, '');
// ------------------------------------------------------------------ compra
// Cada botão "Comprar" abre a janela de checkout com as formas configuradas:
// plataforma (link em config.js EBOOKS) e/ou Pix direto (PAGAMENTO.pix.chave).
const PRODUTOS = new Map();
const temPix = () => Boolean(PAGAMENTO?.pix?.chave?.trim());
const linkConversa = () => numeroWhats ? `https://wa.me/${numeroWhats}`
  : CONTATO.instagram ? `https://ig.me/m/${CONTATO.instagram}` : '#contato';
const ondeConversa = () => numeroWhats ? 'no WhatsApp' : CONTATO.instagram ? `no Direct do @${CONTATO.instagram}` : 'pelo contato';

// curto: o botão mostra só o preço (cartões estreitos); o rótulo completo vai no aria-label
function botaoCompra(id, titulo, cfg, classe = 'botao primario', curto = false, capa = '') {
  PRODUTOS.set(id, { titulo, cfg: cfg || {}, capa });
  const preco = cfg?.preco || '';
  const rotulo = `${cfg?.link || temPix() ? 'Comprar' : 'Quero este'}${preco ? ' · ' + preco : ''}`;
  const texto = curto && preco ? preco : rotulo;
  return `<button class="${classe}" type="button" data-compra="${esc(id)}" aria-label="${esc(rotulo + ': ' + titulo)}">${esc(texto)}</button>`;
}

function abrirCompra(id) {
  const p = PRODUTOS.get(id);
  if (!p) return;
  const { titulo, cfg, capa } = p;
  const valor = valorPix(cfg.valor ?? cfg.preco ?? '');
  const blocos = [];

  if (cfg.link) blocos.push(`
    <section class="pag-opcao">
      <h4>Cartão, boleto ou Pix</h4>
      <p>Pagamento seguro pela plataforma. O PDF chega no seu e-mail logo depois da confirmação.</p>
      <a class="botao primario" href="${esc(cfg.link)}" target="_blank" rel="noopener">Ir para o pagamento ↗</a>
    </section>`);

  if (temPix() && valor) {
    const { chave, nome, cidade } = PAGAMENTO.pix;
    const codigo = brcode({ chave, nome, cidade, valor, txid: 'FI' + id });
    let qr = '';
    if (window.qrcode) {
      const q = window.qrcode(0, 'M');
      q.addData(codigo);
      q.make();
      qr = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
    }
    blocos.push(`
    <section class="pag-opcao pix">
      <h4>Pix${cfg.link ? ' direto' : ''}</h4>
      <div class="pix-corpo">
        <div class="pix-qr" role="img" aria-label="QR Code do Pix de R$ ${valor.replace('.', ',')}">${qr}</div>
        <div class="pix-passos">
          <ol>
            <li>Abra o app do banco e escaneie o QR Code, ou use o <b>Pix copia e cola</b>. O valor já vem preenchido.</li>
            <li>Mande o comprovante ${esc(ondeConversa())} dizendo qual ebook comprou.</li>
            <li>Você recebe o PDF ${esc(PAGAMENTO.prazo || 'em breve')}.</li>
          </ol>
          <label class="pix-rotulo" for="pix-codigo">Pix copia e cola</label>
          <textarea id="pix-codigo" readonly rows="3">${esc(codigo)}</textarea>
          <div class="acoes">
            <button class="botao primario pequeno" type="button" id="pix-copiar">Copiar código</button>
            <a class="botao pequeno" href="${esc(linkConversa())}" target="_blank" rel="noopener">Enviar comprovante</a>
          </div>
        </div>
      </div>
    </section>`);
  }

  if (!blocos.length) blocos.push(`
    <section class="pag-opcao">
      <h4>Peça ${esc(ondeConversa())}</h4>
      <p>Mande uma mensagem com o nome do ebook. Eu respondo com a forma de pagamento e envio o PDF.</p>
      <a class="botao primario" href="${esc(linkConversa())}" target="_blank" rel="noopener">Pedir este ebook</a>
    </section>`);

  mostrar({
    titulo: 'Comprar ebook',
    classe: 'checkout',
    html: `
    <div class="pag">
      <header class="pag-produto">
        ${capa ? `<img src="${esc(capa)}" alt="">` : ''}
        <div><h3>${esc(titulo)}</h3><p class="pag-preco">${esc(cfg.preco || '')}</p><p class="pag-formato">PDF · leitura no computador, tablet ou celular</p></div>
      </header>
      ${blocos.join('')}
      <p class="pag-nota">Dúvidas? Fale ${esc(ondeConversa())}.</p>
    </div>`,
  });

  const copiar = corpo.querySelector('#pix-copiar');
  if (copiar) copiar.addEventListener('click', async () => {
    const campoCodigo = corpo.querySelector('#pix-codigo');
    try { await navigator.clipboard.writeText(campoCodigo.value); }
    catch { campoCodigo.select(); document.execCommand('copy'); }
    copiar.textContent = 'Copiado ✓';
    setTimeout(() => { copiar.textContent = 'Copiar código'; }, 2500);
  });
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-compra]');
  if (b) abrirCompra(b.dataset.compra);
});
function verCapa(src, alt) {
  mostrar({ titulo: alt, classe: 'imagem capa', html: `<img src="${src}" alt="${esc(alt)}">` });
}

// coleção completa
{
  const L = LIVROS.completo;
  const box = $('#livro-completo');
  box.innerHTML = `
    <button class="capa-grande" type="button" aria-label="Ampliar a capa da coleção completa"><img src="ebooks/capas/completo.webp" alt="Capa: Artigos Clássicos da Física, coleção integral"></button>
    <div class="destaque-texto">
      <span class="etiqueta">coleção completa</span>
      <h3>Artigos Clássicos da Física</h3>
      <p class="sub">Traduções integrais para o português, a partir das edições originais. De Newton a Hubble.</p>
      <ul class="fatos">
        <li><b>${fmt(L.paginas)}</b> páginas</li>
        <li><b>${L.textos}</b> textos</li>
        <li><b>${L.autores}</b> autores</li>
        <li><b>1672–1929</b></li>
      </ul>
      <ul class="checks">
        <li>Newton, Leibniz, Émilie du Châtelet (as <em>Instituições de física</em> inteiras), Carnot, Faraday, Maxwell, Clausius, Gibbs, Boltzmann, Planck, Einstein, Noether, Hubble e muitos outros</li>
        <li>Notas de tradução, equações revisadas em LaTeX e as pranchas e figuras originais</li>
        <li>Sumário clicável e marcadores: vá direto a qualquer artigo</li>
        <li>Inclui todo o conteúdo dos 6 volumes temáticos e dos 49 cadernos por autor</li>
      </ul>
      <div class="acoes">
        ${botaoCompra('completo', 'Artigos Clássicos da Física: coleção completa', EBOOKS.completo, 'botao primario', false, 'ebooks/capas/completo.webp')}
        <a class="botao" href="ebooks/amostra/amostra-artigos-classicos.pdf" download>Amostra grátis</a>
      </div>
    </div>`;
  box.querySelector('.capa-grande').addEventListener('click', () => verCapa('ebooks/capas/completo.webp', 'Artigos Clássicos da Física: coleção integral'));
}

// volumes temáticos + edição avulsa de Carnot
// lista de autores longa vira "A · B · … e mais N"
function encurta(lista, max = 8) {
  const nomes = lista.split(' · ');
  return nomes.length <= max + 1 ? lista : `${nomes.slice(0, max).join(' · ')} e mais ${nomes.length - max}`;
}
{
  const grade = $('#grade-temas');
  const itens = [
    ...LIVROS.temas.map((t) => ({ ...t, capa: t.id, detalhe: `${t.textos} · ${fmt(t.paginas)} páginas` })),
    { id: 'carnot-reflexoes', capa: 'carnot-reflexoes', titulo: 'Reflexões sobre a Potência Motriz do Fogo',
      subtitulo: 'Sadi Carnot, 1824: o livro que deu origem à segunda lei da termodinâmica.',
      autores: 'Edição avulsa, com o fac-símile da folha de rosto original', detalhe: `tradução integral · ${LIVROS.carnot.paginas} páginas` },
  ];
  for (const t of itens) {
    const c = el('article', { className: 'livro' }, `
      <button class="livro-capa" type="button" aria-label="Ampliar a capa de ${esc(t.titulo)}"><img src="ebooks/capas/${t.capa}.webp" alt="Capa: ${esc(t.titulo)}" loading="lazy"></button>
      <div class="livro-info">
        <h4>${esc(t.titulo)}</h4>
        <p class="sub">${esc(t.subtitulo)}</p>
        <p class="detalhe">${esc(t.detalhe)}</p>
        <p class="autores">${esc(encurta(t.autores))}</p>
        ${botaoCompra(t.id, t.titulo, EBOOKS[t.id], 'botao pequeno primario', false, `ebooks/capas/${t.capa}.webp`)}
      </div>`);
    c.querySelector('.livro-capa').addEventListener('click', () => verCapa(`ebooks/capas/${t.capa}.webp`, t.titulo));
    grade.append(c);
  }
}

// cadernos por autor
{
  const trilho = $('#trilho-autores');
  $('#n-autores').textContent = `${LIVROS.autores.length} cadernos`;
  for (const a of LIVROS.autores) {
    const cfg = { preco: EBOOKS.autorPreco, link: EBOOKS.autores?.[a.id] || '' };
    const c = el('article', { className: 'caderno' }, `
      <button class="livro-capa" type="button" aria-label="Ampliar a capa de ${esc(a.nome)}"><img src="ebooks/capas/autor-${a.id}.webp" alt="Capa do caderno de ${esc(a.nome)}" loading="lazy"></button>
      <h4>${esc(a.nome)}</h4>
      <p class="detalhe">${esc(a.textos)} · ${fmt(a.paginas)} p.</p>
      ${botaoCompra(a.id, `Caderno de ${a.nome}`, cfg, 'botao pequeno', true, `ebooks/capas/autor-${a.id}.webp`)}`);
    c.title = a.subtitulo;
    c.querySelector('.livro-capa').addEventListener('click', () => verCapa(`ebooks/capas/autor-${a.id}.webp`, `${a.nome}: ${a.subtitulo}`));
    trilho.append(c);
  }
  const passo = () => Math.max(240, trilho.clientWidth * 0.8);
  document.querySelector('.trilho-seta.esq').addEventListener('click', () => trilho.scrollBy({ left: -passo(), behavior: semMovimento ? 'auto' : 'smooth' }));
  document.querySelector('.trilho-seta.dir').addEventListener('click', () => trilho.scrollBy({ left: passo(), behavior: semMovimento ? 'auto' : 'smooth' }));
}

// páginas de exemplo
{
  const PAGINAS = [
    { arq: 'newton-1672', alt: 'Newton, 1672: carta sobre a nova teoria da luz e das cores' },
    { arq: 'chatelet-1740', alt: 'Émilie du Châtelet, 1740: Instituições de física, com prancha original' },
    { arq: 'carnot-1824', alt: 'Carnot, 1824: fac-símile da folha de rosto e nota sobre a tradução' },
    { arq: 'einstein-1905', alt: 'Einstein, 1905: sobre a eletrodinâmica dos corpos em movimento' },
  ];
  for (const p of PAGINAS) {
    const b = el('button', { type: 'button' }, `<img src="ebooks/paginas/${p.arq}.webp" alt="${esc(p.alt)}" loading="lazy"><span>${esc(p.alt)}</span>`);
    b.addEventListener('click', () => mostrar({ titulo: p.alt, classe: 'imagem pagina', html: `<img src="ebooks/paginas/${p.arq}.webp" alt="${esc(p.alt)}">` }));
    $('#folheie').append(b);
  }
}

// ------------------------------------------------------------------ contato
const icone = {
  whats: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>',
  email: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  insta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
};
const botoes = $('#botoes-contato');
const numero = (CONTATO.whatsapp || '').replace(/\D/g, '');
if (numero) {
  botoes.append(el('a', { className: 'botao whats', href: `https://wa.me/${numero}?text=${encodeURIComponent(CONTATO.mensagem || '')}`, target: '_blank', rel: 'noopener' }, `${icone.whats} Chamar no WhatsApp`));
}
if (CONTATO.email) {
  botoes.append(el('a', { className: 'botao', href: `mailto:${CONTATO.email}?subject=${encodeURIComponent('Contato pelo portfólio')}` }, `${icone.email} ${esc(CONTATO.email)}`));
}
if (CONTATO.instagram) {
  botoes.append(el('a', { className: `botao${numero ? '' : ' primario'}`, href: `https://instagram.com/${CONTATO.instagram}`, target: '_blank', rel: 'noopener' }, `${icone.insta} @${esc(CONTATO.instagram)}`));
}
if (!numero && !CONTATO.email) console.info('Física Ilustrada: preencha o WhatsApp e o e-mail em config.js para mostrar esses botões.');

// ------------------------------------------------------------------ números que contam
$('#ano').textContent = new Date().getFullYear();
if (!semMovimento) {
  const contar = new IntersectionObserver((itens) => {
    for (const it of itens) {
      if (!it.isIntersecting) continue;
      contar.unobserve(it.target);
      const b = it.target, alvo = +b.dataset.n, t0 = performance.now(), dur = 1100;
      const passo = (t) => {
        const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        b.textContent = Math.round(alvo * e).toLocaleString('pt-BR');
        if (k < 1) requestAnimationFrame(passo);
      };
      requestAnimationFrame(passo);
    }
  }, { threshold: 0.8 });
  document.querySelectorAll('.numeros b[data-n]').forEach((b) => contar.observe(b));
}
