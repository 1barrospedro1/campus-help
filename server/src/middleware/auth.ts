import type { Request, RequestHandler } from 'express'
import jwt from 'jsonwebtoken'
import { Types } from 'mongoose'
import { env } from '../config/env.js'
import { HttpError } from '../lib/http-error.js'
import { User } from '../modules/users/user.model.js'

/**
 * Protege uma rota: exige `Authorization: Bearer <jwt>` assinado com JWT_SECRET e com o id do
 * utilizador em `sub`. Coloca `req.user = { id }` para os handlers.
 * Os tokens são emitidos no registo e no login (modules/auth).
 *
 *   router.post('/', requireAuth, validate({ body }), createRequest)
 */
export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return next(HttpError.unauthorized())
  if (!env.JWT_SECRET) return next(new Error('JWT_SECRET não está definido'))

  try {
    req.user = { id: verifyToken(header.slice('Bearer '.length)) }
  } catch {
    return next(HttpError.unauthorized('Sessão inválida ou expirada. Entra outra vez.'))
  }
  next()
}

/**
 * Valida um JWT e devolve o id do utilizador (`sub`). Lança um erro se for inválido ou expirado.
 * Usado pelo requireAuth e pela autenticação das ligações Socket.IO (#24).
 */
export function verifyToken(token: string): string {
  if (!env.JWT_SECRET) throw new Error('JWT_SECRET não está definido')
  const payload = jwt.verify(token, env.JWT_SECRET)
  const sub = typeof payload === 'object' ? payload.sub : undefined
  if (!sub || !Types.ObjectId.isValid(sub)) throw new Error('Token sem utilizador válido')
  return sub
}

/**
 * Só deixa passar quem já confirmou o email (#10). Usar depois de requireAuth, nas rotas que
 * publicam conteúdo: pedidos, ofertas e temas.
 */
export const requireVerified: RequestHandler = async (req, _res, next) => {
  if (!(await User.exists({ _id: currentUserId(req), emailVerified: true }))) {
    throw new HttpError(403, 'EMAIL_NOT_VERIFIED', 'Confirma primeiro o teu email do IPVC')
  }
  next()
}

/** Id do utilizador autenticado, como ObjectId. Só em rotas com requireAuth. */
export function currentUserId(req: Request): Types.ObjectId {
  if (!req.user) throw HttpError.unauthorized()
  return new Types.ObjectId(req.user.id)
}

/** Assina um token de sessão para um utilizador. */
export function signToken(userId: string, expiresIn: jwt.SignOptions['expiresIn'] = '7d'): string {
  if (!env.JWT_SECRET) throw new Error('JWT_SECRET não está definido')
  return jwt.sign({}, env.JWT_SECRET, { subject: userId, expiresIn })
}
