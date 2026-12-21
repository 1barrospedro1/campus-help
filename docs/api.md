# Convenções da API

Como está organizado o servidor (`server/src`) e as regras comuns a todas as rotas (issue #8).
Os endpoints em si ficam documentados no Swagger (#17).

## Estrutura

```
server/src/
├── index.ts              arranque: liga ao MongoDB e abre a porta
├── app.ts                aplicação Express: segurança, JSON, rotas e erros
├── routes.ts             monta as rotas de cada módulo em /api
├── config/
│   ├── env.ts            variáveis de ambiente, lidas do .env e validadas
│   └── db.ts             ligação ao MongoDB
├── lib/
│   └── http-error.ts     HttpError para lançar erros com código HTTP
├── middleware/
│   ├── error-handler.ts  resposta de erro única para toda a API
│   ├── not-found.ts      404 para rotas que não existem
│   ├── rate-limit.ts     limite de pedidos para as rotas de autenticação
│   └── validate.ts       validação de body, params e query com zod
└── modules/
    └── health/           GET /api/health
```

Cada funcionalidade tem uma pasta em `modules/` com os ficheiros que precisar:

| Ficheiro               | O que tem                                                        |
| ---------------------- | ---------------------------------------------------------------- |
| `<nome>.routes.ts`     | rotas Express, com `validate(...)` e, nas de auth, `authLimiter` |
| `<nome>.schemas.ts`    | schemas zod do que a rota recebe                                 |
| `<nome>.controller.ts` | lê o pedido, chama o service e responde                          |
| `<nome>.service.ts`    | regras de negócio e acesso à base de dados                       |
| `<nome>.model.ts`      | schema e modelo Mongoose (ver `docs/modelo-de-dados.md`)         |

O router do módulo regista-se em `routes.ts`:

```ts
apiRouter.use('/requests', requestsRouter)
```

## Respostas de erro

Todas as respostas de erro têm o mesmo formato:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Dados inválidos", "details": [...] } }
```

| Código              | HTTP | Quando                                                  |
| ------------------- | ---- | ------------------------------------------------------- |
| `VALIDATION_ERROR`  | 400  | body, params ou query não passam no schema zod/Mongoose |
| `INVALID_JSON`      | 400  | o corpo não é JSON válido                               |
| `INVALID_ID`        | 400  | id mal formado (ex.: ObjectId inválido)                 |
| `BAD_REQUEST`       | 400  | `HttpError.badRequest()`                                |
| `UNAUTHORIZED`      | 401  | `HttpError.unauthorized()`                              |
| `FORBIDDEN`         | 403  | `HttpError.forbidden()`                                 |
| `NOT_FOUND`         | 404  | `HttpError.notFound()` ou rota inexistente              |
| `CONFLICT`          | 409  | `HttpError.conflict()` (ex.: o estado do pedido mudou)  |
| `DUPLICATE`         | 409  | índice único violado (ex.: email já registado)          |
| `PAYLOAD_TOO_LARGE` | 413  | corpo com mais de 100 KB                                |
| `TOO_MANY_REQUESTS` | 429  | limite das rotas de autenticação (20 em 15 minutos)     |
| `INTERNAL_ERROR`    | 500  | qualquer outro erro; o detalhe só aparece no log        |

Nos `VALIDATION_ERROR` e nos `DUPLICATE`, `details` é sempre uma lista de `{ path, message }`,
com o caminho do campo (`body.title`, `params.id`, `query.page`) e a mensagem em português, para
o frontend mostrar cada erro junto do campo. A validação lista todos os problemas de uma vez. No
`DUPLICATE`, o caminho é o do campo do índice único no corpo (ex.: `body.email`), e o valor
repetido nunca é devolvido:

```json
{
  "error": {
    "code": "DUPLICATE",
    "message": "Já existe um registo com estes dados",
    "details": [{ "path": "body.email", "message": "Este valor já está registado" }]
  }
}
```

Para responder com um erro, lança-se um `HttpError`; não é preciso `try/catch` nos handlers
`async`, porque o Express 5 encaminha as promessas rejeitadas para o tratador de erros:

```ts
const request = await HelpRequest.findById(id)
if (!request) throw HttpError.notFound('Pedido não encontrado')
```

## Validação

```ts
router.post('/', validate({ body: z.object({ title: z.string().min(5).max(120) }) }), createRequest)
```

Os valores validados substituem os originais (`req.body`, `req.params`, `req.query`), já
convertidos (ex.: `?page=2` passa a número) e com os valores por defeito.

## Segurança

- **helmet**: cabeçalhos de segurança HTTP. Ao montar o Swagger UI (#17) pode ser preciso
  ajustar a Content-Security-Policy nessa rota.
- **CORS**: só aceita as origens em `CLIENT_URL` (várias separadas por vírgulas).
- **Limite de pedidos**: `authLimiter` em cada rota de autenticação (#9, #10, #11).
- **Corpo JSON** limitado a 100 KB.
- Em produção, `trust proxy` está ligado, para o limite de pedidos ver o IP real atrás do proxy
  do Render.

## `GET /api/health`

```json
{ "status": "ok", "database": "connected", "uptime": 42 }
```

| `database`       | HTTP | Significado                                               |
| ---------------- | ---- | --------------------------------------------------------- |
| `connected`      | 200  | ligada ao MongoDB                                         |
| `not_configured` | 200  | sem `MONGODB_URI` (desenvolvimento só com o frontend)     |
| `disconnected`   | 503  | configurada mas sem ligação; o Render deve tentar de novo |
| `connecting`     | 503  | a ligar                                                   |
