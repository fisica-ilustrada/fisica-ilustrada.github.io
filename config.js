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
//    Com link, a janela de compra mostra "Cartão, boleto ou Pix" (entrega
//    automática do PDF pela plataforma).
// =====================================================================
export const EBOOKS = {
  'completo':              { preco: 'R$ 97',    link: 'https://pay.kiwify.com.br/1AIugGn' },
  'tema-energia':          { preco: 'R$ 47',    link: 'https://pay.kiwify.com.br/7KPVOHM' },
  'tema-gravitacao':       { preco: 'R$ 37',    link: 'https://pay.kiwify.com.br/181JX4i' },
  'tema-eletromagnetismo': { preco: 'R$ 37',    link: 'https://pay.kiwify.com.br/0nA5kzo' },
  'tema-luz':              { preco: 'R$ 24,90', link: 'https://pay.kiwify.com.br/AiiXQun' },
  'tema-materia':          { preco: 'R$ 24,90', link: 'https://pay.kiwify.com.br/EH8xmeP' },
  'tema-quantica':         { preco: 'R$ 24,90', link: 'https://pay.kiwify.com.br/JdaJxDM' },
  'carnot-reflexoes':      { preco: 'R$ 14,90', link: 'https://pay.kiwify.com.br/I6qIqp6' },
  // Cadernos por autor: preço padrão e, se quiser, links individuais
  // (ex.: autores: { einstein: 'https://pay.kiwify.com.br/...' }).
  autorPreco: 'R$ 9,90',
  autores: {},
};

// =====================================================================
//  PAGAMENTO PELO PIX, direto no site (QR Code + copia e cola).
//  - chave: cole a sua chave Pix. Use uma CHAVE ALEATÓRIA (crie no app do
//    banco): CPF, telefone ou e-mail ficariam públicos no site.
//    Vazio = a opção Pix não aparece.
//  - Atenção: no app do banco de quem paga aparece o nome do titular da conta.
//  - nome e cidade: vão dentro do código Pix (sem acento, até 25 e 15 letras).
//  - prazo: quanto tempo você leva para mandar o PDF depois do comprovante.
// =====================================================================
export const PAGAMENTO = {
  pix: { chave: '', nome: 'FISICA ILUSTRADA', cidade: 'UBERLANDIA' },
  prazo: 'em até 12 horas',
};
