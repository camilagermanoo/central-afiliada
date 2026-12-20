/* Telas Links (área Shopee) e Postados (área TikTok Shop): achar o link de um produto pelo nome ou número
   e copiar para quem pediu. Links também recebe a mensagem do Muse colada inteira e salva os produtos de uma vez. */
(function (CA) {
  'use strict';
  var u = CA.util;
  var d = CA.dados;
  var c = CA.calculos;

  // Estado da tela (não vai para o localStorage).
  var tela = { busca: { links: '', postados: '' }, texto: '', nomes: {}, cab: { titulo: '', palavra: '', abertura: '' }, editado: {} };

  // A mesma tela serve às duas áreas: Links (Shopee, com o Colar do Muse) e Postados (TikTok Shop).
  var MODOS = {
    links: {
      titulo: 'Links',
      subtitulo: 'Busque pela palavra do post e copie a mensagem para o Direct',
      muse: true,
      copiar: true,
      daLista: function (p) { return p.plataforma === 'shopee' && p.status !== 'descartado'; },
      quando: function (p) { return 'Salvo em ' + u.dataBR(p.dataPesquisa).slice(0, 5); },
      vazio: '<p class="forte">Nenhum carrossel salvo ainda.</p><p>Toque em <strong>Colar do Muse</strong> e cole a mensagem do carrossel.</p>'
    },
    postados: {
      titulo: 'Postados',
      subtitulo: 'Busque o que você já postou',
      muse: false,
      copiar: false, // no TikTok Shop a compra é pelo carrinho do vídeo: não precisa mandar link
      daLista: function (p) { return p.plataforma === 'tiktok' && p.status === 'postado'; },
      quando: function (p) { return p.postadoEm ? 'Postado em ' + u.dataBR(p.postadoEm).slice(0, 5) : 'Postado'; },
      vazio: '<p class="forte">Nada postado ainda.</p><p>Quando você toca em <strong>Postei</strong> na tela Hoje, o produto vem para cá.</p>'
    }
  };

  var MAX_RESULTADOS = 20;
  var RESPOSTA_PADRAO = 'Oi! 💛 Aqui está o link do {nome}: {link}\nOs preços da Shopee mudam rápido, então vale garantir logo! Qualquer dúvida, me chama 😉';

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

  /** Texto antes do primeiro link, sem rótulos como "Mensagem do Direct:". Vira a abertura da mensagem do Direct. */
  function lerAbertura(texto) {
    var linhas = [];
    var linhasTexto = String(texto || '').split(/\r?\n/);
    for (var i = 0; i < linhasTexto.length; i++) {
      var l = linhasTexto[i].trim();
      if (URL_RE.test(l)) break;
      if (!l || /:\s*$/.test(l)) continue;
      linhas.push(l);
    }
    return linhas.join('\n');
  }

  /** "Oi! Aqui estão os links dos 10 luxos de casa de revista 🏠 ..." → "10 luxos de casa de revista". */
  function lerTitulo(abertura) {
    var m = /\blinks?\s+d[oa]s?\s+(.+?)(?=\s*[^\p{L}\p{N}\s,'’\-]|[.!?]|$)/imu.exec(abertura);
    return m ? m[1].trim().slice(0, 200) : '';
  }

  function produtosDo(estado, carrossel) {
    return carrossel.produtoIds.map(function (id) {
      return estado.produtos.find(function (p) { return p.id === id; });
    }).filter(Boolean);
  }

  function mensagemDirect(estado, carrossel) {
    var lista = produtosDo(estado, carrossel).map(function (p) { return p.nome + ' ' + p.link; }).join('\n');
    return carrossel.abertura ? carrossel.abertura + '\n\n' + lista : lista;
  }

  function filtrarCarrosseis(estado, termo) {
    var t = semAcento(termo).trim().replace(/^#/, '');
    if (!t) return [];
    var numero = /^\d+$/.test(t);
    var palavras = t.split(/\s+/);
    return (estado.carrosseis || []).filter(function (car) {
      var produtos = produtosDo(estado, car);
      if (numero && produtos.some(function (p) { return String(p.numero) === t; })) return true;
      var alvo = semAcento(car.palavra + ' ' + car.titulo + ' ' + produtos.map(function (p) { return p.nome; }).join(' '));
      return palavras.every(function (w) { return alvo.indexOf(w) !== -1; });
    }).sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : 0; });
  }

  function chaveLink(link) { return String(link || '').trim().toLowerCase().replace(/\/+$/, ''); }

  /* ---------- HTML ---------- */

  function htmlCartao(modo, p) {
    return '<li class="link-cartao">' +
      '<span class="link-numero" aria-label="Número ' + u.escapeHtml(p.numero) + '">' + u.escapeHtml(p.numero) + '</span>' +
      '<div class="link-info">' +
        '<p class="link-nome">' + u.escapeHtml(p.nome) + '</p>' +
        '<p class="link-detalhes">' + u.escapeHtml(modo.quando(p)) +
          (p.link ? ' · <span class="link-url">' + u.linkHtml(p.link, 'abrir') + '</span>' : ' · <span class="suave">sem link</span>') +
        '</p>' +
        (p.link && modo.copiar ? '<div class="acoes-linha">' +
          '<button type="button" class="btn btn-primario btn-pequeno" data-acao="copiar-link" data-id="' + u.escapeHtml(p.id) + '">Copiar link</button>' +
          '<button type="button" class="btn btn-pequeno" data-acao="copiar-resposta" data-id="' + u.escapeHtml(p.id) + '">Copiar resposta</button>' +
        '</div>' : '') +
      '</div></li>';
  }

  function htmlCarrossel(estado, car) {
    var produtos = produtosDo(estado, car);
    var id = u.escapeHtml(car.id);
    return '<li class="carrossel-cartao">' +
      '<div class="carrossel-topo"><p class="link-nome">' + u.escapeHtml(car.titulo || 'Carrossel') + '</p>' +
        (car.palavra ? '<span class="palavra-post" title="Palavra do post">' + u.escapeHtml(car.palavra) + '</span>' : '') + '</div>' +
      '<p class="link-detalhes">Carrossel de ' + u.escapeHtml(u.dataBR(car.data).slice(0, 5)) + ' · ' + u.plural(produtos.length, 'produto', 'produtos') + '</p>' +
      '<div class="acoes-linha"><button type="button" class="btn btn-primario" data-acao="copiar-direct" data-carrossel="' + id + '">Copiar mensagem do Direct</button></div>' +
      '<details class="dobra-simples"><summary>Ver produtos e editar</summary><div>' +
        '<ol class="carrossel-produtos">' + produtos.map(function (p) {
          return '<li><span class="link-numero">' + u.escapeHtml(p.numero) + '</span>' +
            '<span class="carrossel-nome">' + u.escapeHtml(p.nome) + ' · <span class="link-url">' + u.linkHtml(p.link, 'abrir') + '</span></span>' +
            '<button type="button" class="btn btn-pequeno" data-acao="copiar-link" data-id="' + u.escapeHtml(p.id) + '">Copiar link</button></li>';
        }).join('') + '</ol>' +
        '<form class="formulario form-carrossel" data-carrossel="' + id + '">' +
          '<label class="campo"><span>Título</span><input name="titulo" maxlength="200" value="' + u.escapeHtml(car.titulo) + '"></label>' +
          '<label class="campo"><span>Palavra do post</span><input name="palavra" maxlength="60" value="' + u.escapeHtml(car.palavra) + '"></label>' +
          '<label class="campo"><span>Abertura da mensagem</span><textarea name="abertura" rows="3" maxlength="2000">' + u.escapeHtml(car.abertura) + '</textarea></label>' +
          '<div class="acoes-linha"><button type="submit" class="btn btn-escuro">Salvar</button>' +
          '<button type="button" class="btn-link" data-acao="apagar-carrossel" data-carrossel="' + id + '">Apagar carrossel</button></div>' +
        '</form></div></details></li>';
  }

  function htmlLista(estado, id) {
    var modo = MODOS[id];
    var busca = tela.busca[id];
    var todos = estado.produtos.filter(modo.daLista);
    var achados = filtrar(todos, busca).slice().sort(function (a, b) { return b.numero - a.numero; });
    var carrosseis = modo.muse ? (estado.carrosseis || []) : [];
    if (!todos.length && !carrosseis.length) return '<div class="vazio">' + modo.vazio + '</div>';
    // Sem busca, a lista fica escondida: são muitos produtos e a tela ficaria poluída.
    if (!busca.trim()) {
      return '<p class="legenda" role="status">' +
        (modo.muse
          ? u.plural(carrosseis.length, 'carrossel salvo', 'carrosséis salvos') + ' e ' + u.plural(todos.length, 'produto', 'produtos') +
            '. Digite a palavra do post, o nome ou o número.'
          : u.plural(todos.length, 'produto salvo', 'produtos salvos') + '. Digite o nome ou o número para ver o link.') + '</p>';
    }
    var achadosCar = modo.muse ? filtrarCarrosseis(estado, busca).slice(0, MAX_RESULTADOS) : [];
    if (!achados.length && !achadosCar.length) {
      return '<div class="vazio"><p>Nada encontrado para “' + u.escapeHtml(busca) + '”.</p></div>';
    }
    var mostrados = achados.slice(0, MAX_RESULTADOS);
    return (achadosCar.length
        ? '<h3 class="lista-titulo">' + (achadosCar.length > 1 ? 'Carrosséis' : 'Carrossel') + '</h3>' +
          '<ul class="links-lista">' + achadosCar.map(function (car) { return htmlCarrossel(estado, car); }).join('') + '</ul>'
        : '') +
      (achados.length
        ? (achadosCar.length ? '<h3 class="lista-titulo">Produtos</h3>' : '') +
          '<p class="legenda" role="status">' + u.plural(achados.length, 'produto encontrado', 'produtos encontrados') +
          (achados.length > MAX_RESULTADOS ? '. Mostrando os ' + MAX_RESULTADOS + ' mais novos: digite mais palavras para achar o certo.' : '') + '</p>' +
          '<ul class="links-lista">' + mostrados.map(function (p) { return htmlCartao(modo, p); }).join('') + '</ul>'
        : '');
  }

  function render(el, ctx, id) {
    var estado = ctx.estado();
    var modo = MODOS[id];
    el.innerHTML =
      '<div class="titulo-tela"><h2 id="titulo-tela">' + modo.titulo + '</h2>' +
        '<span class="subtitulo">' + modo.subtitulo + '</span></div>' +
      '<label class="campo busca-grande"><span class="sr">Buscar pelo nome ou número</span>' +
        '<input type="search" id="busca-links" data-foco="busca-' + id + '" value="' + u.escapeHtml(tela.busca[id]) + '" ' +
        'placeholder="' + (modo.muse ? 'Palavra do post, nome ou número' : 'Buscar pelo nome ou número') + '" aria-label="Buscar" autocomplete="off" enterkeyhint="search"></label>' +
      '<div id="area-links">' + htmlLista(estado, id) + '</div>' +
      (modo.muse
        ? '<div class="chamada-muse"><div><p class="forte">Chegou carrossel novo do Muse?</p>' +
            '<p class="suave">Cole a mensagem e o carrossel fica salvo.</p></div>' +
            '<button type="button" class="btn btn-primario" data-acao="colar-muse">Colar do Muse</button></div>'
        : '') +
      '<p class="legenda"><a href="#produtos">Ver todos os produtos e editar</a></p>' +
      (modo.copiar ? '<details class="dobra-simples"><summary>Texto da resposta</summary><div>' +
        '<form class="formulario" id="form-resposta">' +
          '<label class="campo"><span>Mensagem copiada no botão “Copiar resposta” <span class="dica">use {nome}, {link} e {numero}</span></span>' +
          '<textarea name="resposta" id="campo-resposta" rows="3">' + u.escapeHtml(estado.config.resposta || RESPOSTA_PADRAO) + '</textarea></label>' +
          '<div class="acoes-linha"><button type="submit" class="btn btn-escuro">Salvar texto</button>' +
          '<button type="button" class="btn-link" data-acao="resposta-padrao">Voltar ao texto padrão</button></div>' +
        '</form></div></details>' : '');

    var busca = el.querySelector('#busca-links');
    busca.addEventListener('input', function () {
      tela.busca[id] = busca.value;
      el.querySelector('#area-links').innerHTML = htmlLista(estado, id);
    });

    var formResposta = el.querySelector('#form-resposta');
    if (formResposta) formResposta.addEventListener('submit', function (e) {
      e.preventDefault();
      estado.config.resposta = e.target.resposta.value.trim() || RESPOSTA_PADRAO;
      ctx.salvar();
      u.avisar('Texto da resposta salvo.');
    });

    function acharCarrossel(alvo) {
      var idc = alvo.getAttribute('data-carrossel');
      return (estado.carrosseis || []).find(function (x) { return x.id === idc; });
    }

    el.addEventListener('submit', function (e) {
      var form = e.target.closest('.form-carrossel');
      if (!form) return;
      e.preventDefault();
      var car = acharCarrossel(form);
      if (!car) return;
      car.titulo = form.titulo.value.trim().slice(0, 200);
      car.palavra = form.palavra.value.trim().slice(0, 60);
      car.abertura = form.abertura.value.trim().slice(0, 2000);
      ctx.salvar();
      u.avisar('Carrossel salvo.');
    });

    el.addEventListener('click', function (e) {
      var alvo = e.target.closest('[data-acao]');
      if (!alvo) return;
      var acao = alvo.getAttribute('data-acao');
      if (acao === 'colar-muse') { abrirMuse(ctx); return; }
      if (acao === 'copiar-direct') {
        var car = acharCarrossel(alvo);
        if (!car) return;
        copiar(mensagemDirect(estado, car)).then(function (ok) {
          u.avisar(ok ? 'Mensagem do Direct copiada.' : 'Não deu para copiar.', ok ? '' : 'erro');
        });
        return;
      }
      if (acao === 'apagar-carrossel') {
        var carA = acharCarrossel(alvo);
        if (!carA || !window.confirm('Apagar o carrossel “' + (carA.titulo || 'Carrossel') + '”? Os produtos continuam salvos.')) return;
        estado.carrosseis = estado.carrosseis.filter(function (x) { return x !== carA; });
        ctx.salvar();
        u.avisar('Carrossel apagado.');
        return;
      }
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
        '<label class="campo"><span>Cole a mensagem inteira <span class="dica">o texto e a lista com os links</span></span>' +
          '<textarea name="texto" id="texto-muse" rows="7" placeholder="Mini processador elétrico&#10;https://s.shopee.com.br/abc123&#10;&#10;Garrafa térmica 1L&#10;https://s.shopee.com.br/xyz789"></textarea></label>' +
        '<div id="campos-carrossel" hidden>' +
          '<label class="campo"><span>Título</span><input id="car-titulo" maxlength="200" placeholder="Ex.: 10 luxos de casa"></label>' +
          '<label class="campo"><span>Palavra do post <span class="dica">a que as pessoas comentam (opcional)</span></span>' +
            '<input id="car-palavra" maxlength="60" placeholder="Ex.: CASA" autocapitalize="characters"></label>' +
          '<label class="campo"><span>Abertura da mensagem do Direct</span><textarea id="car-abertura" rows="3" maxlength="2000"></textarea></label>' +
        '</div>' +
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
    var camposCar = dlg.querySelector('#campos-carrossel');
    var cab = { titulo: dlg.querySelector('#car-titulo'), palavra: dlg.querySelector('#car-palavra'), abertura: dlg.querySelector('#car-abertura') };
    campo.value = tela.texto;
    Object.keys(cab).forEach(function (k) {
      cab[k].value = tela.cab[k];
      cab[k].addEventListener('input', function () { tela.cab[k] = cab[k].value; tela.editado[k] = true; });
    });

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
      // Título e abertura vêm da mensagem, a não ser que você já tenha mexido neles.
      var abertura = lerAbertura(campo.value);
      if (!tela.editado.abertura) { tela.cab.abertura = abertura; cab.abertura.value = abertura; }
      if (!tela.editado.titulo) { tela.cab.titulo = lerTitulo(abertura); cab.titulo.value = tela.cab.titulo; }
      camposCar.hidden = !lidos.length;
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
                '<p class="suave">' + (x.repetido ? 'Já estava salvo: entra no carrossel com o número antigo.' : 'Repetido na mensagem, vai ser ignorado.') + '</p></div></li>';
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
      var noCarrossel = lidos.filter(function (x) { return !x.duplicadoNaMensagem; }).length;
      botao.disabled = !noCarrossel;
      botao.textContent = noCarrossel ? 'Salvar carrossel (' + u.plural(noCarrossel, 'produto', 'produtos') + ')' : 'Salvar';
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
      if (!lidos.length) return;
      var semNome = novos.filter(function (x) { return !x.nome.trim(); });
      if (semNome.length) {
        u.avisar('Falta o nome de ' + u.plural(semNome.length, 'produto', 'produtos') + '.', 'erro');
        var vazio = previa.querySelector('input[data-i]:placeholder-shown');
        if (vazio) vazio.focus();
        return;
      }
      var ids = [];
      lidos.forEach(function (x) {
        if (x.duplicadoNaMensagem) return;
        if (x.repetido) { ids.push(x.repetido.id); return; }
        var p = d.normalizarProduto({
          numero: d.proximoNumero(estado.produtos),
          nome: x.nome.trim(),
          plataforma: x.plataforma,
          link: x.link,
          status: 'carrossel',
          dataPesquisa: u.hoje()
        });
        estado.produtos.push(p);
        ids.push(p.id);
      });
      var car = d.normalizarCarrossel({
        data: u.hoje(),
        titulo: cab.titulo.value.trim() || ('Carrossel de ' + u.dataBR(u.hoje()).slice(0, 5)),
        palavra: cab.palavra.value.trim(),
        abertura: cab.abertura.value.trim(),
        produtoIds: ids
      });
      estado.carrosseis = estado.carrosseis || [];
      estado.carrosseis.push(car);
      tela.texto = '';
      tela.nomes = {};
      tela.cab = { titulo: '', palavra: '', abertura: '' };
      tela.editado = {};
      tela.busca.links = car.palavra || car.titulo; // mostra o carrossel que acabou de entrar
      dlg.close();
      ctx.salvar();
      u.avisar('Carrossel salvo com ' + u.plural(ids.length, 'produto', 'produtos') + '.');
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
  CA.views.links = { render: function (el, ctx) { render(el, ctx, 'links'); }, lerMensagem: lerMensagem, lerAbertura: lerAbertura, lerTitulo: lerTitulo };
  CA.views.postados = { render: function (el, ctx) { render(el, ctx, 'postados'); } };
})(window.CA = window.CA || {});
