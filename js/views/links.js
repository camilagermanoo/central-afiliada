/* Tela Links: achar o link de um produto pelo nome ou número e copiar para quem pediu.
   Também recebe a mensagem do Muse colada inteira e salva os produtos de uma vez. */
(function (CA) {
  'use strict';
  var u = CA.util;
  var d = CA.dados;
  var c = CA.calculos;

  // Estado da tela (não vai para o localStorage).
  var tela = { busca: '', texto: '', nomes: {} };

  var RESPOSTA_PADRAO = 'Oi! Aqui está o link do {nome}: {link}';

  /* ---------- Busca ---------- */

  function semAcento(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  function filtrar(produtos, termo) {
    var t = semAcento(termo).trim().replace(/^#/, '');
    if (!t) return produtos;
    if (/^\d+$/.test(t)) {
      var porNumero = produtos.filter(function (p) { return String(p.numero) === t; });
      if (porNumero.length) return porNumero;
    }
    var palavras = t.split(/\s+/);
    return produtos.filter(function (p) {
      var alvo = semAcento(p.nome + ' ' + p.observacoes);
      return palavras.every(function (w) { return alvo.indexOf(w) !== -1; });
    });
  }

  function resposta(estado, p) {
    var modelo = estado.config.resposta || RESPOSTA_PADRAO;
    return modelo.replace(/\{nome\}/g, p.nome).replace(/\{link\}/g, p.link).replace(/\{numero\}/g, String(p.numero));
  }

  /* ---------- Copiar ---------- */

  function copiar(texto) {
    function plano() {
      var area = document.createElement('textarea');
      area.value = texto;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      area.remove();
      return ok;
    }
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(texto).then(function () { return true; }, plano);
    }
    return Promise.resolve(plano());
  }

  /* ---------- Leitura da mensagem do Muse ---------- */

  var URL_RE = /https?:\/\/[^\s<>"')\]]+/i;

  function plataformaDoLink(link) {
    return /tiktok\.com/i.test(link) ? 'tiktok' : 'shopee';
  }

  /** Limpa marcadores do começo (1., 2), #3, -, •) e rótulos do fim ("Link:", "👉"). */
  function limparNome(linha) {
    return linha
      .replace(/^[\s>*•·\-–—]*(\(?#?\d{1,3}[.)\-:]?\)?\s+)?/, '')
      .replace(/^(produto|item)\s*\d*\s*[:\-–]\s*/i, '')
      .replace(/(link|compre aqui|comprar|acesse)?\s*[:\-–👉➡️→⬇️👇]*\s*$/iu, '')
      .replace(/^\*+|\*+$/g, '')
      .trim();
  }

  /** Linha que não serve de nome: só preço, só rótulo ("Link:"), sem letras. */
  function linhaInutil(linha) {
    var l = limparNome(linha);
    if (!l || !/\p{L}/u.test(l)) return true;
    if (/^(r\$|preço|preco|de r\$|por r\$|valor|comiss|link\b|cupom)/i.test(l)) return true;
    return false;
  }

  /** Devolve [{ nome, link, plataforma }]. O nome vem da mesma linha do link ou do bloco de texto logo acima. */
  function lerMensagem(texto) {
    var saida = [];
    var bloco = [];
    String(texto || '').split(/\r?\n/).forEach(function (bruta) {
      var linha = bruta.trim();
      var m = URL_RE.exec(linha);
      if (!m) { if (linha) bloco.push(linha); return; }
      var link = m[0].replace(/[.,;!?]+$/, '');
      var mesmaLinha = limparNome(linha.replace(m[0], ''));
      var nome = '';
      if (mesmaLinha && !linhaInutil(mesmaLinha)) {
        nome = mesmaLinha;
      } else {
        var uteis = bloco.filter(function (l) { return !linhaInutil(l); });
        var marcada = uteis.filter(function (l) { return /^[\s>*•·\-–—]*\(?#?\d{1,3}[.)\-:]/.test(l); });
        var escolhida = marcada.length ? marcada[marcada.length - 1] : uteis[uteis.length - 1];
        nome = escolhida ? limparNome(escolhida) : '';
      }
      saida.push({ nome: nome.slice(0, 200), link: link, plataforma: plataformaDoLink(link) });
      bloco = [];
    });
    return saida;
  }

  function chaveLink(link) { return String(link || '').trim().toLowerCase().replace(/\/+$/, ''); }

  /* ---------- HTML ---------- */

  function htmlCartao(estado, p) {
    return '<li class="link-cartao">' +
      '<span class="link-numero" aria-label="Número ' + u.escapeHtml(p.numero) + '">' + u.escapeHtml(p.numero) + '</span>' +
      '<div class="link-info">' +
        '<p class="link-nome">' + u.escapeHtml(p.nome) + '</p>' +
        '<p class="link-detalhes">' + u.etiquetaPlataforma(p.plataforma) +
          (p.link ? ' <span class="link-url">' + u.linkHtml(p.link, p.link.replace(/^https?:\/\//, '')) + '</span>' : ' <span class="suave">sem link</span>') +
        '</p>' +
        (p.link ? '<div class="acoes-linha">' +
          '<button type="button" class="btn btn-primario btn-pequeno" data-acao="copiar-link" data-id="' + u.escapeHtml(p.id) + '">Copiar link</button>' +
          '<button type="button" class="btn btn-pequeno" data-acao="copiar-resposta" data-id="' + u.escapeHtml(p.id) + '">Copiar resposta</button>' +
        '</div>' : '') +
      '</div></li>';
  }

  function htmlLista(estado) {
    var todos = c.produtosDaPlataforma(estado).filter(function (p) { return p.status !== 'descartado'; });
    var achados = filtrar(todos, tela.busca).slice().sort(function (a, b) { return b.numero - a.numero; });
    if (!todos.length) {
      return '<div class="vazio"><p>Nenhum link salvo ainda.</p><p>Toque em <strong>Colar do Muse</strong> e cole a mensagem com os produtos.</p></div>';
    }
    if (!achados.length) {
      return '<div class="vazio"><p>Nada encontrado para “' + u.escapeHtml(tela.busca) + '”.</p></div>';
    }
    return '<p class="legenda" role="status">' + (tela.busca.trim()
      ? u.plural(achados.length, 'produto encontrado', 'produtos encontrados')
      : u.plural(todos.length, 'link salvo', 'links salvos') + ', o mais novo primeiro') + '</p>' +
      '<ul class="links-lista">' + achados.map(function (p) { return htmlCartao(estado, p); }).join('') + '</ul>';
  }

  function render(el, ctx) {
    var estado = ctx.estado();
    el.innerHTML =
      '<div class="titulo-tela"><h2 id="titulo-tela">Links</h2>' +
        '<span class="subtitulo">Ache o produto e copie o link para quem pediu</span>' +
        '<div class="acoes-linha"><button type="button" class="btn btn-primario" data-acao="colar-muse">Colar do Muse</button></div></div>' +
      '<label class="campo busca-grande"><span>Buscar pelo nome ou número</span>' +
        '<input type="search" id="busca-links" data-foco="busca-links" value="' + u.escapeHtml(tela.busca) + '" ' +
        'placeholder="Ex.: garrafa térmica ou 42" autocomplete="off" enterkeyhint="search"></label>' +
      '<div id="area-links">' + htmlLista(estado) + '</div>' +
      '<details class="bloco dobra"><summary>Texto da resposta</summary><div class="bloco-corpo">' +
        '<form class="formulario" id="form-resposta">' +
          '<label class="campo"><span>Mensagem copiada no botão “Copiar resposta” <span class="dica">use {nome}, {link} e {numero}</span></span>' +
          '<textarea name="resposta" id="campo-resposta" rows="3">' + u.escapeHtml(estado.config.resposta || RESPOSTA_PADRAO) + '</textarea></label>' +
          '<div class="acoes-linha"><button type="submit" class="btn btn-escuro">Salvar texto</button>' +
          '<button type="button" class="btn-link" data-acao="resposta-padrao">Voltar ao texto padrão</button></div>' +
        '</form></div></details>';

    var busca = el.querySelector('#busca-links');
    busca.addEventListener('input', function () {
      tela.busca = busca.value;
      el.querySelector('#area-links').innerHTML = htmlLista(estado);
    });

    el.querySelector('#form-resposta').addEventListener('submit', function (e) {
      e.preventDefault();
      estado.config.resposta = e.target.resposta.value.trim() || RESPOSTA_PADRAO;
      ctx.salvar();
      u.avisar('Texto da resposta salvo.');
    });

    el.addEventListener('click', function (e) {
      var alvo = e.target.closest('[data-acao]');
      if (!alvo) return;
      var acao = alvo.getAttribute('data-acao');
      if (acao === 'colar-muse') { abrirMuse(ctx); return; }
      if (acao === 'resposta-padrao') {
        el.querySelector('#campo-resposta').value = RESPOSTA_PADRAO;
        return;
      }
      var p = estado.produtos.find(function (x) { return x.id === alvo.getAttribute('data-id'); });
      if (!p) return;
      var texto = acao === 'copiar-link' ? p.link : resposta(estado, p);
      copiar(texto).then(function (ok) {
        u.avisar(ok ? (acao === 'copiar-link' ? 'Link copiado.' : 'Resposta copiada.') : 'Não deu para copiar. Segure o link para copiar.', ok ? '' : 'erro');
      });
    });
  }

  /* ---------- Painel "Colar do Muse" ---------- */

  function abrirMuse(ctx) {
    var existente = document.getElementById('painel-muse');
    if (existente) existente.remove();
    var dlg = document.createElement('dialog');
    dlg.className = 'painel painel-largo';
    dlg.id = 'painel-muse';
    dlg.setAttribute('aria-labelledby', 'titulo-muse');
    dlg.innerHTML =
      '<form class="modal-corpo" id="form-muse">' +
        '<h2 class="modal-titulo" id="titulo-muse">Colar do Muse</h2>' +
        '<label class="campo"><span>Cole a mensagem inteira <span class="dica">cada link vira um produto</span></span>' +
          '<textarea name="texto" id="texto-muse" rows="7" placeholder="Mini processador elétrico&#10;https://s.shopee.com.br/abc123&#10;&#10;Garrafa térmica 1L&#10;https://s.shopee.com.br/xyz789"></textarea></label>' +
        '<div id="previa-muse" aria-live="polite"></div>' +
        '<div class="modal-acoes">' +
          '<button type="button" class="btn" data-acao="fechar">Cancelar</button>' +
          '<button type="submit" class="btn btn-primario" id="salvar-muse" disabled>Salvar</button>' +
        '</div>' +
      '</form>';
    document.body.appendChild(dlg);

    var campo = dlg.querySelector('#texto-muse');
    var previa = dlg.querySelector('#previa-muse');
    var botao = dlg.querySelector('#salvar-muse');
    var lidos = [];
    campo.value = tela.texto;

    function atualizar() {
      var estado = ctx.estado();
      tela.texto = campo.value;
      var existentes = {};
      estado.produtos.forEach(function (p) { if (p.link) existentes[chaveLink(p.link)] = p; });
      var vistos = {};
      lidos = lerMensagem(campo.value).map(function (x) {
        var k = chaveLink(x.link);
        x.repetido = existentes[k] || null;
        x.duplicadoNaMensagem = !!vistos[k];
        vistos[k] = true;
        return x;
      });
      var novos = lidos.filter(function (x) { return !x.repetido && !x.duplicadoNaMensagem; });
      var n = d.proximoNumero(estado.produtos);
      if (!campo.value.trim()) {
        previa.innerHTML = '';
      } else if (!lidos.length) {
        previa.innerHTML = '<p class="erro-campo">Não achei nenhum link nesse texto.</p>';
      } else {
        previa.innerHTML = '<p class="legenda">Confira os nomes antes de salvar. Dá para corrigir aqui.</p><ol class="previa-lista">' +
          lidos.map(function (x, i) {
            if (x.repetido || x.duplicadoNaMensagem) {
              return '<li class="previa-item repetido"><span class="link-numero">' + (x.repetido ? u.escapeHtml(x.repetido.numero) : '–') + '</span>' +
                '<div><p class="forte">' + u.escapeHtml(x.repetido ? x.repetido.nome : (x.nome || 'Link repetido')) + '</p>' +
                '<p class="suave">' + (x.repetido ? 'Já está salvo, vai ser ignorado.' : 'Repetido na mensagem, vai ser ignorado.') + '</p></div></li>';
            }
            var numero = n++;
            var nome = tela.nomes[chaveLink(x.link)] !== undefined ? tela.nomes[chaveLink(x.link)] : x.nome;
            x.nome = nome;
            return '<li class="previa-item"><span class="link-numero">' + numero + '</span><div>' +
              '<label class="campo"><span class="sr">Nome do produto ' + numero + '</span>' +
              '<input data-i="' + i + '" value="' + u.escapeHtml(nome) + '" placeholder="Nome do produto" maxlength="200"></label>' +
              '<p class="link-detalhes">' + u.etiquetaPlataforma(x.plataforma) + ' <span class="link-url">' + u.escapeHtml(x.link) + '</span></p></div></li>';
          }).join('') + '</ol>';
      }
      botao.disabled = !novos.length;
      botao.textContent = novos.length ? 'Salvar ' + u.plural(novos.length, 'produto', 'produtos') : 'Salvar';
    }

    campo.addEventListener('input', atualizar);
    previa.addEventListener('input', function (e) {
      var i = e.target.getAttribute('data-i');
      if (i === null) return;
      lidos[i].nome = e.target.value;
      tela.nomes[chaveLink(lidos[i].link)] = e.target.value;
    });

    dlg.querySelector('#form-muse').addEventListener('submit', function (e) {
      e.preventDefault();
      var estado = ctx.estado();
      var novos = lidos.filter(function (x) { return !x.repetido && !x.duplicadoNaMensagem; });
      if (!novos.length) return;
      var semNome = novos.filter(function (x) { return !x.nome.trim(); });
      if (semNome.length) {
        u.avisar('Falta o nome de ' + u.plural(semNome.length, 'produto', 'produtos') + '.', 'erro');
        var vazio = previa.querySelector('input[data-i]:placeholder-shown');
        if (vazio) vazio.focus();
        return;
      }
      novos.forEach(function (x) {
        estado.produtos.push(d.normalizarProduto({
          numero: d.proximoNumero(estado.produtos),
          nome: x.nome.trim(),
          plataforma: x.plataforma,
          link: x.link,
          status: 'carrossel',
          dataPesquisa: u.hoje()
        }));
      });
      tela.texto = '';
      tela.nomes = {};
      tela.busca = '';
      dlg.close();
      ctx.salvar();
      u.avisar(u.plural(novos.length, 'produto salvo', 'produtos salvos') + '.');
    });

    dlg.addEventListener('click', function (e) {
      if (e.target.closest('[data-acao="fechar"]')) dlg.close();
    });
    dlg.addEventListener('close', function () { dlg.remove(); });

    dlg.showModal();
    atualizar();
    campo.focus();
  }

  CA.views = CA.views || {};
  CA.views.links = { render: render, lerMensagem: lerMensagem };
})(window.CA = window.CA || {});
