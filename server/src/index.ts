import { app } from './app.js'
import { connectDatabase, disconnectDatabase } from './config/db.js'
import { env } from './config/env.js'
import { initRealtime } from './realtime/socket.js'

try {
  await connectDatabase(env.MONGODB_URI)
} catch (err) {
  console.error('Não foi possível ligar ao MongoDB:', err instanceof Error ? err.message : err)
  process.exit(1)
}

const server = app.listen(env.PORT, () => {
  console.log(`API do Campus Help em http://localhost:${env.PORT}`)
})

// Socket.IO no mesmo servidor HTTP (#24): chat e alertas em tempo real.
const io = initRealtime(server)

// Fecha a API e a ligação à base de dados de forma limpa (Ctrl+C ou paragem no Render).
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    void io.close()
    server.close(() => {
      void disconnectDatabase().finally(() => process.exit(0))
    })
  })
}
