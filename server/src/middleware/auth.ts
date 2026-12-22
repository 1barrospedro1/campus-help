import type { Request, RequestHandler } from 'express'
import jwt from 'jsonwebtoken'
import { Types } from 'mongoose'
import { env } from '../config/env.js'
import { HttpError } from '../lib/http-error.js'
import { User } from '../modules/users/user.model.js'

const SESSION_EXPIRED = 'Sessão inválida ou expirada. Entra outra vez.'

/**
 * Protege uma rota: exige `Authorization: Bearer <jwt>` assinado com JWT_SECRET, com o id do
 * utilizador em `sub` e de uma conta que ainda existe. Coloca `req.user = { id, emailVerified }`
 * para os handlers. Os tokens são emitidos no registo e no login (modules/auth).
 *
 *   router.post('/', requireAuth, validate({ body }), createRequest)
 */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) throw HttpError.unauthorized()
  if (!env.JWT_SECRET) throw new Error('JWT_SECRET não está definido')

  const user = await authenticate(header.slice('Bearer '.length))
  if (!user) throw HttpError.unauthorized(SESSION_EXPIRED)
  req.user = user
  next()
}

/**
 * Valida um JWT e devolve o id do utilizador (`sub`). Lança um erro se for inválido ou expirado.
 * Só aceita HS256, o algoritmo com que o signToken assina.
 */
export function verifyToken(token: string): string {
  if (!env.JWT_SECRET) throw new Error('JWT_SECRET não está definido')
  const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] })
  const sub = typeof payload === 'object' ? payload.sub : undefined
  if (!sub || !Types.ObjectId.isValid(sub)) throw new Error('Token sem utilizador válido')
  return sub
}

/**
 * Valida o token e confirma que a conta ainda existe (um token de uma conta apagada continuava
 * válido até expirar). Devolve null se o token ou a conta não servirem.
 * Usado pelo requireAuth e pela autenticação das ligações Socket.IO (#24).
 */
export async function authenticate(
  token: string,
): Promise<{ id: string; emailVerified: boolean } | null> {
  let id: string
  try {
    id = verifyToken(token)
  } catch {
    return null
  }
  const user = await User.findById(id).select('emailVerified').lean()
  return user ? { id, emailVerified: user.emailVerified } : null
}

/**
 * Só deixa passar quem já confirmou o email (#10). Usar depois de requireAuth, nas rotas que
 * publicam conteúdo: pedidos, ofertas e temas. O requireAuth já leu o estado da conta.
 */
export const requireVerified: RequestHandler = (req, _res, next) => {
  if (!req.user?.emailVerified) {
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
