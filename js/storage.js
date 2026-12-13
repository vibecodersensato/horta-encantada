(function (globalScope) {
  'use strict';

  var plantasApi =
    typeof module !== 'undefined' && module.exports
      ? require('./plantas.js')
      : globalScope.HortaPlantas;

  var dominioApi =
    typeof module !== 'undefined' && module.exports
      ? require('./dominio.js')
      : globalScope.HortaDominio;

  var CHAVE_STORAGE = 'horta_encantada_estado_v1';

  function numeroValido(valor, minimo) {
    return typeof valor === 'number' && Number.isFinite(valor) && valor >= minimo;
  }

  function validarENormalizarEstado(bruto, agoraMs) {
    if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) {
      return null;
    }

    if (!numeroValido(bruto.moedas, 0)) {
      return null;
    }

    if (!Array.isArray(bruto.canteiros)) {
      return null;
    }

    if (
      bruto.canteiros.length < dominioApi.CANTEIROS_INICIAIS ||
      bruto.canteiros.length > dominioApi.CANTEIROS_MAX
    ) {
      return null;
    }

    var canteiros = [];
    for (var i = 0; i < bruto.canteiros.length; i++) {
      var c = bruto.canteiros[i];
      if (!c || typeof c !== 'object') return null;

      var plantaId = c.plantaId === null ? null : c.plantaId;
      if (plantaId !== null) {
        if (typeof plantaId !== 'string' || !plantasApi.obterPlanta(plantaId)) {
          return null;
        }
      }

      var tempoCrescidoMs = numeroValido(c.tempoCrescidoMs, 0) ? c.tempoCrescidoMs : 0;
      var ultimaRegaTimestamp =
        c.ultimaRegaTimestamp === null || c.ultimaRegaTimestamp === undefined
          ? null
          : numeroValido(c.ultimaRegaTimestamp, 0)
            ? c.ultimaRegaTimestamp
            : null;

      canteiros.push({
        indice: i,
        plantaId: plantaId,
        tempoCrescidoMs: plantaId ? tempoCrescidoMs : 0,
        ultimaRegaTimestamp: plantaId ? ultimaRegaTimestamp : null,
      });
    }

    var cesto = {};
    if (bruto.cesto && typeof bruto.cesto === 'object' && !Array.isArray(bruto.cesto)) {
      var chavesCesto = Object.keys(bruto.cesto);
      for (var j = 0; j < chavesCesto.length; j++) {
        var idCesto = chavesCesto[j];
        var qtd = bruto.cesto[idCesto];
        if (plantasApi.obterPlanta(idCesto) && numeroValido(qtd, 1)) {
          cesto[idCesto] = Math.floor(qtd);
        }
      }
    }

    var colheitasPorTipo = {};
    for (var k = 0; k < plantasApi.PLANTAS.length; k++) {
      var idPlanta = plantasApi.PLANTAS[k].id;
      var total =
        bruto.colheitasPorTipo &&
        typeof bruto.colheitasPorTipo === 'object' &&
        numeroValido(bruto.colheitasPorTipo[idPlanta], 0)
          ? Math.floor(bruto.colheitasPorTipo[idPlanta])
          : 0;
      colheitasPorTipo[idPlanta] = total;
    }

    var agora = typeof agoraMs === 'number' ? agoraMs : Date.now();
    var ultimoHorarioVisto = numeroValido(bruto.ultimoHorarioVisto, 0)
      ? bruto.ultimoHorarioVisto
      : agora;

    return {
      moedas: Math.floor(bruto.moedas),
      canteiros: canteiros,
      cesto: cesto,
      colheitasPorTipo: colheitasPorTipo,
      ultimoHorarioVisto: ultimoHorarioVisto,
      somLigado: bruto.somLigado !== false,
      instrucoesVistas: Boolean(bruto.instrucoesVistas),
      versaoEsquema: 1,
    };
  }

  function carregarEstado(storageApi, agoraMs) {
    var agora = typeof agoraMs === 'number' ? agoraMs : Date.now();
    var fallback = dominioApi.criarEstadoInicial(agora);

    if (!storageApi || typeof storageApi.getItem !== 'function') {
      return { estado: fallback, carregado: false, erro: true };
    }

    try {
      var texto = storageApi.getItem(CHAVE_STORAGE);
      if (!texto) {
        return { estado: fallback, carregado: false, erro: false };
      }

      var parsed = JSON.parse(texto);
      var normalizado = validarENormalizarEstado(parsed, agora);
      if (!normalizado) {
        return { estado: fallback, carregado: false, erro: true };
      }

      return { estado: normalizado, carregado: true, erro: false };
    } catch (e) {
      if (typeof console !== 'undefined' && console.warn) {
        console.warn('Falha ao ler progresso local.');
      }
      return { estado: fallback, carregado: false, erro: true };
    }
  }

  function salvarEstado(storageApi, estado) {
    if (!storageApi || typeof storageApi.setItem !== 'function') {
      return {
        ok: false,
        erro: 'Não foi possível salvar seu progresso neste navegador. Suas ações não serão lembradas ao fechar.',
      };
    }

    try {
      storageApi.setItem(CHAVE_STORAGE, JSON.stringify(estado));
      return { ok: true };
    } catch (e) {
      if (typeof console !== 'undefined' && console.warn) {
        console.warn('Falha ao gravar progresso local.');
      }
      return {
        ok: false,
        erro: 'Não foi possível salvar seu progresso neste navegador. Suas ações não serão lembradas ao fechar.',
      };
    }
  }

  var api = {
    CHAVE_STORAGE: CHAVE_STORAGE,
    validarENormalizarEstado: validarENormalizarEstado,
    carregarEstado: carregarEstado,
    salvarEstado: salvarEstado,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    globalScope.HortaStorage = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
