import { rateLimit } from 'express-rate-limit'
import { env } from '../config/env.js'

const options = {
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  // Nos testes (#31) não se limita, para os testes não dependerem uns dos outros.
  skip: () => env.NODE_ENV === 'test',
  message: {
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Demasiadas tentativas. Tenta outra vez daqui a alguns minutos.',
    },
  },
} as const

/** Limite para o registo e o reenvio do email, contra o abuso do envio de emails. */
export const authLimiter = rateLimit(options)

/**
 * Limite para o login, contra tentativas de adivinhar passwords. Só contam as falhadas: na escola
 * muita gente partilha o mesmo IP, e os logins certos não podem bloquear os outros.
 */
export const loginLimiter = rateLimit({ ...options, skipSuccessfulRequests: true })
