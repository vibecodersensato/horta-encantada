(function (globalScope) {
  'use strict';

  var plantasApi =
    typeof module !== 'undefined' && module.exports
      ? require('./plantas.js')
      : globalScope.HortaPlantas;

  var DURACAO_REGA_MS = 3 * 60 * 60 * 1000;
  var CANTEIROS_INICIAIS = 4;
  var CANTEIROS_MAX = 16;
  var MOEDAS_INICIAIS = 20;
  var PRECO_BASE_CANTEIRO = 50;

  function clonarEstado(estado) {
    return {
      moedas: estado.moedas,
      canteiros: estado.canteiros.map(function (c) {
        return {
          indice: c.indice,
          plantaId: c.plantaId,
          tempoCrescidoMs: c.tempoCrescidoMs,
          ultimaRegaTimestamp: c.ultimaRegaTimestamp,
        };
      }),
      cesto: Object.assign({}, estado.cesto),
      colheitasPorTipo: Object.assign({}, estado.colheitasPorTipo),
      ultimoHorarioVisto: estado.ultimoHorarioVisto,
    };
  }

  function criarEstadoInicial(agoraMs) {
    var agora = typeof agoraMs === 'number' ? agoraMs : Date.now();
    var canteiros = [];
    for (var i = 0; i < CANTEIROS_INICIAIS; i++) {
      canteiros.push({
        indice: i,
        plantaId: null,
        tempoCrescidoMs: 0,
        ultimaRegaTimestamp: null,
      });
    }

    var colheitasPorTipo = {};
    for (var j = 0; j < plantasApi.PLANTAS.length; j++) {
      colheitasPorTipo[plantasApi.PLANTAS[j].id] = 0;
    }

    return {
      moedas: MOEDAS_INICIAIS,
      canteiros: canteiros,
      cesto: {},
      colheitasPorTipo: colheitasPorTipo,
      ultimoHorarioVisto: agora,
    };
  }

  function avancarTempo(estado, agoraMs) {
    var agora = typeof agoraMs === 'number' ? agoraMs : Date.now();
    var proximo = clonarEstado(estado);

    if (agora < proximo.ultimoHorarioVisto) {
      return proximo;
    }

    if (agora === proximo.ultimoHorarioVisto) {
      return proximo;
    }

    for (var i = 0; i < proximo.canteiros.length; i++) {
      var c = proximo.canteiros[i];
      if (!c.plantaId) continue;

      var planta = plantasApi.obterPlanta(c.plantaId);
      if (!planta) continue;

      if (c.tempoCrescidoMs >= planta.tempoCrescimentoMs) {
        c.tempoCrescidoMs = planta.tempoCrescimentoMs;
        c.ultimaRegaTimestamp = null;
        continue;
      }

      if (c.ultimaRegaTimestamp === null) continue;

      var fimAgua = c.ultimaRegaTimestamp + DURACAO_REGA_MS;
      var inicio = Math.max(proximo.ultimoHorarioVisto, c.ultimaRegaTimestamp);
      var fim = Math.min(agora, fimAgua);
      var delta = Math.max(0, fim - inicio);

      c.tempoCrescidoMs = Math.min(planta.tempoCrescimentoMs, c.tempoCrescidoMs + delta);

      if (c.tempoCrescidoMs >= planta.tempoCrescimentoMs || agora >= fimAgua) {
        c.ultimaRegaTimestamp = null;
      }
    }

    proximo.ultimoHorarioVisto = agora;
    return proximo;
  }

  function calcularSituacaoCanteiro(estado, indiceCanteiro, agoraMs) {
    var agora = typeof agoraMs === 'number' ? agoraMs : Date.now();
    var relogioRecuado = agora < estado.ultimoHorarioVisto;
    var atualizado = avancarTempo(estado, agora);
    var c = atualizado.canteiros[indiceCanteiro];

    if (!c || !c.plantaId) {
      return {
        status: 'vazia',
        faltaProntaMs: 0,
        faltaSedeMs: 0,
        progresso: 0,
        relogioRecuado: relogioRecuado,
      };
    }

    var planta = plantasApi.obterPlanta(c.plantaId);
    var faltaProntaMs = Math.max(0, planta.tempoCrescimentoMs - c.tempoCrescidoMs);
    var progresso = planta.tempoCrescimentoMs > 0
      ? Math.min(1, c.tempoCrescidoMs / planta.tempoCrescimentoMs)
      : 1;

    if (faltaProntaMs === 0) {
      return {
        status: 'pronta',
        faltaProntaMs: 0,
        faltaSedeMs: 0,
        progresso: 1,
        relogioRecuado: relogioRecuado,
      };
    }

    if (c.ultimaRegaTimestamp === null) {
      return {
        status: 'com_sede',
        faltaProntaMs: faltaProntaMs,
        faltaSedeMs: 0,
        progresso: progresso,
        relogioRecuado: relogioRecuado,
      };
    }

    var faltaSedeMs = relogioRecuado
      ? Math.max(0, c.ultimaRegaTimestamp + DURACAO_REGA_MS - estado.ultimoHorarioVisto)
      : Math.max(0, c.ultimaRegaTimestamp + DURACAO_REGA_MS - agora);

    return {
      status: 'crescendo',
      faltaProntaMs: faltaProntaMs,
      faltaSedeMs: faltaSedeMs,
      progresso: progresso,
      relogioRecuado: relogioRecuado,
    };
  }

  var api = {
    DURACAO_REGA_MS: DURACAO_REGA_MS,
    CANTEIROS_INICIAIS: CANTEIROS_INICIAIS,
    CANTEIROS_MAX: CANTEIROS_MAX,
    MOEDAS_INICIAIS: MOEDAS_INICIAIS,
    PRECO_BASE_CANTEIRO: PRECO_BASE_CANTEIRO,
    criarEstadoInicial: criarEstadoInicial,
    avancarTempo: avancarTempo,
    calcularSituacaoCanteiro: calcularSituacaoCanteiro,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    globalScope.HortaDominio = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
