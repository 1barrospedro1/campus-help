# Utilização de IA

O enunciado permite o uso de ferramentas de IA, desde que de forma transparente e documentada (issue #34). Este documento regista que ferramentas usámos, para quê e como verificámos o resultado. É atualizado ao longo do projeto; o template de PR lembra disso.

## Regras que seguimos

- A IA propõe e explica; a decisão é sempre nossa. Nenhum código entra sem ser lido, corrido e percebido por quem faz o commit.
- Todo o código passa por lint, typecheck e build, e por revisão de outro elemento no Pull Request.
- Não damos à IA segredos do projeto (passwords, URI da base de dados, tokens).
- Cada um regista aqui o que usou, no PR em que usou.

## Ferramentas

| Ferramenta           | Quem   | Para quê                                                                                                                      | Como verificámos                                                                                                                 |
| -------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Claude (Claude Code) | André  | Explicar conceitos, apoio na escrita de código e na revisão de PRs, estrutura do pitch e do formulário                        | Cada peça foi lida e testada antes do commit (ver registo abaixo); lint, typecheck e build; revisão no PR                        |
| Claude (Claude Code) | Manuel | Organizar os issues atribuídos, rascunho de documentação, aplicar correções de revisão, textos de PR e mensagens para o grupo | Li e revi cada documento antes do commit; Prettier; revisão do Pedro e do André no PR                                            |
| Claude (Claude Code) | Pedro  | Organizar os issues e o Project, apoio na escrita de código e documentação, nos testes e na revisão de PRs                    | Revi e aprovei cada passo antes de ser publicado; lint, typecheck e build; revisão no PR; o URI do Atlas nunca foi mostrado à IA |

## Registo

Uma linha por utilização relevante, da mais antiga para a mais recente.

| Data       | Quem   | Issue / PR                                                      | O que fizemos nós                                                                                           | Apoio da IA                                                                                      |
| ---------- | ------ | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| 2026-11    | André  | Fase 1 (pitch)                                                  | Definimos o conteúdo, dividimos a apresentação e apresentámos; avaliámos e questionámos os outros grupos    | Sugestões de estrutura para os slides e o guião                                                  |
| 2026-11-23 | Pedro  | Organização da Fase 2: issues e GitHub Project                  | Escolhemos o GitHub Projects; criei e validei milestones, issues e a divisão do trabalho pelos três         | Apoio na proposta e na criação dos issues e do Project                                           |
| 2026-12-08 | André  | #3 TypeScript, ESLint, Prettier (PR #40)                        | Escolhemos as ferramentas e as regras; testei cada configuração                                             | Apoio na configuração                                                                            |
| 2026-12-08 | Pedro  | #1 Estrutura do repositório (PR #39)                            | Pedi a estrutura `client/` e `server/`; revi e aprovei o resultado antes do PR                              | Apoio na escrita do código                                                                       |
| 2026-12-09 | Pedro  | Revisão do PR #40                                               | Analisei os resultados dos testes e aprovei                                                                 | Apoio nos testes do PR localmente, numa pasta temporária                                         |
| 2026-12-10 | André  | Revisão dos PR #41 e #42                                        | Testei o #42 localmente; escolhi os pontos a comentar no #41; aprovei                                       | Resumo do código                                                                                 |
| 2026-12-10 | André  | #18 Esqueleto do frontend (PR #43)                              | Defini as rotas a partir dos wireframes; escolhi CSS Modules; testei cada peça e fiz os commits             | Apoio na escrita do código                                                                       |
| 2026-12-10 | André  | #44 Formulário inicial                                          | Definimos o que queríamos saber; criei o formulário e ajustei as perguntas                                  | Proposta de estrutura e perguntas                                                                |
| 2026-12-10 | Manuel | #6 Modelo de dados (PR #41)                                     | Revi e validei cada decisão do modelo; levei os pontos em aberto ao grupo; respondi à revisão               | Proposta inicial do documento e da descrição do PR, que revi antes do commit                     |
| 2026-12-10 | Pedro  | #5 MongoDB Atlas (PR #42)                                       | Criei no Atlas o cluster, os utilizadores e o acesso de rede; pus o URI no `.env`; configuração do Mongoose | Apoio na escrita do código e na configuração do Atlas                                            |
| 2026-12-10 | Pedro  | Revisão do PR #41                                               | Analisei o modelo de dados e discuti sugestões com a IA                                                     | Explicação do fluxo do modelo e discussão de ideias e sugestões                                  |
| 2026-12-11 | Pedro  | #8 Esqueleto da API (PR #46)                                    | Pedi o esqueleto da API, revi e aprovei o resultado; estudei a explicação de cada parte do código           | Apoio na escrita do código                                                                       |
| 2026-12-11 | Pedro  | Revisão dos PR #43 e #45                                        | Decidi pedir alterações no #43 e aprovar o #45; aprovei o #43 depois da correção                            | Apoio nos vários testes com a API                                                                |
| 2026-12-14 | Manuel | Revisão dos PR #43 e #46                                        | Escolhi os pontos a comentar e aprovei                                                                      | Leitura do código, testes locais (lint, build, API com MongoDB local) e rascunho dos comentários |
| 2026-12-14 | Manuel | #12, #13, #14, #15, #16, #24, #25, #26, #27, #30 (PR #47 a #52) | Defini as prioridades para o protótipo; revejo o código e os testes antes do merge                          | Implementação da API, do tempo real e dos seeds, testes de ponta a ponta e descrições dos PR     |
| 2026-12-15 | Manuel | #16, #25, #26, #30 (PR #48, #51, #52 e #54)                     | Levei as correções pedidas na revisão do André; combinei com ele a divisão do frontend                      | Implementação das correções e dos componentes do chat e do sino, testes e descrição do PR        |
| 2026-12-21 | Pedro  | Revisão dos PR #41, #47 a #54 e #56                             | Decidi a ordem das revisões, analisei e aprovei cada uma antes de ser publicada                             | Testes com MongoDB temporário e no browser; redação dos comentários                              |
| 2026-12-21 | Pedro  | #5 Aviso do MongoDB (PR #57)                                    | Pedi ajuda para a correção e integrei o PR                                                                  | Apoio na escrita da correção e testes                                                            |
| 2026-12-21 | Pedro  | #9, #10, #11 Autenticação (PR #58)                              | Decidi partir do #55 do André; aprovei o resultado e integrei o PR                                          | Apoio na escrita das melhorias sobre o código do André e testes                                  |
