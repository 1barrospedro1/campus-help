# Convenções da API

Como está organizado o servidor (`server/src`) e as regras comuns a todas as rotas (issue #8).
Os endpoints estão documentados no **Swagger UI**, em `/api/docs` (ver [Documentação](#documentação)).

## Estrutura

```
server/src/
├── index.ts              arranque: liga ao MongoDB e abre a porta
├── app.ts                aplicação Express: segurança, JSON, rotas e erros
├── routes.ts             monta as rotas de cada módulo em /api
├── config/
│   ├── env.ts            variáveis de ambiente, lidas do .env e validadas
│   └── db.ts             ligação ao MongoDB
├── docs/                 documentação OpenAPI e Swagger UI (#17)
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

| Código               | HTTP | Quando                                                  |
| -------------------- | ---- | ------------------------------------------------------- |
| `VALIDATION_ERROR`   | 400  | body, params ou query não passam no schema zod/Mongoose |
| `INVALID_JSON`       | 400  | o corpo não é JSON válido                               |
| `INVALID_ID`         | 400  | id mal formado (ex.: ObjectId inválido)                 |
| `BAD_REQUEST`        | 400  | `HttpError.badRequest()`                                |
| `UNAUTHORIZED`       | 401  | `HttpError.unauthorized()`                              |
| `FORBIDDEN`          | 403  | `HttpError.forbidden()`                                 |
| `NOT_FOUND`          | 404  | `HttpError.notFound()` ou rota inexistente              |
| `CONFLICT`           | 409  | `HttpError.conflict()` (ex.: o estado do pedido mudou)  |
| `EMAIL_NOT_VERIFIED` | 403  | publicar sem ter o email confirmado                     |
| `INVALID_TOKEN`      | 400  | link de confirmação inválido ou fora do prazo           |
| `DUPLICATE`          | 409  | índice único violado (ex.: email já registado)          |
| `PAYLOAD_TOO_LARGE`  | 413  | corpo com mais de 100 KB                                |
| `TOO_MANY_REQUESTS`  | 429  | limite das rotas de autenticação, por IP                |
| `INTERNAL_ERROR`     | 500  | qualquer outro erro; o detalhe só aparece no log        |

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

- **helmet**: cabeçalhos de segurança HTTP. O Swagger UI funciona com a Content-Security-Policy normal.
- **CORS**: só aceita as origens em `CLIENT_URL` (várias separadas por vírgulas).
- **Limite de pedidos**, por IP e em 15 minutos: `authLimiter` no registo e no reenvio do email (100,
  porque uma turma pode partilhar o mesmo IP); `loginLimiter` no login (20, e só contam as tentativas
  falhadas).
- **Corpo JSON** limitado a 100 KB.
- Em produção, `trust proxy` está a 3, os proxies que o Render tem à frente da API, para o limite de
  pedidos ver o IP real de cada pessoa. Como confirmar o número: [`deploy.md`](deploy.md).

## Autenticação

| Método | Rota                            | Auth | O que faz                                                                                 |
| ------ | ------------------------------- | ---- | ----------------------------------------------------------------------------------------- |
| POST   | `/api/auth/register`            | —    | `{ name, email, password, course, year }` → 201 `{ token, user, emailSent }`              |
| POST   | `/api/auth/login`               | —    | `{ email, password }` → `{ token, user }`; 401 se o email ou a password estiverem errados |
| GET    | `/api/auth/me`                  | sim  | `{ id, name, email, emailVerified, course, year }`                                        |
| GET    | `/api/auth/verify?token=...`    | —    | confirma o email; 400 `INVALID_TOKEN` se o link não for válido ou tiver mais de 24 horas  |
| POST   | `/api/auth/resend-verification` | sim  | envia outro link (o anterior deixa de funcionar) → `{ emailSent }`                        |

- Só se aceitam emails `@ipvc.pt` e subdomínios. As passwords têm no mínimo 8 caracteres e ficam em
  bcrypt (custo 10).
- O JWT dura 7 dias, vai no cabeçalho `Authorization: Bearer` e fica no `localStorage` do cliente. É
  mais simples do que um cookie `httpOnly` com o frontend e a API em domínios diferentes, mas um
  script malicioso na página conseguiria lê-lo. O React escapa todo o texto dos utilizadores.
- O `requireAuth` e a ligação Socket.IO confirmam, em cada pedido, que a conta do token ainda
  existe: o token de uma conta apagada deixa de servir logo, sem esperar os 7 dias. Só se aceitam
  tokens assinados com HS256.
- Em produção, a API não arranca sem `JWT_SECRET` ou com um segredo de menos de 32 caracteres.
- Sem o email confirmado, a conta entra e lê, mas publicar um pedido, uma oferta ou um tema dá 403
  `EMAIL_NOT_VERIFIED` (`requireVerified`).
- O email sai pelo Brevo (`BREVO_API_KEY` e `EMAIL_FROM`). Sem essas variáveis `emailSent` é `false`
  e, fora de produção, o link aparece no terminal da API.
- Nunca se envia email para as contas de demonstração (`isDemo`, #30): os endereços
  `demo.*@ipvc.pt` não existem.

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

## Documentação

- **Swagger UI**: <https://campus-help-api.onrender.com/api/docs/>, ou <http://localhost:3000/api/docs/> no
  computador.
- **Especificação OpenAPI 3.1**: `/api/openapi.json`. Pode importar-se no Postman.

Para experimentar as rotas com cadeado, usa `POST /auth/login`, copia o `token` e cola-o em **Authorize**.
Os pedidos são a sério: no endereço do Render mexem nos dados de produção.

A especificação gera-se a partir do código, em `server/src/docs/`:

| O quê                                                      | De onde vem                          |
| ---------------------------------------------------------- | ------------------------------------ |
| caminhos, parâmetros, corpos, cadeados e limite de pedidos | das próprias rotas e dos schemas zod |
| resumos, exemplos e erros de cada rota                     | `operations.ts`                      |
| formato das respostas                                      | `responses.ts`                       |

Ao acrescentar uma rota, descreve-a em `operations.ts` e verifica a resposta em `openapi.test.ts`. Os testes
falham se faltar uma descrição ou se uma resposta não tiver o formato documentado.

## Testes

`npm test`, na raiz, corre os testes da API (Vitest e Supertest), em `server/tests/`. Durante o
desenvolvimento, `npm run test:watch -w server` repete-os a cada alteração.

- `autenticacao.test.ts`: registo, login, confirmação do email e rotas protegidas.
- `pedidos.test.ts`: do pedido ao arquivo, permissões, estados, reabrir e ações ao mesmo tempo.
- `openapi.test.ts`: a documentação bate certo com as rotas e com as respostas da API.

Usam um MongoDB temporário (`mongodb-memory-server`). **Da primeira vez descarrega o MongoDB**, que em
Windows são cerca de 900 MB e pode demorar uns minutos; depois os testes demoram cerca de 10 segundos.

Os testes nunca usam o `server/.env`: não tocam no Atlas nem enviam emails (ver `vitest.config.ts`).
O Socket.IO e o frontend ainda não têm testes automáticos.
