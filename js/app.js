/* Inicialização, áreas (TikTok Shop e Shopee), rotas por hash (#hoje, #postados, #links, #produtos, #resultados, #pesquisas, #manual). */
(function (CA) {
  'use strict';
  var u = CA.util;
  var d = CA.dados;

  // area: a rota só existe nessa área (abrir o endereço dela troca a área). Sem area: vale nas duas.
  var ROTAS = [
    { id: 'hoje', titulo: 'Hoje', area: 'tiktok' },
    { id: 'postados', titulo: 'Postados', area: 'tiktok' },
    { id: 'links', titulo: 'Links', area: 'shopee' },
    { id: 'produtos', titulo: 'Produtos' },
    { id: 'resultados', titulo: 'Resultados' },
    { id: 'manual', titulo: 'Manual' } // aberto pelo ícone “?” do cabeçalho
  ];
  // Abas de cada área, na ordem do menu. O “?” do Manual entra no fim das duas.
  var AREAS = {
    tiktok: { nome: 'TikTok Shop', abas: ['hoje', 'postados'] },
    shopee: { nome: 'Shopee', abas: ['links'] }
  };

  function areaAtual() { return estado.config.plataforma === 'shopee' ? 'shopee' : 'tiktok'; }
  function rotaPorId(id) { return ROTAS.filter(function (r) { return r.id === id; })[0]; }
  // Endereços antigos que agora vivem dentro de outra tela.
  var REDIRECIONAR = { pesquisas: 'produtos' };

  var estado;
  var main, faixa;

  /** Contexto entregue às telas: acesso ao estado e às ações comuns. */
  var ctx = {
    estado: function () { return estado; },
    /** Grava o estado atual e redesenha a tela. */
    salvar: function () {
      d.numerar(estado.produtos);
      if (!d.salvar(estado)) {
        u.avisar('Não foi possível salvar no navegador. Exporte um backup para não perder dados.', 'erro');
      }
      renderizar();
    },
    /** Troca o estado inteiro (importação de backup, apagar tudo). */
    substituir: function (novo) {
      estado = novo;
      ctx.salvar();
    },
    renderizar: function () { renderizar(); }
  };

  function rotaAtual() {
    return rotaPorId(window.location.hash.replace(/^#/, '')) || rotaPorId(AREAS[areaAtual()].abas[0]);
  }

  function desenharAbas(rota) {
    var area = areaAtual();
    document.body.setAttribute('data-area', area);
    document.querySelectorAll('.area-troca button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-area') === area));
    });
    var abas = AREAS[area].abas.map(function (id) {
      var r = rotaPorId(id);
      return '<a href="#' + id + '" data-rota="' + id + '"' + (id === rota.id ? ' aria-current="page"' : '') + '>' + u.escapeHtml(r.titulo) + '</a>';
    });
    abas.push('<a href="#manual" data-rota="manual" class="aba-manual" aria-label="Manual" title="Manual"' +
      (rota.id === 'manual' ? ' aria-current="page"' : '') + '>?</a>');
    document.getElementById('abas').innerHTML = abas.join('');
  }

  function renderizar() {
    var rota = rotaAtual();
    // Abrir uma tela que só existe na outra área troca a área.
    if (rota.area && rota.area !== areaAtual()) {
      estado.config.plataforma = rota.area;
      d.salvar(estado);
    }
    desenharAbas(rota);
    document.title = rota.titulo + ' · ' + AREAS[areaAtual()].nome + ' · Central de afiliada';

    faixa.innerHTML = CA.configuracoes && CA.configuracoes.avisoBackup ? CA.configuracoes.avisoBackup(estado) : '';

    // Guarda qual controle tinha o foco para devolvê-lo depois de redesenhar.
    var ativo = document.activeElement;
    var chaveFoco = ativo && main.contains(ativo) ? ativo.getAttribute('data-foco') : null;

    var secao = document.createElement('section');
    secao.className = 'tela';
    secao.setAttribute('aria-labelledby', 'titulo-tela');
    var view = CA.views && CA.views[rota.id];
    if (view) {
      view.render(secao, ctx);
    } else {
      secao.innerHTML = '<div class="titulo-tela"><h2 id="titulo-tela">' + u.escapeHtml(rota.titulo) + '</h2></div>' +
        '<div class="vazio"><p>Tela em construção.</p></div>';
    }
    main.replaceChildren(secao);

    if (chaveFoco) {
      var alvo = main.querySelector('[data-foco="' + CSS.escape(chaveFoco) + '"]');
      if (alvo) alvo.focus({ preventScroll: true });
    }
  }

  function aoMudarRota() {
    renderizar();
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }

  function iniciar() {
    main = document.getElementById('conteudo');
    faixa = document.getElementById('aviso-backup');

    var carregado = d.carregar();
    estado = carregado.estado;

    var antigo = REDIRECIONAR[window.location.hash.replace(/^#/, '')];
    if (antigo) history.replaceState(null, '', '#' + antigo);
    if (estado.config.plataforma !== 'shopee') estado.config.plataforma = 'tiktok'; // "todas" era do seletor antigo
    if (!rotaPorId(window.location.hash.replace(/^#/, ''))) {
      history.replaceState(null, '', '#' + AREAS[areaAtual()].abas[0]);
    }

    document.querySelector('.area-troca').addEventListener('click', function (e) {
      var botao = e.target.closest('[data-area]');
      if (!botao) return;
      var area = botao.getAttribute('data-area');
      if (area === areaAtual() && rotaAtual().area === area) return;
      estado.config.plataforma = area;
      d.salvar(estado);
      var destino = '#' + AREAS[area].abas[0];
      if (window.location.hash === destino) aoMudarRota();
      else window.location.hash = destino;
    });

    document.querySelector('.marca a').addEventListener('click', function (e) {
      e.preventDefault();
      window.location.hash = '#' + AREAS[areaAtual()].abas[0];
    });

    document.getElementById('abrir-config').addEventListener('click', function () {
      if (CA.configuracoes) CA.configuracoes.abrir(ctx);
      else u.avisar('Configurações em construção.');
    });

    faixa.addEventListener('click', function (e) {
      if (e.target.closest('[data-acao="exportar-backup"]')) {
        d.exportarBackup(estado);
        u.avisar('Backup exportado.');
        ctx.salvar();
      }
    });

    window.addEventListener('hashchange', function () {
      var destino = REDIRECIONAR[window.location.hash.replace(/^#/, '')];
      if (destino) { history.replaceState(null, '', '#' + destino); }
      aoMudarRota();
    });

    // Outra aba alterou os dados: recarrega para não sobrescrever.
    window.addEventListener('storage', function (e) {
      if (e.key === d.CHAVE) {
        estado = d.carregar().estado;
        renderizar();
      }
    });

    // Ao voltar para a aba (ex.: no dia seguinte), redesenha para a rotina do dia certo.
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') renderizar();
    });

    renderizar();
    if (carregado.erro) u.avisar(carregado.erro, 'erro');
  }

  CA.app = { ctx: ctx, ROTAS: ROTAS, AREAS: AREAS, areaAtual: function () { return areaAtual(); } };

  // Scripts com defer rodam antes do DOMContentLoaded: esperar garante que todas as telas já foram registradas.
  if (document.readyState === 'complete') iniciar();
  else document.addEventListener('DOMContentLoaded', iniciar);
})(window.CA = window.CA || {});
