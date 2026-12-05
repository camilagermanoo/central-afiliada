/* Tela Hoje: card da meta, rotina diária, comandas de produção e próximos da fila. */
(function (CA) {
  'use strict';
  var u = CA.util;
  var d = CA.dados;
  var c = CA.calculos;

  var ROTINA = [
    { id: 'pesquisa-shopee', rotulo: 'Pesquisa Diária Shopee', plataforma: 'shopee' },
    { id: 'pesquisa-tiktok', rotulo: 'Pesquisa Diária TikTok Shop', plataforma: 'tiktok' },
    { id: 'creditos-flow', rotulo: 'Créditos do Flow conferidos' },
    { id: 'videos-postados', rotulo: 'Vídeos do dia postados' },
    { id: 'painel-afiliada', rotulo: 'Painel de afiliada conferido (após 17h30)' },
    { id: 'resultados-lancados', rotulo: 'Resultados lançados' },
    { id: 'comentarios', rotulo: 'Comentários respondidos' }
  ];

  function itensDaRotina(plataforma) {
    return ROTINA.filter(function (i) { return !i.plataforma || plataforma === 'todas' || i.plataforma === plataforma; });
  }

  function cardMeta(estado, produtos) {
    var cfg = estado.config;
    var mes = u.mesAtual();
    var t = c.totais(c.doMes(c.resultadosDaPlataforma(estado), mes));
    var progresso = c.progressoMeta(t.comissao, cfg.metaMensal);
    var falta = c.faltaParaMeta(t.comissao, cfg.metaMensal);
    var postados = produtos.filter(function (p) { return p.status === 'postado' && u.mesDe(p.postadoEm) === mes; }).length;
    var producao = produtos.filter(function (p) { return p.status === 'producao'; }).length;

    return '<div class="bloco">' +
      '<div class="bloco-titulo"><h3>Meta de ' + u.escapeHtml(u.nomeDoMes(mes)) + '</h3>' +
        '<span class="contador">' + u.porcentagem(progresso, 0) + '</span></div>' +
      '<div class="bloco-corpo">' +
        '<p class="meta-rotulo">Comissão do mês</p>' +
        '<p class="meta-valor">' + u.reais(t.comissao) + '</p>' +
        u.barraProgresso(progresso, 'Progresso da meta de ' + u.reais(cfg.metaMensal)) +
        '<p class="meta-falta">' + (falta > 0
          ? 'Faltam ' + u.reais(falta) + ' para ' + u.reais(cfg.metaMensal)
          : 'Meta de ' + u.reais(cfg.metaMensal) + ' batida.') + '</p>' +
        '<div class="numeros">' +
          '<div><strong>' + u.numero(t.vendas) + '</strong><span>vendas no mês</span></div>' +
          '<div><strong>' + u.numero(postados) + '</strong><span>vídeos postados</span></div>' +
          '<div><strong>' + u.numero(producao) + '</strong><span>em produção</span></div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function cardRotina(estado) {
    var dia = u.hoje();
    var marcados = estado.rotina[dia] || {};
    var itens = itensDaRotina(estado.config.plataforma);
    var feitos = itens.filter(function (i) { return marcados[i.id]; }).length;
    return '<div class="bloco">' +
      '<div class="bloco-titulo"><h3>Rotina do dia</h3><span class="contador">' + feitos + '/' + itens.length + '</span></div>' +
      '<div class="bloco-corpo">' +
        '<ul class="checklist">' + itens.map(function (i) {
          return '<li><label><input type="checkbox" data-acao="rotina" data-item="' + i.id + '" data-foco="rotina-' + i.id + '"' +
            (marcados[i.id] ? ' checked' : '') + '><span>' + u.escapeHtml(i.rotulo) + '</span></label></li>';
        }).join('') + '</ul>' +
      '</div>' +
    '</div>';
  }

  function comanda(p) {
    var feitas = d.ETAPAS.filter(function (e) { return p.etapas[e.id]; }).length;
    return '<article class="comanda" aria-label="' + u.escapeHtml(p.nome) + '">' +
      '<div class="comanda-topo">' +
        '<div class="nome">' + u.linkHtml(p.link, p.nome) + '</div>' +
        '<div class="linha-info">' + u.etiquetaPlataforma(p.plataforma) +
          '<span>' + feitas + ' de ' + d.ETAPAS.length + ' etapas</span></div>' +
        u.barraProgresso(feitas / d.ETAPAS.length, 'Progresso de ' + p.nome, 'barra-fina') +
      '</div>' +
      '<ul class="checklist">' + d.ETAPAS.map(function (e, i) {
        return '<li><label><input type="checkbox" data-acao="etapa" data-produto="' + u.escapeHtml(p.id) + '" data-etapa="' + e.id + '"' +
          ' data-foco="etapa-' + u.escapeHtml(p.id) + '-' + e.id + '"' + (p.etapas[e.id] ? ' checked' : '') + '>' +
          '<span><span class="etapa-num">' + (i + 1) + '.</span> ' + u.escapeHtml(e.rotulo) + '</span></label></li>';
      }).join('') + '</ul>' +
    '</article>';
  }

  function cardComandas(produtos) {
    var lista = produtos.filter(function (p) { return p.status === 'producao'; });
    return '<div class="bloco">' +
      '<div class="bloco-titulo"><h3 id="titulo-comandas" tabindex="-1">Comandas em produção</h3>' +
        '<span class="contador">' + u.plural(lista.length, 'vídeo', 'vídeos') + '</span></div>' +
      '<div class="bloco-corpo">' + (lista.length
        ? '<div class="comandas">' + lista.map(comanda).join('') + '</div>'
        : '<div class="vazio"><p>Nenhum vídeo em produção. Escolha um produto em “Próximos da fila” e toque em Produzir.</p></div>') +
      '</div>' +
    '</div>';
  }

  function cardFila(estado, produtos) {
    var cfg = estado.config;
    var fila = produtos
      .filter(function (p) { return p.status === 'pesquisado'; })
      .sort(function (a, b) { return b.nota - a.nota || a.nome.localeCompare(b.nome, 'pt-BR'); })
      .slice(0, 5);
    var temEstimada = false;
    var itens = fila.map(function (p, i) {
      var cv = c.comissaoPorVenda(p, cfg);
      var vm = c.vendasParaMeta(p, cfg);
      if (cv.estimada) temEstimada = true;
      return '<li>' +
        '<span class="posicao" aria-hidden="true">' + (i + 1) + '</span>' +
        '<div class="info">' +
          '<div class="nome">' + u.linkHtml(p.link, p.nome) + '</div>' +
          '<div class="detalhes">' + u.etiquetaPlataforma(p.plataforma) +
            '<span>Nota ' + u.numero(p.nota) + '</span>' +
            '<span>' + u.reais(p.preco) + '</span>' +
            '<span>' + u.valorComissao(cv) + ' por venda</span>' +
            (vm.vendas ? '<span>' + u.numero(vm.vendas) + ' vendas p/ meta</span>' : '') +
          '</div>' +
        '</div>' +
        '<div class="acoes"><button type="button" class="btn btn-primario btn-pequeno" data-acao="produzir" data-produto="' +
          u.escapeHtml(p.id) + '" data-foco="produzir-' + u.escapeHtml(p.id) + '">Produzir</button></div>' +
      '</li>';
    });
    return '<div class="bloco">' +
      '<div class="bloco-titulo"><h3>Próximos da fila</h3><a class="contador" href="#produtos">Ver produtos</a></div>' +
      '<div class="bloco-corpo">' + (fila.length
        ? '<ol class="fila">' + itens.join('') + '</ol>' + (temEstimada ? u.legendaEstimada(cfg) : '')
        : '<div class="vazio"><p>Fila vazia. Rode a Pesquisa Diária e importe os produtos.</p></div>') +
      '</div>' +
    '</div>';
  }

  function cardGerar(produtos) {
    var dia = u.hoje();
    var deHoje = produtos.filter(function (p) { return p.dataPesquisa === dia; }).length;
    return '<div class="destaque-gerar">' +
      '<div><h3>Produtos do dia</h3>' +
        '<p>' + (deHoje
          ? u.plural(deHoje, 'produto pesquisado hoje', 'produtos pesquisados hoje') + '. Gere mais quando quiser.'
          : 'Ainda sem produtos de hoje. Gere a Pesquisa Diária e importe a lista em poucos passos.') + '</p></div>' +
      '<button type="button" class="btn btn-primario btn-grande" data-acao="gerar">Gerar produtos do dia</button>' +
    '</div>';
  }

  function render(el, ctx) {
    var estado = ctx.estado();
    var produtos = c.produtosDaPlataforma(estado);
    var dataExtensa = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

    el.innerHTML =
      '<div class="titulo-tela"><h2 id="titulo-tela">Hoje</h2><span class="subtitulo">' + u.escapeHtml(dataExtensa) + '</span></div>' +
      cardGerar(produtos) +
      '<div class="grade-2">' + cardMeta(estado, produtos) + cardRotina(estado) + '</div>' +
      cardComandas(produtos) +
      cardFila(estado, produtos);

    el.addEventListener('change', function (e) {
      var alvo = e.target;
      var acao = alvo.getAttribute('data-acao');

      if (acao === 'rotina') {
        var dia = u.hoje();
        if (!estado.rotina[dia]) estado.rotina[dia] = {};
        estado.rotina[dia][alvo.getAttribute('data-item')] = alvo.checked;
        ctx.salvar();
      }

      if (acao === 'etapa') {
        var produto = estado.produtos.find(function (p) { return p.id === alvo.getAttribute('data-produto'); });
        if (!produto) return;
        var etapa = alvo.getAttribute('data-etapa');
        produto.etapas[etapa] = alvo.checked;
        if (etapa === 'postado' && alvo.checked) {
          d.definirStatus(produto, 'postado');
          ctx.salvar();
          u.avisar('“' + produto.nome + '” postado em ' + u.dataBR(produto.postadoEm) + '.');
          var titulo = document.getElementById('titulo-comandas');
          if (titulo) titulo.focus();
          return;
        }
        ctx.salvar();
      }
    });

    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-acao="gerar"]')) {
        CA.gerador.abrir(ctx);
        return;
      }
      var botao = e.target.closest('[data-acao="produzir"]');
      if (!botao) return;
      var produto = estado.produtos.find(function (p) { return p.id === botao.getAttribute('data-produto'); });
      if (!produto) return;
      d.definirStatus(produto, 'producao');
      ctx.salvar();
      u.avisar('“' + produto.nome + '” foi para produção.');
      var titulo = document.getElementById('titulo-comandas');
      if (titulo) titulo.focus();
    });
  }

  CA.views = CA.views || {};
  CA.views.hoje = { render: render, ROTINA: ROTINA };
})(window.CA = window.CA || {});
