import { app } from './app.js'
import { connectDatabase, disconnectDatabase } from './db.js'

// Lê o .env local, se existir. Em produção (Render) as variáveis vêm do ambiente.
try {
  process.loadEnvFile()
} catch {
  // sem .env: usa as variáveis do ambiente
}

const port = Number(process.env.PORT ?? 3000)

try {
  await connectDatabase(process.env.MONGODB_URI)
} catch (err) {
  console.error('Não foi possível ligar ao MongoDB:', err instanceof Error ? err.message : err)
  process.exit(1)
}

const server = app.listen(port, () => {
  console.log(`API do Campus Help em http://localhost:${port}`)
})

// Fecha a API e a ligação à base de dados de forma limpa (Ctrl+C ou paragem no Render).
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(() => {
      void disconnectDatabase().finally(() => process.exit(0))
    })
  })
}
