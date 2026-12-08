// =====================================================================
//  CONTATOS DO PORTFÓLIO: edite só este arquivo.
//  Deixe '' (vazio) o que você não quiser mostrar: o botão some sozinho.
// =====================================================================
export const CONTATO = {
  // Número com DDI e DDD, só dígitos. Ex.: '5534999998888'
  whatsapp: '',
  // Mensagem que já aparece escrita quando a pessoa abre o WhatsApp
  mensagem: 'Olá! Vi o portfólio da Física Ilustrada e gostaria de conversar.',
  // E-mail de contato (de preferência um e-mail só para trabalho)
  email: '',
  // Instagram, sem o @
  instagram: 'fisicailustrada',
};

// =====================================================================
//  EBOOKS: preços e links de compra.
//  - preco: o texto que aparece no site (são SUGESTÕES: ajuste à vontade).
//  - link: cole aqui o link de checkout da Hotmart/Kiwify de cada produto.
//    Sem link, o botão vira "Quero este" e abre uma conversa no WhatsApp
//    (ou no Direct do Instagram, se o WhatsApp estiver vazio).
// =====================================================================
export const EBOOKS = {
  'completo':              { preco: 'R$ 97',    link: '' },
  'tema-energia':          { preco: 'R$ 47',    link: '' },
  'tema-gravitacao':       { preco: 'R$ 37',    link: '' },
  'tema-eletromagnetismo': { preco: 'R$ 37',    link: '' },
  'tema-luz':              { preco: 'R$ 24,90', link: '' },
  'tema-materia':          { preco: 'R$ 24,90', link: '' },
  'tema-quantica':         { preco: 'R$ 24,90', link: '' },
  'carnot-reflexoes':      { preco: 'R$ 14,90', link: '' },
  // Cadernos por autor: preço padrão e, se quiser, links individuais
  // (ex.: autores: { einstein: 'https://pay.kiwify.com.br/...' }).
  autorPreco: 'R$ 9,90',
  autores: {},
};
