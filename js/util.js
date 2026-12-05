/* Utilitários: formatação pt-BR, datas no fuso local, escape de HTML, ids e caixas de diálogo. */
(function (CA) {
  'use strict';

  var MAPA_ESCAPE = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  function escapeHtml(valor) {
    if (valor === null || valor === undefined) return '';
    return String(valor).replace(/[&<>"']/g, function (c) { return MAPA_ESCAPE[c]; });
  }

  /** Só links que começam com https:// são clicáveis. */
  function linkSeguro(url) {
    return typeof url === 'string' && /^https:\/\/\S+$/i.test(url.trim());
  }

  function linkHtml(url, texto) {
    var rotulo = escapeHtml(texto);
    if (!linkSeguro(url)) return rotulo;
    return '<a href="' + escapeHtml(url.trim()) + '" target="_blank" rel="noopener noreferrer">' + rotulo + '</a>';
  }

  var fmtReais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  var fmtNumero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

  function reais(n) { return fmtReais.format(Number(n) || 0); }
  function numero(n) { return fmtNumero.format(Number(n) || 0); }
  function porcentagem(fracao, casas) {
    return new Intl.NumberFormat('pt-BR', {
      style: 'percent', maximumFractionDigits: casas === undefined ? 1 : casas
    }).format(Number(fracao) || 0);
  }

  function doisDigitos(n) { return String(n).padStart(2, '0'); }

  /** AAAA-MM-DD no fuso local (não usa toISOString, que converte para UTC). */
  function dataISO(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + doisDigitos(d.getMonth() + 1) + '-' + doisDigitos(d.getDate());
  }
  function hoje() { return dataISO(new Date()); }
  function mesDe(iso) { return String(iso || '').slice(0, 7); }
  function mesAtual() { return mesDe(hoje()); }

  function isoValida(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return false;
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return d.getFullYear() === Number(m[1]) && d.getMonth() === Number(m[2]) - 1 && d.getDate() === Number(m[3]);
  }

  /** AAAA-MM-DD → DD/MM/AAAA */
  function dataBR(iso) {
    if (!isoValida(iso)) return '—';
    var p = iso.split('-');
    return p[2] + '/' + p[1] + '/' + p[0];
  }

  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho',
    'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  function nomeDoMes(mesIso) {
    var p = String(mesIso).split('-');
    return MESES[Number(p[1]) - 1] + ' de ' + p[0];
  }
  function diasNoMes(mesIso) {
    var p = String(mesIso).split('-');
    return new Date(Number(p[0]), Number(p[1]), 0).getDate();
  }

  /** Dias inteiros entre uma data AAAA-MM-DD e hoje (fuso local). */
  function diasDesde(iso) {
    if (!isoValida(iso)) return null;
    var p = iso.split('-').map(Number);
    var inicio = new Date(p[0], p[1] - 1, p[2]);
    var agora = new Date();
    var hojeMeiaNoite = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    return Math.round((hojeMeiaNoite - inicio) / 86400000);
  }

  function gerarId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      try { return window.crypto.randomUUID(); } catch (e) { /* contexto inseguro: usa o plano B */ }
    }
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  /** Lê número de um campo; aceita vírgula decimal. Vazio → null. */
  function lerNumero(valor) {
    if (valor === null || valor === undefined) return null;
    var texto = String(valor).trim().replace(/\s/g, '');
    if (texto === '') return null;
    if (texto.indexOf(',') !== -1) texto = texto.replace(/\./g, '').replace(',', '.');
    var n = Number(texto);
    return Number.isFinite(n) ? n : null;
  }

  function plural(n, singular, pluralTexto) {
    return numero(n) + ' ' + (Number(n) === 1 ? singular : pluralTexto);
  }

  function baixarArquivo(nome, conteudo, tipo) {
    var blob = new Blob([conteudo], { type: tipo || 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /* ---------- Avisos (toast) ---------- */
  function avisar(mensagem, tipo) {
    var area = document.getElementById('avisos');
    if (!area) return;
    var item = document.createElement('div');
    item.className = 'aviso' + (tipo ? ' aviso-' + tipo : '');
    item.textContent = mensagem;
    area.appendChild(item);
    setTimeout(function () { item.remove(); }, tipo === 'erro' ? 7000 : 4000);
  }

  /* ---------- Confirmação feita no próprio site (sem confirm() do navegador) ---------- */
  function confirmar(opcoes) {
    opcoes = opcoes || {};
    return new Promise(function (resolve) {
      var anterior = document.activeElement;
      var dlg = document.createElement('dialog');
      dlg.className = 'modal';
      dlg.setAttribute('aria-labelledby', 'modal-titulo');
      var exigir = opcoes.exigirTexto || null;
      dlg.innerHTML =
        '<form method="dialog" class="modal-corpo">' +
          '<h2 class="modal-titulo" id="modal-titulo">' + escapeHtml(opcoes.titulo || 'Confirmar') + '</h2>' +
          (opcoes.mensagem ? '<p>' + escapeHtml(opcoes.mensagem) + '</p>' : '') +
          (exigir ? '<label class="campo"><span>Digite ' + escapeHtml(exigir) + ' para confirmar</span>' +
            '<input name="confirmacao" autocomplete="off" spellcheck="false"></label>' : '') +
          '<div class="modal-acoes">' +
            '<button type="submit" value="nao" class="btn">Cancelar</button>' +
            '<button type="submit" value="sim" class="btn ' + (opcoes.perigo === false ? 'btn-primario' : 'btn-perigo') + '">' +
              escapeHtml(opcoes.confirmar || 'Confirmar') + '</button>' +
          '</div>' +
        '</form>';
      document.body.appendChild(dlg);

      var campo = dlg.querySelector('input');
      var botaoSim = dlg.querySelector('button[value="sim"]');
      if (campo) {
        botaoSim.disabled = true;
        campo.addEventListener('input', function () { botaoSim.disabled = campo.value.trim() !== exigir; });
        campo.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            if (!botaoSim.disabled) dlg.close('sim');
          }
        });
      }
      dlg.addEventListener('close', function () {
        resolve(dlg.returnValue === 'sim');
        dlg.remove();
        if (anterior && typeof anterior.focus === 'function' && document.contains(anterior)) anterior.focus();
      });
      dlg.showModal();
      (campo || dlg.querySelector('button[value="nao"]')).focus();
    });
  }

  /* ---------- Pedaços de HTML usados em várias telas ---------- */

  function etiquetaPlataforma(plataforma) {
    var nome = CA.dados.PLATAFORMAS[plataforma] || plataforma;
    return '<span class="etiqueta etiqueta-' + escapeHtml(plataforma) + '">' + escapeHtml(nome) + '</span>';
  }

  /** Valor em R$ com "*" quando a comissão é estimada (comissaoPct null). */
  function valorComissao(resultado) {
    return reais(resultado.valor) + (resultado.estimada ? '<span class="estimada" aria-label=" (estimada)">*</span>' : '');
  }

  function legendaEstimada(config) {
    return '<p class="legenda">* comissão estimada em ' + escapeHtml(numero(config.comissaoPadrao)) + '%, não verificada</p>';
  }

  function barraProgresso(fracao, rotulo, classeExtra) {
    var pct = Math.max(0, Math.min(100, Math.round((Number(fracao) || 0) * 100)));
    return '<div class="barra' + (classeExtra ? ' ' + classeExtra : '') + '" role="progressbar" aria-valuemin="0" aria-valuemax="100" ' +
      'aria-valuenow="' + pct + '" aria-label="' + escapeHtml(rotulo) + '"><span style="width:' + pct + '%"></span></div>';
  }

  CA.util = {
    etiquetaPlataforma: etiquetaPlataforma,
    valorComissao: valorComissao,
    legendaEstimada: legendaEstimada,
    barraProgresso: barraProgresso,
    escapeHtml: escapeHtml,
    linkSeguro: linkSeguro,
    linkHtml: linkHtml,
    reais: reais,
    numero: numero,
    porcentagem: porcentagem,
    dataISO: dataISO,
    hoje: hoje,
    mesDe: mesDe,
    mesAtual: mesAtual,
    isoValida: isoValida,
    dataBR: dataBR,
    nomeDoMes: nomeDoMes,
    diasNoMes: diasNoMes,
    diasDesde: diasDesde,
    gerarId: gerarId,
    lerNumero: lerNumero,
    plural: plural,
    baixarArquivo: baixarArquivo,
    avisar: avisar,
    confirmar: confirmar
  };
})(window.CA = window.CA || {});
