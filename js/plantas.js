(function (globalScope) {
  'use strict';

  var PLANTAS = Object.freeze([
    Object.freeze({
      id: 'rabanete',
      nome: 'Rabanete',
      precoSemente: 2,
      tempoCrescimentoMs: 5 * 60 * 1000,
      valorVenda: 4,
      encantada: false,
      imagem: 'assets/images/planta-rabanete.svg',
      textoAlternativo: 'Ilustração de rabanete em crescimento ou pronto para colher',
    }),
    Object.freeze({
      id: 'alface',
      nome: 'Alface',
      precoSemente: 5,
      tempoCrescimentoMs: 15 * 60 * 1000,
      valorVenda: 11,
      encantada: false,
      imagem: 'assets/images/planta-alface.svg',
      textoAlternativo: 'Ilustração de alface em crescimento ou pronta para colher',
    }),
    Object.freeze({
      id: 'cenoura',
      nome: 'Cenoura',
      precoSemente: 8,
      tempoCrescimentoMs: 30 * 60 * 1000,
      valorVenda: 18,
      encantada: false,
      imagem: 'assets/images/planta-cenoura.svg',
      textoAlternativo: 'Ilustração de cenoura em crescimento ou pronta para colher',
    }),
    Object.freeze({
      id: 'tomate',
      nome: 'Tomate',
      precoSemente: 15,
      tempoCrescimentoMs: 2 * 60 * 60 * 1000,
      valorVenda: 36,
      encantada: false,
      imagem: 'assets/images/planta-tomate.svg',
      textoAlternativo: 'Ilustração de tomate em crescimento ou pronto para colher',
    }),
    Object.freeze({
      id: 'abobora',
      nome: 'Abóbora',
      precoSemente: 30,
      tempoCrescimentoMs: 6 * 60 * 60 * 1000,
      valorVenda: 75,
      encantada: false,
      imagem: 'assets/images/planta-abobora.svg',
      textoAlternativo: 'Ilustração de abóbora em crescimento ou pronta para colher',
    }),
    Object.freeze({
      id: 'morango_encantado',
      nome: 'Morango encantado',
      precoSemente: 50,
      tempoCrescimentoMs: 12 * 60 * 60 * 1000,
      valorVenda: 130,
      encantada: true,
      imagem: 'assets/images/planta-morango-encantado.svg',
      textoAlternativo: 'Ilustração de morango encantado lilás em crescimento ou pronto para colher',
    }),
  ]);

  var PLANTAS_POR_ID = Object.freeze(
    PLANTAS.reduce(function (mapa, planta) {
      mapa[planta.id] = planta;
      return mapa;
    }, {})
  );

  function obterPlanta(plantaId) {
    return PLANTAS_POR_ID[plantaId] || null;
  }

  var api = {
    PLANTAS: PLANTAS,
    PLANTAS_POR_ID: PLANTAS_POR_ID,
    obterPlanta: obterPlanta,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    globalScope.HortaPlantas = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
