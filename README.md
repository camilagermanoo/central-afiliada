# Central de afiliada

Site pessoal para gerir a operação de afiliada **Shopee** (casa e decoração) e **TikTok Shop** (moda feminina), com meta de **R$ 1.000 por mês** em comissões.

Com ele dá para:

- acompanhar a rotina do dia;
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

1. **Escolha a plataforma** no seletor do cabeçalho (Todas, Shopee ou TikTok Shop). A escolha filtra todas as telas e fica salva.
2. **Hoje**
   - Toque em **Gerar produtos do dia** para trazer a Pesquisa Diária para a fila (veja abaixo).
   - Marque a rotina diária. O checklist recomeça a cada dia, e o histórico fica guardado.
   - Em **Próximos da fila** aparecem os 5 produtos pesquisados de maior nota. Toque em **Produzir** para abrir a comanda do vídeo.
   - Em cada comanda, marque as 8 etapas. Ao marcar **Postado**, o produto passa para o status “postado” com a data de hoje.
3. **Produtos**
   - Cadastre produtos, filtre por status e busque por nome.
   - Edite a comissão % e o status direto na tabela. Clique nos cabeçalhos para ordenar.
   - Produto sem comissão verificada aparece com `*` (comissão estimada em 8%).
4. **Resultados**
   - Depois de conferir o painel de afiliada (após 17h30), lance visualizações, cliques, vendas e comissão de cada produto.
   - O card da meta, os totais, o resumo por produto e o gráfico do mês são atualizados na hora.
5. **Pesquisas:** guarde o link de cada documento da Pesquisa Diária.
6. **Manual:** regras fixas, fórmulas, fluxo de cada vídeo, regras de retenção e padrões do CapCut.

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

O botão fica na tela **Hoje** e em **Produtos**. O site é estático e não faz a pesquisa sozinho: ele prepara o pedido e recebe a resposta, em três passos.

1. **Copiar o pedido:** escolha Shopee (casa e decoração) ou TikTok Shop (moda feminina) e toque em **Copiar pedido**. O texto “Pesquisa Diária” já leva:
   - os produtos cadastrados daquela plataforma, para não repetir;
   - os que estão em produção, para evitar produtos parecidos;
   - o pedido de um bloco JSON no final do documento.
2. **Colar na conversa:** o segundo botão abre uma conversa nova para colar o pedido. A pesquisa da Shopee precisa do Chrome conectado e da Shopee logada. A de moda vai na conversa com o prompt próprio.
3. **Colar a resposta:** cole o JSON ou o documento inteiro (o site encontra o bloco JSON) e, se quiser, o link do documento. Ao importar:
   - os produtos novos entram na fila como “pesquisado” e aparecem listados com nota, preço, comissão por venda e vendas para a meta;
   - links repetidos são ignorados;
   - o documento entra em **Pesquisas**;
   - a rotina “Pesquisa Diária” do dia é marcada.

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

Cada `git push` na `main` publica a versão nova automaticamente.

## Estrutura

```
index.html
css/estilo.css
js/util.js              formatação (R$, datas pt-BR), escape de HTML, ids, diálogos
js/dados.js             localStorage, versão, migração, exportar/importar
js/calculos.js          fórmulas de comissão, meta e totais
js/views/hoje.js
js/views/produtos.js
js/views/resultados.js
js/views/pesquisas.js
js/views/manual.js
js/views/configuracoes.js
js/views/gerador.js     pedido da Pesquisa Diária e importação dos produtos do dia
js/app.js               inicialização e rotas (#hoje, #produtos, #resultados, #pesquisas, #manual)
```

Os scripts são clássicos (carregados em ordem com `defer`), e não módulos ES. Assim o site funciona tanto abrindo o arquivo direto do disco quanto no GitHub Pages.

O repositório contém só código: nenhum dado pessoal, senha ou chave.

---

Desenvolvido por [Camila Germano](https://camilagermanoo.github.io)
