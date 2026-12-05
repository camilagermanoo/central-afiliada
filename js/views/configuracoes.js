/* Configurações (ícone no cabeçalho): metas, backup (exportar/importar) e apagar todos os dados. */
(function (CA) {
  'use strict';
  var u = CA.util;
  var d = CA.dados;

  var DIAS_AVISO_BACKUP = 7;

  function temDados(estado) {
    return estado.produtos.length + estado.resultados.length + estado.pesquisas.length + Object.keys(estado.rotina).length > 0;
  }

  /** Faixa discreta sob o cabeçalho quando o último backup passou de 7 dias. */
  function avisoBackup(estado) {
    if (!temDados(estado)) return '';
    var texto;
    if (!estado.ultimoBackup) {
      texto = 'Nenhum backup feito ainda.';
    } else {
      var dias = u.diasDesde(estado.ultimoBackup);
      if (dias === null || dias <= DIAS_AVISO_BACKUP) return '';
      texto = 'Último backup há ' + dias + ' dias.';
    }
    return '<div class="faixa" role="note"><span>' + u.escapeHtml(texto) + ' Os dados ficam só neste navegador.</span>' +
      '<button type="button" class="btn-link" data-acao="exportar-backup">Exportar backup agora</button></div>';
  }

  function textoUltimoBackup(estado) {
    if (!estado.ultimoBackup) return 'Nenhum backup exportado ainda.';
    var dias = u.diasDesde(estado.ultimoBackup);
    var quando = dias === 0 ? 'hoje' : dias === 1 ? 'ontem' : 'há ' + dias + ' dias';
    return 'Último backup: ' + u.dataBR(estado.ultimoBackup) + ' (' + quando + ').';
  }

  function resumo(estado) {
    return u.plural(estado.produtos.length, 'produto', 'produtos') + ', ' +
      u.plural(estado.resultados.length, 'resultado', 'resultados') + ', ' +
      u.plural(estado.pesquisas.length, 'pesquisa', 'pesquisas') + ' e ' +
      u.plural(Object.keys(estado.rotina).length, 'dia de rotina', 'dias de rotina');
  }

  function htmlPainel(estado) {
    var cfg = estado.config;
    return '<div class="painel-topo"><h2 id="titulo-config">Configurações</h2>' +
        '<button type="button" class="btn-icone" data-acao="fechar" aria-label="Fechar configurações">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M5 5l14 14M19 5L5 19"/></svg>' +
        '</button></div>' +
      '<div class="painel-corpo">' +
        '<form class="painel-secao" id="form-config" novalidate>' +
          '<h3>Metas</h3>' +
          '<div class="campos">' +
            '<label class="campo"><span>Meta mensal (R$)</span><input name="metaMensal" type="number" min="1" step="1" inputmode="decimal" required value="' + u.escapeHtml(String(cfg.metaMensal)) + '"></label>' +
            '<label class="campo"><span>Comissão padrão estimada (%)</span><input name="comissaoPadrao" type="number" min="0" max="100" step="0.1" inputmode="decimal" required value="' + u.escapeHtml(String(cfg.comissaoPadrao)) + '"></label>' +
          '</div>' +
          '<p class="legenda">A comissão padrão só é usada em produtos sem comissão verificada, que aparecem com “*”.</p>' +
          '<div class="acoes-linha"><button type="submit" class="btn btn-primario">Salvar metas</button></div>' +
        '</form>' +

        '<section class="painel-secao" aria-labelledby="titulo-backup">' +
          '<h3 id="titulo-backup">Backup</h3>' +
          '<p>Os dados ficam só neste navegador. Exporte um backup toda semana e guarde o arquivo em local seguro.</p>' +
          '<p class="forte">' + u.escapeHtml(textoUltimoBackup(estado)) + '</p>' +
          '<p class="legenda">Agora: ' + u.escapeHtml(resumo(estado)) + '.</p>' +
          '<div class="acoes-linha"><button type="button" class="btn btn-escuro" data-acao="exportar">Exportar backup (.json)</button></div>' +
          '<label class="campo"><span>Importar backup (.json)</span>' +
            '<input type="file" id="arquivo-backup" accept=".json,application/json"></label>' +
          '<p class="legenda">Importar substitui todos os dados atuais. Antes de substituir, o site pede confirmação.</p>' +
        '</section>' +

        '<section class="painel-secao" aria-labelledby="titulo-perigo">' +
          '<h3 id="titulo-perigo">Apagar dados</h3>' +
          '<p>Remove produtos, resultados, pesquisas, rotina e configurações deste navegador. Não tem volta sem um backup.</p>' +
          '<div class="acoes-linha"><button type="button" class="btn btn-perigo" data-acao="apagar">Apagar todos os dados</button></div>' +
        '</section>' +
      '</div>';
  }

  function abrir(ctx) {
    var existente = document.getElementById('painel-config');
    if (existente) existente.remove();

    var dlg = document.createElement('dialog');
    dlg.className = 'painel';
    dlg.id = 'painel-config';
    dlg.setAttribute('aria-labelledby', 'titulo-config');
    document.body.appendChild(dlg);

    function desenhar() {
      dlg.innerHTML = htmlPainel(ctx.estado());
      dlg.querySelector('#form-config').addEventListener('submit', salvarMetas);
      dlg.querySelector('#arquivo-backup').addEventListener('change', importar);
    }

    function salvarMetas(e) {
      e.preventDefault();
      var f = new FormData(e.target);
      var meta = u.lerNumero(f.get('metaMensal'));
      var pct = u.lerNumero(f.get('comissaoPadrao'));
      if (meta === null || meta <= 0) { u.avisar('A meta mensal precisa ser maior que zero.', 'erro'); return; }
      if (pct === null || pct < 0 || pct > 100) { u.avisar('A comissão padrão deve ficar entre 0 e 100.', 'erro'); return; }
      var estado = ctx.estado();
      estado.config.metaMensal = meta;
      estado.config.comissaoPadrao = pct;
      ctx.salvar();
      desenhar();
      u.avisar('Metas salvas.');
    }

    function importar(e) {
      var input = e.target;
      var arquivo = input.files && input.files[0];
      if (!arquivo) return;
      var leitor = new FileReader();
      leitor.onload = function () {
        var novo;
        try {
          novo = d.lerBackup(String(leitor.result));
        } catch (erro) {
          u.avisar('Backup não importado: ' + erro.message, 'erro');
          input.value = '';
          return;
        }
        u.confirmar({
          titulo: 'Substituir os dados atuais?',
          mensagem: 'O arquivo “' + arquivo.name + '” tem ' + resumo(novo) + '. ' +
            'Os dados atuais (' + resumo(ctx.estado()) + ') serão substituídos.',
          confirmar: 'Substituir'
        }).then(function (ok) {
          input.value = '';
          if (!ok) return;
          ctx.substituir(novo);
          desenhar();
          u.avisar('Backup restaurado.');
        });
      };
      leitor.onerror = function () { u.avisar('Não foi possível ler o arquivo.', 'erro'); };
      leitor.readAsText(arquivo);
    }

    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) { dlg.close(); return; } // clique fora do painel
      var alvo = e.target.closest('[data-acao]');
      if (!alvo) return;
      var acao = alvo.getAttribute('data-acao');
      if (acao === 'fechar') {
        dlg.close();
      } else if (acao === 'exportar') {
        d.exportarBackup(ctx.estado());
        ctx.salvar();
        desenhar();
        u.avisar('Backup exportado. Guarde o arquivo em local seguro.');
      } else if (acao === 'apagar') {
        u.confirmar({
          titulo: 'Apagar todos os dados?',
          mensagem: 'Isso remove ' + resumo(ctx.estado()) + ' deste navegador. Exporte um backup antes, se quiser guardar.',
          confirmar: 'Apagar tudo',
          exigirTexto: 'APAGAR'
        }).then(function (ok) {
          if (!ok) return;
          ctx.substituir(d.apagarTudo());
          desenhar();
          u.avisar('Todos os dados foram apagados.');
        });
      }
    });

    dlg.addEventListener('close', function () {
      dlg.remove();
      var botao = document.getElementById('abrir-config');
      if (botao) botao.focus();
    });

    desenhar();
    dlg.showModal();
    dlg.querySelector('[name="metaMensal"]').focus();
  }

  CA.configuracoes = { abrir: abrir, avisoBackup: avisoBackup };
})(window.CA = window.CA || {});
