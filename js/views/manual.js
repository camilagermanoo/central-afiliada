/* Tela Manual: conteúdo fixo do projeto, em seções recolhíveis. */
(function (CA) {
  'use strict';
  var u = CA.util;

  // Lembra quais seções estão abertas enquanto a página estiver aberta.
  var abertas = { regras: true };
  var rolarPara = null;

  /** Abre uma seção e rola até ela no próximo desenho da tela. */
  function abrir(id) { abertas[id] = true; rolarPara = id; }

  function tabelaHorarios() {
    var hz = CA.horarios;
    var hojeDia = new Date().getDay();
    var cab = hz.ORDEM_SEMANA.map(function (d) {
      return '<th scope="col"' + (d === hojeDia ? ' class="hoje"' : '') + '>' + hz.DIAS[d] + '</th>';
    }).join('');
    var colunas = hz.ORDEM_SEMANA.map(function (d) { return hz.horariosDoDia(d); });
    var linhas = '';
    for (var i = 0; i < colunas[0].length; i++) {
      linhas += '<tr><th scope="row">' + (i + 1) + '</th>' + colunas.map(function (col, j) {
        var x = col[i];
        var classes = (x.forte ? 'forte' : '') + (hz.ORDEM_SEMANA[j] === hojeDia ? ' hoje' : '');
        return '<td' + (classes.trim() ? ' class="' + classes.trim() + '"' : '') + '>' +
          (x.forte ? '<span aria-hidden="true">★ </span><span class="sr">forte: </span>' : '') + x.hora + '</td>';
      }).join('') + '</tr>';
    }
    return '<p>Horário de Brasília. ★ ' + hz.LEGENDA_FORTE + ' ' + hz.LEGENDA_OUTROS + '</p>' +
      '<div class="rolagem"><table class="grade-horarios"><thead><tr><th scope="col">#</th>' + cab + '</tr></thead><tbody>' +
      linhas + '</tbody></table></div>';
  }

  function secao(id, titulo, conteudo) {
    return '<details class="dobra" id="manual-' + id + '"' + (abertas[id] ? ' open' : '') + '>' +
      '<summary>' + titulo + '</summary><div class="conteudo">' + conteudo + '</div></details>';
  }

  function lista(itens, ordenada) {
    var tag = ordenada ? 'ol' : 'ul';
    return '<' + tag + '>' + itens.map(function (i) { return '<li>' + i + '</li>'; }).join('') + '</' + tag + '>';
  }

  function link(url) {
    return '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + url + '</a>';
  }

  function render(el, ctx) {
    var cfg = ctx.estado().config;
    var pct = u.escapeHtml(u.numero(cfg.comissaoPadrao));

    var regras = lista([
      '<strong>Nunca inventar dados.</strong> O que não foi confirmado é marcado como “não verificado”.',
      '<strong>Fidelidade total ao produto:</strong> cor, formato, material, textura, proporções, número de peças, detalhes e funções.',
      '<strong>Fórmulas de comissão</strong> — sempre as da seção abaixo, sem atalhos.',
      '<strong>Nenhum texto em primeira pessoa.</strong>',
      '<strong>Nada de urgência falsa.</strong>'
    ]);

    var formulas = lista([
      '<strong>Comissão por venda</strong> = preço × (comissão % verificada ou comissão padrão) ÷ 100',
      '<strong>Vendas necessárias para a meta</strong> = arredondar para cima (meta mensal ÷ comissão por venda)',
      'Sem comissão verificada, o valor aparece com <strong>*</strong>: “* comissão estimada em ' + pct + '%, não verificada”.',
      '<strong>Comissão do mês</strong> = soma das comissões lançadas em Resultados no mês corrente (respeita o filtro de plataforma).',
      '<strong>Progresso da meta</strong> = comissão do mês ÷ meta mensal (' + u.escapeHtml(u.reais(cfg.metaMensal)) + ').'
    ]);

    var fluxo = '<ol class="fluxo">' + [
      '<strong>Shopee / TikTok Shop</strong> — salvar a foto de referência do produto.',
      '<strong>ChatGPT</strong> — gerar a imagem “depois”.',
      '<strong>Claude</strong> — conferir a fidelidade ao produto.',
      '<strong>ChatGPT</strong> — gerar a imagem “antes”.',
      '<strong>Google Flow</strong> — 3 clipes de 8s: A antes, B ação, C resultado (cerca de 30 créditos).',
      '<strong>Claude</strong> — conferir os clipes.',
      '<strong>CapCut</strong> — edição em 1080p / 30fps.',
      '<strong>Conferir o preço</strong> no dia da postagem.',
      '<strong>Postar</strong> e vincular o produto.'
    ].map(function (i) { return '<li><span>' + i + '</span></li>'; }).join('') + '</ol>';

    var retencao = lista([
      'Gancho no 1º segundo, com o produto já em ação.',
      'Loop aberto.',
      'Corte a cada 2–3s.',
      'Problema rápido e revelação aos 6–8s, na batida da música.',
      'Textos de até 6 palavras.',
      'Mostrar o resultado funcionando.',
      'Prova social só com números verificados.',
      'Preço no fim, conferido no dia.',
      'CTA “link no vídeo” + pergunta na legenda.',
      'Final em loop.',
      'Sem urgência falsa.',
      'Vídeo de 15–22s.'
    ], true);

    var capcut = lista([
      '<strong>Texto:</strong> branco, negrito, contorno preto, tamanho 10–11, posição X 0 / Y 450.',
      '<strong>Transição gratuita:</strong> Clássico → “Sobrepor” ou “Deslizar”.',
      '<strong>Música gratuita</strong> com fade-out de 1s; trilha original muda.',
      '<strong>Arquivos:</strong> <code>A_produto_antes.mp4</code>, <code>B_produto_acao.mp4</code>, <code>C_produto_resultado.mp4</code>.',
      '<strong>Export:</strong> 1080p / 30fps / MP4.'
    ]);

    var links = lista([
      'Painel de afiliada Shopee: ' + link('https://affiliate.shopee.com.br/'),
      'CapCut: ' + link('https://www.capcut.com/'),
      'Google Flow: ' + link('https://labs.google/fx/tools/flow')
    ]);

    el.innerHTML =
      '<div class="titulo-tela"><h2 id="titulo-tela">Manual</h2><span class="subtitulo">Regras fixas do projeto</span></div>' +
      '<div class="manual">' +
        secao('regras', 'Regras fixas', regras) +
        secao('formulas', 'Fórmulas de comissão', formulas) +
        secao('horarios', 'Grade de horários', tabelaHorarios()) +
        secao('fluxo', 'Fluxo de cada vídeo', fluxo) +
        secao('retencao', '12 regras de retenção', retencao) +
        secao('capcut', 'Padrões do CapCut', capcut) +
        secao('links', 'Links', links) +
      '</div>';

    el.querySelectorAll('details.dobra').forEach(function (det) {
      det.addEventListener('toggle', function () { abertas[det.id.replace('manual-', '')] = det.open; });
    });
    if (rolarPara) {
      var alvo = el.querySelector('#manual-' + rolarPara);
      rolarPara = null;
      if (alvo) setTimeout(function () { alvo.scrollIntoView({ block: 'start' }); }, 0);
    }
  }

  CA.views = CA.views || {};
  CA.views.manual = { render: render, abrir: abrir };
})(window.CA = window.CA || {});
