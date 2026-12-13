(function () {
  'use strict';

  var plantasApi = window.HortaPlantas;
  var dominioApi = window.HortaDominio;
  var storageApi = window.HortaStorage;

  var agoraInicial = Date.now();
  var resultadoCarga = storageApi.carregarEstado(obterLocalStorageSeguro(), agoraInicial);
  var estadoAntes = resultadoCarga.estado;
  var estado = dominioApi.avancarTempo(estadoAntes, agoraInicial);
  var resumoInicial = resultadoCarga.carregado
    ? dominioApi.calcularResumoAusencia(estadoAntes, estado)
    : { houveramMudancas: false, prontas: [], comSede: [] };

  var canteiroSelecionado = null;
  var intervaloAtivo = null;
  var telaAtual = resumoInicial.houveramMudancas ? 'ausencia' : 'horta';
  var audioCtx = null;

  var elMoedas = document.getElementById('moedas-valor');
  var elCesto = document.getElementById('cesto-valor');
  var elBtnSom = document.getElementById('btn-som');
  var elSomIcone = document.getElementById('som-icone');
  var elBtnInstrucoes = document.getElementById('btn-instrucoes');
  var elBtnNavMercado = document.getElementById('btn-nav-mercado');
  var elBtnNavHorta = document.getElementById('btn-nav-horta');

  var elTelaAusencia = document.getElementById('tela-ausencia');
  var elAusenciaProntasBloco = document.getElementById('ausencia-prontas-bloco');
  var elAusenciaProntasLista = document.getElementById('ausencia-prontas-lista');
  var elAusenciaSedeBloco = document.getElementById('ausencia-sede-bloco');
  var elAusenciaSedeLista = document.getElementById('ausencia-sede-lista');
  var elBtnIrHortaAusencia = document.getElementById('btn-ir-horta-ausencia');

  var elTelaHorta = document.getElementById('tela-horta');
  var elTelaMercado = document.getElementById('tela-mercado');
  var elTituloCanteiros = document.getElementById('titulo-canteiros');
  var elGradeCanteiros = document.getElementById('grade-canteiros');
  var elListaColheitas = document.getElementById('lista-colheitas');
  var elBtnRegarTodas = document.getElementById('btn-regar-todas');

  var elAvisoErroSalvar = document.getElementById('aviso-erro-salvar');
  var elAvisoErroSalvarTexto = document.getElementById('aviso-erro-salvar-texto');
  var elAvisoInstrucoes = document.getElementById('aviso-instrucoes');
  var elBtnFecharInstrucoes = document.getElementById('btn-fechar-instrucoes');

  var elAviso = document.getElementById('aviso-feedback');
  var elAvisoIcone = document.getElementById('aviso-icone');
  var elAvisoTexto = document.getElementById('aviso-texto');
  var elBtnFecharAviso = document.getElementById('btn-fechar-aviso');

  var elDialogSementes = document.getElementById('dialog-sementes');
  var elDialogSubtitulo = document.getElementById('dialog-subtitulo');
  var elDialogListaSementes = document.getElementById('dialog-lista-sementes');
  var elBtnFecharDialog = document.getElementById('btn-fechar-dialog');

  var elListaCesto = document.getElementById('lista-cesto');
  var elCestoVazioTexto = document.getElementById('cesto-vazio-texto');
  var elCestoTotalMoedas = document.getElementById('cesto-total-moedas');
  var elBtnVenderCesto = document.getElementById('btn-vender-cesto');
  var elExpansaoTitulo = document.getElementById('expansao-titulo');
  var elExpansaoPreco = document.getElementById('expansao-preco');
  var elExpansaoAviso = document.getElementById('expansao-aviso');
  var elBtnComprarCanteiro = document.getElementById('btn-comprar-canteiro');
  var elCatalogoSementes = document.getElementById('catalogo-sementes');

  function obterLocalStorageSeguro() {
    try {
      return window.localStorage;
    } catch (e) {
      return null;
    }
  }

  function salvarProgresso() {
    var res = storageApi.salvarEstado(obterLocalStorageSeguro(), estado);
    if (!res.ok) {
      elAvisoErroSalvarTexto.textContent = res.erro;
      elAvisoErroSalvar.hidden = false;
    } else {
      elAvisoErroSalvar.hidden = true;
    }
  }

  function garantirContextoAudio() {
    if (!estado.somLigado) return null;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;

    if (!audioCtx) {
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function tocarSom(tipo) {
    if (!estado.somLigado) return;
    var ctx = garantirContextoAudio();
    if (!ctx) return;

    try {
      var agora = ctx.currentTime;
      var osc = ctx.createOscillator();
      var ganho = ctx.createGain();
      var freq = 440;

      if (tipo === 'plantar') freq = 392;
      else if (tipo === 'regar') freq = 523.25;
      else if (tipo === 'colher') freq = 659.25;
      else if (tipo === 'vender') freq = 783.99;
      else if (tipo === 'som') freq = 587.33;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, agora);
      ganho.gain.setValueAtTime(0.06, agora);
      ganho.gain.exponentialRampToValueAtTime(0.001, agora + 0.16);

      osc.connect(ganho);
      ganho.connect(ctx.destination);
      osc.start(agora);
      osc.stop(agora + 0.17);
    } catch (e) {
      // Silencioso caso o navegador bloqueie áudio
    }
  }

  function formatarDuracao(ms) {
    var totalSegundos = Math.max(0, Math.ceil(ms / 1000));
    var horas = Math.floor(totalSegundos / 3600);
    var minutos = Math.floor((totalSegundos % 3600) / 60);
    var segundos = totalSegundos % 60;

    if (horas > 0) {
      return minutos > 0 ? horas + 'h ' + minutos + 'min' : horas + 'h';
    }
    if (minutos > 0) {
      return segundos > 0 && minutos < 5 ? minutos + 'min ' + segundos + 's' : minutos + 'min';
    }
    return segundos + 's';
  }

  function contarItensCesto() {
    var total = 0;
    var chaves = Object.keys(estado.cesto);
    for (var i = 0; i < chaves.length; i++) {
      total += estado.cesto[chaves[i]] || 0;
    }
    return total;
  }

  function mostrarAviso(texto, tipo) {
    elAviso.className = 'alert-box ' + (tipo === 'error' ? 'alert-error' : tipo === 'info' ? 'alert-info' : 'alert-warning');
    elAvisoIcone.textContent = tipo === 'error' ? 'error' : tipo === 'info' ? 'info' : 'schedule';
    elAvisoTexto.textContent = texto;
    elAviso.hidden = false;
  }

  function limparAviso() {
    elAviso.hidden = true;
    elAvisoTexto.textContent = '';
  }

  function abrirTela(nome) {
    telaAtual = nome;
    elTelaAusencia.hidden = nome !== 'ausencia';
    elTelaHorta.hidden = nome !== 'horta';
    elTelaMercado.hidden = nome !== 'mercado';
    elBtnNavMercado.hidden = nome === 'mercado' || nome === 'ausencia';
    elBtnNavHorta.hidden = nome !== 'mercado';
    renderizar();
  }

  function abrirDialogSementes(indiceCanteiro) {
    canteiroSelecionado = indiceCanteiro;
    elDialogSubtitulo.textContent =
      'Canteiro ' + (indiceCanteiro + 1) + ' · Você tem ' + estado.moedas + ' moedas.';
    elDialogListaSementes.innerHTML = '';

    for (var i = 0; i < plantasApi.PLANTAS.length; i++) {
      (function (planta) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dialog-seed-btn';

        var falta = Math.max(0, planta.precoSemente - estado.moedas);
        var img = document.createElement('img');
        img.src = planta.imagem;
        img.alt = planta.textoAlternativo;
        img.width = 40;
        img.height = 40;

        var info = document.createElement('div');
        info.innerHTML =
          '<strong>' + planta.nome + '</strong><br>' +
          '<span class="plot-meta">Cresce em ' + formatarDuracao(planta.tempoCrescimentoMs) +
          ' · Vende por ' + planta.valorVenda + ' moedas</span>';

        var left = document.createElement('div');
        left.className = 'dialog-seed-left';
        left.appendChild(img);
        left.appendChild(info);

        var right = document.createElement('span');
        right.className = 'tabular-nums';
        right.textContent = falta > 0
          ? planta.precoSemente + ' moedas (faltam ' + falta + ')'
          : planta.precoSemente + ' moedas';

        btn.appendChild(left);
        btn.appendChild(right);

        btn.addEventListener('click', function () {
          var res = dominioApi.plantarSemente(estado, canteiroSelecionado, planta.id, Date.now());
          if (!res.ok) {
            mostrarAviso(res.erro, 'warning');
            return;
          }
          estado = res.estado;
          tocarSom('plantar');
          salvarProgresso();
          limparAviso();
          elDialogSementes.close();
          renderizar();
        });

        elDialogListaSementes.appendChild(btn);
      })(plantasApi.PLANTAS[i]);
    }

    if (typeof elDialogSementes.showModal === 'function') {
      elDialogSementes.showModal();
    } else {
      elDialogSementes.setAttribute('open', 'open');
    }
  }

  function renderizarCabecalho() {
    elMoedas.textContent = String(estado.moedas);
    var totalCesto = contarItensCesto();
    elCesto.textContent = totalCesto === 1 ? '1 item' : totalCesto + ' itens';

    elSomIcone.textContent = estado.somLigado ? 'volume_up' : 'volume_off';
    elBtnSom.setAttribute('aria-label', estado.somLigado ? 'Desligar som' : 'Ligar som');
    elBtnSom.title = estado.somLigado ? 'Som ligado' : 'Som desligado';
  }

  function renderizarAusencia() {
    elAusenciaProntasLista.innerHTML = '';
    elAusenciaSedeLista.innerHTML = '';

    elAusenciaProntasBloco.hidden = resumoInicial.prontas.length === 0;
    elAusenciaSedeBloco.hidden = resumoInicial.comSede.length === 0;

    for (var i = 0; i < resumoInicial.prontas.length; i++) {
      var itemPronta = resumoInicial.prontas[i];
      var plantaPronta = plantasApi.obterPlanta(itemPronta.plantaId);
      var cardPronta = document.createElement('article');
      cardPronta.className = 'ausencia-card ausencia-card-pronta';
      cardPronta.innerHTML =
        '<img src="' + plantaPronta.imagem + '" alt="' + plantaPronta.textoAlternativo + '" class="plot-image">' +
        '<div>' +
          '<h4 class="plot-name">' + plantaPronta.nome + '</h4>' +
          '<p class="plot-meta">Canteiro ' + (itemPronta.indice + 1) + ' · Pronta para colher</p>' +
        '</div>';
      elAusenciaProntasLista.appendChild(cardPronta);
    }

    for (var j = 0; j < resumoInicial.comSede.length; j++) {
      var itemSede = resumoInicial.comSede[j];
      var plantaSede = plantasApi.obterPlanta(itemSede.plantaId);
      var cardSede = document.createElement('article');
      cardSede.className = 'ausencia-card ausencia-card-sede';
      cardSede.innerHTML =
        '<img src="' + plantaSede.imagem + '" alt="' + plantaSede.textoAlternativo + '" class="plot-image">' +
        '<div>' +
          '<h4 class="plot-name">' + plantaSede.nome + '</h4>' +
          '<p class="plot-meta">Canteiro ' + (itemSede.indice + 1) + ' · Pausada até regar</p>' +
        '</div>';
      elAusenciaSedeLista.appendChild(cardSede);
    }

    gerenciarTemporizador(false);
  }

  function renderizarHorta(agora) {
    elTituloCanteiros.textContent =
      'Seus canteiros (' + estado.canteiros.length + ' de ' + dominioApi.CANTEIROS_MAX + ')';
    elGradeCanteiros.innerHTML = '';

    var haCrescendo = false;

    for (var i = 0; i < estado.canteiros.length; i++) {
      (function (indice) {
        var c = estado.canteiros[indice];
        var sit = dominioApi.calcularSituacaoCanteiro(estado, indice, agora);
        var card = document.createElement('article');

        var label = document.createElement('span');
        label.className = 'plot-label';
        label.textContent = 'Canteiro ' + (indice + 1);
        card.appendChild(label);

        if (sit.status === 'vazia') {
          card.className = 'card-plot-empty';

          var iconeVazio = document.createElement('span');
          iconeVazio.className = 'material-symbols-outlined';
          iconeVazio.setAttribute('aria-hidden', 'true');
          iconeVazio.style.fontSize = '36px';
          iconeVazio.textContent = 'potted_plant';

          var textoVazio = document.createElement('span');
          textoVazio.className = 'plot-meta';
          textoVazio.textContent = 'Canteiro vazio';

          var btnPlantar = document.createElement('button');
          btnPlantar.type = 'button';
          btnPlantar.className = 'button-plot';
          btnPlantar.textContent = 'Plantar semente';
          btnPlantar.addEventListener('click', function () {
            abrirDialogSementes(indice);
          });

          card.appendChild(iconeVazio);
          card.appendChild(textoVazio);
          card.appendChild(btnPlantar);
          elGradeCanteiros.appendChild(card);
          return;
        }

        var planta = plantasApi.obterPlanta(c.plantaId);
        if (sit.status === 'pronta') {
          card.className = planta.encantada ? 'card-plot card-enchanted' : 'card-plot card-ready';
        } else if (sit.status === 'com_sede') {
          card.className = 'card-plot card-thirsty';
        } else {
          card.className = planta.encantada ? 'card-plot card-enchanted' : 'card-plot';
          haCrescendo = true;
        }

        var img = document.createElement('img');
        img.src = planta.imagem;
        img.alt = planta.textoAlternativo;
        img.className = 'plot-image';
        card.appendChild(img);

        var nome = document.createElement('h3');
        nome.className = 'plot-name';
        nome.textContent = planta.nome;
        card.appendChild(nome);

        var badge = document.createElement('span');
        var iconeBadge = document.createElement('span');
        iconeBadge.className = 'material-symbols-outlined';
        iconeBadge.setAttribute('aria-hidden', 'true');
        iconeBadge.style.fontSize = '16px';

        var textoBadge = document.createElement('span');

        if (sit.status === 'pronta') {
          badge.className = 'badge badge-ready';
          iconeBadge.textContent = 'check_circle';
          textoBadge.textContent = 'Planta pronta';
        } else if (sit.status === 'com_sede') {
          badge.className = 'badge badge-thirsty';
          iconeBadge.textContent = 'water_drop';
          textoBadge.textContent = 'Com sede';
        } else {
          badge.className = 'badge badge-water';
          iconeBadge.textContent = 'water_drop';
          textoBadge.textContent = 'Com água';
        }

        badge.appendChild(iconeBadge);
        badge.appendChild(textoBadge);
        card.appendChild(badge);

        var meta = document.createElement('p');
        meta.className = 'plot-meta tabular-nums';
        if (sit.status === 'pronta') {
          meta.textContent = 'Pronta para colher';
        } else if (sit.status === 'com_sede') {
          meta.textContent = 'Falta ' + formatarDuracao(sit.faltaProntaMs) + ' (pausada)';
        } else {
          meta.textContent =
            'Pronta em ' + formatarDuracao(sit.faltaProntaMs) +
            ' · Água por ' + formatarDuracao(sit.faltaSedeMs);
        }
        card.appendChild(meta);

        var btnAcao = document.createElement('button');
        btnAcao.type = 'button';
        btnAcao.className = 'button-plot';

        if (sit.status === 'pronta') {
          btnAcao.textContent = 'Colher';
          btnAcao.addEventListener('click', function () {
            var res = dominioApi.colherCanteiro(estado, indice, Date.now());
            if (!res.ok) {
              mostrarAviso(res.erro, 'warning');
              return;
            }
            estado = res.estado;
            tocarSom('colher');
            salvarProgresso();
            limparAviso();
            renderizar();
          });
        } else {
          btnAcao.textContent = sit.status === 'com_sede' ? 'Regar agora' : 'Regar (+3h)';
          btnAcao.addEventListener('click', function () {
            var res = dominioApi.regarCanteiro(estado, indice, Date.now());
            if (!res.ok) {
              mostrarAviso(res.erro, 'warning');
              return;
            }
            estado = res.estado;
            tocarSom('regar');
            salvarProgresso();
            limparAviso();
            renderizar();
          });
        }

        card.appendChild(btnAcao);
        elGradeCanteiros.appendChild(card);
      })(i);
    }

    elListaColheitas.innerHTML = '';
    for (var j = 0; j < plantasApi.PLANTAS.length; j++) {
      var p = plantasApi.PLANTAS[j];
      var li = document.createElement('li');
      li.className = 'stats-item';

      var spanNome = document.createElement('span');
      spanNome.textContent = p.nome;

      var spanQtd = document.createElement('strong');
      spanQtd.className = 'tabular-nums';
      spanQtd.textContent = String(estado.colheitasPorTipo[p.id] || 0);

      li.appendChild(spanNome);
      li.appendChild(spanQtd);
      elListaColheitas.appendChild(li);
    }

    gerenciarTemporizador(haCrescendo);
  }

  function renderizarMercado() {
    elListaCesto.innerHTML = '';
    var totalMoedas = 0;
    var totalItens = 0;

    for (var i = 0; i < plantasApi.PLANTAS.length; i++) {
      var p = plantasApi.PLANTAS[i];
      var qtd = estado.cesto[p.id] || 0;
      if (qtd <= 0) continue;

      totalItens += qtd;
      var subtotal = qtd * p.valorVenda;
      totalMoedas += subtotal;

      var li = document.createElement('li');
      li.className = 'stats-item';
      li.innerHTML =
        '<span>' + qtd + 'x ' + p.nome + '</span>' +
        '<strong class="tabular-nums">' + subtotal + ' moedas</strong>';
      elListaCesto.appendChild(li);
    }

    elCestoVazioTexto.hidden = totalItens > 0;
    elCestoTotalMoedas.textContent = totalMoedas + ' moedas';
    elBtnVenderCesto.disabled = totalItens === 0;

    var precoProximo = dominioApi.calcularPrecoProximoCanteiro(estado.canteiros.length);
    if (precoProximo === null) {
      elExpansaoTitulo.textContent = 'Horta completa (16 de 16 canteiros)';
      elExpansaoPreco.textContent = 'Máximo atingido';
      elExpansaoAviso.hidden = true;
      elBtnComprarCanteiro.hidden = true;
    } else {
      var numeroProximo = estado.canteiros.length + 1;
      elExpansaoTitulo.textContent = numeroProximo + 'º canteiro (de ' + dominioApi.CANTEIROS_MAX + ')';
      elExpansaoPreco.textContent = precoProximo + ' moedas';
      elBtnComprarCanteiro.hidden = false;

      if (estado.moedas < precoProximo) {
        var falta = precoProximo - estado.moedas;
        elExpansaoAviso.textContent = 'Faltam ' + falta + ' moeda' + (falta === 1 ? '' : 's') + ' para este canteiro.';
        elExpansaoAviso.hidden = false;
        elBtnComprarCanteiro.disabled = true;
      } else {
        elExpansaoAviso.hidden = true;
        elBtnComprarCanteiro.disabled = false;
      }
    }

    elCatalogoSementes.innerHTML = '';
    for (var j = 0; j < plantasApi.PLANTAS.length; j++) {
      var planta = plantasApi.PLANTAS[j];
      var card = document.createElement('article');
      card.className = planta.encantada ? 'seed-card seed-card-enchanted' : 'seed-card';

      card.innerHTML =
        '<div class="seed-info">' +
          '<img src="' + planta.imagem + '" alt="' + planta.textoAlternativo + '" class="plot-image">' +
          '<div>' +
            '<h3 class="plot-name">' + planta.nome + '</h3>' +
            '<p class="plot-meta">Cresce em: ' + formatarDuracao(planta.tempoCrescimentoMs) + '</p>' +
            '<p class="plot-meta">Venda: ' + planta.valorVenda + ' moedas</p>' +
          '</div>' +
        '</div>' +
        '<div class="seed-footer">' +
          '<strong class="tabular-nums">' + planta.precoSemente + ' moedas</strong>' +
          '<span class="plot-meta">Plante direto no canteiro</span>' +
        '</div>';

      elCatalogoSementes.appendChild(card);
    }

    gerenciarTemporizador(false);
  }

  function gerenciarTemporizador(deveRodar) {
    if (deveRodar && intervaloAtivo === null) {
      intervaloAtivo = window.setInterval(function () {
        renderizar();
      }, 1000);
    } else if (!deveRodar && intervaloAtivo !== null) {
      window.clearInterval(intervaloAtivo);
      intervaloAtivo = null;
    }
  }

  function renderizar() {
    var agora = Date.now();
    estado = dominioApi.avancarTempo(estado, agora);
    renderizarCabecalho();

    if (telaAtual === 'ausencia') {
      renderizarAusencia();
    } else if (telaAtual === 'horta') {
      renderizarHorta(agora);
    } else {
      renderizarMercado();
    }
  }

  function registrarServiceWorkerCondicional() {
    var protocolo = window.location.protocol;
    var host = window.location.hostname;
    var seguro = protocolo === 'https:' || host === 'localhost' || host === '127.0.0.1';

    if (seguro && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(function () {
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('Não foi possível registrar o modo offline.');
        }
      });
    }
  }

  elBtnNavMercado.addEventListener('click', function () {
    abrirTela('mercado');
  });

  elBtnNavHorta.addEventListener('click', function () {
    abrirTela('horta');
  });

  elBtnIrHortaAusencia.addEventListener('click', function () {
    abrirTela('horta');
  });

  elBtnSom.addEventListener('click', function () {
    estado.somLigado = !estado.somLigado;
    if (estado.somLigado) {
      tocarSom('som');
    }
    salvarProgresso();
    renderizarCabecalho();
  });

  elBtnInstrucoes.addEventListener('click', function () {
    elAvisoInstrucoes.hidden = !elAvisoInstrucoes.hidden;
  });

  elBtnFecharInstrucoes.addEventListener('click', function () {
    elAvisoInstrucoes.hidden = true;
    if (!estado.instrucoesVistas) {
      estado.instrucoesVistas = true;
      salvarProgresso();
    }
  });

  elBtnRegarTodas.addEventListener('click', function () {
    var res = dominioApi.regarTodas(estado, Date.now());
    estado = res.estado;
    if (res.regadas === 0) {
      mostrarAviso('Nenhuma planta em crescimento precisava de rega agora.', 'info');
    } else {
      tocarSom('regar');
      salvarProgresso();
      limparAviso();
    }
    renderizar();
  });

  elBtnVenderCesto.addEventListener('click', function () {
    var res = dominioApi.venderCesto(estado);
    if (!res.ok) {
      mostrarAviso(res.erro, 'warning');
      return;
    }
    estado = res.estado;
    tocarSom('vender');
    salvarProgresso();
    mostrarAviso('Cesto vendido! Você ganhou ' + res.ganho + ' moedas.', 'info');
    renderizar();
  });

  elBtnComprarCanteiro.addEventListener('click', function () {
    var res = dominioApi.comprarCanteiro(estado);
    if (!res.ok) {
      mostrarAviso(res.erro, 'warning');
      return;
    }
    estado = res.estado;
    tocarSom('vender');
    salvarProgresso();
    mostrarAviso('Novo canteiro adicionado à horta!', 'info');
    renderizar();
  });

  elBtnFecharAviso.addEventListener('click', limparAviso);
  elBtnFecharDialog.addEventListener('click', function () {
    elDialogSementes.close();
  });

  window.addEventListener('pagehide', function () {
    estado = dominioApi.avancarTempo(estado, Date.now());
    salvarProgresso();
  });

  // Inicialização
  if (resultadoCarga.erro) {
    elAvisoErroSalvar.hidden = false;
  }
  if (!estado.instrucoesVistas) {
    elAvisoInstrucoes.hidden = false;
  }
  if (resultadoCarga.carregado) {
    salvarProgresso();
  }

  registrarServiceWorkerCondicional();
  abrirTela(telaAtual);
})();
