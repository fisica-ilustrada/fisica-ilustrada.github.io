# Portfólio Física Ilustrada: como publicar

## No ar
O site está publicado em **https://fisica-ilustrada.github.io** (repositório
`fisica-ilustrada/fisica-ilustrada.github.io`, organização *fisica-ilustrada*
dentro da conta dragonlinegamer-netizen). Esta pasta já é o repositório.

**Para atualizar** depois de editar qualquer arquivo, no PowerShell, nesta pasta:
`git add -A`, depois `git commit -m "o que mudou"` e depois `git push`.
Em 1 ou 2 minutos o site muda. As seções abaixo ficam como referência.

## 1. Antes de publicar: seus contatos
Abra `config.js` e preencha:
- `whatsapp`: só dígitos, com 55 e DDD (ex.: `5534999998888`)
- `email`: de preferência um e-mail só para trabalho

O que ficar vazio não aparece no site.

## 2. Publicar de graça no GitHub Pages (recomendado)
1. Crie uma conta em https://github.com (o nome de usuário vira o endereço:
   `fisicailustrada.github.io`, por exemplo).
2. Instale o **GitHub Desktop**: https://desktop.github.com
3. No GitHub Desktop: *File → Add local repository* → escolha esta pasta
   (`Projetos\portfolio-fisica-ilustrada`) → ele oferece *create a repository*: aceite.
4. Clique em **Publish repository**. Desmarque "Keep this code private".
   - Se quiser o endereço curto `SEUUSUARIO.github.io`, dê esse nome ao repositório.
5. No site do GitHub, abra o repositório → **Settings → Pages** →
   *Source: Deploy from a branch* → branch `main`, pasta `/ (root)` → **Save**.
6. Em 1 ou 2 minutos o site está no ar no endereço que aparece nessa página.

Para atualizar depois: edite os arquivos, abra o GitHub Desktop, escreva uma
frase em *Summary*, clique em **Commit** e depois em **Push origin**.

## Alternativa sem instalar nada: Netlify
Crie uma conta em https://app.netlify.com, vá em *Add new site → Deploy manually*
e arraste esta pasta inteira para a página.

## Domínio próprio (opcional)
Registre `fisicailustrada.com.br` (ou outro) em https://registro.br e siga
*Settings → Pages → Custom domain* no GitHub.

## 3. Vender os ebooks (seção "Ebooks" do site)
O site só mostra a vitrine (capas, páginas de exemplo e uma amostra grátis).
**Os PDFs completos nunca vão para esta pasta**: tudo aqui fica público.
Eles estão em `Projetos\artigos-classicos-fisica\entrega\pdf\`
(`completo\`, `temas\`, `avulsos\`, `autores\`).

**Janela de compra.** Todo botão "Comprar" abre, no próprio site, uma janela
com as formas de pagamento que estiverem configuradas em `config.js`:

- **Pix direto (QR Code + copia e cola).** Preencha `PAGAMENTO.pix.chave` com uma
  **chave aleatória** (crie no app do banco: CPF, e-mail ou telefone ficariam
  públicos). O site gera o código Pix com o valor exato de cada ebook. O comprador
  paga e manda o comprovante no Direct, e você envia o PDF. Atenção: o app do
  banco de quem paga mostra o nome do titular da conta.
- **Cartão, boleto ou Pix com entrega automática.** Aparece quando o produto
  tem `link` (passos abaixo).
- **Sem nenhum dos dois**, a janela manda o comprador pedir pelo Direct.

**Com checkout automático** (o cliente paga e recebe o PDF sozinho):
1. Crie conta na **Kiwify** (kiwify.com.br) ou na **Hotmart** (hotmart.com).
   As duas aceitam vender como pessoa física, com CPF; a nota e o imposto
   ficam com você (veja a seção 4).
2. Crie um produto do tipo **ebook / arquivo para download** para cada item.
   Comece só pelos mais fortes: *Coleção completa* e os 6 *volumes por tema*.
   Os 49 cadernos por autor podem esperar.
3. Envie o PDF correspondente, use a capa de `ebooks\capas\` (ou a original em
   `entrega\pdf\capas\`) e copie o texto do site para a descrição.
4. Copie o **link de checkout** de cada produto e cole em `config.js`, em
   `EBOOKS`, no campo `link` do item certo. O botão passa a dizer "Comprar · preço".
5. Os preços em `config.js` são sugestões: mude à vontade (são só texto).

## 4. Imposto (pessoa física)
Venda como pessoa física entra no **Carnê-Leão** (declaração mensal na Receita,
pelo e-CAC) quando passar da faixa de isenção. Se as vendas crescerem, abrir um MEI
pode compensar. Confirme com um contador antes de vender em volume.

## O que tem aqui
- `index.html`, `estilo.css`, `site.js`: a página (os textos estão no index.html,
  as listas de simulações, vídeos e slides no início de site.js)
- `config.js`: contatos, preços e links de compra dos ebooks
- `ebooks/`: capas, páginas de exemplo, amostra grátis em PDF e `dados.js` (números da coleção)
- `fisica3d/`: 8 simulações de amostra (só elas: o acervo completo fica de fora)
- `videos/`: trechos leves (~20 s) dos vídeos + capas; `ferramentas/gerar-videos.sh` refaz os trechos
- `slides/`: 8 slides exportados em WebP

Tamanho total: ~40 MB (o GitHub Pages aceita até 1 GB).
