/* Tela Pesquisas: documentos da Pesquisa Diária (data, plataforma, título, link). */
(function (CA) {
  'use strict';
  var u = CA.util;
  var d = CA.dados;
  var c = CA.calculos;

  function htmlFormulario(estado) {
    var plat = estado.config.plataforma === 'todas' ? 'shopee' : estado.config.plataforma;
    return '<div class="bloco"><div class="bloco-titulo"><h3>Adicionar pesquisa</h3></div>' +
      '<form class="formulario bloco-corpo" id="form-pesquisa" novalidate>' +
        '<div class="campos">' +
          '<label class="campo"><span>Data *</span><input name="data" type="date" required value="' + u.hoje() + '"></label>' +
          '<label class="campo"><span>Plataforma *</span><select name="plataforma">' + Object.keys(d.PLATAFORMAS).map(function (k) {
            return '<option value="' + k + '"' + (k === plat ? ' selected' : '') + '>' + u.escapeHtml(d.PLATAFORMAS[k]) + '</option>';
          }).join('') + '</select></label>' +
          '<label class="campo largo"><span>Título *</span><input name="titulo" required maxlength="200" placeholder="Pesquisa Diária ' + u.dataBR(u.hoje()) + '"></label>' +
          '<label class="campo largo"><span>Link do documento <span class="dica">(https://)</span></span><input name="link" type="url" inputmode="url" placeholder="https://"></label>' +
        '</div>' +
        '<div class="acoes-linha"><button type="submit" class="btn btn-primario">Adicionar pesquisa</button></div>' +
      '</form></div>';
  }

  function htmlLista(lista) {
    if (!lista.length) {
      return '<div class="vazio"><p>Nenhuma Pesquisa Diária registrada. Depois de rodar a pesquisa, guarde aqui o link do documento.</p></div>';
    }
    var linhas = lista.slice().sort(function (a, b) { return b.data.localeCompare(a.data); }).map(function (p) {
      return '<tr>' +
        '<th scope="row" class="celula-titulo" data-rotulo="Título">' + u.linkHtml(p.link, p.titulo) + '</th>' +
        '<td data-rotulo="Data">' + u.dataBR(p.data) + '</td>' +
        '<td data-rotulo="Plataforma">' + u.etiquetaPlataforma(p.plataforma) + '</td>' +
        '<td data-rotulo="Link">' + (u.linkSeguro(p.link) ? '<a href="' + u.escapeHtml(p.link) + '" target="_blank" rel="noopener noreferrer">Abrir</a>'
          : p.link ? '<span class="suave">link sem https://</span>' : '<span class="suave">—</span>') + '</td>' +
        '<td data-rotulo="Ações"><button type="button" class="btn btn-pequeno btn-perigo" data-acao="excluir" data-id="' + u.escapeHtml(p.id) + '"' +
          ' aria-label="Excluir ' + u.escapeHtml(p.titulo) + '">Excluir</button></td>' +
      '</tr>';
    }).join('');
    return '<div class="tabela-envoltorio"><table class="tabela">' +
      '<caption class="sr">Pesquisas Diárias, da mais recente para a mais antiga</caption>' +
      '<thead><tr><th scope="col">Título</th><th scope="col">Data</th><th scope="col">Plataforma</th><th scope="col">Link</th><th scope="col">Ações</th></tr></thead>' +
      '<tbody>' + linhas + '</tbody></table></div>';
  }

  function render(el, ctx) {
    var estado = ctx.estado();
    var lista = c.pesquisasDaPlataforma(estado);

    el.innerHTML =
      '<div class="titulo-tela"><h2 id="titulo-tela">Pesquisas</h2>' +
        '<span class="subtitulo">' + u.plural(lista.length, 'documento', 'documentos') + '</span></div>' +
      htmlFormulario(estado) +
      '<div class="bloco"><div class="bloco-titulo"><h3>Pesquisas Diárias</h3></div><div class="bloco-corpo">' + htmlLista(lista) + '</div></div>';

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
      ctx.salvar();
      u.avisar('Pesquisa adicionada.');
    });

    el.addEventListener('click', function (e) {
      var alvo = e.target.closest('[data-acao="excluir"]');
      if (!alvo) return;
      var id = alvo.getAttribute('data-id');
      var p = estado.pesquisas.find(function (x) { return x.id === id; });
      if (!p) return;
      u.confirmar({ titulo: 'Excluir pesquisa?', mensagem: '“' + p.titulo + '” (' + u.dataBR(p.data) + ') será removida da lista.', confirmar: 'Excluir' })
        .then(function (ok) {
          if (!ok) return;
          estado.pesquisas = estado.pesquisas.filter(function (x) { return x.id !== id; });
          ctx.salvar();
          u.avisar('Pesquisa excluída.');
        });
    });
  }

  CA.views = CA.views || {};
  CA.views.pesquisas = { render: render };
})(window.CA = window.CA || {});
