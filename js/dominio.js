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
      somLigado: estado.somLigado !== false,
      instrucoesVistas: Boolean(estado.instrucoesVistas),
      versaoEsquema: estado.versaoEsquema || 1,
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
      somLigado: true,
      instrucoesVistas: false,
      versaoEsquema: 1,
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

  function plantarSemente(estado, indiceCanteiro, plantaId, agoraMs) {
    var agora = typeof agoraMs === 'number' ? agoraMs : Date.now();
    var atualizado = avancarTempo(estado, agora);
    var c = atualizado.canteiros[indiceCanteiro];

    if (!c) {
      return { ok: false, estado: atualizado, erro: 'Canteiro inválido.' };
    }
    if (c.plantaId !== null) {
      return { ok: false, estado: atualizado, erro: 'Este canteiro já está ocupado.' };
    }

    var planta = plantasApi.obterPlanta(plantaId);
    if (!planta) {
      return { ok: false, estado: atualizado, erro: 'Semente não encontrada.' };
    }

    if (atualizado.moedas < planta.precoSemente) {
      var falta = planta.precoSemente - atualizado.moedas;
      return {
        ok: false,
        estado: atualizado,
        faltaMoedas: falta,
        erro: 'Faltam ' + falta + ' moeda' + (falta === 1 ? '' : 's') + ' para plantar ' + planta.nome + '.',
      };
    }

    atualizado.moedas -= planta.precoSemente;
    c.plantaId = planta.id;
    c.tempoCrescidoMs = 0;
    c.ultimaRegaTimestamp = null;

    return { ok: true, estado: atualizado };
  }

  function regarCanteiro(estado, indiceCanteiro, agoraMs) {
    var agora = typeof agoraMs === 'number' ? agoraMs : Date.now();
    var atualizado = avancarTempo(estado, agora);
    var c = atualizado.canteiros[indiceCanteiro];

    if (!c || !c.plantaId) {
      return { ok: false, estado: atualizado, erro: 'Não há planta neste canteiro para regar.' };
    }

    var planta = plantasApi.obterPlanta(c.plantaId);
    if (!planta || c.tempoCrescidoMs >= planta.tempoCrescimentoMs) {
      return { ok: false, estado: atualizado, erro: 'Esta planta já está pronta para colher.' };
    }

    c.ultimaRegaTimestamp = agora;
    return { ok: true, estado: atualizado };
  }

  function regarTodas(estado, agoraMs) {
    var agora = typeof agoraMs === 'number' ? agoraMs : Date.now();
    var atualizado = avancarTempo(estado, agora);
    var regadas = 0;

    for (var i = 0; i < atualizado.canteiros.length; i++) {
      var c = atualizado.canteiros[i];
      if (!c.plantaId) continue;

      var planta = plantasApi.obterPlanta(c.plantaId);
      if (!planta || c.tempoCrescidoMs >= planta.tempoCrescimentoMs) continue;

      c.ultimaRegaTimestamp = agora;
      regadas += 1;
    }

    return { ok: true, estado: atualizado, regadas: regadas };
  }

  function colherCanteiro(estado, indiceCanteiro, agoraMs) {
    var agora = typeof agoraMs === 'number' ? agoraMs : Date.now();
    var atualizado = avancarTempo(estado, agora);
    var c = atualizado.canteiros[indiceCanteiro];

    if (!c || !c.plantaId) {
      return { ok: false, estado: atualizado, erro: 'Este canteiro está vazio.' };
    }

    var planta = plantasApi.obterPlanta(c.plantaId);
    var faltaProntaMs = Math.max(0, planta.tempoCrescimentoMs - c.tempoCrescidoMs);
    if (faltaProntaMs > 0) {
      return {
        ok: false,
        estado: atualizado,
        faltaProntaMs: faltaProntaMs,
        erro: 'A planta ainda não está pronta para colher.',
      };
    }

    var plantaId = c.plantaId;
    atualizado.cesto[plantaId] = (atualizado.cesto[plantaId] || 0) + 1;
    atualizado.colheitasPorTipo[plantaId] = (atualizado.colheitasPorTipo[plantaId] || 0) + 1;
    c.plantaId = null;
    c.tempoCrescidoMs = 0;
    c.ultimaRegaTimestamp = null;

    return { ok: true, estado: atualizado, plantaId: plantaId };
  }

  function venderCesto(estado) {
    var proximo = clonarEstado(estado);
    var ganho = 0;
    var quantidadeTotal = 0;
    var chaves = Object.keys(proximo.cesto);

    for (var i = 0; i < chaves.length; i++) {
      var plantaId = chaves[i];
      var qtd = proximo.cesto[plantaId] || 0;
      if (qtd <= 0) continue;

      var planta = plantasApi.obterPlanta(plantaId);
      if (!planta) continue;

      quantidadeTotal += qtd;
      ganho += qtd * planta.valorVenda;
    }

    if (quantidadeTotal === 0) {
      return {
        ok: false,
        estado: proximo,
        erro: 'Cesto vazio — colha plantas prontas na horta.',
      };
    }

    proximo.moedas += ganho;
    proximo.cesto = {};

    return { ok: true, estado: proximo, ganho: ganho };
  }

  function calcularPrecoProximoCanteiro(totalCanteiros) {
    if (totalCanteiros >= CANTEIROS_MAX) {
      return null;
    }
    return (totalCanteiros - 3) * PRECO_BASE_CANTEIRO;
  }

  function comprarCanteiro(estado) {
    var proximo = clonarEstado(estado);
    var preco = calcularPrecoProximoCanteiro(proximo.canteiros.length);

    if (preco === null) {
      return {
        ok: false,
        estado: proximo,
        erro: 'A horta já atingiu o limite máximo de 16 canteiros.',
      };
    }

    if (proximo.moedas < preco) {
      var falta = preco - proximo.moedas;
      return {
        ok: false,
        estado: proximo,
        faltaMoedas: falta,
        erro: 'Faltam ' + falta + ' moeda' + (falta === 1 ? '' : 's') + ' para este canteiro.',
      };
    }

    proximo.moedas -= preco;
    proximo.canteiros.push({
      indice: proximo.canteiros.length,
      plantaId: null,
      tempoCrescidoMs: 0,
      ultimaRegaTimestamp: null,
    });

    return { ok: true, estado: proximo, preco: preco };
  }

  function calcularResumoAusencia(estadoAnterior, estadoAtualizado) {
    var prontas = [];
    var comSede = [];

    if (!estadoAnterior || !estadoAtualizado) {
      return { houveramMudancas: false, prontas: prontas, comSede: comSede };
    }

    for (var i = 0; i < estadoAtualizado.canteiros.length; i++) {
      var depois = estadoAtualizado.canteiros[i];
      var antes = estadoAnterior.canteiros[i];
      if (!depois || !depois.plantaId || !antes || !antes.plantaId) continue;

      var planta = plantasApi.obterPlanta(depois.plantaId);
      if (!planta) continue;

      var estavaProntaAntes = antes.tempoCrescidoMs >= planta.tempoCrescimentoMs;
      var estaProntaDepois = depois.tempoCrescidoMs >= planta.tempoCrescimentoMs;

      if (!estavaProntaAntes && estaProntaDepois) {
        prontas.push({
          indice: depois.indice,
          plantaId: planta.id,
          nome: planta.nome,
        });
        continue;
      }

      var tinhaAguaAntes = antes.ultimaRegaTimestamp !== null && !estavaProntaAntes;
      var ficouComSedeDepois = !estaProntaDepois && depois.ultimaRegaTimestamp === null;

      if (tinhaAguaAntes && ficouComSedeDepois) {
        comSede.push({
          indice: depois.indice,
          plantaId: planta.id,
          nome: planta.nome,
        });
      }
    }

    return {
      houveramMudancas: prontas.length > 0 || comSede.length > 0,
      prontas: prontas,
      comSede: comSede,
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
    calcularResumoAusencia: calcularResumoAusencia,
    plantarSemente: plantarSemente,
    regarCanteiro: regarCanteiro,
    regarTodas: regarTodas,
    colherCanteiro: colherCanteiro,
    venderCesto: venderCesto,
    calcularPrecoProximoCanteiro: calcularPrecoProximoCanteiro,
    comprarCanteiro: comprarCanteiro,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    globalScope.HortaDominio = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
