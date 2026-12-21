# Modelo de dados

Modelo de informação do Campus Help em MongoDB (Mongoose). Fixa as coleções, os campos, o que fica
embebido e o que é referenciado, e os índices, antes de implementar a API (issues #9 a #16, #24 a
#27).

> Estado: **proposta para revisão** pelos três elementos (issue #6). Depois de aprovada, as
> alterações ao modelo passam por PR que atualiza este documento.

## Visão geral

Seis coleções:

| Coleção         | O que guarda                                                            |
| --------------- | ----------------------------------------------------------------------- |
| `users`         | Estudantes: conta, curso, ano e competências (UCs em que podem ajudar)  |
| `courses`       | Cursos do IPVC (catálogo)                                               |
| `ucs`           | Unidades curriculares de cada curso, com os seus temas embebidos        |
| `helprequests`  | Pedidos de ajuda, com as ofertas, a resolução e a avaliação embebidas   |
| `messages`      | Mensagens do chat de cada pedido                                        |
| `notifications` | Alertas para cada utilizador (novo pedido na UC, oferta recebida, etc.) |

```mermaid
erDiagram
    COURSE ||--o{ UC : "tem"
    UC ||--o{ TOPIC : "embebe"
    USER }o--|| COURSE : "frequenta"
    USER }o--o{ UC : "competências"
    USER ||--o{ HELP_REQUEST : "pede"
    HELP_REQUEST }o--|| UC : "sobre"
    HELP_REQUEST ||--o{ OFFER : "embebe"
    OFFER }o--|| USER : "ajudante"
    HELP_REQUEST ||--o| RESOLUTION : "embebe"
    HELP_REQUEST ||--o| RATING : "embebe"
    HELP_REQUEST ||--o{ MESSAGE : "chat"
    MESSAGE }o--|| USER : "autor"
    NOTIFICATION }o--|| USER : "destinatário"
    NOTIFICATION }o--o| HELP_REQUEST : "sobre"

    USER {
        ObjectId _id
        string name
        string email "único, @ipvc.pt"
        string passwordHash "bcrypt"
        ObjectId course
        int year "1 a 3"
        ObjectId[] skills "UCs"
        bool emailVerified
        date createdAt
    }
    COURSE {
        ObjectId _id
        string code "único"
        string name
        string school
    }
    UC {
        ObjectId _id
        ObjectId course
        string name
        int year
        int semester
    }
    TOPIC {
        ObjectId _id
        string name
        ObjectId suggestedBy
    }
    HELP_REQUEST {
        ObjectId _id
        ObjectId author
        ObjectId course
        ObjectId uc
        object topic "_id + name"
        string title
        string description
        string status "open | in_progress | resolved"
        int offersCount
        ObjectId acceptedHelper
        date createdAt
    }
    OFFER {
        ObjectId _id
        ObjectId helper
        string message
        string status "pending | accepted | declined"
        date createdAt
    }
    RESOLUTION {
        string answer
        date resolvedAt
    }
    RATING {
        string value "useful | very_useful"
        string comment
        date ratedAt
    }
    MESSAGE {
        ObjectId _id
        ObjectId request
        ObjectId author
        string text
        date createdAt
    }
    NOTIFICATION {
        ObjectId _id
        ObjectId recipient
        string type
        ObjectId request
        ObjectId actor
        date readAt
        date createdAt
    }
```

Convenções: nomes de campos e valores de enumerações em inglês (como no código); todas as coleções
têm `createdAt` e `updatedAt` automáticos (`timestamps: true` no Mongoose), exceto `messages`, que
só precisa de `createdAt`.

## Coleções

### `users`

| Campo               | Tipo       | Regras                                                                 |
| ------------------- | ---------- | ---------------------------------------------------------------------- |
| `name`              | string     | obrigatório, 2 a 80 caracteres                                         |
| `email`             | string     | obrigatório, único, minúsculas, termina em `@ipvc.pt`                  |
| `passwordHash`      | string     | obrigatório, hash bcrypt; nunca sai da API (`select: false`)           |
| `course`            | ObjectId   | obrigatório no registo (#9, #19), ref `courses`                        |
| `year`              | number     | obrigatório no registo, 1 a 3 (o MVP cobre só licenciaturas)           |
| `skills`            | ObjectId[] | ref `ucs`; UCs em que pode ajudar; no máximo 30, sem repetidos         |
| `emailVerified`     | boolean    | `false` até confirmar o email (#10)                                    |
| `verificationToken` | object     | `{ hash, expiresAt }`; só existe até confirmar (#10), `select: false`  |
| `isDemo`            | boolean    | conta de demonstração (#30); permite repor os dados sem tocar no resto |

**Perfil público** (`GET /api/users/:id`, #12): devolve só `name`, `course`, `year`, `skills` e os
contadores. Nunca `email`, `passwordHash`, `verificationToken` nem `emailVerified`.

**Contadores** (pedidos feitos, ajudas dadas): calculados com `countDocuments` sobre `helprequests`
(`author` e `acceptedHelper` + `status: 'resolved'`), que usam os índices abaixo. Não se guardam no
utilizador para não haver valores dessincronizados; se o perfil ficar lento, passam a campos
mantidos com `$inc`.

### `courses`

| Campo    | Tipo   | Regras                                    |
| -------- | ------ | ----------------------------------------- |
| `code`   | string | obrigatório, único (ex.: `LEI`)           |
| `name`   | string | obrigatório (ex.: Engenharia Informática) |
| `school` | string | ex.: `ESTG`                               |

### `ucs`

| Campo      | Tipo     | Regras                             |
| ---------- | -------- | ---------------------------------- |
| `course`   | ObjectId | obrigatório, ref `courses`         |
| `name`     | string   | obrigatório; único dentro do curso |
| `year`     | number   | ano curricular (1 a 3)             |
| `semester` | number   | 1 ou 2                             |
| `topics`   | Topic[]  | embebidos, ver abaixo              |

**Topic** (subdocumento com `_id` próprio):

| Campo         | Tipo     | Regras                                                     |
| ------------- | -------- | ---------------------------------------------------------- |
| `name`        | string   | obrigatório; único dentro da UC (comparado sem maiúsculas) |
| `suggestedBy` | ObjectId | ref `users`; vazio nos temas da lista inicial (seed)       |

Os temas sugeridos ficam logo visíveis a todos, sem moderação no MVP (não há papel de
administrador). O frontend mostra-os marcados como "sugerido" quando têm `suggestedBy`. Um tema com
o mesmo nome de outro da UC (sem distinguir maiúsculas) é recusado.

### `helprequests`

| Campo            | Tipo     | Regras                                                                    |
| ---------------- | -------- | ------------------------------------------------------------------------- |
| `author`         | ObjectId | obrigatório, ref `users`                                                  |
| `course`         | ObjectId | obrigatório, ref `courses`; copiado da UC para filtrar sem `$lookup`      |
| `uc`             | ObjectId | obrigatório, ref `ucs`                                                    |
| `topic`          | object   | `{ _id, name }`: cópia do tema da UC no momento do pedido; opcional       |
| `title`          | string   | obrigatório, 5 a 120 caracteres                                           |
| `description`    | string   | obrigatório, até 5000 caracteres                                          |
| `status`         | string   | `open` → `in_progress` → `resolved` (e `in_progress` → `open` ao reabrir) |
| `offers`         | Offer[]  | embebidas, ver abaixo; no máximo 50 (garantido no filtro da escrita)      |
| `offersCount`    | number   | total de ofertas no array; só muda com `$push`/`$pull` (feed, #14)        |
| `acceptedHelper` | ObjectId | ref `users`; preenchido ao aceitar uma oferta (#15)                       |
| `resolution`     | object   | `{ answer, resolvedAt }`; `answer` obrigatório ao resolver (#16)          |
| `rating`         | object   | `{ value: 'useful' \| 'very_useful', comment, ratedAt }` (#16)            |

**Offer** (subdocumento com `_id` próprio):

| Campo      | Tipo     | Regras                                                  |
| ---------- | -------- | ------------------------------------------------------- |
| `helper`   | ObjectId | obrigatório, ref `users`; diferente de `author`         |
| `message`  | string   | opcional, até 500 caracteres (ex.: "posso hoje às 18h") |
| `status`   | string   | `pending`, `accepted` ou `declined`                     |
| `released` | boolean  | `true` na oferta do ajudante que saiu ao reabrir        |

**Ciclo de vida e regras** (aplicadas na API, com operações atómicas):

| Ação            | Quem             | Condição                        | Efeito                                                                                  |
| --------------- | ---------------- | ------------------------------- | --------------------------------------------------------------------------------------- |
| Editar / apagar | autor            | `status: 'open'`                | `PATCH` / `DELETE`; ao apagar, removem-se também as notificações do pedido              |
| Oferecer ajuda  | qualquer outro   | `open`, sem oferta sua, < 50    | `$push` da oferta + `offersCount: +1`                                                   |
| Retirar oferta  | o ajudante       | oferta `pending`                | `$pull` da oferta + `offersCount: -1`                                                   |
| Aceitar oferta  | autor            | `open`, oferta `pending`        | oferta → `accepted`, restantes → `declined`, `acceptedHelper`, `status: in_progress`    |
| Reabrir         | autor            | `in_progress`                   | oferta aceite → `declined`, restantes → `pending`, sem `acceptedHelper`, `status: open` |
| Chat            | autor e ajudante | `in_progress`                   | ver `messages`                                                                          |
| Resolver        | autor            | `in_progress`                   | `resolution`, `status: resolved`; passa a só de leitura e entra no arquivo              |
| Avaliar         | autor            | `resolved`, ainda sem avaliação | `rating`                                                                                |

Cada transição é um único `findOneAndUpdate` com todas as condições no filtro. Assim, dois pedidos
simultâneos (aceitar duas ofertas ao mesmo tempo, oferecer duas vezes, passar o limite de ofertas)
não deixam o documento num estado inválido: o segundo já não encontra o documento. Por exemplo:

```js
// Oferecer ajuda: aberto, não é o autor, ainda sem oferta sua e menos de 50 ofertas
HelpRequest.findOneAndUpdate(
  {
    _id: requestId,
    status: 'open',
    author: { $ne: me },
    'offers.helper': { $ne: me },
    'offers.49': { $exists: false },
  },
  { $push: { offers: { helper: me, message, status: 'pending' } }, $inc: { offersCount: 1 } },
  { new: true },
)

// Aceitar oferta: só o autor, pedido aberto e oferta pendente
HelpRequest.findOneAndUpdate(
  {
    _id: requestId,
    author: me,
    status: 'open',
    offers: { $elemMatch: { _id: offerId, status: 'pending' } },
  },
  {
    $set: {
      status: 'in_progress',
      acceptedHelper: helperId,
      'offers.$[o].status': 'declined',
      'offers.$[a].status': 'accepted',
    },
  },
  { new: true, arrayFilters: [{ 'o._id': { $ne: offerId } }, { 'a._id': offerId }] },
)
```

`offersCount` é o total de ofertas no array: aceitar uma oferta muda o estado das ofertas mas não o
contador.

**Reabrir** serve para quando o ajudante aceite desaparece: o pedido volta a `open`, as outras
ofertas voltam a `pending` (o autor pode escolher outra) e a do antigo ajudante fica `declined`, por
isso ele não se pode voltar a oferecer. Essa oferta leva também `released: true`, para continuar
recusada se o pedido for reaberto outra vez. As mensagens ficam guardadas; o novo ajudante vê o histórico,
o que lhe dá o contexto do que já foi tentado. O antigo ajudante recebe uma notificação
`request_reopened`.

**Códigos de erro.** Quando o `findOneAndUpdate` devolve `null`, a API lê o pedido (só neste caso,
o caminho normal continua a ser uma escrita) para responder com o código certo:

| Situação                                                         | Resposta |
| ---------------------------------------------------------------- | -------- |
| O pedido (ou a oferta) não existe                                | `404`    |
| Existe, mas o utilizador não pode fazer a ação (não é o autor)   | `403`    |
| Pode, mas o estado já não o permite (já aceite, limite atingido) | `409`    |

Exemplo de um pedido resolvido:

```json
{
  "_id": "6650f1a2c3d4e5f6a7b8c9d0",
  "author": "6650e0000000000000000001",
  "course": "6650c0000000000000000001",
  "uc": "6650d0000000000000000007",
  "topic": { "_id": "6650d1000000000000000003", "name": "Recursividade" },
  "title": "Não percebo recursividade em listas ligadas",
  "description": "Como inverter uma lista ligada de forma recursiva?",
  "status": "resolved",
  "offers": [
    {
      "_id": "6650f2000000000000000001",
      "helper": "6650e0000000000000000002",
      "message": "Posso explicar hoje às 18h",
      "status": "accepted",
      "createdAt": "2026-12-10T15:02:00Z"
    }
  ],
  "offersCount": 1,
  "acceptedHelper": "6650e0000000000000000002",
  "resolution": {
    "answer": "O caso base é a lista vazia ou com um nó; no passo recursivo inverte-se o resto e liga-se o nó atual no fim.",
    "resolvedAt": "2026-12-10T18:40:00Z"
  },
  "rating": {
    "value": "very_useful",
    "comment": "Explicou muito bem",
    "ratedAt": "2026-12-10T18:41:00Z"
  },
  "createdAt": "2026-12-10T14:55:00Z",
  "updatedAt": "2026-12-10T18:41:00Z"
}
```

### `messages`

| Campo     | Tipo     | Regras                           |
| --------- | -------- | -------------------------------- |
| `request` | ObjectId | obrigatório, ref `helprequests`  |
| `author`  | ObjectId | obrigatório, ref `users`         |
| `text`    | string   | obrigatório, 1 a 2000 caracteres |

Só o autor do pedido e o `acceptedHelper` leem e escrevem; a verificação faz-se contra o pedido
(na entrada na sala `request:<id>` do Socket.IO e no `GET` do histórico, #24 e #25). O histórico
carrega-se por páginas, das mais recentes para as mais antigas.

### `notifications`

| Campo       | Tipo     | Regras                                                                               |
| ----------- | -------- | ------------------------------------------------------------------------------------ |
| `recipient` | ObjectId | obrigatório, ref `users`                                                             |
| `type`      | string   | `new_request`, `new_offer`, `offer_accepted`, `request_reopened`, `request_resolved` |
| `request`   | ObjectId | ref `helprequests`                                                                   |
| `actor`     | ObjectId | ref `users`; quem causou o alerta (quem pediu, ofereceu ou aceitou)                  |
| `readAt`    | date     | `null` enquanto não lida                                                             |

Quando é criado um pedido na UC X (#26), a API procura `users` com `skills: X` (exceto o autor),
grava uma notificação para cada um com `insertMany` e emite para as salas `user:<id>` de quem está
ligado. Quem estava offline vê-as ao entrar.

## Embebido ou referenciado

A regra seguida: **embebe-se o que se lê sempre junto com o documento-pai, é limitado em tamanho e
não tem vida própria; referencia-se o que cresce sem limite, é partilhado ou é consultado sozinho.**

| Dados                      | Decisão                   | Porquê                                                                                                                                                                            |
| -------------------------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ofertas no pedido          | **Embebidas**             | Mostram-se sempre com o pedido (wireframe 2), são poucas (uma por pessoa, limite de 50) e aceitar uma oferta altera o pedido e as ofertas ao mesmo tempo: uma só escrita atómica. |
| Resolução e avaliação      | **Embebidas**             | Relação 1:1 com o pedido e pequenas. Ficar no mesmo documento é o que permite o índice de texto incluir a resposta final (#27).                                                   |
| Mensagens do chat          | **Coleção própria**       | Crescem sem limite e um documento MongoDB não passa de 16 MB. Também não queremos carregar o chat inteiro ao listar pedidos; o histórico pagina-se à parte.                       |
| Notificações               | **Coleção própria**       | Pertencem ao destinatário, não ao pedido; consultam-se por utilizador ("as minhas não lidas") e um pedido pode gerar dezenas.                                                     |
| Temas na UC                | **Embebidos**             | Lista curta, sempre lida com a UC (filtros e formulário de criação). Não precisa de coleção.                                                                                      |
| Tema no pedido             | **Cópia `{ _id, name }`** | Um subdocumento não se pode `populate`; a cópia evita ler a UC inteira só pelo nome do tema. Os nomes dos temas quase nunca mudam.                                                |
| Curso no pedido            | **Referência redundante** | A UC já indica o curso, mas guardá-lo no pedido permite filtrar o feed por curso com um índice, sem `$lookup`.                                                                    |
| Autor, ajudante, UC, curso | **Referências**           | São partilhados por muitos documentos e podem mudar (nome do utilizador, perfil). Na listagem faz-se `populate` só dos campos necessários (`name`).                               |
| Competências no utilizador | **Array de referências**  | Poucas por utilizador e precisamos de pesquisar "quem tem a UC X" (índice multikey).                                                                                              |

## Índices

| Coleção         | Índice                                                                                  | Para quê                                                |
| --------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `users`         | `{ email: 1 }` único                                                                    | login e registo sem duplicados                          |
| `users`         | `{ skills: 1 }`                                                                         | alertas: quem domina a UC do novo pedido (#26)          |
| `courses`       | `{ code: 1 }` único                                                                     | seed idempotente (#13)                                  |
| `ucs`           | `{ course: 1, name: 1 }` único                                                          | `GET /api/courses/:id/ucs` e seed sem duplicados        |
| `helprequests`  | `{ status: 1, createdAt: -1 }`                                                          | feed sem filtros, mais recentes primeiro                |
| `helprequests`  | `{ uc: 1, status: 1, createdAt: -1 }`                                                   | feed filtrado por UC (e tema, filtrado depois) e estado |
| `helprequests`  | `{ course: 1, status: 1, createdAt: -1 }`                                               | feed filtrado por curso                                 |
| `helprequests`  | `{ author: 1, createdAt: -1 }`                                                          | "os meus pedidos" e contador do perfil                  |
| `helprequests`  | `{ acceptedHelper: 1, status: 1 }`                                                      | "ajudas dadas" e dúvidas resolvidas no perfil (#12)     |
| `helprequests`  | texto sobre `title` (peso 10), `resolution.answer` (5), `description` (2), em português | arquivo pesquisável (#27)                               |
| `messages`      | `{ request: 1, createdAt: -1 }`                                                         | histórico do chat por páginas                           |
| `notifications` | `{ recipient: 1, readAt: 1, createdAt: -1 }`                                            | lista e contador de não lidas                           |
| `notifications` | `{ createdAt: 1 }` com TTL de 90 dias                                                   | apaga notificações antigas automaticamente              |

Notas:

- Os índices compostos seguem a regra **igualdade → ordenação → intervalo**: primeiro os campos
  filtrados por igualdade (`uc`, `status`), depois o da ordenação (`createdAt`).
- **Índice de texto** (só pode haver um por coleção):

  ```js
  helpRequestSchema.index(
    { title: 'text', 'resolution.answer': 'text', description: 'text' },
    {
      name: 'archive_text',
      default_language: 'portuguese',
      weights: { title: 10, 'resolution.answer': 5, description: 2 },
    },
  )
  ```

  `default_language: 'portuguese'` aplica o stemming e as stop words do português ("listas" e
  "lista" coincidem; "de", "em", "o" ignoram-se). A versão 3 do índice de texto já ignora acentos e
  maiúsculas, por isso "recursão" encontra "recursao". A pesquisa do arquivo junta
  `status: 'resolved'` e ordena por `{ score: { $meta: 'textScore' } }`.

- A paginação do feed começa por `skip`/`limit` (simples e suficiente para o volume do projeto).

## Fora do modelo por agora

Hipóteses que não entram no MVP (#36, #37, #38): pontos de reputação, sessões de estudo em grupo e
integração com o My IPVC/Moodle. Se forem validadas, a reputação pode partir dos `rating` já
guardados nos pedidos, sem mudar o modelo.

## Decisões da revisão

Decididas na revisão do PR #41:

1. **Temas sugeridos:** ficam visíveis a todos logo, marcados como "sugerido", sem moderação no MVP.
2. **UCs comuns a vários cursos** (ex.: Matemática): por agora uma UC pertence a um só curso; se for
   preciso, `course` passa a `courses: ObjectId[]`.
3. **Avaliação:** `useful` / `very_useful` chega; a reputação ainda é uma hipótese (#36).
4. **Retirar uma oferta:** apaga-a com `$pull`, sem histórico.
5. **Curso e ano** obrigatórios no registo; anos de 1 a 3, porque o MVP cobre só licenciaturas.
6. **Reabrir um pedido** em curso (sugestão do André), para quando o ajudante aceite desaparece.
