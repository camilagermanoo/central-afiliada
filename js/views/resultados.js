/* Tela Resultados: lançamentos, totais, resumo por produto e gráfico da comissão por dia. */
(function (CA) {
  'use strict';
  var u = CA.util;
  var d = CA.dados;
  var c = CA.calculos;

  var tela = { periodo: 'mes', ultimaData: null, ultimoProduto: '' };

  function nomeProduto(estado, id) {
    var p = estado.produtos.find(function (x) { return x.id === id; });
    return p ? p : null;
  }

  function htmlFormulario(estado, produtos) {
    if (!produtos.length) {
      return '<div class="bloco"><div class="bloco-titulo"><h3>Lançar resultado</h3></div><div class="bloco-corpo">' +
        '<div class="vazio"><p>Cadastre um produto na aba <a href="#produtos">Produtos</a> antes de lançar resultados.</p></div></div></div>';
    }
    var ordenados = produtos.slice().sort(function (a, b) {
      var pa = a.status === 'postado' ? 0 : a.status === 'producao' ? 1 : 2;
      var pb = b.status === 'postado' ? 0 : b.status === 'producao' ? 1 : 2;
      return pa - pb || a.nome.localeCompare(b.nome, 'pt-BR');
    });
    var opcoes = '<option value="">Escolha o produto</option>' + ordenados.map(function (p) {
      return '<option value="' + u.escapeHtml(p.id) + '"' + (p.id === tela.ultimoProduto ? ' selected' : '') + '>' +
        u.escapeHtml(p.nome + ' — ' + d.PLATAFORMAS[p.plataforma] + ' (' + d.STATUS[p.status].toLowerCase() + ')') + '</option>';
    }).join('');

    return '<div class="bloco"><div class="bloco-titulo"><h3>Lançar resultado</h3></div>' +
      '<form class="formulario bloco-corpo" id="form-resultado" novalidate>' +
        '<div class="campos campos-3">' +
          '<label class="campo"><span>Data *</span><input name="data" type="date" required value="' + u.escapeHtml(tela.ultimaData || u.hoje()) + '"></label>' +
          '<label class="campo largo"><span>Produto *</span><select name="produtoId" required>' + opcoes + '</select></label>' +
          '<label class="campo"><span>Vendas</span><input name="vendas" type="number" min="0" step="1" inputmode="numeric" placeholder="0"></label>' +
          '<label class="campo"><span>Comissão (R$)</span><input name="comissao" type="text" inputmode="decimal" autocomplete="off" placeholder="0,00"></label>' +
        '</div>' +
        '<details class="mini"><summary>Visualizações e cliques (opcional)</summary><div class="campos">' +
          '<label class="campo"><span>Visualizações</span><input name="visualizacoes" type="number" min="0" step="1" inputmode="numeric" placeholder="0"></label>' +
          '<label class="campo"><span>Cliques</span><input name="cliques" type="number" min="0" step="1" inputmode="numeric" placeholder="0"></label>' +
        '</div></details>' +
        '<div class="acoes-linha"><button type="submit" class="btn btn-primario">Lançar resultado</button></div>' +
      '</form></div>';
  }

  function htmlTabela(estado, lista) {
    if (!lista.length) {
      return '<div class="vazio"><p>' + (tela.periodo === 'mes'
        ? 'Nenhum resultado lançado neste mês. Confira o painel de afiliada depois das 17h30 e lance aqui.'
        : 'Nenhum resultado lançado ainda.') + '</p></div>';
    }
    var t = c.totais(lista);
    var linhas = lista.slice().sort(function (a, b) { return b.data.localeCompare(a.data); }).map(function (r) {
      var p = nomeProduto(estado, r.produtoId);
      return '<tr>' +
        '<th scope="row" class="celula-titulo" data-rotulo="Produto">' + (p ? u.linkHtml(p.link, p.nome) : '<span class="suave">(produto excluído)</span>') + '</th>' +
        '<td data-rotulo="Data">' + u.dataBR(r.data) + '</td>' +
        '<td class="num" data-rotulo="Visualizações">' + u.numero(r.visualizacoes) + '</td>' +
        '<td class="num" data-rotulo="Cliques">' + u.numero(r.cliques) + '</td>' +
        '<td class="num" data-rotulo="Vendas">' + u.numero(r.vendas) + '</td>' +
        '<td class="num" data-rotulo="Comissão">' + u.reais(r.comissao) + '</td>' +
        '<td data-rotulo="Ações"><button type="button" class="btn btn-pequeno btn-perigo" data-acao="excluir" data-id="' + u.escapeHtml(r.id) + '"' +
          ' aria-label="Excluir resultado de ' + u.dataBR(r.data) + '">Excluir</button></td>' +
      '</tr>';
    }).join('');
    return '<div class="tabela-envoltorio"><table class="tabela">' +
      '<caption class="sr">Resultados lançados, do mais recente para o mais antigo</caption>' +
      '<thead><tr><th scope="col">Produto</th><th scope="col">Data</th><th scope="col" class="num">Visualizações</th>' +
        '<th scope="col" class="num">Cliques</th><th scope="col" class="num">Vendas</th><th scope="col" class="num">Comissão</th><th scope="col">Ações</th></tr></thead>' +
      '<tbody>' + linhas + '</tbody>' +
      '<tfoot><tr>' +
        '<th scope="row" class="celula-titulo" data-rotulo="">Totais (' + u.plural(lista.length, 'lançamento', 'lançamentos') + ')</th>' +
        '<td data-rotulo="Data"></td>' +
        '<td class="num" data-rotulo="Visualizações">' + u.numero(t.visualizacoes) + '</td>' +
        '<td class="num" data-rotulo="Cliques">' + u.numero(t.cliques) + '</td>' +
        '<td class="num" data-rotulo="Vendas">' + u.numero(t.vendas) + '</td>' +
        '<td class="num" data-rotulo="Comissão">' + u.reais(t.comissao) + '</td>' +
        '<td data-rotulo=""></td>' +
      '</tr></tfoot></table></div>';
  }

  function htmlResumo(estado, lista) {
    if (!lista.length) return '<div class="vazio"><p>O resumo aparece quando houver resultados no período.</p></div>';
    var linhas = c.resumoPorProduto(lista).map(function (r) {
      var p = nomeProduto(estado, r.produtoId);
      return '<tr>' +
        '<th scope="row" class="celula-titulo" data-rotulo="Produto">' + (p ? u.escapeHtml(p.nome) : '<span class="suave">(produto excluído)</span>') + '</th>' +
        '<td class="num" data-rotulo="Vendas">' + u.numero(r.vendas) + '</td>' +
        '<td class="num" data-rotulo="Comissão">' + u.reais(r.comissao) + '</td>' +
        '<td class="num" data-rotulo="Conversão">' + (r.conversao === null ? '<span class="suave">sem cliques</span>' : u.porcentagem(r.conversao, 2)) + '</td>' +
      '</tr>';
    }).join('');
    return '<div class="tabela-envoltorio"><table class="tabela">' +
      '<caption class="sr">Resumo por produto</caption>' +
      '<thead><tr><th scope="col">Produto</th><th scope="col" class="num">Vendas</th><th scope="col" class="num">Comissão</th>' +
        '<th scope="col" class="num">Conversão</th></tr></thead>' +
      '<tbody>' + linhas + '</tbody></table></div>' +
      '<p class="legenda">Conversão = vendas ÷ cliques.</p>';
  }

  function htmlGrafico(estado) {
    var mes = u.mesAtual();
    var dias = c.comissaoPorDia(c.resultadosDaPlataforma(estado), mes);
    var maximo = dias.reduce(function (m, x) { return Math.max(m, x.valor); }, 0);
    var hoje = u.hoje();
    var total = dias.reduce(function (s, x) { return s + x.valor; }, 0);
    var marcas = [1, 5, 10, 15, 20, 25, dias.length];

    var barras = dias.map(function (x) {
      var altura = maximo > 0 ? Math.round(x.valor / maximo * 100) : 0;
      return '<li' + (x.data === hoje ? ' class="hoje"' : '') + ' title="' + u.dataBR(x.data) + ': ' + u.reais(x.valor) + '">' +
        '<span class="coluna' + (x.valor > 0 ? '' : ' zero') + '" style="height:' + altura + '%"></span>' +
        '<span class="sr">' + u.dataBR(x.data) + ': ' + u.reais(x.valor) + '</span></li>';
    }).join('');
    var eixo = dias.map(function (x) {
      return '<span>' + (marcas.indexOf(x.dia) !== -1 ? x.dia : '') + '</span>';
    }).join('');

    return '<div class="bloco"><div class="bloco-titulo"><h3>Comissão por dia — ' + u.escapeHtml(u.nomeDoMes(mes)) + '</h3>' +
        '<span class="contador">' + u.reais(total) + '</span></div>' +
      '<div class="bloco-corpo">' + (maximo > 0
        ? '<div class="grafico-topo"><span>máx. ' + u.reais(maximo) + '</span><span>hoje em destaque</span></div>' +
          '<ol class="grafico" style="--dias:' + dias.length + '" aria-label="Comissão por dia do mês">' + barras + '</ol>' +
          '<div class="grafico-eixo" style="--dias:' + dias.length + '" aria-hidden="true">' + eixo + '</div>'
        : '<div class="vazio"><p>Sem comissão lançada neste mês ainda. O gráfico aparece com o primeiro resultado.</p></div>') +
      '</div></div>';
  }

  function render(el, ctx) {
    var estado = ctx.estado();
    var produtos = c.produtosDaPlataforma(estado);
    var todos = c.resultadosDaPlataforma(estado);
    var lista = tela.periodo === 'mes' ? c.doMes(todos, u.mesAtual()) : todos;

    el.innerHTML =
      '<div class="titulo-tela"><h2 id="titulo-tela">Resultados</h2></div>' +
      htmlFormulario(estado, produtos) +
      htmlGrafico(estado) +
      '<div class="filtros" role="group" aria-label="Período">' +
        '<button type="button" class="filtro" data-acao="periodo" data-valor="mes" data-foco="periodo-mes" aria-pressed="' + (tela.periodo === 'mes') + '">Este mês</button>' +
        '<button type="button" class="filtro" data-acao="periodo" data-valor="tudo" data-foco="periodo-tudo" aria-pressed="' + (tela.periodo === 'tudo') + '">Tudo</button>' +
      '</div>' +
      '<div class="bloco"><div class="bloco-titulo"><h3>Lançamentos</h3></div><div class="bloco-corpo">' + htmlTabela(estado, lista) + '</div></div>' +
      '<div class="bloco"><div class="bloco-titulo"><h3>Resumo por produto</h3></div><div class="bloco-corpo">' + htmlResumo(estado, lista) + '</div></div>';

    var form = el.querySelector('#form-resultado');
    if (form && tela.focarVendas) {
      tela.focarVendas = false;
      setTimeout(function () { form.vendas.focus(); }, 0);
    }
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var f = new FormData(form);
        var data = String(f.get('data') || '');
        var produtoId = String(f.get('produtoId') || '');
        var erro = !u.isoValida(data) ? 'Informe uma data válida.' : !produtoId ? 'Escolha o produto.' : '';
        var numeros = ['visualizacoes', 'cliques', 'vendas', 'comissao'].map(function (k) { return u.lerNumero(f.get(k)); });
        if (!erro && numeros.some(function (n) { return n !== null && n < 0; })) erro = 'Os números não podem ser negativos.';
        if (!erro && String(f.get('comissao') || '').trim() && numeros[3] === null) erro = 'Comissão inválida. Use só números, ex.: 4,80.';
        if (erro) {
          u.avisar(erro, 'erro');
          return;
        }
        var resultado = d.normalizarResultado({
          data: data, produtoId: produtoId,
          visualizacoes: numeros[0], cliques: numeros[1], vendas: numeros[2], comissao: numeros[3]
        });
        estado.resultados.push(resultado);
        tela.ultimaData = data;
        tela.ultimoProduto = '';
        ctx.salvar();
        u.avisar('Resultado lançado: ' + u.reais(resultado.comissao) + ' em ' + u.dataBR(data) + '.');
      });
    }

    el.addEventListener('click', function (e) {
      var alvo = e.target.closest('[data-acao]');
      if (!alvo) return;
      var acao = alvo.getAttribute('data-acao');
      if (acao === 'periodo') {
        tela.periodo = alvo.getAttribute('data-valor');
        ctx.renderizar();
      } else if (acao === 'excluir') {
        var id = alvo.getAttribute('data-id');
        var r = estado.resultados.find(function (x) { return x.id === id; });
        if (!r) return;
        var p = nomeProduto(estado, r.produtoId);
        u.confirmar({
          titulo: 'Excluir resultado?',
          mensagem: 'Lançamento de ' + u.dataBR(r.data) + (p ? ' (' + p.nome + ')' : '') + ', comissão de ' + u.reais(r.comissao) + '.',
          confirmar: 'Excluir'
        }).then(function (ok) {
          if (!ok) return;
          estado.resultados = estado.resultados.filter(function (x) { return x.id !== id; });
          ctx.salvar();
          u.avisar('Resultado excluído.');
        });
      }
    });
  }

  CA.views = CA.views || {};
  /** Chamado pela tela Produtos: abre o formulário com o produto já escolhido. */
  function preselecionar(id) {
    tela.ultimoProduto = id;
    tela.focarVendas = true;
  }

  CA.views.resultados = { render: render, preselecionar: preselecionar };
})(window.CA = window.CA || {});
