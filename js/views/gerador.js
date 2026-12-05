/* Gerar produtos do dia: monta o pedido da Pesquisa Diária e importa o JSON que volta no documento. */
(function (CA) {
  'use strict';
  var u = CA.util;
  var d = CA.dados;
  var c = CA.calculos;

  var NICHO = { shopee: 'Shopee — nicho casa e decoração', tiktok: 'TikTok Shop — moda feminina' };
  var LIMITE_LISTA = 150;
  var ENDERECO_CLAUDE = 'https://claude.ai/new';

  // Estado do painel enquanto a página estiver aberta.
  var painel = { plataforma: null, colado: '', linkDoc: '', resultado: null };

  function tituloDocumento(plataforma) {
    var data = u.dataBR(u.hoje());
    return plataforma === 'shopee'
      ? 'Shopee Intelligence — Pesquisa Diária ' + data
      : 'Pesquisa Diária TikTok Shop ' + data;
  }

  /** Texto que vai para a conversa: pedido + produtos a não repetir + formato do JSON. */
  function montarPedido(estado, plataforma) {
    var daPlataforma = estado.produtos.filter(function (p) { return p.plataforma === plataforma; });
    var pesquisados = daPlataforma.slice()
      .sort(function (a, b) { return b.dataPesquisa.localeCompare(a.dataPesquisa); })
      .slice(0, LIMITE_LISTA);
    var emProducao = daPlataforma.filter(function (p) { return p.status === 'producao'; });

    var linhas = [
      'Pesquisa Diária',
      '',
      'Data: ' + u.dataBR(u.hoje()),
      'Plataforma: ' + NICHO[plataforma],
      '',
      'Produtos já pesquisados — não repetir (' + daPlataforma.length + '):'
    ];
    if (pesquisados.length) {
      pesquisados.forEach(function (p) { linhas.push('- ' + p.nome + (p.link ? ' — ' + p.link : '')); });
      if (daPlataforma.length > pesquisados.length) {
        linhas.push('- (e mais ' + (daPlataforma.length - pesquisados.length) + ' mais antigos)');
      }
    } else {
      linhas.push('- nenhum ainda');
    }
    linhas.push('', 'Em produção — evitar produtos muito parecidos:');
    if (emProducao.length) emProducao.forEach(function (p) { linhas.push('- ' + p.nome); });
    else linhas.push('- nenhum');

    linhas.push(
      '',
      'Ao final do documento, inclua a seção "JSON para a Central de afiliada": um único bloco de código com os 10 produtos do Radar, neste formato:',
      '[{"nome":"...","plataforma":"' + plataforma + '","link":"https://...","preco":29.99,"comissaoPct":null,"nota":81,"classificacao":"popular consolidado","dataPesquisa":"' + u.hoje() + '"}]',
      '',
      'Regras do JSON:',
      '- "preco": preço atual sem cupom, em número (null se não verificado);',
      '- "comissaoPct": null enquanto a taxa real não for conferida no painel de afiliada;',
      '- "nota": a nota provisória de 0 a 100;',
      '- "classificacao": tendência confirmada, popular consolidado, emergente ou pouco explorada;',
      '- "dataPesquisa": data da coleta (AAAA-MM-DD);',
      '- nada inventado: o que não foi verificado fica null.'
    );
    return linhas.join('\n');
  }

  /** Aceita o JSON puro, um bloco ```json``` ou o documento inteiro colado. */
  function extrairJson(texto) {
    texto = String(texto || '').trim();
    function ehLista(t) {
      try { return Array.isArray(JSON.parse(t)); } catch (e) { return false; }
    }
    if (ehLista(texto)) return texto;
    var blocos = texto.match(/```(?:json)?\s*[\s\S]*?```/gi) || [];
    for (var i = 0; i < blocos.length; i++) {
      var dentro = blocos[i].replace(/^```(?:json)?\s*/i, '').replace(/```$/, '').trim();
      if (ehLista(dentro)) return dentro;
    }
    var inicio = texto.indexOf('[');
    var fim = texto.lastIndexOf(']');
    if (inicio !== -1 && fim > inicio) return texto.slice(inicio, fim + 1);
    return texto;
  }

  function htmlResultado(estado, rel) {
    if (!rel) return '';
    if (rel.erro) return '<p class="erro-campo" role="alert">' + u.escapeHtml(rel.erro) + '</p>';
    var cfg = estado.config;
    var temEstimada = false;
    var itens = rel.produtos.map(function (p) {
      var cv = c.comissaoPorVenda(p, cfg);
      var vm = c.vendasParaMeta(p, cfg);
      if (cv.estimada) temEstimada = true;
      return '<li><span class="nome">' + u.linkHtml(p.link, p.nome) + '</span>' +
        u.etiquetaPlataforma(p.plataforma) +
        '<span class="suave">Nota ' + u.numero(p.nota) + '</span>' +
        '<span class="suave">' + u.reais(p.preco) + '</span>' +
        '<span class="suave">' + u.valorComissao(cv) + ' por venda</span>' +
        (vm.vendas ? '<span class="suave">' + u.numero(vm.vendas) + ' vendas p/ meta</span>' : '') +
        '</li>';
    }).join('');
    var extras = [];
    if (rel.duplicados.length) extras.push(u.plural(rel.duplicados.length, 'link já existia e foi ignorado', 'links já existiam e foram ignorados') + ': ' + rel.duplicados.join(', ') + '.');
    if (rel.recusados.length) extras.push(u.plural(rel.recusados.length, 'item recusado', 'itens recusados') + ': ' + rel.recusados.join(' '));
    return '<div role="status" class="formulario">' +
      '<p class="forte">' + (rel.produtos.length
        ? 'Produtos do dia: ' + u.plural(rel.produtos.length, 'produto novo', 'produtos novos') + ' na fila.'
        : 'Nenhum produto novo foi adicionado.') + '</p>' +
      (itens ? '<ul class="lista-gerada">' + itens + '</ul>' : '') +
      (temEstimada ? u.legendaEstimada(cfg) : '') +
      extras.map(function (t) { return '<p class="legenda">' + u.escapeHtml(t) + '</p>'; }).join('') +
      (rel.produtos.length ? '<div class="acoes-linha"><a class="btn btn-primario" href="#hoje" data-acao="fechar">Ver a fila de hoje</a>' +
        '<a class="btn" href="#produtos" data-acao="fechar">Ver em Produtos</a></div>' : '') +
    '</div>';
  }

  function htmlPainel(estado) {
    var plat = painel.plataforma;
    var qtd = estado.produtos.filter(function (p) { return p.plataforma === plat; }).length;
    var pedido = montarPedido(estado, plat);
    return '<div class="painel-topo"><h2 id="titulo-gerador">Gerar produtos do dia</h2>' +
        '<button type="button" class="btn-icone" data-acao="fechar" aria-label="Fechar">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
        '</button></div>' +
      '<div class="painel-corpo">' +
        '<label class="campo"><span>Pesquisa de</span><select id="gerador-plataforma">' +
          Object.keys(NICHO).map(function (k) {
            return '<option value="' + k + '"' + (k === plat ? ' selected' : '') + '>' + u.escapeHtml(NICHO[k]) + '</option>';
          }).join('') +
        '</select></label>' +
        '<ol class="passos">' +
          '<li class="passo"><div>' +
            '<h3>Copiar o pedido</h3>' +
            '<p>O pedido já leva ' + u.plural(qtd, 'produto cadastrado', 'produtos cadastrados') + ' para não repetir e os que estão em produção, para evitar parecidos.</p>' +
            '<div class="acoes-linha"><button type="button" class="btn btn-primario" data-acao="copiar">Copiar pedido</button></div>' +
            '<details class="dobra bloco"><summary>Ver o pedido</summary><div class="bloco-corpo">' +
              '<label class="campo"><span class="sr">Texto do pedido</span><textarea id="gerador-pedido" class="textarea-codigo" readonly rows="10">' + u.escapeHtml(pedido) + '</textarea></label>' +
            '</div></details>' +
          '</div></li>' +
          '<li class="passo"><div>' +
            '<h3>Colar na conversa</h3>' +
            '<p>' + (plat === 'shopee'
              ? 'Cole o pedido numa conversa com o Claude (com o Chrome conectado e a Shopee logada) e aguarde o documento “' + u.escapeHtml(tituloDocumento(plat)) + '”.'
              : 'Cole o pedido na conversa da pesquisa de moda feminina, junto com o seu prompt, e aguarde o documento.') + '</p>' +
            '<div class="acoes-linha"><a class="btn" href="' + ENDERECO_CLAUDE + '" target="_blank" rel="noopener noreferrer">Abrir o Claude</a></div>' +
          '</div></li>' +
          '<li class="passo"><div>' +
            '<h3>Colar a resposta</h3>' +
            '<form class="formulario" id="form-gerador" novalidate>' +
              '<label class="campo"><span>JSON dos produtos <span class="dica">(pode colar o documento inteiro; o site encontra o JSON)</span></span>' +
                '<textarea name="colado" class="textarea-codigo" spellcheck="false" autocomplete="off">' + u.escapeHtml(painel.colado) + '</textarea></label>' +
              '<label class="campo"><span>Link do documento <span class="dica">(opcional; vai para Pesquisas)</span></span>' +
                '<input name="linkDoc" type="url" inputmode="url" placeholder="https://" value="' + u.escapeHtml(painel.linkDoc) + '"></label>' +
              '<div class="acoes-linha"><button type="submit" class="btn btn-primario">Importar produtos do dia</button></div>' +
            '</form>' +
            htmlResultado(estado, painel.resultado) +
          '</div></li>' +
        '</ol>' +
      '</div>';
  }

  function copiarTexto(texto, campo) {
    function plano() {
      if (!campo) return false;
      var det = campo.closest('details');
      if (det) det.open = true;
      campo.focus();
      campo.select();
      try { return document.execCommand('copy'); } catch (e) { return false; }
    }
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(texto).then(function () { return true; }, plano);
    }
    return Promise.resolve(plano());
  }

  function abrir(ctx) {
    var estado0 = ctx.estado();
    if (!painel.plataforma) {
      painel.plataforma = estado0.config.plataforma === 'tiktok' ? 'tiktok' : 'shopee';
    }

    var existente = document.getElementById('painel-gerador');
    if (existente) existente.remove();
    var dlg = document.createElement('dialog');
    dlg.className = 'painel painel-largo';
    dlg.id = 'painel-gerador';
    dlg.setAttribute('aria-labelledby', 'titulo-gerador');
    document.body.appendChild(dlg);

    function desenhar() {
      dlg.innerHTML = htmlPainel(ctx.estado());
      var form = dlg.querySelector('#form-gerador');
      form.colado.addEventListener('input', function () { painel.colado = form.colado.value; });
      form.linkDoc.addEventListener('input', function () { painel.linkDoc = form.linkDoc.value; });
      form.addEventListener('submit', importar);
      dlg.querySelector('#gerador-plataforma').addEventListener('change', function (e) {
        painel.plataforma = e.target.value;
        painel.resultado = null;
        desenhar();
      });
    }

    function importar(e) {
      e.preventDefault();
      var estado = ctx.estado();
      var plat = painel.plataforma;
      var texto = painel.colado.trim();
      var link = painel.linkDoc.trim();
      if (!texto) {
        painel.resultado = { erro: 'Cole o JSON (ou o documento) antes de importar.' };
        desenhar();
        return;
      }
      if (link && !u.linkSeguro(link)) {
        painel.resultado = { erro: 'O link do documento precisa começar com https://.' };
        desenhar();
        return;
      }
      var rel = CA.views.produtos.importarLista(extrairJson(texto), estado);
      painel.resultado = rel;
      if (!rel.erro) {
        var dia = u.hoje();
        if (link && !estado.pesquisas.some(function (p) { return p.link === link; })) {
          estado.pesquisas.push(d.normalizarPesquisa({ data: dia, plataforma: plat, titulo: tituloDocumento(plat), link: link }));
        }
        if (rel.produtos.length) {
          if (!estado.rotina[dia]) estado.rotina[dia] = {};
          estado.rotina[dia]['pesquisa-' + plat] = true;
          painel.colado = '';
          painel.linkDoc = '';
        }
        ctx.salvar();
        if (rel.produtos.length) u.avisar(u.plural(rel.produtos.length, 'produto do dia importado', 'produtos do dia importados') + '.');
      }
      desenhar();
      var area = dlg.querySelector('[role="status"], [role="alert"]');
      if (area) area.scrollIntoView({ block: 'nearest' });
    }

    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) { dlg.close(); return; }
      var alvo = e.target.closest('[data-acao]');
      if (!alvo) return;
      var acao = alvo.getAttribute('data-acao');
      if (acao === 'fechar') {
        dlg.close();
      } else if (acao === 'copiar') {
        var pedido = montarPedido(ctx.estado(), painel.plataforma);
        copiarTexto(pedido, dlg.querySelector('#gerador-pedido')).then(function (ok) {
          u.avisar(ok ? 'Pedido copiado. Agora cole na conversa.' : 'Selecione o texto em “Ver o pedido” e copie.', ok ? '' : 'erro');
        });
      }
    });

    dlg.addEventListener('close', function () {
      if (painel.resultado && !painel.resultado.erro) painel.resultado = null;
      dlg.remove();
    });

    desenhar();
    dlg.showModal();
    dlg.querySelector('[data-acao="copiar"]').focus();
  }

  CA.gerador = { abrir: abrir, montarPedido: montarPedido, extrairJson: extrairJson };
})(window.CA = window.CA || {});
