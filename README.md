# Central de afiliada

Site pessoal para gerir a operação de afiliada **Shopee** (casa e decoração) e **TikTok Shop** (moda feminina), com meta de **R$ 1.000 por mês** em comissões.

Com ele dá para:

- seguir o roteiro do dia;
- acompanhar cada vídeo da pesquisa até a postagem;
- guardar os produtos pesquisados e as comissões reais;
- lançar resultados e ver o progresso da meta;
- consultar as regras do projeto.

Feito em HTML, CSS e JavaScript puro, sem framework, sem bibliotecas e sem etapa de build. Funciona no computador e no celular.

**Endereço:** https://camilagermanoo.github.io/central-afiliada/

## Telas

| Hoje (celular) | Produtos | Resultados |
| --- | --- | --- |
| ![Tela Hoje no celular](docs/prints/hoje-celular.png) | ![Tela Produtos](docs/prints/produtos.png) | ![Tela Resultados](docs/prints/resultados.png) |

Os prints usam dados de exemplo.

## Como usar no dia a dia

O site tem duas áreas, escolhidas nos botões **TikTok Shop** e **Shopee** do cabeçalho. Cada uma tem as suas abas e a sua cor (preto com rosa no TikTok, laranja na Shopee), e o site abre na última área usada. O **?** abre o Manual nas duas.

### Área TikTok Shop

**Hoje** mostra os produtos que a Pesquisa Diária trouxe (ela roda sozinha às 10h, no app do Claude, e importa os produtos aqui). Cada produto tem:
- **Postei:** o produto vai para Postados;
- **Descartar:** o produto sai da lista.

Em **Marcados hoje** dá para desfazer os toques do dia. Se a pesquisa não rodou, **Gerar produtos à mão** abre o pedido para colar no Claude. No fim da tela fica a grade de **Horários de hoje**, com o próximo horário em destaque e os fortes (★) para vídeos de conversão e desejo.

**Postados** guarda o que já foi postado. A lista fica escondida até você digitar: busque pelo nome (sem precisar de acento) ou pelo número (`12` ou `#12`). Aparecem até 20 resultados, os mais novos primeiro. Não tem botão de copiar link: no TikTok Shop a compra é pelo carrinho do vídeo.

### Área Shopee

**Links** guarda os carrosséis do Muse. Em **Colar do Muse**, cole a mensagem inteira (o texto e a lista com os links). O site separa:
- o **título**, tirado do texto ("os links dos 10 luxos de casa…" vira "10 luxos de casa");
- a **abertura** da mensagem do Direct (o "Oi! Aqui estão os links…");
- os **produtos**, com o nome da mesma linha do link ou do texto logo acima. Dá para corrigir os nomes antes de salvar. Um link que já estava salvo entra no carrossel com o número antigo.

Você digita a **palavra do post** (a que as pessoas comentam), que é opcional. Ao buscar pela palavra, pelo título, por um produto ou pelo número, aparece o carrossel com **Copiar mensagem do Direct** (abertura + a lista com nome e link de cada produto). Em **Ver produtos e editar** ficam o **Copiar link** de cada produto, a edição de título, palavra e abertura, e **Apagar carrossel** (os produtos continuam salvos).

Os produtos soltos também aparecem na busca, com **Copiar link** e **Copiar resposta**.

O texto do **Copiar resposta** pode ser mudado em **Texto da resposta** (use `{nome}`, `{link}` e `{numero}`). Cada produto ganha um número que só cresce (o do “comenta 12”).

### Telas que ficaram fora do menu

**Produtos** (lista completa, edição e importação em JSON) abre pelo link **Ver todos os produtos e editar**, em Postados e em Links. **Resultados** continua no endereço `#resultados`.

**Produtos**
- O cadastro pede só nome, plataforma, link e preço. O resto fica em **Mais detalhes**.
- No celular, cada produto mostra o essencial. **Mais detalhes** abre comissão %, nota, classificação e ações.
- Produto postado tem o atalho **Lançar resultado**.
- Os documentos da Pesquisa Diária ficam no fim da tela.
- Produto sem comissão verificada aparece com `*` (comissão estimada em 8%).

**Resultados:** lançamentos com totais, resumo por produto e gráfico do mês.

**?** (Manual): regras fixas, fórmulas, fluxo de cada vídeo, regras de retenção e padrões do CapCut.

### Fórmulas

- Comissão por venda = preço × (comissão % ou comissão padrão) ÷ 100
- Vendas para a meta = arredondar para cima (meta mensal ÷ comissão por venda)
- Comissão do mês = soma das comissões lançadas no mês corrente
- Progresso da meta = comissão do mês ÷ meta mensal

## Backup e restauração

Os dados ficam **só no navegador** em que foram lançados (localStorage, chave `central-afiliada:v1`). O computador e o celular **não** compartilham dados entre si. Limpar os dados do navegador apaga tudo.

- **Exportar:** ícone de engrenagem → **Exportar backup (.json)**. O arquivo baixado se chama `central-afiliada-backup-AAAA-MM-DD.json`.
- **Restaurar:** engrenagem → **Importar backup (.json)** → escolha o arquivo → confirme. Os dados atuais são substituídos pelos do arquivo.
- **Passar dados do computador para o celular:** exporte em um, envie o arquivo para o outro e importe.
- **Aviso:** quando o último backup passa de 7 dias, aparece uma faixa discreta abaixo do cabeçalho com o botão “Exportar backup agora”.
- **Apagar tudo:** engrenagem → **Apagar todos os dados** → digite `APAGAR` para confirmar.

> Os arquivos de backup têm seus dados. Não coloque esses arquivos no repositório: o `.gitignore` já ignora `central-afiliada-backup-*.json`.

## Gerar produtos do dia

O botão fica na tela **Hoje** e em **Produtos**. O site é estático e não faz a pesquisa sozinho: ele prepara o pedido e recebe a resposta, em dois passos.

1. **Copiar o pedido:** escolha Shopee (casa e decoração) ou TikTok Shop (moda feminina).
   - Na Shopee, o botão copia o pedido e já abre uma conversa nova numa aba. A pesquisa precisa do Chrome conectado e da Shopee logada.
   - Na moda, o pedido vai na conversa com o prompt próprio.
   - O pedido “Pesquisa Diária” leva os produtos já cadastrados (para não repetir), os que estão em produção (para evitar parecidos) e o pedido de um bloco JSON no final do documento.
2. **Colar a resposta:** cole o documento inteiro (o site encontra o bloco JSON) e toque em **Importar produtos**. Ao importar:
   - os produtos novos entram na fila e aparecem listados com nota, preço, comissão por venda e vendas para a meta;
   - links repetidos são ignorados.

Em **Opções**, dá para guardar o link do documento (ele vai para os documentos da Pesquisa Diária) e ver o texto do pedido.

## Importar produtos

Em **Produtos → Importação rápida (JSON)**, cole uma lista no formato:

```json
[
  {"nome":"...","plataforma":"shopee","link":"https://...","preco":29.99,"comissaoPct":null,"nota":81,"classificacao":"popular consolidado","dataPesquisa":"2026-12-05"}
]
```

- Campos obrigatórios: `nome` e `plataforma` (`"shopee"` ou `"tiktok"`). Itens sem nome ou com plataforma inválida são recusados, e o motivo aparece na tela.
- `comissaoPct: null` marca a comissão como não verificada.
- `classificacao`: `tendência confirmada`, `popular consolidado`, `emergente` ou `pouco explorada`.
- Links que já existem são ignorados, para não duplicar produtos.
- Sem `status`, o produto entra como “pesquisado” e vai para a fila.

## Rodar no computador

Basta abrir o `index.html` no navegador, com dois cliques. Não precisa de servidor nem de instalação.

Os dados de quando o site é aberto pelo arquivo ficam separados dos dados do site publicado no GitHub Pages. Use o backup para levar os dados de um para o outro.

## Publicar no GitHub Pages

1. No GitHub, abra o repositório **central-afiliada** → **Settings** → **Pages**.
2. Em **Build and deployment**, escolha **Source: Deploy from a branch**.
3. Escolha a branch **main** e a pasta **/ (root)**, e clique em **Save**.
4. Em um ou dois minutos o site fica no ar em https://camilagermanoo.github.io/central-afiliada/

Cada `git push` na `main` publica a versão nova automaticamente. Ao mudar CSS ou JS, aumente o número `?v=` dos arquivos no `index.html`, para o navegador não ficar com a versão antiga guardada.

## Estrutura

```
index.html
css/estilo.css
js/util.js              formatação (R$, datas pt-BR), escape de HTML, ids, diálogos
js/dados.js             localStorage, versão, migração, exportar/importar
js/calculos.js          fórmulas de comissão, meta e totais
js/horarios.js         grade de horários de postagem da semana
js/views/links.js        Links (Shopee) e Postados (TikTok): busca, copiar link e Colar do Muse
js/views/hoje.js         Hoje (TikTok): produtos da pesquisa com Postei e Descartar, e horários
js/views/produtos.js
js/views/resultados.js
js/views/pesquisas.js   documentos da Pesquisa Diária (dentro de Produtos)
js/views/manual.js
js/views/configuracoes.js
js/views/gerador.js     pedido da Pesquisa Diária e importação dos produtos do dia
js/app.js               inicialização, áreas TikTok Shop e Shopee e rotas (#hoje, #postados, #links, #produtos, #resultados, #manual)
```

Os scripts são clássicos (carregados em ordem com `defer`), e não módulos ES. Assim o site funciona tanto abrindo o arquivo direto do disco quanto no GitHub Pages.

O repositório contém só código: nenhum dado pessoal, senha ou chave.

---

Desenvolvido por [Camila Germano](https://camilagermanoo.github.io)
