/* Camada de dados: localStorage numa única chave, com versão, migração, exportação e importação. */
(function (CA) {
  'use strict';
  var u = CA.util;

  var CHAVE = 'central-afiliada:v1';
  var VERSAO = 1;

  var PLATAFORMAS = { shopee: 'Shopee', tiktok: 'TikTok Shop' };
  var STATUS = { pesquisado: 'Pesquisado', producao: 'Em produção', postado: 'Postado', carrossel: 'Carrossel (Muse)', descartado: 'Descartado' };
  var CLASSIFICACOES = ['tendência confirmada', 'popular consolidado', 'emergente', 'pouco explorada'];
  var ETAPAS = [
    { id: 'foto', rotulo: 'Foto de referência salva' },
    { id: 'imagem', rotulo: 'Imagem "depois" (ChatGPT)' },
    { id: 'fidelidade', rotulo: 'Fidelidade aprovada (Claude)' },
    { id: 'antes', rotulo: 'Imagem "antes" (ChatGPT)' },
    { id: 'clipes', rotulo: '3 clipes no Flow' },
    { id: 'editado', rotulo: 'Editado no CapCut' },
    { id: 'preco', rotulo: 'Preço conferido' },
    { id: 'postado', rotulo: 'Postado' }
  ];

  function estadoPadrao() {
    return {
      versao: VERSAO,
      ultimoBackup: null,
      config: { metaMensal: 1000, comissaoPadrao: 8, plataforma: 'todas' },
      produtos: [],
      resultados: [],
      rotina: {},
      pesquisas: [],
      carrosseis: []
    };
  }

  /* ---------- Normalização (garante tipos e campos em dados carregados ou importados) ---------- */

  function numeroOuNull(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = typeof v === 'number' ? v : u.lerNumero(v);
    return Number.isFinite(n) ? n : null;
  }
  function numeroOuZero(v) { var n = numeroOuNull(v); return n === null ? 0 : n; }
  function inteiroPositivo(v) { return Math.max(0, Math.round(numeroOuZero(v))); }
  function texto(v) { return v === null || v === undefined ? '' : String(v).trim(); }
  function dataOu(v, padrao) { return u.isoValida(v) ? v : padrao; }
  function plataformaValida(v) { return Object.prototype.hasOwnProperty.call(PLATAFORMAS, v); }

  function numeroDoProduto(v) {
    var n = numeroOuNull(v);
    return n !== null && n >= 1 ? Math.round(n) : null;
  }

  /** Dá um número (o do "comenta 12") a cada produto que ainda não tem, na ordem em que estão na lista.
      Se dois produtos tiverem o mesmo número, o primeiro fica com ele e o outro ganha um novo. */
  function numerar(produtos) {
    var usados = {};
    var maior = 0;
    produtos.forEach(function (p) {
      if (p.numero && !usados[p.numero]) { usados[p.numero] = true; maior = Math.max(maior, p.numero); }
      else p.numero = null;
    });
    produtos.forEach(function (p) { if (!p.numero) { maior += 1; p.numero = maior; } });
    return produtos;
  }

  function proximoNumero(produtos) {
    return produtos.reduce(function (m, p) { return Math.max(m, p.numero || 0); }, 0) + 1;
  }

  function normalizarProduto(p) {
    p = p || {};
    var etapas = {};
    var origem = p.etapas && typeof p.etapas === 'object' ? p.etapas : {};
    ETAPAS.forEach(function (e) { etapas[e.id] = origem[e.id] === true; });
    var status = Object.prototype.hasOwnProperty.call(STATUS, p.status) ? p.status : 'pesquisado';
    var nota = numeroOuZero(p.nota);
    return {
      id: texto(p.id) || u.gerarId(),
      numero: numeroDoProduto(p.numero),
      nome: texto(p.nome),
      plataforma: plataformaValida(p.plataforma) ? p.plataforma : 'shopee',
      link: texto(p.link),
      preco: Math.max(0, numeroOuZero(p.preco)),
      comissaoPct: numeroOuNull(p.comissaoPct),
      nota: Math.min(100, Math.max(0, nota)),
      classificacao: CLASSIFICACOES.indexOf(p.classificacao) !== -1 ? p.classificacao : '',
      dataPesquisa: dataOu(p.dataPesquisa, u.hoje()),
      status: status,
      etapas: etapas,
      postadoEm: dataOu(p.postadoEm, null),
      marcadoEm: dataOu(p.marcadoEm, null), // dia em que tocou Postei ou Descartar na tela Hoje (para desfazer)
      observacoes: texto(p.observacoes)
    };
  }

  function normalizarResultado(r) {
    r = r || {};
    return {
      id: texto(r.id) || u.gerarId(),
      data: dataOu(r.data, u.hoje()),
      produtoId: texto(r.produtoId),
      visualizacoes: inteiroPositivo(r.visualizacoes),
      cliques: inteiroPositivo(r.cliques),
      vendas: inteiroPositivo(r.vendas),
      comissao: Math.round(Math.max(0, numeroOuZero(r.comissao)) * 100) / 100
    };
  }

  function normalizarPesquisa(p) {
    p = p || {};
    return {
      id: texto(p.id) || u.gerarId(),
      data: dataOu(p.data, u.hoje()),
      plataforma: plataformaValida(p.plataforma) ? p.plataforma : 'shopee',
      titulo: texto(p.titulo),
      link: texto(p.link)
    };
  }

  /** Carrossel do Muse (área Shopee): título, palavra do post, abertura da mensagem do Direct e os produtos, em ordem. */
  function normalizarCarrossel(c) {
    c = c || {};
    return {
      id: texto(c.id) || u.gerarId(),
      data: dataOu(c.data, u.hoje()),
      titulo: texto(c.titulo).slice(0, 200),
      palavra: texto(c.palavra).slice(0, 60),
      abertura: texto(c.abertura).slice(0, 2000),
      produtoIds: lista(c.produtoIds).map(texto).filter(Boolean)
    };
  }

  function normalizarRotina(rotina) {
    var saida = {};
    if (!rotina || typeof rotina !== 'object' || Array.isArray(rotina)) return saida;
    Object.keys(rotina).forEach(function (dia) {
      if (!u.isoValida(dia) || !rotina[dia] || typeof rotina[dia] !== 'object') return;
      saida[dia] = {};
      Object.keys(rotina[dia]).forEach(function (item) { saida[dia][item] = rotina[dia][item] === true; });
    });
    return saida;
  }

  function lista(v) { return Array.isArray(v) ? v : []; }

  function normalizar(obj) {
    var padrao = estadoPadrao();
    var cfg = obj.config && typeof obj.config === 'object' ? obj.config : {};
    var meta = numeroOuNull(cfg.metaMensal);
    var pct = numeroOuNull(cfg.comissaoPadrao);
    return {
      versao: VERSAO,
      ultimoBackup: dataOu(obj.ultimoBackup, null),
      config: {
        metaMensal: meta !== null && meta > 0 ? meta : padrao.config.metaMensal,
        comissaoPadrao: pct !== null && pct >= 0 ? pct : padrao.config.comissaoPadrao,
        plataforma: cfg.plataforma === 'todas' || plataformaValida(cfg.plataforma) ? cfg.plataforma : 'todas',
        resposta: texto(cfg.resposta).slice(0, 1000) // texto do botão "Copiar resposta" na tela Links (vazio = padrão)
      },
      produtos: numerar(lista(obj.produtos).map(normalizarProduto).filter(function (p) { return p.nome; })),
      resultados: lista(obj.resultados).map(normalizarResultado),
      rotina: normalizarRotina(obj.rotina),
      pesquisas: lista(obj.pesquisas).map(normalizarPesquisa),
      carrosseis: lista(obj.carrosseis).map(normalizarCarrossel)
    };
  }

  /* ---------- Migração por versão ----------
     Cada entrada recebe dados na versão N e devolve na versão N + 1.
     Ex.: MIGRACOES[1] = function (obj) { ...; obj.versao = 2; return obj; } */
  var MIGRACOES = {};

  function migrar(bruto) {
    if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) {
      throw new Error('O conteúdo não é um backup da Central de afiliada.');
    }
    var obj = JSON.parse(JSON.stringify(bruto));
    if (obj.versao === undefined || obj.versao === null) obj.versao = 1; // dados anteriores ao campo versão
    if (typeof obj.versao !== 'number' || obj.versao < 1) {
      throw new Error('Campo "versao" inválido.');
    }
    if (obj.versao > VERSAO) {
      throw new Error('Os dados são da versão ' + obj.versao + ', mais nova que a deste site (' + VERSAO + '). Atualize a página.');
    }
    while (obj.versao < VERSAO) {
      var passo = MIGRACOES[obj.versao];
      if (!passo) throw new Error('Não há migração da versão ' + obj.versao + '.');
      obj = passo(obj);
    }
    return normalizar(obj);
  }

  /* ---------- localStorage ---------- */

  /** Devolve { estado, erro }. Nunca lança. */
  function carregar() {
    var textoSalvo;
    try {
      textoSalvo = window.localStorage.getItem(CHAVE);
    } catch (e) {
      return { estado: estadoPadrao(), erro: 'O navegador bloqueou o armazenamento local. Nada será salvo nesta sessão.' };
    }
    if (!textoSalvo) return { estado: estadoPadrao(), erro: null };
    try {
      return { estado: migrar(JSON.parse(textoSalvo)), erro: null };
    } catch (e) {
      // Guarda uma cópia do conteúdo ilegível antes que qualquer gravação o substitua.
      try { window.localStorage.setItem(CHAVE + ':ilegivel', textoSalvo); } catch (e2) { /* sem espaço */ }
      return {
        estado: estadoPadrao(),
        erro: 'Os dados salvos estavam ilegíveis e foram separados em "' + CHAVE + ':ilegivel". Restaure um backup.'
      };
    }
  }

  function salvar(estado) {
    try {
      window.localStorage.setItem(CHAVE, JSON.stringify(estado));
      return true;
    } catch (e) {
      return false;
    }
  }

  function apagarTudo() {
    try { window.localStorage.removeItem(CHAVE); } catch (e) { /* nada a fazer */ }
    return estadoPadrao();
  }

  /* ---------- Backup ---------- */

  function exportarBackup(estado) {
    estado.ultimoBackup = u.hoje();
    salvar(estado);
    u.baixarArquivo('central-afiliada-backup-' + u.hoje() + '.json', JSON.stringify(estado, null, 2));
  }

  /** Lê o texto de um backup e devolve o estado já migrado. Lança Error com mensagem legível. */
  function lerBackup(textoArquivo) {
    var obj;
    try {
      obj = JSON.parse(textoArquivo);
    } catch (e) {
      throw new Error('O arquivo não é um JSON válido.');
    }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj) ||
        !(Array.isArray(obj.produtos) || (obj.config && typeof obj.config === 'object'))) {
      throw new Error('O arquivo não parece um backup da Central de afiliada.');
    }
    return migrar(obj);
  }

  /* ---------- Regras de status ---------- */

  /** Muda o status mantendo etapas.postado e postadoEm coerentes. */
  function definirStatus(produto, status) {
    produto.status = status;
    if (status === 'postado') {
      produto.etapas.postado = true;
      if (!produto.postadoEm) produto.postadoEm = u.hoje();
    } else {
      produto.etapas.postado = false;
      produto.postadoEm = null;
    }
  }

  CA.dados = {
    normalizarCarrossel: normalizarCarrossel,
    CHAVE: CHAVE,
    VERSAO: VERSAO,
    PLATAFORMAS: PLATAFORMAS,
    STATUS: STATUS,
    CLASSIFICACOES: CLASSIFICACOES,
    ETAPAS: ETAPAS,
    estadoPadrao: estadoPadrao,
    normalizarProduto: normalizarProduto,
    numerar: numerar,
    proximoNumero: proximoNumero,
    normalizarResultado: normalizarResultado,
    normalizarPesquisa: normalizarPesquisa,
    plataformaValida: plataformaValida,
    migrar: migrar,
    carregar: carregar,
    salvar: salvar,
    apagarTudo: apagarTudo,
    exportarBackup: exportarBackup,
    lerBackup: lerBackup,
    definirStatus: definirStatus
  };
})(window.CA = window.CA || {});
