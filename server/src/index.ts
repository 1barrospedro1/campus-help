import { app } from './app.js'
import { connectDatabase, disconnectDatabase } from './config/db.js'
import { env } from './config/env.js'

try {
  await connectDatabase(env.MONGODB_URI)
} catch (err) {
  console.error('Não foi possível ligar ao MongoDB:', err instanceof Error ? err.message : err)
  process.exit(1)
}

const server = app.listen(env.PORT, () => {
  console.log(`API do Campus Help em http://localhost:${env.PORT}`)
})

// Fecha a API e a ligação à base de dados de forma limpa (Ctrl+C ou paragem no Render).
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(() => {
      void disconnectDatabase().finally(() => process.exit(0))
    })
  })
}
