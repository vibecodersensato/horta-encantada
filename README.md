<p align="center">
  <img src="assets/logo.png" alt="Logo Horta Encantada" width="160">
</p>

# Horta Encantada

**Jogar online:** [https://vibecodersensato.github.io/horta-encantada/](https://vibecodersensato.github.io/horta-encantada/)

Jogo solo de horta em tempo real pensado para pausas curtas do dia, sem anúncios, sem cadastro e sem compras para acelerar o crescimento. Cuide dos canteiros no seu ritmo e acompanhe o progresso entre uma visita e outra, mesmo sem conexão.

## Para quem é

- **Quem joga em pausas curtas:** relaxa por poucos minutos cuidando da horta e vê o crescimento acontecer de uma visita para outra.
- **Quem planeja a horta para lucrar mais:** escolhe as sementes certas para o tempo que vai ficar fora e expande os canteiros pelas próprias escolhas.

## Funcionalidades

- **Grade de canteiros e contadores:** acompanhamento da situação de cada canteiro (vazio, com sede, com água ou pronta para colher), moedas, cesto e total de colheitas por tipo.
- **Plantio direto de 6 sementes:** compra e plantio de Rabanete, Alface, Cenoura, Tomate, Abóbora e Morango encantado diretamente em canteiros vazios.
- **Rega e crescimento em tempo real:** rega individual ou em lote ("Regar tudo") com duração de 3 horas de água, pausa automática por sede sem morte da planta e proteção contra recuo de relógio.
- **Mercado e expansão:** colheita para o cesto, venda do cesto por moedas e compra de novos canteiros a partir dos 4 iniciais até 16 canteiros.
- **Resumo de ausência e instruções:** tela "Enquanto você estava fora" com o que ficou pronto ou com sede durante a ausência, além de instruções curtas na primeira visita reabríveis a qualquer momento.
- **Som opcional e funcionamento offline:** controle de som com preferência salva (iniciando após o primeiro gesto) e continuidade completa no aparelho mesmo sem internet após o primeiro acesso.

## Tecnologias

- HTML5, CSS3 e JavaScript (ES2023+) puros
- Node.js 26.13.1 (`node --test`) para testes automatizados
- `localStorage` e Service Worker (modo offline em HTTPS)
- GitHub Pages para hospedagem estática

## Estrutura do projeto

```text
app/
├── index.html          # Interface principal (Horta e Mercado)
├── css/                # Folha de estilos e tokens visuais
├── js/                 # Catálogo de plantas, regras de domínio, persistência e interface
├── sw.js               # Cache estático para funcionamento sem conexão
├── assets/             # Logo, ícones, fontes locais e ilustrações SVG
└── tests/              # Testes automatizados das regras de negócio
```

## Como rodar

### Pré-requisitos

- Navegador web moderno (ou Node.js 26+ para servidor local e testes)

### Comandos

| Ação | Comando |
|---|---|
| Rodar em desenvolvimento | `npx serve .` (ou abrir `index.html` no navegador) |
| Rodar os testes | `node --test tests/*.test.js` |
| Lint | `npx prettier --check .` |

## Versão atual

1.0.0. O histórico completo está em [CHANGELOG.md](CHANGELOG.md).

## Este projeto foi criado com Urdume

<a href="https://github.com/gustavoguanabara/urdume"><picture><source media="(prefers-color-scheme: dark)" srcset="urdume/imgs/urdume-flat-light.png"><img src="urdume/imgs/urdume-flat-dark.png" width="80" align="left" alt="Símbolo do Urdume"></picture></a>

Este projeto foi especificado e construído com o **Urdume**, uma estrutura para criar software conversando com agentes de IA, com a especificação antes do código. O Urdume foi criado pelo professor Gustavo Guanabara, do Curso em Vídeo. [Conheça o Urdume](https://github.com/gustavoguanabara/urdume).

<br clear="left">
