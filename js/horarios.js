/* Grade de horários de postagem (horário de Brasília). "*" marca os horários mais fortes do dia. */
(function (CA) {
  'use strict';

  // Índice = Date.getDay(): 0 domingo … 6 sábado.
  var DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  var GRADE = [
    ['08:00', '*09:00', '10:30', '12:00', '*13:00', '15:00', '17:00', '18:30', '*20:00', '21:30'], // domingo
    ['07:00', '08:30', '11:00', '*13:00', '15:00', '16:30', '*18:00', '19:00', '*20:00', '22:00'], // segunda
    ['07:00', '09:00', '11:30', '13:00', '*16:00', '17:00', '*18:00', '19:30', '*21:00', '22:30'], // terça
    ['08:00', '10:00', '12:00', '14:00', '*15:00', '16:30', '18:00', '19:00', '*20:00', '22:00'], // quarta
    ['07:00', '09:00', '11:30', '13:00', '*15:00', '16:30', '18:00', '19:00', '*20:00', '21:30'], // quinta
    ['07:00', '09:00', '*12:00', '13:30', '15:00', '16:30', '18:00', '19:30', '*20:30', '22:00'], // sexta
    ['08:00', '*09:00', '10:30', '12:00', '*13:00', '15:00', '17:00', '18:30', '*20:00', '21:30']  // sábado
  ];
  // Ordem da tabela: segunda a domingo.
  var ORDEM_SEMANA = [1, 2, 3, 4, 5, 6, 0];

  var LEGENDA_FORTE = 'Horários mais fortes do dia: vídeos de <strong>conversão</strong> e de <strong>desejo</strong>.';
  var LEGENDA_OUTROS = 'Nos outros: descoberta, demonstração e UGC.';

  function horariosDoDia(diaSemana) {
    return GRADE[diaSemana].map(function (h) {
      var forte = h.charAt(0) === '*';
      var hora = forte ? h.slice(1) : h;
      var p = hora.split(':').map(Number);
      return { hora: hora, forte: forte, minutos: p[0] * 60 + p[1] };
    });
  }

  /** Horários de hoje com a situação de cada um: passou, proximo ou depois. */
  function hoje(agora) {
    agora = agora || new Date();
    var minutos = agora.getHours() * 60 + agora.getMinutes();
    var achouProximo = false;
    return horariosDoDia(agora.getDay()).map(function (h) {
      var situacao = 'depois';
      if (h.minutos < minutos) situacao = 'passou';
      else if (!achouProximo) { situacao = 'proximo'; achouProximo = true; }
      h.situacao = situacao;
      return h;
    });
  }

  CA.horarios = {
    DIAS: DIAS,
    ORDEM_SEMANA: ORDEM_SEMANA,
    LEGENDA_FORTE: LEGENDA_FORTE,
    LEGENDA_OUTROS: LEGENDA_OUTROS,
    horariosDoDia: horariosDoDia,
    hoje: hoje
  };
})(window.CA = window.CA || {});
