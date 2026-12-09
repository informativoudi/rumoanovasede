# RUMO À #NOVASEDE — página oficial do projeto da Nova Sede

Página única com tudo sobre a Nova Sede da Unimed Uberlândia (atualizações, ficha técnica, dúvidas e Pesquisa de Expectativas), servida pelo GitHub Pages.
O conteúdo é editado no **montador** (`montador.html`), que publica sozinho neste repositório. É o mesmo esquema dos montadores do Informativo do Cooperado e do Boletim.

## O que tem aqui

| Arquivo | O que é |
| --- | --- |
| `index.html` | A página oficial. |
| `montador.html` + `montador.js` | O montador (CMS) da Comunicação: editar, ver a prévia e publicar. |
| `dados.json` | Todo o conteúdo da página. **Gerado pelo montador — não edite à mão.** |
| `acesso.json` | Usuários da equipe e o token criptografado. Criado pelo montador ao salvar a equipe. |
| `novasede.js` / `novasede.css` | Renderizador e estilos. A página e a prévia do montador usam os mesmos. |
| `assets/fonts/` | Unimed Sans e Unimed Slab. |
| `assets/img/` | Marcas Unimed Uberlândia e o Pinheiro. |
| `imagens/` | Imagens enviadas pelo montador. A pasta é criada sozinha na primeira publicação. |
| `.github/workflows/publicar.yml` | Automação: descompacta .zip enviados, apaga o .zip e publica o site. |

## Endereços

Repositório sugerido: `informativoudi/rumoanovasede` (se usar outro nome, troque no botão **GitHub** do montador).

| Uso | Endereço |
| --- | --- |
| Página | `https://informativoudi.github.io/rumoanovasede/` |
| Abrir uma atualização direto | `https://informativoudi.github.io/rumoanovasede/?atualizacao=ID` (o ID aparece no montador) |
| Montador | `https://informativoudi.github.io/rumoanovasede/montador.html` |

## Como colocar no ar

1. Crie o repositório no GitHub (público, para o GitHub Pages gratuito).
2. Suba o conteúdo desta pasta **descompactado**, na raiz do repositório. Confira se a pasta `.github` foi junto (ela fica oculta no Windows e no Mac). Se não for, crie pelo site: **Add file → Create new file**, nome `.github/workflows/publicar.yml`, e cole o conteúdo do arquivo.
3. Em **Settings → Pages → Build and deployment → Source**, escolha **GitHub Actions**.
4. Na aba **Actions**, a automação "Publicar página" roda e, em cerca de um minuto, a página abre no endereço do Pages.

Depois disso, para trocar arquivos do site (layout, montador, marcas), basta enviar um `.zip` pelo **Add file → Upload files**: a automação descompacta, apaga o zip e publica. O `dados.json`, o `acesso.json` e a pasta `imagens/` que já estão no repositório nunca são substituídos pelo zip.

## Conectar o montador e cadastrar a equipe

1. Gere um token em **Settings → Developer settings → Personal access tokens → Fine-grained tokens**: acesso só a este repositório, **Contents: Read and write**.
2. Abra o montador, clique em **GitHub**, cole o token, **Testar conexão** e **Salvar**.
3. Clique em **Gerenciar equipe** e cadastre cada pessoa com usuário e senha (mínimo 10 caracteres). Previstos no descritivo: Joander, Laura Reis, Nycolas e Ana Veloso.
4. **Salvar equipe.** Em cerca de um minuto, cada pessoa entra no montador só com usuário e senha.

O token fica no `acesso.json` criptografado com uma chave da equipe; cada senha destrava essa chave. Para trocar a senha de alguém, adicione de novo com o mesmo usuário. Trocou o token? Abra a equipe e clique em **Salvar equipe**.

## Rotina da Comunicação

- **Novo comunicado enviado por e-mail:** montador › Últimas atualizações › **Nova atualização** › título, data, resumo e o link (ou o texto completo) › **Publicar no site**.
- A ordem é sempre pela data. A mais recente ganha a etiqueta **Novo** por 5 dias. A página mostra as 4 últimas; o resto fica em **Ver anteriores**.
- Para tirar uma atualização do ar sem apagar, marque **Ocultar da página**.
- **Mapa:** Ficha técnica › Mapa › cole o código do Google Maps (**Compartilhar › Incorporar um mapa › Copiar HTML**) para a posição exata. Também aceita coordenadas ou um endereço. O link curto do celular (`maps.app.goo.gl`) serve só para o botão "Abrir trajeto no mapa".
- **Imagens do projeto:** Ficha técnica › Adicionar imagens. Escreva a legenda e a descrição de cada uma (a descrição é lida por leitores de tela).
- **Dúvidas:** adicione, edite e use as setas para reordenar.
- O botão laranja no **Publicar no site** indica que há alterações que ainda não estão no site.
- Se duas pessoas editarem ao mesmo tempo, o montador avisa quando houver uma versão mais nova publicada.

Aberto pelo computador (arquivo baixado, fora do GitHub Pages), o montador entra em **modo de teste**: dá para editar e ver a prévia, mas publicar exige o GitHub.

## Colocar no Framer

**Jeito recomendado: Embed › URL.** No Framer, coloque um bloco **Embed**, escolha **URL** e cole `https://informativoudi.github.io/rumoanovasede/`. Largura **Fill** e altura **100vh** (a tela toda). A página rola por dentro do bloco, com o menu fixo no topo, e os botões levam às seções.

**Alternativa: altura automática (Embed › HTML).** Em **Mais › Colocar no Framer**, abra "Alternativa" e copie o código. O bloco cresce junto com a página e quem rola é a página do Framer. Só funciona se o Framer não isolar o código numa caixa própria; se a página tremer ou o menu não rolar, volte para o jeito recomendado.

Links diretos (`?atualizacao=ID`, `#duvidas`) funcionam no endereço do GitHub Pages; no modo URL do Framer eles não são repassados.

## Indicadores e dados pessoais

A página **não coleta dados** de quem acessa e não usa cookies próprios. Os botões (report, pesquisa, formulário de dúvidas, mapa e outros) avisam o clique para uma ferramenta de medição, **se uma for instalada** com alinhamento da Comunicação: Google Analytics/Tag Manager (`gtag`/`dataLayer`), Plausible, ou o site que incorpora a página (mensagem `novasede:evento`).
O mapa da Ficha técnica é do Google Maps, carregado só quando a pessoa chega até ele.
