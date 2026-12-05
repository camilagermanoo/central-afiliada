/* Documentos da Pesquisa Diária (data, plataforma, título, link). Aparece dentro da tela Produtos. */
(function (CA) {
  'use strict';
  var u = CA.util;
  var d = CA.dados;
  var c = CA.calculos;

  var tela = { formAberto: false };

  function htmlFormulario(estado) {
    var plat = estado.config.plataforma === 'todas' ? 'shopee' : estado.config.plataforma;
    return '<details class="mini"' + (tela.formAberto ? ' open' : '') + ' id="dobra-form-pesquisa"><summary>Adicionar documento à mão</summary>' +
      '<form class="formulario" id="form-pesquisa" novalidate>' +
        '<div class="campos">' +
          '<label class="campo"><span>Data *</span><input name="data" type="date" required value="' + u.hoje() + '"></label>' +
          '<label class="campo"><span>Plataforma *</span><select name="plataforma">' + Object.keys(d.PLATAFORMAS).map(function (k) {
            return '<option value="' + k + '"' + (k === plat ? ' selected' : '') + '>' + u.escapeHtml(d.PLATAFORMAS[k]) + '</option>';
          }).join('') + '</select></label>' +
          '<label class="campo largo"><span>Título *</span><input name="titulo" required maxlength="200" placeholder="Pesquisa Diária ' + u.dataBR(u.hoje()) + '"></label>' +
          '<label class="campo largo"><span>Link do documento <span class="dica">(https://)</span></span><input name="link" type="url" inputmode="url" placeholder="https://"></label>' +
        '</div>' +
        '<div class="acoes-linha"><button type="submit" class="btn btn-primario">Adicionar documento</button></div>' +
      '</form></details>';
  }

  function htmlLista(lista) {
    if (!lista.length) {
      return '<div class="vazio"><p>Nenhum documento ainda. Ao importar pelo “Gerar produtos do dia” com o link do documento, ele aparece aqui.</p></div>';
    }
    return '<ul class="lista-gerada">' + lista.slice().sort(function (a, b) { return b.data.localeCompare(a.data); }).map(function (p) {
      return '<li><span class="nome">' + u.linkHtml(p.link, p.titulo) + '</span>' +
        '<span class="suave">' + u.dataBR(p.data) + '</span>' + u.etiquetaPlataforma(p.plataforma) +
        '<button type="button" class="btn btn-pequeno btn-perigo" data-acao="excluir-pesquisa" data-id="' + u.escapeHtml(p.id) + '"' +
          ' aria-label="Excluir ' + u.escapeHtml(p.titulo) + '">Excluir</button></li>';
    }).join('') + '</ul>';
  }

  /** Desenha a lista e o formulário dentro de um contêiner de outra tela. */
  function renderEmbutido(el, ctx) {
    var estado = ctx.estado();
    var lista = c.pesquisasDaPlataforma(estado);
    el.innerHTML = '<div class="formulario">' + htmlLista(lista) + htmlFormulario(estado) + '</div>';

    var dobra = el.querySelector('#dobra-form-pesquisa');
    dobra.addEventListener('toggle', function () { tela.formAberto = dobra.open; });

    var form = el.querySelector('#form-pesquisa');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = new FormData(form);
      var titulo = String(f.get('titulo') || '').trim();
      var link = String(f.get('link') || '').trim();
      var data = String(f.get('data') || '');
      var erro = !u.isoValida(data) ? 'Informe uma data válida.'
        : !titulo ? 'Informe o título.'
        : link && !u.linkSeguro(link) ? 'O link precisa começar com https://.' : '';
      if (erro) { u.avisar(erro, 'erro'); return; }
      estado.pesquisas.push(d.normalizarPesquisa({ data: data, plataforma: f.get('plataforma'), titulo: titulo, link: link }));
      tela.formAberto = false;
      ctx.salvar();
      u.avisar('Documento adicionado.');
    });

    el.addEventListener('click', function (e) {
      var alvo = e.target.closest('[data-acao="excluir-pesquisa"]');
      if (!alvo) return;
      var id = alvo.getAttribute('data-id');
      var p = estado.pesquisas.find(function (x) { return x.id === id; });
      if (!p) return;
      u.confirmar({ titulo: 'Excluir documento?', mensagem: '“' + p.titulo + '” (' + u.dataBR(p.data) + ') sai da lista.', confirmar: 'Excluir' })
        .then(function (ok) {
          if (!ok) return;
          estado.pesquisas = estado.pesquisas.filter(function (x) { return x.id !== id; });
          ctx.salvar();
          u.avisar('Documento excluído.');
        });
    });
  }

  CA.views = CA.views || {};
  CA.views.pesquisas = { renderEmbutido: renderEmbutido, quantos: function (estado) { return c.pesquisasDaPlataforma(estado).length; } };
})(window.CA = window.CA || {});
