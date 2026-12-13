# Horta Encantada

Jogo solo de horta em tempo real pensado para pausas curtas do dia, sem anúncios, sem cadastro e sem compras para acelerar o crescimento. Cuide dos canteiros no seu ritmo e acompanhe o progresso entre uma visita e outra, mesmo sem conexão.

## Para quem é

- **Quem joga em pausas curtas:** relaxa por poucos minutos cuidando da horta e vê o crescimento acontecer de uma visita para outra.
- **Quem planeja a horta para lucrar mais:** escolhe as sementes certas para o tempo que vai ficar fora e expande os canteiros pelas próprias escolhas.

## Tecnologias

- HTML5, CSS3 e JavaScript (ES2023+) puros
- Node.js 26.13.1 (`node --test`) para testes automatizados
- `localStorage` e Service Worker (modo offline em HTTPS)
- GitHub Pages para hospedagem estática

## Como rodar

### Pré-requisitos

- Navegador web moderno (ou Node.js 26+ para servidor local e testes)

### Comandos

| Ação | Comando |
|---|---|
| Rodar em desenvolvimento | `npx serve .` (ou abrir `index.html` no navegador) |
| Rodar os testes | `node --test tests/*.test.js` |
| Lint | `npx prettier --check .` |

## Este projeto foi criado com Urdume

<a href="https://github.com/gustavoguanabara/urdume"><picture><source media="(prefers-color-scheme: dark)" srcset="urdume/imgs/urdume-flat-light.png"><img src="urdume/imgs/urdume-flat-dark.png" width="80" align="left" alt="Símbolo do Urdume"></picture></a>

Este projeto foi especificado e construído com o **Urdume**, uma estrutura para criar software conversando com agentes de IA, com a especificação antes do código. O Urdume foi criado pelo professor Gustavo Guanabara, do Curso em Vídeo. [Conheça o Urdume](https://github.com/gustavoguanabara/urdume).

<br clear="left">
