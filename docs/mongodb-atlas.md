# MongoDB Atlas

Configuração da base de dados do Campus Help (issue #5).

## Resumo

|               | Desenvolvimento                    | Produção              |
| ------------- | ---------------------------------- | --------------------- |
| Base de dados | `campus-help-dev`                  | `campus-help-prod`    |
| Utilizador    | `campus-help-dev`                  | `campus-help-prod`    |
| Usado por     | os três elementos, no `.env` local | a API no Render (#29) |

Um só cluster gratuito (M0), com duas bases de dados e um utilizador para cada uma. Assim, as credenciais de desenvolvimento, partilhadas pela equipa, não dão acesso aos dados de produção.

## Passos (feitos uma vez, pelo responsável do #5)

1. **Conta e projeto:** criar conta em [cloud.mongodb.com](https://cloud.mongodb.com) e um projeto chamado `Campus Help`.
2. **Cluster:** criar um cluster **Free (M0)** na AWS, região **Frankfurt (eu-central-1)**, a mesma região a usar no Render, para reduzir a latência. Nome: `campus-help`.
3. **Utilizadores da base de dados** (Security → Database Access):
   - `campus-help-dev`, com password gerada pelo Atlas e o privilégio `readWrite` apenas na base de dados `campus-help-dev`;
   - `campus-help-prod`, igual, mas apenas para `campus-help-prod`.
4. **Acesso de rede** (Security → Network Access): adicionar `0.0.0.0/0`. A equipa trabalha a partir de redes diferentes (casa, eduroam) e o plano gratuito do Render não tem IP fixo. A proteção fica nas passwords fortes e nos privilégios mínimos de cada utilizador.
5. **Equipa:** convidar o André e o Manuel para o projeto no Atlas (Project Access), para poderem consultar os dados.
6. **URI de ligação:** em Connect → Drivers, copiar o URI e acrescentar o nome da base de dados antes do `?`:

   ```
   mongodb+srv://campus-help-dev:<password>@campus-help.xxxxx.mongodb.net/campus-help-dev?retryWrites=true&w=majority&appName=campus-help
   ```

## Partilha das credenciais

- O URI de desenvolvimento é partilhado diretamente entre os três (mensagem privada ou gestor de passwords), **nunca** no repositório, em issues ou em PRs.
- Cada elemento coloca-o no seu `server/.env` (que está no `.gitignore`).
- O URI de produção só é colocado nas variáveis de ambiente do Render.
- Se uma password for exposta, gera-se outra no Atlas e volta a partilhar-se.

## Verificar a ligação

Com o `MONGODB_URI` no `server/.env`, ao correr `npm run dev` deve aparecer no terminal:

```
Ligado ao MongoDB (base de dados "campus-help-dev")
```

Sem `MONGODB_URI`, a API arranca na mesma e avisa que está sem base de dados. Se o URI estiver errado, a API termina com a mensagem de erro do MongoDB.
