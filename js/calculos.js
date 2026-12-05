/* Fórmulas de comissão, meta e totais. Não criar fórmulas fora das descritas no Manual. */
(function (CA) {
  'use strict';
  var u = CA.util;

  function centavos(n) { return Math.round((Number(n) || 0) * 100) / 100; }

  /** Percentual usado no cálculo: o verificado ou a comissão padrão estimada. */
  function percentualEfetivo(produto, config) {
    var verificada = produto.comissaoPct !== null && produto.comissaoPct !== undefined;
    return { pct: verificada ? produto.comissaoPct : config.comissaoPadrao, estimada: !verificada };
  }

  /** Comissão por venda = preço × (comissaoPct ou comissaoPadrao) / 100 */
  function comissaoPorVenda(produto, config) {
    var e = percentualEfetivo(produto, config);
    return { valor: produto.preco * e.pct / 100, estimada: e.estimada };
  }

  /** Vendas necessárias para a meta = arredondar para cima(metaMensal / comissão por venda) */
  function vendasParaMeta(produto, config) {
    var c = comissaoPorVenda(produto, config);
    // A tolerância evita que erros de ponto flutuante (ex.: 250,0000000001) virem uma venda a mais.
    var vendas = c.valor > 0 ? Math.ceil(config.metaMensal / c.valor - 1e-9) : null;
    return { vendas: vendas, estimada: c.estimada };
  }

  /* ---------- Filtro de plataforma ---------- */

  function combinaPlataforma(plataforma, item) {
    return plataforma === 'todas' || item.plataforma === plataforma;
  }

  function produtosDaPlataforma(estado) {
    var plat = estado.config.plataforma;
    return estado.produtos.filter(function (p) { return combinaPlataforma(plat, p); });
  }

  /** Resultados herdam a plataforma do produto ao qual estão ligados. */
  function resultadosDaPlataforma(estado) {
    var plat = estado.config.plataforma;
    if (plat === 'todas') return estado.resultados.slice();
    var plataformaDe = {};
    estado.produtos.forEach(function (p) { plataformaDe[p.id] = p.plataforma; });
    return estado.resultados.filter(function (r) { return plataformaDe[r.produtoId] === plat; });
  }

  function pesquisasDaPlataforma(estado) {
    var plat = estado.config.plataforma;
    return estado.pesquisas.filter(function (p) { return combinaPlataforma(plat, p); });
  }

  function doMes(resultados, mes) {
    return resultados.filter(function (r) { return u.mesDe(r.data) === mes; });
  }

  /* ---------- Totais e meta ---------- */

  function totais(resultados) {
    var t = { visualizacoes: 0, cliques: 0, vendas: 0, comissao: 0 };
    resultados.forEach(function (r) {
      t.visualizacoes += r.visualizacoes;
      t.cliques += r.cliques;
      t.vendas += r.vendas;
      t.comissao += r.comissao;
    });
    t.comissao = centavos(t.comissao);
    return t;
  }

  /** Comissão do mês = soma de resultados[].comissao do mês corrente, filtrada pela plataforma. */
  function comissaoDoMes(estado, mes) {
    return totais(doMes(resultadosDaPlataforma(estado), mes || u.mesAtual())).comissao;
  }

  /** Progresso da meta = comissão do mês / metaMensal */
  function progressoMeta(comissao, metaMensal) {
    return metaMensal > 0 ? comissao / metaMensal : 0;
  }

  function faltaParaMeta(comissao, metaMensal) {
    return Math.max(0, centavos(metaMensal - comissao));
  }

  /** Taxa de conversão = vendas ÷ cliques (null quando não há cliques). */
  function conversao(vendas, cliques) {
    return cliques > 0 ? vendas / cliques : null;
  }

  function resumoPorProduto(resultados) {
    var mapa = {};
    var ordem = [];
    resultados.forEach(function (r) {
      if (!mapa[r.produtoId]) { mapa[r.produtoId] = []; ordem.push(r.produtoId); }
      mapa[r.produtoId].push(r);
    });
    return ordem.map(function (id) {
      var t = totais(mapa[id]);
      return { produtoId: id, vendas: t.vendas, cliques: t.cliques, comissao: t.comissao, conversao: conversao(t.vendas, t.cliques) };
    }).sort(function (a, b) { return b.comissao - a.comissao; });
  }

  /** Lista [{ dia, data, valor }] com a comissão de cada dia do mês. */
  function comissaoPorDia(resultados, mes) {
    var dias = u.diasNoMes(mes);
    var valores = [];
    for (var d = 1; d <= dias; d++) valores.push(0);
    doMes(resultados, mes).forEach(function (r) {
      var dia = Number(r.data.slice(8, 10));
      valores[dia - 1] += r.comissao;
    });
    return valores.map(function (v, i) {
      var dia = i + 1;
      return { dia: dia, data: mes + '-' + String(dia).padStart(2, '0'), valor: centavos(v) };
    });
  }

  CA.calculos = {
    percentualEfetivo: percentualEfetivo,
    comissaoPorVenda: comissaoPorVenda,
    vendasParaMeta: vendasParaMeta,
    produtosDaPlataforma: produtosDaPlataforma,
    resultadosDaPlataforma: resultadosDaPlataforma,
    pesquisasDaPlataforma: pesquisasDaPlataforma,
    doMes: doMes,
    totais: totais,
    comissaoDoMes: comissaoDoMes,
    progressoMeta: progressoMeta,
    faltaParaMeta: faltaParaMeta,
    conversao: conversao,
    resumoPorProduto: resumoPorProduto,
    comissaoPorDia: comissaoPorDia
  };
})(window.CA = window.CA || {});
