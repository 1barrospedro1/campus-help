import { Router } from 'express'
import mongoose from 'mongoose'
import { env } from '../../config/env.js'

const states: Record<number, string> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
}

export const healthRouter = Router()

/**
 * Estado da API e da ligação ao MongoDB.
 * 200 quando a base de dados está ligada (ou não está configurada, em desenvolvimento só
 * com o frontend); 503 quando está configurada mas sem ligação, para o Render (#29)
 * perceber que a API não está pronta.
 */
healthRouter.get('/', (_req, res) => {
  const database = env.MONGODB_URI
    ? (states[mongoose.connection.readyState] ?? 'unknown')
    : 'not_configured'
  const ok = database === 'connected' || database === 'not_configured'

  res.status(ok ? 200 : 503).json({
    status: ok ? 'ok' : 'degraded',
    database,
    uptime: Math.round(process.uptime()),
  })
})
