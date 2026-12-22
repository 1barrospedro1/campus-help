# Campus Help

**Rede de entreajuda académica do IPVC.** Pedir ajuda não devia depender de quem conheces.

Projeto de Sistemas de Informação em Rede (SIR) · 2026/27 · André Bacelo, Manuel Ferreira, Pedro Barros

## O problema

A ajuda entre estudantes está dispersa (grupos de WhatsApp, contactos pessoais, explicações pagas), quem chega ao IPVC tem menos rede, e as mesmas dúvidas são respondidas todos os anos em conversas privadas que se perdem.

## A solução

Uma aplicação web onde os estudantes **pedem** e **oferecem** ajuda por curso, UC e tema:

1. **Pedir:** publicar uma dúvida por curso, UC e tema.
2. **Ajudar:** quem domina o tema é avisado e oferece-se.
3. **Resolver:** chat em tempo real entre quem pede e quem ajuda.
4. **Arquivar:** a resposta fica guardada.
5. **Encontrar:** o próximo estudante pesquisa no arquivo antes de perguntar.

### MVP (Fase 2)

- Pedidos de ajuda por curso, UC e tema
- Perfis com as competências de cada estudante
- Chat em tempo real e alertas de novos pedidos
- Arquivo pesquisável de dúvidas resolvidas

### Hipóteses a validar com utilizadores

- Sessões de estudo em grupo
- Reputação com pontos e avaliações
- Integração com a app My IPVC ou o Moodle
- Reconhecimento formal de quem ajuda

## Tecnologias (proposta inicial)

| Camada        | Escolha                                        | Porquê                                                                                |
| ------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------- |
| Frontend      | React + TypeScript                             | Web app pensada para telemóvel e desktop                                              |
| Backend       | Node.js + Express + Socket.IO                  | API REST e chat/alertas em tempo real                                                 |
| Base de dados | MongoDB Atlas + Mongoose                       | Um pedido guarda ofertas e avaliação num só documento; índice de texto para o arquivo |
| Autenticação  | JWT + bcrypt                                   | Só emails `@ipvc.pt`, confirmados por email                                           |
| Deployment    | Vercel (frontend), Render (API), MongoDB Atlas |                                                                                       |
| Documentação  | README + Swagger/OpenAPI                       |                                                                                       |

## Como correr localmente

Requisitos: Node.js 22 ou superior.

```bash
npm install                          # instala o cliente e o servidor (npm workspaces)
cp server/.env.example server/.env   # e preencher as variáveis
npm run dev                          # arranca a API (porta 3000) e o frontend (porta 5173)
```

Abre http://localhost:5173. Em desenvolvimento, o Vite reencaminha `/api` para a API.

| Script (na raiz)    | O que faz                                 |
| ------------------- | ----------------------------------------- |
| `npm run dev`       | API e frontend em modo de desenvolvimento |
| `npm run build`     | Compila o cliente e o servidor            |
| `npm run typecheck` | Verifica os tipos em todo o código        |
| `npm run lint`      | ESLint em todo o código                   |
| `npm run format`    | Formata o código com o Prettier           |
| `npm run test`      | Testes (a partir do #31)                  |
| `npm start`         | Arranca a API compilada                   |

## Estrutura

```
campus-help/
├── client/   frontend React + TypeScript (Vite)
├── server/   API Node.js + Express + TypeScript
└── docs/     documentação do projeto
```

## Como contribuir

O trabalho está planeado nos **issues** e no **GitHub Project**, agrupado por milestones (M1 a M4).

1. **Escolher um issue** atribuído a ti. Se for de outra pessoa, combina antes com ela.
2. **Criar um branch** a partir da `main` atualizada, com o número do issue:

   ```bash
   git switch main && git pull && npm install
   git switch -c feat/20-feed
   ```

   | Prefixo  | Para quê                                 |
   | -------- | ---------------------------------------- |
   | `feat/`  | funcionalidade nova                      |
   | `fix/`   | correção                                 |
   | `docs/`  | documentação                             |
   | `chore/` | configuração, dependências e ferramentas |

3. **Fazer commits pequenos**, com a mensagem em português: a área, o que muda e o issue. Exemplo:
   `Arquivo: filtro por tema (#27)`.
4. **Verificar antes do push:** `npm run lint`, `npm run typecheck`, `npm run format:check` e
   `npm run build`. O `npm run format` corrige a formatação.
5. **Abrir um Pull Request** para a `main`, preencher o modelo e pedir revisão. `Closes #N` fecha o issue
   quando o PR entra; `Refs #N` deixa-o aberto.
6. **Integrar** com _Create a merge commit_, depois de pelo menos uma aprovação. Quem integra é o autor
   do PR, salvo se combinarem outra coisa.

### Regras

- **A `main` está protegida:** só se entra por PR, com a aprovação de outra pessoa. Não aceita push direto.
- **PRs em cadeia:** se outro PR usa o teu branch como base, muda a base desse PR para a `main` antes de
  apagar o branch. Senão o GitHub fecha-o.
- **Sem segredos:** o repositório é público. Passwords, chaves e o URI da base de dados ficam só no
  `server/.env`, que o git ignora, e nunca em commits, issues ou PRs. O GitHub recusa um push que traga uma
  chave conhecida: tira-a do commit em vez de forçar, e gera outra se já tiver saído do teu computador.
- **Uso de IA:** regista-o em [`docs/uso-de-ia.md`](docs/uso-de-ia.md).

## Fases do projeto

| Fase | Foco                                      | Estado                 |
| ---- | ----------------------------------------- | ---------------------- |
| 1    | Pitch inicial                             | Concluída (9 nov 2026) |
| 2    | Desenvolvimento incremental               | Em curso               |
| 3    | Protótipo funcional e avaliação por pares |                        |
| 4    | Teste com utilizadores e pitch final      |                        |
