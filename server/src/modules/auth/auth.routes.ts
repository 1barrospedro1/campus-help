import { Router } from 'express'
import { z } from 'zod'
import { objectId } from '../../lib/zod.js'
import { currentUserId, requireAuth } from '../../middleware/auth.js'
import { authLimiter, loginLimiter } from '../../middleware/rate-limit.js'
import { validate } from '../../middleware/validate.js'
import { getMe, login, register, resendVerification, verifyEmail } from './auth.service.js'

/** Registo (#9), confirmação de email (#10) e login (#11). */
export const authRouter = Router()

// Só emails do IPVC: o domínio principal ou um subdomínio (ex.: estg.ipvc.pt).
const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(120)
  .regex(/^[^\s@]+@([a-z0-9-]+\.)*ipvc\.pt$/, 'Usa o teu email do IPVC (@ipvc.pt)')

// O bcrypt só olha para os primeiros 72 bytes: uma password maior seria cortada sem aviso.
const password = z
  .string()
  .min(8, 'A password tem de ter pelo menos 8 caracteres')
  .refine((v) => Buffer.byteLength(v) <= 72, 'A password é demasiado comprida')

const registerBody = z.object({
  name: z.string().trim().min(2).max(80),
  email,
  password,
  course: objectId,
  year: z.number().int().min(1).max(3),
})

const loginBody = z.object({
  email: z.string().trim().toLowerCase().min(1).max(120),
  password: z.string().min(1).max(200),
})

authRouter.post('/register', authLimiter, validate({ body: registerBody }), async (req, res) => {
  res.status(201).json(await register(req.body))
})

authRouter.post('/login', loginLimiter, validate({ body: loginBody }), async (req, res) => {
  res.json(await login(req.body.email, req.body.password))
})

authRouter.get('/me', requireAuth, async (req, res) => {
  res.json(await getMe(currentUserId(req)))
})

authRouter.get(
  '/verify',
  validate({ query: z.object({ token: z.string().min(1).max(200) }) }),
  async (req, res) => {
    await verifyEmail(req.query.token as string)
    res.json({ verified: true })
  },
)

authRouter.post('/resend-verification', requireAuth, authLimiter, async (req, res) => {
  res.json(await resendVerification(currentUserId(req)))
})
