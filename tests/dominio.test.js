'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var plantas = require('../js/plantas.js');
var dominio = require('../js/dominio.js');

var MIN = 60 * 1000;
var HORA = 60 * MIN;

test('estado inicial começa com 4 canteiros vazios, 20 moedas e contadores zerados', function () {
  var t0 = 1700000000000;
  var estado = dominio.criarEstadoInicial(t0);

  assert.equal(estado.moedas, 20);
  assert.equal(estado.canteiros.length, 4);
  assert.deepEqual(estado.cesto, {});
  assert.equal(estado.ultimoHorarioVisto, t0);

  for (var i = 0; i < estado.canteiros.length; i++) {
    var sit = dominio.calcularSituacaoCanteiro(estado, i, t0);
    assert.equal(sit.status, 'vazia');
  }

  for (var j = 0; j < plantas.PLANTAS.length; j++) {
    assert.equal(estado.colheitasPorTipo[plantas.PLANTAS[j].id], 0);
  }
});

test('plantar semente desconta moedas, inicia seca e impede plantio com moedas insuficientes ou canteiro ocupado', function () {
  var t0 = 1700000000000;
  var estado = dominio.criarEstadoInicial(t0);

  // Plantar abóbora (custa 30, tem 20 -> faltam 10)
  var semMoedas = dominio.plantarSemente(estado, 0, 'abobora', t0);
  assert.equal(semMoedas.ok, false);
  assert.equal(semMoedas.faltaMoedas, 10);
  assert.equal(semMoedas.estado.moedas, 20);

  // Plantar rabanete (custa 2, tem 20 -> sobra 18)
  var plantado = dominio.plantarSemente(estado, 0, 'rabanete', t0);
  assert.equal(plantado.ok, true);
  assert.equal(plantado.estado.moedas, 18);

  var sit = dominio.calcularSituacaoCanteiro(plantado.estado, 0, t0);
  assert.equal(sit.status, 'com_sede');
  assert.equal(sit.faltaProntaMs, 5 * MIN);

  // Tentar plantar em canteiro ocupado
  var ocupado = dominio.plantarSemente(plantado.estado, 0, 'alface', t0);
  assert.equal(ocupado.ok, false);
  assert.equal(ocupado.estado.moedas, 18);
});

test('crescimento em tempo real com pausa por sede (exemplo abóbora 8h-11h-14h-17h)', function () {
  var h8 = Date.UTC(2026, 0, 1, 8, 0, 0);
  var h11 = Date.UTC(2026, 0, 1, 11, 0, 0);
  var h14 = Date.UTC(2026, 0, 1, 14, 0, 0);
  var h17 = Date.UTC(2026, 0, 1, 17, 0, 0);

  var estado = dominio.criarEstadoInicial(h8);
  estado.moedas = 50;

  var res = dominio.plantarSemente(estado, 0, 'abobora', h8);
  assert.equal(res.ok, true);
  res = dominio.regarCanteiro(res.estado, 0, h8);
  assert.equal(res.ok, true);

  // Às 11h00: cresceu 3h e ficou com sede (faltam 3h)
  var sit11 = dominio.calcularSituacaoCanteiro(res.estado, 0, h11);
  assert.equal(sit11.status, 'com_sede');
  assert.equal(sit11.faltaProntaMs, 3 * HORA);

  // Às 14h00 (sem regar): continua com 3h crescidas e com sede, sem morrer
  var sit14 = dominio.calcularSituacaoCanteiro(res.estado, 0, h14);
  assert.equal(sit14.status, 'com_sede');
  assert.equal(sit14.faltaProntaMs, 3 * HORA);

  // Regada às 14h00 -> pronta às 17h00
  res = dominio.regarCanteiro(res.estado, 0, h14);
  assert.equal(res.ok, true);

  var sit17 = dominio.calcularSituacaoCanteiro(res.estado, 0, h17);
  assert.equal(sit17.status, 'pronta');
  assert.equal(sit17.faltaProntaMs, 0);
});

test('regar todas rega apenas plantas em crescimento e ignora vazios e prontas', function () {
  var t0 = 1700000000000;
  var estado = dominio.criarEstadoInicial(t0);
  estado.moedas = 100;

  // Canteiro 0: rabanete (5 min), regado em t0 -> pronto em t0 + 5 min
  estado = dominio.plantarSemente(estado, 0, 'rabanete', t0).estado;
  estado = dominio.regarCanteiro(estado, 0, t0).estado;

  // Canteiro 1: abóbora (6h), seca
  estado = dominio.plantarSemente(estado, 1, 'abobora', t0).estado;

  // Canteiro 2: tomate (2h), regado em t0
  estado = dominio.plantarSemente(estado, 2, 'tomate', t0).estado;
  estado = dominio.regarCanteiro(estado, 2, t0).estado;
  // Canteiro 3: vazio

  var t10min = t0 + 10 * MIN;
  var regaLote = dominio.regarTodas(estado, t10min);
  assert.equal(regaLote.ok, true);
  // Canteiro 0 já está pronto, Canteiro 3 está vazio -> apenas 1 e 2 regados
  assert.equal(regaLote.regadas, 2);

  // Tentar regar individualmente canteiro vazio ou pronto falha
  assert.equal(dominio.regarCanteiro(regaLote.estado, 3, t10min).ok, false);
  assert.equal(dominio.regarCanteiro(regaLote.estado, 0, t10min).ok, false);
});

test('proteção contra recuo de relógio pausa crescimento até ultrapassar último horário visto', function () {
  var h10 = Date.UTC(2026, 0, 1, 10, 0, 0);
  var h11 = Date.UTC(2026, 0, 1, 11, 0, 0);
  var h1030 = Date.UTC(2026, 0, 1, 10, 30, 0);
  var h1110 = Date.UTC(2026, 0, 1, 11, 10, 0);

  var estado = dominio.criarEstadoInicial(h10);
  estado.moedas = 100;
  estado = dominio.plantarSemente(estado, 0, 'tomate', h10).estado; // 2h
  estado = dominio.regarCanteiro(estado, 0, h10).estado;

  // Avança até 11h00 -> cresceu 1h, falta 1h
  estado = dominio.avancarTempo(estado, h11);
  assert.equal(dominio.calcularSituacaoCanteiro(estado, 0, h11).faltaProntaMs, 1 * HORA);

  // Relógio recua para 10h30 -> pausa e mantém ultimoHorarioVisto = 11h00
  var recuado = dominio.avancarTempo(estado, h1030);
  assert.equal(recuado.ultimoHorarioVisto, h11);
  var sitRecuado = dominio.calcularSituacaoCanteiro(recuado, 0, h1030);
  assert.equal(sitRecuado.relogioRecuado, true);
  assert.equal(sitRecuado.faltaProntaMs, 1 * HORA);

  // Relógio volta a ultrapassar 11h00 chegando em 11h10 -> cresce mais 10 min
  var sitDepois = dominio.calcularSituacaoCanteiro(recuado, 0, h1110);
  assert.equal(sitDepois.relogioRecuado, false);
  assert.equal(sitDepois.faltaProntaMs, 50 * MIN);
});

test('colher planta pronta vai para cesto, incrementa contador e vender cesto soma moedas', function () {
  var t0 = 1700000000000;
  var estado = dominio.criarEstadoInicial(t0);

  // Vender cesto vazio não altera moedas
  var vendaVazia = dominio.venderCesto(estado);
  assert.equal(vendaVazia.ok, false);
  assert.equal(vendaVazia.estado.moedas, 20);

  // Plantar e regar rabanete (custa 2, vende por 4, 5 min)
  estado = dominio.plantarSemente(estado, 0, 'rabanete', t0).estado;
  estado = dominio.regarCanteiro(estado, 0, t0).estado;

  // Tentar colher antes da hora (2 min)
  var cedo = dominio.colherCanteiro(estado, 0, t0 + 2 * MIN);
  assert.equal(cedo.ok, false);
  assert.equal(cedo.faltaProntaMs, 3 * MIN);

  // Colher aos 5 min
  var colhido = dominio.colherCanteiro(estado, 0, t0 + 5 * MIN);
  assert.equal(colhido.ok, true);
  assert.equal(colhido.estado.cesto.rabanete, 1);
  assert.equal(colhido.estado.colheitasPorTipo.rabanete, 1);
  assert.equal(colhido.estado.canteiros[0].plantaId, null);

  // Vender cesto -> 18 + 4 = 22 moedas e cesto vazio
  var vendido = dominio.venderCesto(colhido.estado);
  assert.equal(vendido.ok, true);
  assert.equal(vendido.ganho, 4);
  assert.equal(vendido.estado.moedas, 22);
  assert.deepEqual(vendido.estado.cesto, {});
});

test('expansão da horta cobra 50 pelo 5º, 100 pelo 6º até limite de 16 canteiros', function () {
  var t0 = 1700000000000;
  var estado = dominio.criarEstadoInicial(t0);

  // Com 20 moedas, faltam 30 para o 5º canteiro (50 moedas)
  var semGrana = dominio.comprarCanteiro(estado);
  assert.equal(semGrana.ok, false);
  assert.equal(semGrana.faltaMoedas, 30);

  // Com 150 moedas, compra o 5º (50) e o 6º (100)
  estado.moedas = 150;
  var compra5 = dominio.comprarCanteiro(estado);
  assert.equal(compra5.ok, true);
  assert.equal(compra5.preco, 50);
  assert.equal(compra5.estado.canteiros.length, 5);
  assert.equal(compra5.estado.moedas, 100);

  var compra6 = dominio.comprarCanteiro(compra5.estado);
  assert.equal(compra6.ok, true);
  assert.equal(compra6.preco, 100);
  assert.equal(compra6.estado.canteiros.length, 6);
  assert.equal(compra6.estado.moedas, 0);

  // Chegando a 16 canteiros, não oferece mais
  var estadoCheio = dominio.criarEstadoInicial(t0);
  estadoCheio.moedas = 10000;
  while (estadoCheio.canteiros.length < 16) {
    estadoCheio = dominio.comprarCanteiro(estadoCheio).estado;
  }
  assert.equal(dominio.calcularPrecoProximoCanteiro(16), null);
  var extra = dominio.comprarCanteiro(estadoCheio);
  assert.equal(extra.ok, false);
  assert.equal(extra.estado.canteiros.length, 16);
});

test('resumo de ausência detecta plantas que ficaram prontas ou com sede e ignora as já paradas', function () {
  var h8 = Date.UTC(2026, 0, 1, 8, 0, 0);
  var h11 = Date.UTC(2026, 0, 1, 11, 0, 0);

  var estado = dominio.criarEstadoInicial(h8);
  assert.equal(estado.somLigado, true);
  assert.equal(estado.instrucoesVistas, false);
  assert.equal(estado.versaoEsquema, 1);

  estado.moedas = 100;
  // Canteiro 0: rabanete (5 min) regado -> ficará pronto
  estado = dominio.plantarSemente(estado, 0, 'rabanete', h8).estado;
  estado = dominio.regarCanteiro(estado, 0, h8).estado;

  // Canteiro 1: abóbora (6h) regada -> ficará com sede após 3h
  estado = dominio.plantarSemente(estado, 1, 'abobora', h8).estado;
  estado = dominio.regarCanteiro(estado, 1, h8).estado;

  // Canteiro 2: cenoura plantada seca -> já estava com sede, não entra como novidade
  estado = dominio.plantarSemente(estado, 2, 'cenoura', h8).estado;

  var atualizado = dominio.avancarTempo(estado, h11);
  var resumo = dominio.calcularResumoAusencia(estado, atualizado);

  assert.equal(resumo.houveramMudancas, true);
  assert.equal(resumo.prontas.length, 1);
  assert.equal(resumo.prontas[0].plantaId, 'rabanete');
  assert.equal(resumo.comSede.length, 1);
  assert.equal(resumo.comSede[0].plantaId, 'abobora');

  // Se reabrir logo depois sem mudanças, houveramMudancas = false
  var resumoSemMudanca = dominio.calcularResumoAusencia(atualizado, atualizado);
  assert.equal(resumoSemMudanca.houveramMudancas, false);
});
