import { rateLimit } from 'express-rate-limit'
import { env } from '../config/env.js'

/**
 * Limite de pedidos para as rotas de autenticação (registo, login, reenvio do email),
 * contra tentativas de adivinhar passwords e abuso do envio de emails.
 * Aplicar em cada rota de auth (issues #9, #10 e #11):
 *
 *   router.post('/login', authLimiter, validate({ body: loginSchema }), login)
 */
export const authLimiter = rateLimit({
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
})
