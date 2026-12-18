/* Inicialização, rotas por hash (#links, #hoje, #produtos, #resultados, #pesquisas, #manual) e seletor de plataforma. */
(function (CA) {
  'use strict';
  var u = CA.util;
  var d = CA.dados;

  var ROTAS = [
    { id: 'links', titulo: 'Links' },
    { id: 'hoje', titulo: 'Hoje' },
    { id: 'produtos', titulo: 'Produtos' },
    { id: 'resultados', titulo: 'Resultados' },
    { id: 'manual', titulo: 'Manual' } // aberto pelo ícone “?” do cabeçalho
  ];
  // Endereços antigos que agora vivem dentro de outra tela.
  var REDIRECIONAR = { pesquisas: 'produtos' };

  var estado;
  var main, seletor, faixa;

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
    var id = window.location.hash.replace(/^#/, '');
    for (var i = 0; i < ROTAS.length; i++) if (ROTAS[i].id === id) return ROTAS[i];
    return ROTAS[0];
  }

  function renderizar() {
    var rota = rotaAtual();

    document.querySelectorAll('.abas a, a.btn-icone[data-rota]').forEach(function (a) {
      if (a.getAttribute('data-rota') === rota.id) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    seletor.value = estado.config.plataforma;
    document.title = rota.titulo + ' · Central de afiliada';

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
    seletor = document.getElementById('plataforma');
    faixa = document.getElementById('aviso-backup');

    var carregado = d.carregar();
    estado = carregado.estado;

    var antigo = REDIRECIONAR[window.location.hash.replace(/^#/, '')];
    if (antigo) history.replaceState(null, '', '#' + antigo);
    if (ROTAS.every(function (r) { return '#' + r.id !== window.location.hash; })) {
      history.replaceState(null, '', '#links');
    }

    seletor.addEventListener('change', function () {
      estado.config.plataforma = seletor.value;
      ctx.salvar();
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

  CA.app = { ctx: ctx, ROTAS: ROTAS };

  // Scripts com defer rodam antes do DOMContentLoaded: esperar garante que todas as telas já foram registradas.
  if (document.readyState === 'complete') iniciar();
  else document.addEventListener('DOMContentLoaded', iniciar);
})(window.CA = window.CA || {});
