# Deploy

Como a aplicação está publicada (issue #29) e como repetir a configuração.

| Parte           | Serviço                           | Configuração                             | URL                                    |
| --------------- | --------------------------------- | ---------------------------------------- | -------------------------------------- |
| Frontend        | Vercel (plano Hobby)              | `client/vercel.json`                     | <https://campus-help-kappa.vercel.app> |
| API e Socket.IO | Render (plano Free), Frankfurt    | `render.yaml`                            | <https://campus-help-api.onrender.com> |
| Base de dados   | MongoDB Atlas, `campus-help-prod` | [`mongodb-atlas.md`](mongodb-atlas.md)   |                                        |
| Emails          | Brevo                             | variáveis `BREVO_API_KEY` e `EMAIL_FROM` |                                        |

Cada push para a `main` publica sozinho: a Vercel sempre, e o Render só quando muda algo que afeta a
API (`buildFilter` no `render.yaml`).

O repositório tem de ser **público**. No plano gratuito, a Vercel só publica commits de um repositório
privado se o autor for o dono da conta, e os merges dos outros elementos não eram publicados.

## Passos

Por esta ordem, porque cada um precisa de um valor do anterior. As passwords e as chaves escrevem-se
só nos painéis dos serviços, nunca no repositório nem em mensagens de grupo.

### 1. Atlas: utilizador de produção

Em Security → Database Access, criar `campus-help-prod` com password gerada e o privilégio
`readWrite` só em `campus-help-prod`. O URI é igual ao de desenvolvimento, com o utilizador, a
password e o nome da base de dados de produção:

```
mongodb+srv://campus-help-prod:<password>@<cluster>.mongodb.net/campus-help-prod?retryWrites=true&w=majority&appName=campus-help
```

### 2. Brevo: envio de emails

1. Criar conta em [brevo.com](https://www.brevo.com) (plano gratuito, 300 emails por dia) e verificar o
   número de telemóvel: o Brevo exige-o antes do primeiro envio.
2. Em Senders, adicionar um remetente e confirmá-lo pelo email que o Brevo envia. É o `EMAIL_FROM`.
   Como é um Gmail, o Brevo troca o endereço por um `@...brevosend.com` e mantém o nome.
3. Em SMTP & API → API Keys, gerar uma chave de acesso restrito, só com "E-mails transacionais" em
   "Todos". É a `BREVO_API_KEY` (começa por `xkeysib-`). Expira na data escolhida ou após 90 dias sem
   uso.
4. Em Security → Authorized IPs, o bloqueio de IPs desconhecidos tem de estar desligado para as chaves
   de API, porque o Render gratuito não tem IP fixo.

Os emails saem pela API HTTP do Brevo e não por SMTP, porque o Render bloqueia as portas de SMTP no
plano gratuito.

### 3. Render: API

1. Criar conta em [render.com](https://render.com) com o GitHub e dar acesso a este repositório.
2. New → Blueprint, escolher o repositório. O Render lê o `render.yaml` e pede os valores:

   | Variável        | Valor                                                    |
   | --------------- | -------------------------------------------------------- |
   | `MONGODB_URI`   | o URI do passo 1                                         |
   | `BREVO_API_KEY` | a chave do passo 2                                       |
   | `EMAIL_FROM`    | o remetente do passo 2                                   |
   | `CLIENT_URL`    | por agora `http://localhost:5173`; corrige-se no passo 5 |

   O `JWT_SECRET` é gerado pelo Render e o `NODE_ENV` já vem no ficheiro.

3. Quando acabar, `https://<api>.onrender.com/api/health` tem de responder
   `{"status":"ok","database":"connected",...}`.

### 4. Vercel: frontend

1. Criar conta em [vercel.com](https://vercel.com) com o GitHub (plano Hobby).
2. Add New → Project, importar o repositório e, antes de publicar:
   - **Root Directory:** `client`
   - **Environment Variables:** `VITE_API_URL` = o URL do Render, sem barra no fim

O `VITE_API_URL` fica escrito no build: se mudar, é preciso voltar a publicar (Redeploy).

### 5. Ligar os dois

No Render, em Environment, mudar o `CLIENT_URL` para o URL da Vercel. É a origem que o CORS e o
Socket.IO aceitam, e a base do link nos emails de confirmação.

### 6. Dados de demonstração

No computador de quem trata do deploy, criar `server/.env.prod` (está no `.gitignore`):

```
MONGODB_URI=<o URI de produção>
DEMO_PASSWORD=<uma password nova>
```

e correr:

```bash
npm run seed:prod -w server
```

Cria o catálogo, as 6 contas `demo.*` e os pedidos. Volta a correr-se para repor a demonstração, antes
de cada sessão de testes e nunca a meio, porque apaga o que foi feito nos pedidos de demonstração.

O `DEMO_PASSWORD` é obrigatório em produção: a password de omissão está no código, que é público.

## Confirmar que ficou bem

1. Abrir o site e entrar com uma conta `demo.*`: o feed aparece.
2. Recarregar a página em `/perfil`: não dá 404.
3. Em dois browsers, com duas contas, trocar mensagens num pedido: chegam sem recarregar.
4. Criar uma conta com um email `@ipvc.pt` verdadeiro: o email chega e o link confirma a conta. Ver
   também o spam.

5. Confirmar que o limite de pedidos conta cada pessoa, e não os proxies do Render. O cabeçalho
   `RateLimit-Policy` das rotas de autenticação traz em `pk` um código do IP que a API vê, e tem de
   ser igual ao código do teu IP:

   ```bash
   API=https://campus-help-api.onrender.com
   IP=$(curl -4 -s $API/cdn-cgi/trace | sed -n 's/^ip=//p')
   node -p "Buffer.from(crypto.createHash('sha256').update('$IP').digest('hex').slice(0,12)).toString('base64')"
   curl -4 -s -o /dev/null -D - -X POST -H 'Content-Type: application/json' -d '{}' \
     $API/api/auth/register | grep -i ratelimit-policy
   ```

   Se forem diferentes, o Render mudou o número de proxies: acertar o `trust proxy` no
   `server/src/app.ts`. A 23/12/2026 eram 3.

## Limitações do plano gratuito

- O Render adormece a API ao fim de 15 minutos sem tráfego, e o primeiro pedido a seguir demora cerca
  de um minuto. Antes de uma demonstração, abrir o site uns minutos antes.
- As pré-visualizações que a Vercel cria para cada PR abrem, mas a API recusa-as, porque a origem não
  está no `CLIENT_URL`.

## Problemas comuns

| Sintoma                                  | Causa provável                                                                                                    |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| "Sem ligação ao servidor" no site        | `CLIENT_URL` diferente do URL da Vercel, ou `VITE_API_URL` errado no último build                                 |
| O Render não arranca                     | ver os Logs: a API diz que variável falta ou está errada                                                          |
| O registo funciona mas o email não chega | `Brevo respondeu 4xx` nos Logs do Render: chave errada, remetente por confirmar ou IP bloqueado na conta do Brevo |
| `bad auth` ao ligar ao MongoDB           | password errada, ou com caracteres especiais por codificar no URI                                                 |
