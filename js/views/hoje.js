/* Tela Hoje: roteiro do dia (gerar → produzir → postar → lançar resultado) e meta. */
(function (CA) {
  'use strict';
  var u = CA.util;
  var d = CA.dados;
  var c = CA.calculos;

  var LIMITE_LANCAR = 5;
  var DIAS_ESPERA = 7; // resultado de um vídeo só é lançado uma semana depois de postado

  var tela = { abertos: {} }; // passos concluídos que foram reabertos

  /* ---------- Etapas da comanda ---------- */

  function proximaEtapa(p) {
    for (var i = 0; i < d.ETAPAS.length; i++) if (!p.etapas[d.ETAPAS[i].id]) return d.ETAPAS[i];
    return null;
  }
  function quantasFeitas(p) {
    return d.ETAPAS.filter(function (e) { return p.etapas[e.id]; }).length;
  }
  /** Todas as etapas antes de "Postado" concluídas. */
  function prontoParaPostar(p) {
    return d.ETAPAS.every(function (e) { return e.id === 'postado' || p.etapas[e.id]; });
  }

  /* ---------- Pedaços de HTML ---------- */

  function cardMeta(estado, produtos) {
    var cfg = estado.config;
    var mes = u.mesAtual();
    var t = c.totais(c.doMes(c.resultadosDaPlataforma(estado), mes));
    var progresso = c.progressoMeta(t.comissao, cfg.metaMensal);
    var falta = c.faltaParaMeta(t.comissao, cfg.metaMensal);
    var postados = produtos.filter(function (p) { return p.status === 'postado' && u.mesDe(p.postadoEm) === mes; }).length;

    return '<div class="bloco meta-compacta"><div class="bloco-corpo">' +
      '<div class="meta-linha">' +
        '<div><p class="meta-rotulo">Comissão de ' + u.escapeHtml(u.nomeDoMes(mes).split(' de ')[0]) + '</p>' +
          '<p class="meta-valor">' + u.reais(t.comissao) + '</p></div>' +
        '<div class="meta-lado"><strong>' + u.porcentagem(progresso, 0) + '</strong><span>de ' + u.reais(cfg.metaMensal) + '</span></div>' +
      '</div>' +
      u.barraProgresso(progresso, 'Progresso da meta de ' + u.reais(cfg.metaMensal)) +
      '<p class="meta-falta">' + (falta > 0 ? 'Faltam <strong>' + u.reais(falta) + '</strong>' : '<strong>Meta batida!</strong>') +
        ' · ' + u.plural(t.vendas, 'venda', 'vendas') + ' · ' + u.plural(postados, 'vídeo postado', 'vídeos postados') + ' no mês</p>' +
    '</div></div>';
  }

  /** Um passo do roteiro. situacao: 'feito' | 'agora' | 'depois'. */
  function passo(id, numero, titulo, situacao, resumo, corpo) {
    var aberto = situacao !== 'feito' || tela.abertos[id];
    return '<section class="passo-dia passo-' + situacao + '" aria-labelledby="passo-titulo-' + id + '">' +
      '<div class="passo-cabeca">' +
        '<span class="passo-num" aria-hidden="true">' + (situacao === 'feito' ? '✓' : numero) + '</span>' +
        '<div class="passo-textos"><h3 id="passo-titulo-' + id + '">' + u.escapeHtml(titulo) +
          (situacao === 'agora' ? ' <span class="chip">agora</span>' : '') +
          (situacao === 'feito' ? '<span class="sr"> (concluído)</span>' : '') + '</h3>' +
          '<p class="passo-resumo">' + resumo + '</p></div>' +
        (situacao === 'feito'
          ? '<button type="button" class="btn-link" data-acao="alternar" data-passo="' + id + '" data-foco="alternar-' + id + '" aria-expanded="' + !!aberto + '">' +
              (aberto ? 'Fechar' : 'Ver') + '</button>'
          : '') +
      '</div>' +
      (aberto && corpo ? '<div class="passo-corpo">' + corpo + '</div>' : '') +
    '</section>';
  }

  function comanda(p) {
    var proxima = proximaEtapa(p);
    var feitas = quantasFeitas(p);
    var id = u.escapeHtml(p.id);
    return '<article class="comanda" aria-label="' + u.escapeHtml(p.nome) + '">' +
      '<div class="comanda-topo">' +
        '<div class="nome">' + u.linkHtml(p.link, p.nome) + '</div>' +
        '<div class="linha-info">' + u.etiquetaPlataforma(p.plataforma) +
          '<span>' + feitas + ' de ' + d.ETAPAS.length + ' etapas</span></div>' +
        u.barraProgresso(feitas / d.ETAPAS.length, 'Progresso de ' + p.nome, 'barra-fina') +
      '</div>' +
      '<div class="comanda-acao">' +
        (proxima ? '<button type="button" class="btn btn-primario btn-bloco" data-acao="avancar" data-produto="' + id + '" data-foco="avancar-' + id + '">' +
          'Feito: ' + u.escapeHtml(proxima.rotulo) + '</button>' : '') +
        '<div class="comanda-rodape">' +
          (feitas > 0 ? '<button type="button" class="btn-link" data-acao="voltar" data-produto="' + id + '" data-foco="voltar-' + id + '">Desfazer última</button>' : '<span></span>') +
          '<details class="mini"><summary>Ver todas as etapas</summary>' +
            '<ul class="checklist">' + d.ETAPAS.map(function (e, i) {
              return '<li><label><input type="checkbox" data-acao="etapa" data-produto="' + id + '" data-etapa="' + e.id + '"' +
                ' data-foco="etapa-' + id + '-' + e.id + '"' + (p.etapas[e.id] ? ' checked' : '') + '>' +
                '<span><span class="etapa-num">' + (i + 1) + '.</span> ' + u.escapeHtml(e.rotulo) + '</span></label></li>';
            }).join('') + '</ul>' +
          '</details>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function listaFila(estado, fila) {
    var cfg = estado.config;
    var temEstimada = false;
    var html = '<ol class="fila">' + fila.map(function (p, i) {
      var cv = c.comissaoPorVenda(p, cfg);
      if (cv.estimada) temEstimada = true;
      return '<li>' +
        '<span class="posicao" aria-hidden="true">' + (i + 1) + '</span>' +
        '<div class="info">' +
          '<div class="nome">' + u.linkHtml(p.link, p.nome) + '</div>' +
          '<div class="detalhes">' + u.etiquetaPlataforma(p.plataforma) +
            '<span>Nota ' + u.numero(p.nota) + '</span>' +
            '<span>' + u.reais(p.preco) + '</span>' +
            '<span>' + u.valorComissao(cv) + ' por venda</span>' +
          '</div>' +
        '</div>' +
        '<div class="acoes"><button type="button" class="btn btn-primario btn-pequeno" data-acao="produzir" data-produto="' +
          u.escapeHtml(p.id) + '" data-foco="produzir-' + u.escapeHtml(p.id) + '">Produzir</button>' +
          '<button type="button" class="btn btn-pequeno" data-acao="feito-direto" data-produto="' + u.escapeHtml(p.id) +
          '" title="Já postei este vídeo">Feito</button></div>' +
      '</li>';
    }).join('') + '</ol>';
    return html + (temEstimada ? u.legendaEstimada(cfg) : '');
  }

  function formLancar(p) {
    var id = u.escapeHtml(p.id);
    return '<form class="lancar-rapido" data-produto="' + id + '" novalidate>' +
      '<div class="lancar-nome">' + u.linkHtml(p.link, p.nome) + ' ' + u.etiquetaPlataforma(p.plataforma) + '</div>' +
      '<label class="campo"><span>Vendas</span><input name="vendas" type="number" min="0" step="1" inputmode="numeric" placeholder="0"></label>' +
      '<label class="campo"><span>Comissão (R$)</span><input name="comissao" type="text" inputmode="decimal" autocomplete="off" placeholder="0,00"></label>' +
      '<label class="campo campo-views"><span>Visualizações</span><input name="visualizacoes" type="number" min="0" step="1" inputmode="numeric" placeholder="0"></label>' +
      '<button type="submit" class="btn btn-primario">Lançar</button>' +
    '</form>';
  }

  function cardHorarios() {
    var hz = CA.horarios;
    var lista = hz.hoje();
    var proximo = lista.filter(function (x) { return x.situacao === 'proximo'; })[0];
    return '<div class="bloco">' +
      '<div class="bloco-titulo"><h3>Horários de hoje</h3>' +
        '<a class="btn-link" href="#manual" data-acao="ver-semana">Ver a semana</a></div>' +
      '<div class="bloco-corpo">' +
        '<p class="passo-dica">' + (proximo
          ? 'Próximo: <strong>' + proximo.hora + '</strong>' + (proximo.forte ? ' ★ conversão ou desejo' : ' · descoberta, demonstração ou UGC')
          : 'Os horários de hoje já passaram.') + '</p>' +
        '<ul class="horarios">' + lista.map(function (x) {
          return '<li class="horario ' + x.situacao + (x.forte ? ' forte' : '') + '">' +
            (x.forte ? '<span aria-hidden="true">★ </span>' : '') + x.hora +
            '<span class="sr">' + (x.forte ? ', horário forte' : '') + (x.situacao === 'proximo' ? ', próximo' : x.situacao === 'passou' ? ', já passou' : '') + '</span></li>';
        }).join('') + '</ul>' +
        '<p class="legenda">★ ' + hz.LEGENDA_FORTE + ' ' + hz.LEGENDA_OUTROS + '</p>' +
      '</div>' +
    '</div>';
  }

  /** Data (AAAA-MM-DD) em que o vídeo completa a semana e o resultado pode ser lançado. */
  function liberaEm(postadoEm) {
    var p = String(postadoEm).split('-').map(Number);
    return u.dataISO(new Date(p[0], p[1] - 1, p[2] + DIAS_ESPERA));
  }

  /* ---------- Render ---------- */

  function render(el, ctx) {
    var estado = ctx.estado();
    var cfg = estado.config;
    var dia = u.hoje();
    var produtos = c.produtosDaPlataforma(estado);
    var dataExtensa = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

    var deHoje = produtos.filter(function (p) { return p.dataPesquisa === dia && p.status !== 'carrossel'; });
    var emProducao = produtos.filter(function (p) { return p.status === 'producao'; });
    var produzindo = emProducao.filter(function (p) { return !prontoParaPostar(p); });
    var prontos = emProducao.filter(prontoParaPostar);
    var postadosHoje = produtos.filter(function (p) { return p.postadoEm === dia; });
    var fila = produtos
      .filter(function (p) { return p.status === 'pesquisado'; })
      .sort(function (a, b) { return b.nota - a.nota || a.nome.localeCompare(b.nome, 'pt-BR'); });
    var resultadosHoje = c.resultadosDaPlataforma(estado).filter(function (r) { return r.data === dia; });
    // Cada vídeo recebe um resultado só, uma semana (DIAS_ESPERA) depois de postado.
    var comResultado = {};
    estado.resultados.forEach(function (r) { comResultado[r.produtoId] = true; });
    var semResultado = produtos
      .filter(function (p) { return p.status === 'postado' && !comResultado[p.id]; })
      .sort(function (a, b) { return String(a.postadoEm).localeCompare(String(b.postadoEm)); });
    var paraLancar = semResultado.filter(function (p) { var dias = u.diasDesde(p.postadoEm); return dias === null || dias >= DIAS_ESPERA; });
    var aguardando = semResultado.filter(function (p) { return paraLancar.indexOf(p) < 0; });

    // Situação de cada passo
    var feito = {
      gerar: deHoje.length > 0,
      produzir: produzindo.length === 0 && fila.length === 0 && (prontos.length > 0 || postadosHoje.length > 0),
      postar: prontos.length === 0 && postadosHoje.length > 0,
      lancar: paraLancar.length === 0 && resultadosHoje.length > 0
    };
    var ordem = ['gerar', 'produzir', 'postar', 'lancar'];
    var atual = null;
    ordem.forEach(function (k) {
      if (k === 'lancar' && !paraLancar.length) return;
      if (!atual && !feito[k]) atual = k;
    });
    function situacao(k) { return feito[k] ? 'feito' : k === atual ? 'agora' : 'depois'; }

    // 1. Gerar
    var corpoGerar = '<button type="button" class="btn btn-primario btn-grande" data-acao="gerar">' +
      (feito.gerar ? 'Gerar mais produtos' : 'Gerar produtos do dia') + '</button>';
    var resumoGerar = feito.gerar
      ? u.plural(deHoje.length, 'produto pesquisado hoje', 'produtos pesquisados hoje') + '.'
      : 'Traga a Pesquisa Diária para a fila.';

    // 2. Produzir
    var corpoProduzir = '';
    if (produzindo.length) corpoProduzir += '<div class="comandas">' + produzindo.map(comanda).join('') + '</div>';
    if (fila.length) {
      // A fila fica sempre à vista, mesmo com um vídeo em produção.
      corpoProduzir += '<p class="passo-dica">' + (produzindo.length ? 'Próximos da fila' : 'Fila') + ' (' + fila.length + '):</p>' +
        listaFila(estado, fila);
    } else if (!produzindo.length && !feito.produzir) {
      corpoProduzir += '<div class="vazio"><p>Fila vazia. Gere os produtos do dia primeiro.</p></div>';
    }
    var resumoProduzir = produzindo.length
      ? u.plural(produzindo.length, 'vídeo em produção', 'vídeos em produção') + '. Toque em “Feito” a cada etapa.'
      : fila.length ? 'Escolha um produto da fila e toque em Produzir.' : 'Nenhum vídeo parado na produção.';

    // 3. Postar
    var corpoPostar = prontos.length
      ? '<div class="comandas">' + prontos.map(function (p) {
          return '<article class="comanda"><div class="comanda-topo">' +
            '<div class="nome">' + u.linkHtml(p.link, p.nome) + '</div>' +
            '<div class="linha-info">' + u.etiquetaPlataforma(p.plataforma) + '<span>Pronto. Preço conferido.</span></div></div>' +
            '<div class="comanda-acao"><button type="button" class="btn btn-primario btn-bloco" data-acao="postar" data-produto="' +
              u.escapeHtml(p.id) + '">Postei e vinculei o produto</button></div></article>';
        }).join('') + '</div>'
      : '<div class="vazio"><p>Quando um vídeo chegar ao fim da produção, ele aparece aqui para postar.</p></div>';
    var resumoPostar = prontos.length
      ? u.plural(prontos.length, 'vídeo pronto para postar', 'vídeos prontos para postar') + '.'
      : postadosHoje.length ? u.plural(postadosHoje.length, 'vídeo postado hoje', 'vídeos postados hoje') + '.' : 'Nenhum vídeo pronto ainda.';

    // 4. Lançar resultado
    var htmlAguardando = aguardando.length
      ? '<p class="passo-dica">Aguardando uma semana:</p><ul class="aguardando">' + aguardando.map(function (p) {
          var libera = liberaEm(p.postadoEm);
          return '<li><span class="nome">' + u.escapeHtml(p.nome) + '</span> ' + u.etiquetaPlataforma(p.plataforma) +
            '<span class="libera">libera em ' + u.dataBR(libera) + '</span></li>';
        }).join('') + '</ul>'
      : '';
    var corpoLancar = (paraLancar.length
      ? '<div class="lancar-lista">' + paraLancar.slice(0, LIMITE_LANCAR).map(formLancar).join('') + '</div>' +
        (paraLancar.length > LIMITE_LANCAR ? '<p class="legenda">Mais ' + (paraLancar.length - LIMITE_LANCAR) + ' aparecem depois destes.</p>' : '')
      : aguardando.length ? ''
      : '<div class="vazio"><p>Uma semana depois de postar, cada vídeo aparece aqui para lançar vendas, comissão e visualizações.</p></div>') +
      htmlAguardando;
    var resumoLancar = paraLancar.length
      ? u.plural(paraLancar.length, 'vídeo completou', 'vídeos completaram') + ' uma semana. Lance vendas, comissão e visualizações.'
      : feito.lancar ? u.reais(c.totais(resultadosHoje).comissao) + ' lançados hoje.'
      : aguardando.length ? 'Próximo libera em ' + u.dataBR(liberaEm(aguardando[0].postadoEm)) + '.'
      : 'Nada para lançar ainda.';

    el.innerHTML =
      '<div class="titulo-tela"><h2 id="titulo-tela">Hoje</h2><span class="subtitulo">' + u.escapeHtml(dataExtensa) + '</span></div>' +
      cardMeta(estado, produtos) +
      '<div class="roteiro">' +
        passo('gerar', 1, 'Gerar produtos', situacao('gerar'), resumoGerar, corpoGerar) +
        passo('produzir', 2, 'Produzir', situacao('produzir'), resumoProduzir, corpoProduzir) +
        passo('postar', 3, 'Postar', situacao('postar'), resumoPostar, corpoPostar) +
        passo('lancar', 4, 'Lançar resultado', situacao('lancar'), resumoLancar, corpoLancar) +
      '</div>' +
      cardHorarios();

    function acharProduto(id) {
      return estado.produtos.find(function (p) { return p.id === id; });
    }

    el.addEventListener('change', function (e) {
      var alvo = e.target;
      var acao = alvo.getAttribute('data-acao');
      if (acao === 'etapa') {
        var produto = acharProduto(alvo.getAttribute('data-produto'));
        if (!produto) return;
        var etapa = alvo.getAttribute('data-etapa');
        produto.etapas[etapa] = alvo.checked;
        if (etapa === 'postado' && alvo.checked) {
          d.definirStatus(produto, 'postado');
          u.avisar('“' + produto.nome + '” postado.');
        }
        ctx.salvar();
      }
    });

    el.addEventListener('click', function (e) {
      var alvo = e.target.closest('[data-acao]');
      if (!alvo || alvo.tagName === 'INPUT') return;
      var acao = alvo.getAttribute('data-acao');
      var produto = acharProduto(alvo.getAttribute('data-produto'));

      if (acao === 'ver-semana') {
        if (CA.views.manual && CA.views.manual.abrir) CA.views.manual.abrir('horarios');
      } else if (acao === 'gerar') {
        CA.gerador.abrir(ctx);
      } else if (acao === 'alternar') {
        var id = alvo.getAttribute('data-passo');
        tela.abertos[id] = !tela.abertos[id];
        ctx.renderizar();
      } else if (acao === 'produzir' && produto) {
        d.definirStatus(produto, 'producao');
        ctx.salvar();
        u.avisar('“' + produto.nome + '” foi para produção.');
        var botao = document.querySelector('[data-foco="avancar-' + CSS.escape(produto.id) + '"]');
        if (botao) botao.focus();
      } else if (acao === 'avancar' && produto) {
        var proxima = proximaEtapa(produto);
        if (!proxima) return;
        produto.etapas[proxima.id] = true;
        if (proxima.id === 'postado') d.definirStatus(produto, 'postado');
        ctx.salvar();
        if (prontoParaPostar(produto) && produto.status === 'producao') u.avisar('“' + produto.nome + '” está pronto para postar.');
      } else if (acao === 'voltar' && produto) {
        for (var i = d.ETAPAS.length - 1; i >= 0; i--) {
          var e2 = d.ETAPAS[i];
          if (e2.id !== 'postado' && produto.etapas[e2.id]) { produto.etapas[e2.id] = false; break; }
        }
        ctx.salvar();
      } else if (acao === 'feito-direto' && produto) {
        // Vídeo feito e postado por fora do roteiro: marca todas as etapas de uma vez.
        d.ETAPAS.forEach(function (et) { produto.etapas[et.id] = true; });
        d.definirStatus(produto, 'postado');
        ctx.salvar();
        u.avisar('“' + produto.nome + '” marcado como postado.');
      } else if (acao === 'postar' && produto) {
        d.definirStatus(produto, 'postado');
        ctx.salvar();
        u.avisar('“' + produto.nome + '” postado em ' + u.dataBR(produto.postadoEm) + '.');
      }
    });

    el.addEventListener('submit', function (e) {
      var form = e.target.closest('.lancar-rapido');
      if (!form) return;
      e.preventDefault();
      var produto = acharProduto(form.getAttribute('data-produto'));
      if (!produto) return;
      var vendas = u.lerNumero(form.vendas.value);
      var comissao = u.lerNumero(form.comissao.value);
      if (form.comissao.value.trim() && comissao === null) { u.avisar('Comissão inválida. Use só números, ex.: 4,80.', 'erro'); return; }
      var visualizacoes = u.lerNumero(form.visualizacoes.value);
      if (vendas === null && comissao === null && visualizacoes === null) { u.avisar('Preencha os campos. Se não vendeu, coloque 0.', 'erro'); return; }
      if ((vendas !== null && vendas < 0) || (comissao !== null && comissao < 0) || (visualizacoes !== null && visualizacoes < 0)) { u.avisar('Os números não podem ser negativos.', 'erro'); return; }
      var r = d.normalizarResultado({ data: dia, produtoId: produto.id, vendas: vendas, comissao: comissao, visualizacoes: visualizacoes });
      estado.resultados.push(r);
      ctx.salvar();
      u.avisar('Resultado lançado: ' + u.reais(r.comissao) + ' de “' + produto.nome + '”.');
    });
  }

  CA.views = CA.views || {};
  CA.views.hoje = { render: render };
})(window.CA = window.CA || {});
