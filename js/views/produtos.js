/* Tela Produtos: cadastro, filtros por status, busca, edição na tabela e ordenação. */
(function (CA) {
  'use strict';
  var u = CA.util;
  var d = CA.dados;
  var c = CA.calculos;

  // Estado da tela (não vai para o localStorage).
  var tela = {
    filtro: 'todos',
    busca: '',
    ordem: { campo: 'nota', dir: 'desc' },
    editandoId: null,
    abertos: {},
    pesquisasAberto: false,
    formAberto: false,
    erroForm: ''
  };

  var COLUNAS = [
    { campo: 'nome', rotulo: 'Produto' },
    { campo: 'plataforma', rotulo: 'Plataforma' },
    { campo: 'preco', rotulo: 'Preço', num: true },
    { campo: 'pct', rotulo: 'Comissão %', num: true },
    { campo: 'porVenda', rotulo: 'Comissão/venda', num: true },
    { campo: 'paraMeta', rotulo: 'Vendas p/ meta', num: true },
    { campo: 'nota', rotulo: 'Nota', num: true },
    { campo: 'classificacao', rotulo: 'Classificação' },
    { campo: 'status', rotulo: 'Status' }
  ];

  function opcoes(mapaOuLista, selecionado, vazio) {
    var html = vazio ? '<option value="">' + u.escapeHtml(vazio) + '</option>' : '';
    if (Array.isArray(mapaOuLista)) {
      mapaOuLista.forEach(function (v) {
        html += '<option value="' + u.escapeHtml(v) + '"' + (v === selecionado ? ' selected' : '') + '>' + u.escapeHtml(v) + '</option>';
      });
    } else {
      Object.keys(mapaOuLista).forEach(function (k) {
        html += '<option value="' + k + '"' + (k === selecionado ? ' selected' : '') + '>' + u.escapeHtml(mapaOuLista[k]) + '</option>';
      });
    }
    return html;
  }

  function valorCampo(n) { return n === null || n === undefined ? '' : String(n); }

  /* ---------- Formulário (adicionar e editar) ---------- */

  function htmlFormulario(estado) {
    var p = tela.editandoId ? estado.produtos.find(function (x) { return x.id === tela.editandoId; }) : null;
    if (tela.editandoId && !p) tela.editandoId = null;
    var plataformaPadrao = estado.config.plataforma === 'todas' ? 'shopee' : estado.config.plataforma;
    var v = p || {
      nome: '', plataforma: plataformaPadrao, link: '', preco: '', comissaoPct: null, nota: '',
      classificacao: '', dataPesquisa: u.hoje(), status: 'pesquisado', postadoEm: null, observacoes: '', etapas: {}
    };
    var aberto = tela.formAberto || !!p;

    return '<details class="bloco dobra" id="dobra-form"' + (aberto ? ' open' : '') + '>' +
      '<summary data-foco="resumo-form">' + (p ? 'Editar produto' : 'Adicionar produto') + '</summary>' +
      '<form class="formulario bloco-corpo" id="form-produto" novalidate>' +
        (tela.erroForm ? '<p class="erro-campo" role="alert">' + u.escapeHtml(tela.erroForm) + '</p>' : '') +
        '<div class="campos campos-3">' +
          '<label class="campo largo"><span>Nome do produto *</span><input name="nome" required maxlength="200" value="' + u.escapeHtml(v.nome) + '"></label>' +
          '<label class="campo"><span>Plataforma *</span><select name="plataforma">' + opcoes(d.PLATAFORMAS, v.plataforma) + '</select></label>' +
          '<label class="campo"><span>Link <span class="dica">(https://)</span></span><input name="link" type="url" inputmode="url" placeholder="https://" value="' + u.escapeHtml(v.link) + '"></label>' +
          '<label class="campo"><span>Preço (R$)</span><input name="preco" type="number" min="0" step="0.01" inputmode="decimal" value="' + u.escapeHtml(valorCampo(v.preco)) + '"></label>' +
        '</div>' +
        '<details class="mini"' + (p ? ' open' : '') + '><summary>Mais detalhes (comissão, nota, status, etapas)</summary>' +
        '<div class="campos campos-3">' +
          '<label class="campo"><span>Comissão % <span class="dica">(vazio = não verificada)</span></span><input name="comissaoPct" type="number" min="0" max="100" step="0.1" inputmode="decimal" value="' + u.escapeHtml(valorCampo(v.comissaoPct)) + '"></label>' +
          '<label class="campo"><span>Nota (0–100)</span><input name="nota" type="number" min="0" max="100" step="1" inputmode="numeric" value="' + u.escapeHtml(valorCampo(v.nota)) + '"></label>' +
          '<label class="campo"><span>Classificação</span><select name="classificacao">' + opcoes(d.CLASSIFICACOES, v.classificacao, 'Não informada') + '</select></label>' +
          '<label class="campo"><span>Data da pesquisa</span><input name="dataPesquisa" type="date" value="' + u.escapeHtml(v.dataPesquisa || '') + '"></label>' +
          '<label class="campo"><span>Status</span><select name="status">' + opcoes(d.STATUS, v.status) + '</select></label>' +
          '<label class="campo"><span>Postado em <span class="dica">(se postado)</span></span><input name="postadoEm" type="date" value="' + u.escapeHtml(v.postadoEm || '') + '"></label>' +
          '<label class="campo largo"><span>Observações</span><textarea name="observacoes" rows="3">' + u.escapeHtml(v.observacoes) + '</textarea></label>' +
          '<fieldset class="campo largo"><legend>Etapas da produção</legend><ul class="etapas-grade">' +
            d.ETAPAS.map(function (e, i) {
              return '<li><label><input type="checkbox" name="etapa-' + e.id + '"' + (v.etapas[e.id] ? ' checked' : '') + '>' +
                '<span>' + (i + 1) + '. ' + u.escapeHtml(e.rotulo) + '</span></label></li>';
            }).join('') +
          '</ul></fieldset>' +
        '</div></details>' +
        '<div class="acoes-linha">' +
          '<button type="submit" class="btn btn-primario">' + (p ? 'Salvar alterações' : 'Adicionar produto') + '</button>' +
          (p ? '<button type="button" class="btn" data-acao="cancelar-edicao">Cancelar edição</button>' : '') +
        '</div>' +
      '</form>' +
    '</details>';
  }

  function lerFormulario(form, estado) {
    var f = new FormData(form);
    var nome = String(f.get('nome') || '').trim();
    if (!nome) return { erro: 'Informe o nome do produto.' };

    var link = String(f.get('link') || '').trim();
    if (link && !u.linkSeguro(link)) return { erro: 'O link precisa começar com https://.' };
    if (link) {
      var repetido = estado.produtos.find(function (p) {
        return p.id !== tela.editandoId && p.link && p.link.toLowerCase() === link.toLowerCase();
      });
      if (repetido) return { erro: 'Já existe um produto com esse link: ' + repetido.nome + '.' };
    }

    var pct = u.lerNumero(f.get('comissaoPct'));
    if (pct !== null && (pct < 0 || pct > 100)) return { erro: 'A comissão % deve ficar entre 0 e 100.' };
    var nota = u.lerNumero(f.get('nota'));
    if (nota !== null && (nota < 0 || nota > 100)) return { erro: 'A nota deve ficar entre 0 e 100.' };
    var preco = u.lerNumero(f.get('preco'));
    if (preco !== null && preco < 0) return { erro: 'O preço não pode ser negativo.' };

    var etapas = {};
    d.ETAPAS.forEach(function (e) { etapas[e.id] = f.get('etapa-' + e.id) === 'on'; });

    return {
      dados: {
        nome: nome,
        plataforma: f.get('plataforma'),
        link: link,
        preco: preco,
        comissaoPct: pct,
        nota: nota,
        classificacao: f.get('classificacao'),
        dataPesquisa: f.get('dataPesquisa') || u.hoje(),
        status: f.get('status'),
        postadoEm: f.get('postadoEm') || null,
        observacoes: String(f.get('observacoes') || ''),
        etapas: etapas
      }
    };
  }

  /* ---------- Importação rápida por JSON ---------- */

  var EXEMPLO_IMPORTACAO =
    '[\n  {"nome":"...","plataforma":"shopee","link":"https://...","preco":29.99,"comissaoPct":null,"nota":81,"classificacao":"popular consolidado","dataPesquisa":"2026-12-05"}\n]';

  /** Adiciona os itens válidos ao estado. Não duplica links já existentes. */
  function importarLista(texto, estado) {
    var lista;
    try {
      lista = JSON.parse(texto);
    } catch (e) {
      return { erro: 'O texto não é um JSON válido. Confira vírgulas, aspas e colchetes.' };
    }
    if (!Array.isArray(lista)) return { erro: 'A lista precisa começar com [ e terminar com ].' };
    if (!lista.length) return { erro: 'A lista está vazia.' };

    var links = {};
    estado.produtos.forEach(function (p) { if (p.link) links[p.link.toLowerCase()] = true; });

    var rel = { adicionados: [], duplicados: [], recusados: [], produtos: [] };
    lista.forEach(function (item, i) {
      var n = i + 1;
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        rel.recusados.push('Item ' + n + ': não é um objeto { }.');
        return;
      }
      var nome = typeof item.nome === 'string' ? item.nome.trim() : '';
      if (!nome || nome === '...') { rel.recusados.push('Item ' + n + ': sem nome.'); return; }
      if (!d.plataformaValida(item.plataforma)) {
        rel.recusados.push('Item ' + n + ' (' + nome + '): plataforma inválida — use "shopee" ou "tiktok".');
        return;
      }
      var link = typeof item.link === 'string' ? item.link.trim() : '';
      if (link && links[link.toLowerCase()]) { rel.duplicados.push(nome); return; }
      var dados = {};
      Object.keys(item).forEach(function (k) { dados[k] = item[k]; });
      dados.id = null; // sempre gera id novo
      if (!dados.status) dados.status = 'pesquisado';
      var produto = d.normalizarProduto(dados);
      d.definirStatus(produto, produto.status);
      estado.produtos.push(produto);
      if (link) links[link.toLowerCase()] = true;
      rel.adicionados.push(nome);
      rel.produtos.push(produto);
    });
    return rel;
  }

  function htmlRelatorio(rel) {
    if (!rel) return '';
    if (rel.erro) return '<p class="erro-campo" role="alert">' + u.escapeHtml(rel.erro) + '</p>';
    var partes = ['<p class="forte">' + u.plural(rel.adicionados.length, 'produto adicionado', 'produtos adicionados') + '.</p>'];
    if (rel.duplicados.length) {
      partes.push('<p>' + u.plural(rel.duplicados.length, 'link já existia e foi ignorado', 'links já existiam e foram ignorados') +
        ': ' + u.escapeHtml(rel.duplicados.join(', ')) + '.</p>');
    }
    if (rel.recusados.length) {
      partes.push('<p class="erro-campo">' + u.plural(rel.recusados.length, 'item recusado', 'itens recusados') + ':</p><ul>' +
        rel.recusados.map(function (m) { return '<li>' + u.escapeHtml(m) + '</li>'; }).join('') + '</ul>');
    }
    return '<div role="status">' + partes.join('') + '</div>';
  }

  function htmlImportacao() {
    return '<details class="bloco dobra bloco-rosa" id="dobra-importar"' + (tela.importAberto ? ' open' : '') + '>' +
      '<summary>Importação rápida (JSON)</summary>' +
      '<form class="formulario bloco-corpo" id="form-importar" novalidate>' +
        '<div class="grade-2">' +
          '<label class="campo"><span>Cole a lista de produtos em JSON</span>' +
            '<textarea name="json" class="textarea-codigo" spellcheck="false" autocomplete="off">' + u.escapeHtml(tela.textoImport || '') + '</textarea></label>' +
          '<div class="campo"><span>Formato esperado</span><pre class="dica-codigo">' + u.escapeHtml(EXEMPLO_IMPORTACAO) + '</pre>' +
            '<p class="legenda">Obrigatórios: <strong>nome</strong> e <strong>plataforma</strong> ("shopee" ou "tiktok"). ' +
            '"comissaoPct": null marca a comissão como não verificada. Links já cadastrados são ignorados.</p></div>' +
        '</div>' +
        htmlRelatorio(tela.relatorio) +
        '<div class="acoes-linha"><button type="submit" class="btn btn-escuro">Importar produtos</button></div>' +
      '</form>' +
    '</details>';
  }

  /* ---------- Lista ---------- */

  function linhasCalculadas(estado) {
    var cfg = estado.config;
    return c.produtosDaPlataforma(estado).map(function (p) {
      var cv = c.comissaoPorVenda(p, cfg);
      var vm = c.vendasParaMeta(p, cfg);
      return {
        p: p, cv: cv, vm: vm,
        chave: {
          nome: p.nome.toLowerCase(),
          plataforma: p.plataforma,
          preco: p.preco,
          pct: c.percentualEfetivo(p, cfg).pct,
          porVenda: cv.valor,
          paraMeta: vm.vendas === null ? Infinity : vm.vendas,
          nota: p.nota,
          classificacao: p.classificacao || '~',
          status: Object.keys(d.STATUS).indexOf(p.status)
        }
      };
    });
  }

  function ordenar(linhas) {
    var campo = tela.ordem.campo;
    var sinal = tela.ordem.dir === 'asc' ? 1 : -1;
    return linhas.sort(function (a, b) {
      var x = a.chave[campo], y = b.chave[campo];
      var r = typeof x === 'string' ? x.localeCompare(y, 'pt-BR') : (x > y ? 1 : x < y ? -1 : 0);
      return r * sinal || a.chave.nome.localeCompare(b.chave.nome, 'pt-BR');
    });
  }

  function htmlFiltros(linhas) {
    var contagem = { todos: linhas.length };
    Object.keys(d.STATUS).forEach(function (s) { contagem[s] = 0; });
    linhas.forEach(function (l) { contagem[l.p.status] += 1; });
    var itens = [['todos', 'Todos']].concat(Object.keys(d.STATUS).map(function (s) { return [s, d.STATUS[s]]; }));
    return '<div class="filtros" role="group" aria-label="Filtrar por status">' + itens.map(function (i) {
      return '<button type="button" class="filtro" data-acao="filtro" data-valor="' + i[0] + '" data-foco="filtro-' + i[0] + '" aria-pressed="' +
        (tela.filtro === i[0]) + '">' + u.escapeHtml(i[1]) + ' <span class="n">(' + contagem[i[0]] + ')</span></button>';
    }).join('') + '</div>';
  }

  function htmlCabecalho() {
    return '<thead><tr>' + COLUNAS.map(function (col) {
      var ativo = tela.ordem.campo === col.campo;
      var sort = ativo ? (tela.ordem.dir === 'asc' ? 'ascending' : 'descending') : 'none';
      return '<th scope="col"' + (col.num ? ' class="num"' : '') + ' aria-sort="' + sort + '">' +
        '<button type="button" class="ordenar" data-acao="ordenar" data-campo="' + col.campo + '" data-foco="ordenar-' + col.campo + '">' +
        u.escapeHtml(col.rotulo) + '</button></th>';
    }).join('') + '<th scope="col">Ações</th></tr></thead>';
  }

  function htmlLinha(l) {
    var p = l.p;
    var id = u.escapeHtml(p.id);
    var aberta = !!tela.abertos[p.id];
    return '<tr' + (aberta ? ' class="aberta"' : '') + '>' +
      '<th scope="row" class="celula-titulo" data-rotulo="Produto">' + u.linkHtml(p.link, p.nome) +
        (p.observacoes ? '<div class="suave" style="font-weight:400;font-size:.875rem">' + u.escapeHtml(p.observacoes) + '</div>' : '') +
      '</th>' +
      '<td class="extra" data-rotulo="Plataforma">' + u.etiquetaPlataforma(p.plataforma) + '</td>' +
      '<td class="num" data-rotulo="Preço">' + u.reais(p.preco) + '</td>' +
      '<td class="num extra" data-rotulo="Comissão %"><span>' +
        '<label class="sr" for="pct-' + id + '">Comissão % de ' + u.escapeHtml(p.nome) + '</label>' +
        '<input id="pct-' + id + '" class="campo-pct" type="number" min="0" max="100" step="0.1" inputmode="decimal" placeholder="não verif." ' +
          'data-acao="pct" data-produto="' + id + '" data-foco="pct-' + id + '" value="' + u.escapeHtml(valorCampo(p.comissaoPct)) + '">' +
      '</span></td>' +
      '<td class="num" data-rotulo="Comissão/venda">' + u.valorComissao(l.cv) + '</td>' +
      '<td class="num extra" data-rotulo="Vendas p/ meta">' + (l.vm.vendas === null ? '—' : u.numero(l.vm.vendas) +
        (l.vm.estimada ? '<span class="estimada" aria-label=" (estimada)">*</span>' : '')) + '</td>' +
      '<td class="num extra" data-rotulo="Nota">' + u.numero(p.nota) + '</td>' +
      '<td class="extra" data-rotulo="Classificação">' + (p.classificacao ? u.escapeHtml(p.classificacao) : '<span class="suave">—</span>') + '</td>' +
      '<td data-rotulo="Status"><span>' +
        '<label class="sr" for="status-' + id + '">Status de ' + u.escapeHtml(p.nome) + '</label>' +
        '<select id="status-' + id + '" data-acao="status" data-produto="' + id + '" data-foco="status-' + id + '">' + opcoes(d.STATUS, p.status) + '</select>' +
      '</span></td>' +
      '<td class="extra" data-rotulo="Ações"><div class="acoes-celula">' +
        (p.status === 'postado' ? '<button type="button" class="btn btn-pequeno btn-escuro" data-acao="resultado" data-produto="' + id + '">Lançar resultado</button>' : '') +
        '<button type="button" class="btn btn-pequeno" data-acao="editar" data-produto="' + id + '" aria-label="Editar ' + u.escapeHtml(p.nome) + '">Editar</button>' +
        '<button type="button" class="btn btn-pequeno btn-perigo" data-acao="excluir" data-produto="' + id + '" aria-label="Excluir ' + u.escapeHtml(p.nome) + '">Excluir</button>' +
      '</div></td>' +
      '<td class="so-celular"><button type="button" class="btn-link" data-acao="detalhes" data-produto="' + id + '" data-foco="detalhes-' + id + '" aria-expanded="' + aberta + '">' +
        (aberta ? 'Menos detalhes' : 'Mais detalhes') + '</button></td>' +
    '</tr>';
  }

  function htmlLista(estado, linhas) {
    if (!estado.produtos.length) {
      return '<div class="vazio"><p>Nenhum produto cadastrado. Adicione um produto acima ou cole a lista da Pesquisa Diária na importação rápida.</p></div>';
    }
    var termo = tela.busca.trim().toLowerCase();
    var visiveis = ordenar(linhas.filter(function (l) {
      return (tela.filtro === 'todos' || l.p.status === tela.filtro) && (!termo || l.chave.nome.indexOf(termo) !== -1);
    }));
    if (!visiveis.length) {
      return '<div class="vazio"><p>Nenhum produto com esse filtro' + (termo ? ' e essa busca' : '') + '.</p></div>';
    }
    var temEstimada = visiveis.some(function (l) { return l.cv.estimada; });
    return '<div class="tabela-envoltorio"><table class="tabela">' +
      '<caption class="sr">Produtos, ' + u.plural(visiveis.length, 'item', 'itens') + '</caption>' +
      htmlCabecalho() + '<tbody>' + visiveis.map(htmlLinha).join('') + '</tbody></table></div>' +
      '<p class="legenda">' + u.plural(visiveis.length, 'produto', 'produtos') + ' na lista.</p>' +
      (temEstimada ? u.legendaEstimada(estado.config) : '');
  }

  /* ---------- Render ---------- */

  function render(el, ctx) {
    var estado = ctx.estado();
    var linhas = linhasCalculadas(estado);

    el.innerHTML =
      '<div class="titulo-tela"><h2 id="titulo-tela">Produtos</h2>' +
        '<span class="subtitulo">' + u.plural(linhas.length, 'produto', 'produtos') + '</span>' +
        '<div class="acoes-linha"><button type="button" class="btn btn-primario" data-acao="gerar">Gerar produtos do dia</button></div></div>' +
      htmlFormulario(estado) +
      htmlImportacao() +
      '<div class="barra-ferramentas">' + htmlFiltros(linhas) +
        '<label class="campo"><span>Buscar por nome</span><input type="search" id="busca-produtos" data-foco="busca" value="' + u.escapeHtml(tela.busca) + '" autocomplete="off"></label>' +
      '</div>' +
      '<div id="lista-produtos">' + htmlLista(estado, linhas) + '</div>' +
      '<details class="bloco dobra" id="dobra-pesquisas"' + (tela.pesquisasAberto ? ' open' : '') + '>' +
        '<summary>Documentos da Pesquisa Diária (' + CA.views.pesquisas.quantos(estado) + ')</summary>' +
        '<div class="bloco-corpo" id="area-pesquisas"></div></details>';
    tela.erroForm = '';

    var form = el.querySelector('#form-produto');
    var dobra = el.querySelector('#dobra-form');

    dobra.addEventListener('toggle', function () { tela.formAberto = dobra.open; });

    var dobraPesq = el.querySelector('#dobra-pesquisas');
    dobraPesq.addEventListener('toggle', function () { tela.pesquisasAberto = dobraPesq.open; });
    CA.views.pesquisas.renderEmbutido(el.querySelector('#area-pesquisas'), ctx);

    var dobraImport = el.querySelector('#dobra-importar');
    var formImport = el.querySelector('#form-importar');
    dobraImport.addEventListener('toggle', function () {
      tela.importAberto = dobraImport.open;
      if (!dobraImport.open) tela.relatorio = null;
    });
    formImport.json.addEventListener('input', function () { tela.textoImport = formImport.json.value; });
    formImport.addEventListener('submit', function (e) {
      e.preventDefault();
      var texto = formImport.json.value.trim();
      tela.importAberto = true;
      if (!texto) {
        tela.relatorio = { erro: 'Cole a lista em JSON antes de importar.' };
        ctx.renderizar();
        return;
      }
      tela.relatorio = importarLista(texto, estado);
      if (!tela.relatorio.erro && tela.relatorio.adicionados.length) {
        tela.textoImport = '';
        ctx.salvar();
        u.avisar(u.plural(tela.relatorio.adicionados.length, 'produto importado', 'produtos importados') + '.');
      } else {
        tela.textoImport = texto;
        ctx.renderizar();
      }
      var area = document.querySelector('#form-importar [role="status"], #form-importar [role="alert"]');
      if (area) area.scrollIntoView({ block: 'nearest' });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var lido = lerFormulario(form, estado);
      if (lido.erro) {
        var aviso = form.querySelector('.erro-campo');
        if (!aviso) {
          aviso = document.createElement('p');
          aviso.className = 'erro-campo';
          aviso.setAttribute('role', 'alert');
          form.prepend(aviso);
        }
        aviso.textContent = lido.erro;
        return;
      }
      var editando = tela.editandoId;
      var produto;
      if (editando) {
        var i = estado.produtos.findIndex(function (p) { return p.id === editando; });
        lido.dados.id = editando;
        lido.dados.numero = estado.produtos[i].numero; // o número do post não muda ao editar
        produto = d.normalizarProduto(lido.dados);
        estado.produtos[i] = produto;
      } else {
        produto = d.normalizarProduto(lido.dados);
        estado.produtos.push(produto);
      }
      d.definirStatus(produto, produto.status);
      tela.editandoId = null;
      tela.formAberto = !editando; // após adicionar, deixa aberto para o próximo
      ctx.salvar();
      u.avisar(editando ? 'Alterações salvas.' : '“' + produto.nome + '” adicionado.');
      var campoNome = document.querySelector('#form-produto [name="nome"]');
      if (!editando && campoNome) campoNome.focus();
    });

    el.querySelector('#busca-produtos').addEventListener('input', function (e) {
      tela.busca = e.target.value;
      el.querySelector('#lista-produtos').innerHTML = htmlLista(estado, linhas);
    });

    el.addEventListener('change', function (e) {
      var alvo = e.target;
      var acao = alvo.getAttribute('data-acao');
      if (acao !== 'pct' && acao !== 'status') return;
      var produto = estado.produtos.find(function (p) { return p.id === alvo.getAttribute('data-produto'); });
      if (!produto) return;

      if (acao === 'pct') {
        var pct = u.lerNumero(alvo.value);
        if (pct !== null && (pct < 0 || pct > 100)) {
          u.avisar('A comissão % deve ficar entre 0 e 100.', 'erro');
          alvo.value = valorCampo(produto.comissaoPct);
          return;
        }
        produto.comissaoPct = pct;
      } else {
        d.definirStatus(produto, alvo.value);
      }
      ctx.salvar();
    });

    el.addEventListener('click', function (e) {
      var alvo = e.target.closest('[data-acao]');
      if (!alvo || alvo.tagName === 'INPUT' || alvo.tagName === 'SELECT') return;
      var acao = alvo.getAttribute('data-acao');
      var id = alvo.getAttribute('data-produto');

      if (acao === 'gerar') {
        CA.gerador.abrir(ctx);
      } else if (acao === 'detalhes') {
        tela.abertos[id] = !tela.abertos[id];
        var tr = alvo.closest('tr');
        tr.classList.toggle('aberta', tela.abertos[id]);
        alvo.textContent = tela.abertos[id] ? 'Menos detalhes' : 'Mais detalhes';
        alvo.setAttribute('aria-expanded', String(tela.abertos[id]));
      } else if (acao === 'resultado') {
        CA.views.resultados.preselecionar(id);
        window.location.hash = '#resultados';
      } else if (acao === 'filtro') {
        tela.filtro = alvo.getAttribute('data-valor');
        ctx.renderizar();
      } else if (acao === 'ordenar') {
        var campo = alvo.getAttribute('data-campo');
        if (tela.ordem.campo === campo) tela.ordem.dir = tela.ordem.dir === 'asc' ? 'desc' : 'asc';
        else tela.ordem = { campo: campo, dir: campo === 'nome' || campo === 'plataforma' || campo === 'classificacao' || campo === 'status' ? 'asc' : 'desc' };
        ctx.renderizar();
      } else if (acao === 'editar') {
        tela.editandoId = id;
        ctx.renderizar();
        var d0 = document.getElementById('dobra-form');
        if (d0) {
          d0.scrollIntoView({ block: 'start' });
          d0.querySelector('[name="nome"]').focus({ preventScroll: true });
        }
      } else if (acao === 'cancelar-edicao') {
        tela.editandoId = null;
        tela.formAberto = false;
        ctx.renderizar();
      } else if (acao === 'excluir') {
        var produto = estado.produtos.find(function (p) { return p.id === id; });
        if (!produto) return;
        var qtdResultados = estado.resultados.filter(function (r) { return r.produtoId === id; }).length;
        u.confirmar({
          titulo: 'Excluir produto?',
          mensagem: '“' + produto.nome + '” será excluído.' +
            (qtdResultados ? ' Os ' + qtdResultados + ' resultados lançados para ele continuam salvos.' : ''),
          confirmar: 'Excluir'
        }).then(function (ok) {
          if (!ok) return;
          estado.produtos = estado.produtos.filter(function (p) { return p.id !== id; });
          if (tela.editandoId === id) tela.editandoId = null;
          ctx.salvar();
          u.avisar('Produto excluído.');
        });
      }
    });
  }

  CA.views = CA.views || {};
  CA.views.produtos = { render: render, importarLista: importarLista };
})(window.CA = window.CA || {});
