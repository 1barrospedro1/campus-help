import { app } from './app.js'

// Lê o .env local, se existir. Em produção (Render) as variáveis vêm do ambiente.
try {
  process.loadEnvFile()
} catch {
  // sem .env: usa as variáveis do ambiente
}

const port = Number(process.env.PORT ?? 3000)

app.listen(port, () => {
  console.log(`API do Campus Help em http://localhost:${port}`)
})
