'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var dominio = require('../js/dominio.js');
var storage = require('../js/storage.js');

function criarStorageMemoria() {
  var dados = {};
  return {
    getItem: function (chave) {
      return Object.prototype.hasOwnProperty.call(dados, chave) ? dados[chave] : null;
    },
    setItem: function (chave, valor) {
      dados[chave] = String(valor);
    },
  };
}

test('salvarEstado e carregarEstado restauram exatamente todo o progresso do jogador', function () {
  var mem = criarStorageMemoria();
  var t0 = 1700000000000;
  var estado = dominio.criarEstadoInicial(t0);
  estado.moedas = 85;
  estado.somLigado = false;
  estado.instrucoesVistas = true;
  estado = dominio.plantarSemente(estado, 0, 'abobora', t0).estado;
  estado = dominio.regarCanteiro(estado, 0, t0).estado;
  estado.cesto = { rabanete: 2 };
  estado.colheitasPorTipo.rabanete = 5;

  var salvo = storage.salvarEstado(mem, estado);
  assert.equal(salvo.ok, true);

  var lido = storage.carregarEstado(mem, t0 + 1000);
  assert.equal(lido.carregado, true);
  assert.equal(lido.erro, false);
  assert.equal(lido.estado.moedas, 55);
  assert.equal(lido.estado.somLigado, false);
  assert.equal(lido.estado.instrucoesVistas, true);
  assert.equal(lido.estado.canteiros[0].plantaId, 'abobora');
  assert.equal(lido.estado.canteiros[0].ultimaRegaTimestamp, t0);
  assert.deepEqual(lido.estado.cesto, { rabanete: 2 });
  assert.equal(lido.estado.colheitasPorTipo.rabanete, 5);
});

test('carregarEstado rejeita JSON corrompido ou planta desconhecida de forma defensiva', function () {
  var mem = criarStorageMemoria();
  var t0 = 1700000000000;

  mem.setItem(storage.CHAVE_STORAGE, '{invalido');
  var corrompido = storage.carregarEstado(mem, t0);
  assert.equal(corrompido.carregado, false);
  assert.equal(corrompido.erro, true);
  assert.equal(corrompido.estado.canteiros.length, 4);

  mem.setItem(
    storage.CHAVE_STORAGE,
    JSON.stringify({
      moedas: 10,
      canteiros: [
        { indice: 0, plantaId: 'planta_que_nao_existe', tempoCrescidoMs: 0, ultimaRegaTimestamp: null },
        { indice: 1, plantaId: null, tempoCrescidoMs: 0, ultimaRegaTimestamp: null },
        { indice: 2, plantaId: null, tempoCrescidoMs: 0, ultimaRegaTimestamp: null },
        { indice: 3, plantaId: null, tempoCrescidoMs: 0, ultimaRegaTimestamp: null },
      ],
    })
  );
  var invalido = storage.carregarEstado(mem, t0);
  assert.equal(invalido.carregado, false);
  assert.equal(invalido.erro, true);
});

test('salvarEstado e carregarEstado tratam bloqueio de armazenamento sem quebrar', function () {
  var storageBloqueado = {
    getItem: function () {
      throw new Error('SecurityError');
    },
    setItem: function () {
      throw new Error('QuotaExceededError');
    },
  };

  var t0 = 1700000000000;
  var estado = dominio.criarEstadoInicial(t0);

  var lido = storage.carregarEstado(storageBloqueado, t0);
  assert.equal(lido.carregado, false);
  assert.equal(lido.erro, true);

  var salvo = storage.salvarEstado(storageBloqueado, estado);
  assert.equal(salvo.ok, false);
  assert.ok(salvo.erro.length > 0);
});
