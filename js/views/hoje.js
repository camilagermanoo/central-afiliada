/* Tela Hoje (área TikTok Shop): os produtos da Pesquisa Diária, cada um com Postei e Descartar,
   e os horários de postagem do dia. */
(function (CA) {
  'use strict';
  var u = CA.util;
  var d = CA.dados;

  var FILA = { pesquisado: true, producao: true }; // "producao" vem do fluxo antigo: continua na fila

  function daFila(estado) {
    return estado.produtos
      .filter(function (p) { return p.plataforma === 'tiktok' && FILA[p.status]; })
      .sort(function (a, b) { return b.dataPesquisa.localeCompare(a.dataPesquisa) || b.nota - a.nota; });
  }

  /** Marcados hoje: dá para desfazer enquanto o dia não vira. */
  function marcadosHoje(estado) {
    var dia = u.hoje();
    return estado.produtos.filter(function (p) {
      return p.plataforma === 'tiktok' && p.marcadoEm === dia && (p.status === 'postado' || p.status === 'descartado');
    });
  }

  function dataCurta(iso) {
    if (iso === u.hoje()) return 'pesquisa de hoje';
    return 'pesquisa de ' + u.dataBR(iso).slice(0, 5);
  }

  function cartao(p) {
    var id = u.escapeHtml(p.id);
    var info = [];
    if (p.preco) info.push(u.reais(p.preco));
    if (p.classificacao) info.push(u.escapeHtml(p.classificacao));
    info.push(dataCurta(p.dataPesquisa));
    return '<li class="produto-cartao">' +
      '<div class="produto-topo">' +
        '<p class="produto-nome">' + u.linkHtml(p.link, p.nome) + '</p>' +
        (p.nota ? '<span class="nota" title="Nota da pesquisa">' + u.numero(p.nota) + '</span>' : '') +
      '</div>' +
      '<p class="produto-info">' + info.join(' · ') + '</p>' +
      '<div class="acoes-linha">' +
        '<button type="button" class="btn btn-primario btn-pequeno" data-acao="postei" data-produto="' + id + '" data-foco="postei-' + id + '">Postei</button>' +
        '<button type="button" class="btn btn-pequeno" data-acao="descartar" data-produto="' + id + '">Descartar</button>' +
      '</div>' +
    '</li>';
  }

  function cardHorarios() {
    var hz = CA.horarios;
    var lista = hz.hoje();
    var proximo = lista.filter(function (x) { return x.situacao === 'proximo'; })[0];
    return '<section class="secao" aria-labelledby="titulo-horarios">' +
      '<div class="secao-topo"><h3 id="titulo-horarios">Horários de hoje</h3>' +
        '<a class="btn-link" href="#manual" data-acao="ver-semana">Ver a semana</a></div>' +
      '<p class="suave">' + (proximo
        ? 'Próximo: <strong>' + proximo.hora + '</strong>' + (proximo.forte ? ' ★ conversão ou desejo' : ' · descoberta, demonstração ou UGC')
        : 'Os horários de hoje já passaram.') + '</p>' +
      '<ul class="horarios">' + lista.map(function (x) {
        return '<li class="horario ' + x.situacao + (x.forte ? ' forte' : '') + '">' +
          (x.forte ? '<span aria-hidden="true">★ </span>' : '') + x.hora +
          '<span class="sr">' + (x.forte ? ', horário forte' : '') + (x.situacao === 'proximo' ? ', próximo' : x.situacao === 'passou' ? ', já passou' : '') + '</span></li>';
      }).join('') + '</ul>' +
    '</section>';
  }

  function render(el, ctx) {
    var estado = ctx.estado();
    var fila = daFila(estado);
    var marcados = marcadosHoje(estado);
    var dataExtensa = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

    el.innerHTML =
      '<div class="titulo-tela"><h2 id="titulo-tela">' + (fila.length ? u.plural(fila.length, 'produto para postar', 'produtos para postar') : 'Hoje') + '</h2>' +
        '<span class="subtitulo">' + u.escapeHtml(dataExtensa) + ' · pesquisa automática às 10h</span></div>' +
      (fila.length
        ? '<ul class="produtos-lista">' + fila.map(cartao).join('') + '</ul>'
        : '<div class="vazio"><p class="forte">Nenhum produto esperando.</p>' +
            '<p>A pesquisa das 10h coloca os produtos aqui sozinha. Se ela não rodou, dá para gerar o pedido à mão.</p>' +
            '<button type="button" class="btn" data-acao="gerar">Gerar produtos à mão</button></div>') +
      (marcados.length
        ? '<details class="dobra-simples"><summary>Marcados hoje (' + marcados.length + ')</summary><ul class="marcados">' +
            marcados.map(function (p) {
              return '<li><span>' + u.escapeHtml(p.nome) + ' <span class="suave">· ' + (p.status === 'postado' ? 'postado' : 'descartado') + '</span></span>' +
                '<button type="button" class="btn-link" data-acao="desfazer" data-produto="' + u.escapeHtml(p.id) + '">Desfazer</button></li>';
            }).join('') + '</ul></details>'
        : '') +
      cardHorarios();

    el.addEventListener('click', function (e) {
      var alvo = e.target.closest('[data-acao]');
      if (!alvo) return;
      var acao = alvo.getAttribute('data-acao');
      var produto = estado.produtos.find(function (p) { return p.id === alvo.getAttribute('data-produto'); });

      if (acao === 'ver-semana') {
        if (CA.views.manual && CA.views.manual.abrir) CA.views.manual.abrir('horarios');
      } else if (acao === 'gerar') {
        CA.gerador.abrir(ctx);
      } else if (acao === 'postei' && produto) {
        d.ETAPAS.forEach(function (et) { produto.etapas[et.id] = true; });
        d.definirStatus(produto, 'postado');
        produto.marcadoEm = u.hoje();
        ctx.salvar();
        u.avisar('“' + produto.nome + '” foi para Postados.');
      } else if (acao === 'descartar' && produto) {
        d.definirStatus(produto, 'descartado');
        produto.marcadoEm = u.hoje();
        ctx.salvar();
        u.avisar('“' + produto.nome + '” descartado.');
      } else if (acao === 'desfazer' && produto) {
        d.definirStatus(produto, 'pesquisado');
        d.ETAPAS.forEach(function (et) { produto.etapas[et.id] = false; });
        produto.marcadoEm = null;
        ctx.salvar();
        u.avisar('“' + produto.nome + '” voltou para a lista.');
      }
    });
  }

  CA.views = CA.views || {};
  CA.views.hoje = { render: render };
})(window.CA = window.CA || {});
