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

**Links** é a tela de abertura: serve para achar o link de um produto quando alguém pede.
- Busque pelo nome (sem precisar de acento) ou pelo número do post (`12` ou `#12`).
- **Copiar link** copia só o link. **Copiar resposta** copia uma mensagem pronta, que pode ser mudada em **Texto da resposta** (use `{nome}`, `{link}` e `{numero}`).
- **Colar do Muse:** cole a mensagem inteira com os produtos do carrossel. Cada link vira um produto, com o nome tirado da mesma linha ou do texto logo acima. Dá para corrigir os nomes antes de salvar, e links que já estão salvos são ignorados. Esses produtos entram com o status **Carrossel (Muse)** e não aparecem na fila de produção.
- Cada produto ganha um número que só cresce (o do “comenta 12”). Produtos antigos recebem número na ordem em que foram cadastrados.

Além dela, o site tem as abas **Hoje · Produtos · Resultados** e o **?** para o Manual. A plataforma escolhida no cabeçalho (Todas, Shopee ou TikTok Shop) filtra tudo e fica salva.

**Hoje** é um roteiro em 4 passos. O passo atual fica em destaque, e os concluídos se recolhem.

1. **Gerar produtos:** traz a Pesquisa Diária para a fila (veja abaixo).
2. **Produzir:** toque em **Produzir** num dos melhores da fila. A comanda mostra só a próxima etapa, com um botão **Feito**. **Desfazer última** volta uma etapa, e **Ver todas as etapas** mostra a lista completa. Se o vídeo já foi feito e postado por fora, **Feito** na fila marca o produto como postado de uma vez.
3. **Postar:** quando as etapas terminam, o vídeo aparece aqui. Toque em **Postei e vinculei o produto**.
4. **Lançar resultado:** uma semana depois de postado, cada vídeo aparece aqui para lançar vendas, comissão e visualizações (se não vendeu, coloque 0). Até lá, ele fica na lista “Aguardando uma semana”, com a data em que libera. Cliques são opcionais, na aba Resultados.

Os produtos da fila continuam à vista no passo **Produzir**, mesmo com um vídeo em produção. Um vídeo só aparece em **Lançar resultado** uma semana depois de postado.

O card **Horários de hoje** mostra a grade de postagem do dia, com o próximo horário em destaque e os horários fortes (★) para vídeos de conversão e desejo. **Ver a semana** abre a grade completa no Manual.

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
js/views/links.js        Links: busca, copiar link e Colar do Muse
js/views/hoje.js
js/views/produtos.js
js/views/resultados.js
js/views/pesquisas.js   documentos da Pesquisa Diária (dentro de Produtos)
js/views/manual.js
js/views/configuracoes.js
js/views/gerador.js     pedido da Pesquisa Diária e importação dos produtos do dia
js/app.js               inicialização e rotas (#links, #hoje, #produtos, #resultados, #manual)
```

Os scripts são clássicos (carregados em ordem com `defer`), e não módulos ES. Assim o site funciona tanto abrindo o arquivo direto do disco quanto no GitHub Pages.

O repositório contém só código: nenhum dado pessoal, senha ou chave.

---

Desenvolvido por [Camila Germano](https://camilagermanoo.github.io)
