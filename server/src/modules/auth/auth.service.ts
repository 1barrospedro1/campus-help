import { createHash, randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'
import type { Types } from 'mongoose'
import { sendVerificationEmail } from '../../lib/email.js'
import { HttpError } from '../../lib/http-error.js'
import { signToken } from '../../middleware/auth.js'
import { Course } from '../courses/course.model.js'
import { User } from '../users/user.model.js'

const BCRYPT_COST = 10
const VERIFICATION_HOURS = 24

// Hash de uma password que ninguém tem. O login compara com ele quando o email não existe, para
// demorar o mesmo tempo e não se descobrir que emails têm conta.
const FAKE_HASH = bcrypt.hashSync(randomBytes(16).toString('hex'), BCRYPT_COST)

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex')

type SessionUser = {
  _id: Types.ObjectId
  name: string
  email: string
  emailVerified: boolean
  course: Types.ObjectId
  year: number
}

/** O próprio utilizador. Ao contrário do perfil público, inclui o email e se está confirmado. */
function userDto(u: SessionUser) {
  return {
    id: u._id.toString(),
    name: u.name,
    email: u.email,
    emailVerified: u.emailVerified,
    course: u.course.toString(),
    year: u.year,
  }
}

/** O link leva o token; na base de dados fica só o hash, com prazo. */
function newVerificationToken() {
  const token = randomBytes(32).toString('hex')
  return {
    token,
    stored: {
      hash: sha256(token),
      expiresAt: new Date(Date.now() + VERIFICATION_HOURS * 60 * 60 * 1000),
    },
  }
}

/**
 * Cria a conta e envia o email de confirmação. A sessão começa logo, mas sem confirmar o email
 * não se publica nada (ver requireVerified). Um email repetido dá 409 DUPLICATE pelo índice único.
 */
export async function register(input: {
  name: string
  email: string
  password: string
  course: string
  year: number
}) {
  if (!(await Course.exists({ _id: input.course }))) {
    throw HttpError.validation([{ path: 'body.course', message: 'Curso não encontrado' }])
  }
  const { token, stored } = newVerificationToken()
  const user = await User.create({
    name: input.name,
    email: input.email,
    passwordHash: await bcrypt.hash(input.password, BCRYPT_COST),
    course: input.course,
    year: input.year,
    verificationToken: stored,
  })
  const emailSent = await sendVerificationEmail(user.email, user.name, token)
  return { token: signToken(user._id.toString()), user: userDto(user), emailSent }
}

export async function login(email: string, password: string) {
  const user = await User.findOne({ email }).select('+passwordHash').lean()
  const ok = await bcrypt.compare(password, user?.passwordHash ?? FAKE_HASH)
  if (!user || !ok) throw HttpError.unauthorized('Email ou password errados')
  return { token: signToken(user._id.toString()), user: userDto(user) }
}

export async function getMe(me: Types.ObjectId) {
  const user = await User.findById(me).lean()
  // Token válido de uma conta que já não existe: a sessão tem de acabar.
  if (!user) throw HttpError.unauthorized('Sessão inválida ou expirada. Entra outra vez.')
  return userDto(user)
}

/** O token continua válido até ao fim do prazo: abrir o link duas vezes não dá erro. */
export async function verifyEmail(token: string) {
  const user = await User.findOneAndUpdate(
    {
      'verificationToken.hash': sha256(token),
      'verificationToken.expiresAt': { $gt: new Date() },
    },
    { $set: { emailVerified: true } },
  )
  if (!user) {
    throw new HttpError(
      400,
      'INVALID_TOKEN',
      'Este link não é válido ou já passou do prazo. Entra na tua conta e pede outro.',
    )
  }
}

export async function resendVerification(me: Types.ObjectId) {
  const user = await User.findById(me)
  if (!user) throw HttpError.unauthorized()
  if (user.emailVerified) throw HttpError.conflict('O teu email já está confirmado')
  // As contas de demonstração (#30) usam emails do domínio do IPVC que não existem: nunca se envia
  // nada para elas. Já vêm confirmadas, por isso isto só protege contra uma conta alterada à mão.
  if (user.isDemo) return { emailSent: false }
  const { token, stored } = newVerificationToken()
  await User.updateOne({ _id: me }, { $set: { verificationToken: stored } })
  return { emailSent: await sendVerificationEmail(user.email, user.name, token) }
}
