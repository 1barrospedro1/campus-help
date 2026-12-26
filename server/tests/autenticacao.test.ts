import jwt from 'jsonwebtoken'
import { Types } from 'mongoose'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { env } from '../src/config/env.js'
import { sendVerificationEmail } from '../src/lib/email.js'
import { signToken } from '../src/middleware/auth.js'
import { User } from '../src/models.js'
import { api, criarCatalogo, criarEstudante } from './ajudas.js'

const PASSWORD = 'uma password de teste'
const enviarEmail = vi.mocked(sendVerificationEmail)

let catalogo: Awaited<ReturnType<typeof criarCatalogo>>
beforeAll(async () => {
  catalogo = await criarCatalogo()
})
beforeEach(() => enviarEmail.mockClear())

let n = 0
const novoEmail = () => `estudante${++n}@ipvc.pt`

function registar(dados: Record<string, unknown> = {}) {
  return api()
    .post('/api/auth/register')
    .send({
      name: 'Rita Lopes',
      email: novoEmail(),
      password: PASSWORD,
      course: catalogo.curso._id.toString(),
      year: 1,
      ...dados,
    })
}

const entrar = (email: string, password: string) =>
  api().post('/api/auth/login').send({ email, password })

/** O token do link do último email "enviado". */
const tokenDoEmail = () => enviarEmail.mock.lastCall![2]

describe('registo (#9)', () => {
  it.each(['rita@gmail.com', 'rita@falsoipvc.pt', 'rita@ipvc.pt.exemplo.com', 'rita@ipvc', 'rita'])(
    'recusa o email %s, que não é do IPVC',
    async (email) => {
      const res = await registar({ email })
      expect(res.status).toBe(400)
      expect(res.body.error.code).toBe('VALIDATION_ERROR')
      expect(res.body.error.details[0].path).toBe('body.email')
      expect(enviarEmail).not.toHaveBeenCalled()
    },
  )

  it.each(['rita.aceite@ipvc.pt', 'rita.aceite@estg.ipvc.pt'])('aceita %s', async (email) => {
    const res = await registar({ email })
    expect(res.status).toBe(201)
    expect(res.body.user).toMatchObject({ email, emailVerified: false })
  })

  it('guarda só o hash da password e do token, e nunca os devolve', async () => {
    const res = await registar()
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|verificationToken/)
    const user = await User.findById(res.body.user.id)
      .select('+passwordHash +verificationToken')
      .lean()
    expect(user!.passwordHash).toMatch(/^\$2[aby]\$/)
    expect(user!.verificationToken!.hash).not.toBe(tokenDoEmail())
  })

  it('recusa um email já registado, mesmo com maiúsculas', async () => {
    const email = novoEmail()
    await registar({ email }).expect(201)
    const res = await registar({ email: email.toUpperCase() })
    expect(res.status).toBe(409)
    expect(res.body.error).toMatchObject({ code: 'DUPLICATE', details: [{ path: 'body.email' }] })
  })

  it('recusa uma password curta, uma com mais de 72 bytes e um curso que não existe', async () => {
    await registar({ password: '1234567' }).expect(400)
    await registar({ password: 'ã'.repeat(37) }).expect(400)
    await registar({ course: new Types.ObjectId().toString() }).expect(400)
  })
})

describe('login (#11)', () => {
  it('entra com o email em maiúsculas e com espaços, e o token serve para /auth/me', async () => {
    const email = novoEmail()
    await registar({ email }).expect(201)
    const res = await entrar(`  ${email.toUpperCase()} `, PASSWORD)
    expect(res.status).toBe(200)
    const me = await api().get('/api/auth/me').set('Authorization', `Bearer ${res.body.token}`)
    expect(me.status).toBe(200)
    expect(me.body.email).toBe(email)
  })

  it('responde o mesmo a uma password errada e a um email sem conta', async () => {
    const email = novoEmail()
    await registar({ email }).expect(201)
    const errada = await entrar(email, 'outra password')
    const semConta = await entrar('ninguem@ipvc.pt', PASSWORD)
    expect(errada.status).toBe(401)
    expect(semConta.status).toBe(401)
    expect(semConta.body).toEqual(errada.body)
  })
})

describe('confirmação do email (#10)', () => {
  const abrirLink = (token: string) => api().get('/api/auth/verify').query({ token })

  it('só deixa publicar, oferecer ajuda e sugerir temas depois de confirmar', async () => {
    const { body } = await registar()
    const auth = { Authorization: `Bearer ${body.token}` }
    const uc = catalogo.programacao._id.toString()
    const publicar = () =>
      api()
        .post('/api/requests')
        .set(auth)
        .send({ uc, title: 'Dúvida de teste', description: 'Texto' })

    const antes = await Promise.all([
      publicar(),
      api().post(`/api/requests/${new Types.ObjectId()}/offers`).set(auth).send({}),
      api().post(`/api/ucs/${uc}/topics`).set(auth).send({ name: 'Tema novo' }),
    ])
    for (const res of antes) {
      expect(res.status).toBe(403)
      expect(res.body.error.code).toBe('EMAIL_NOT_VERIFIED')
    }

    await abrirLink(tokenDoEmail()).expect(200)
    await publicar().expect(201)
  })

  it('recusa um link inventado e um link fora do prazo', async () => {
    await abrirLink('inventado').expect(400)

    const { body } = await registar()
    await User.updateOne(
      { _id: body.user.id },
      { $set: { 'verificationToken.expiresAt': new Date(Date.now() - 1000) } },
    )
    const res = await abrirLink(tokenDoEmail())
    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('INVALID_TOKEN')
  })

  it('ao pedir outro email, o link antigo deixa de servir', async () => {
    const { body } = await registar()
    const antigo = tokenDoEmail()
    const reenviar = () =>
      api().post('/api/auth/resend-verification').set('Authorization', `Bearer ${body.token}`)

    await reenviar().expect(200)
    await abrirLink(antigo).expect(400)
    await abrirLink(tokenDoEmail()).expect(200)
    await reenviar().expect(409)
  })

  it('nunca envia emails para uma conta de demonstração', async () => {
    const demo = await criarEstudante('Demo', catalogo.curso._id, {
      isDemo: true,
      emailVerified: false,
    })
    const res = await demo.post('/auth/resend-verification')
    expect(res.body).toEqual({ emailSent: false })
    expect(enviarEmail).not.toHaveBeenCalled()
  })
})

describe('rotas protegidas', () => {
  const id = '65a000000000000000000000'
  it.each([
    ['get', '/auth/me'],
    ['post', '/auth/resend-verification'],
    ['get', '/requests'],
    ['post', '/requests'],
    ['get', `/requests/${id}`],
    ['patch', `/requests/${id}`],
    ['delete', `/requests/${id}`],
    ['post', `/requests/${id}/offers`],
    ['delete', `/requests/${id}/offers/${id}`],
    ['post', `/requests/${id}/offers/${id}/accept`],
    ['post', `/requests/${id}/reopen`],
    ['post', `/requests/${id}/resolve`],
    ['post', `/requests/${id}/rating`],
    ['get', `/requests/${id}/messages`],
    ['post', `/requests/${id}/messages`],
    ['get', '/archive'],
    ['get', '/notifications'],
    ['post', '/notifications/read-all'],
    ['get', '/users/me'],
    ['patch', '/users/me'],
    ['get', `/users/${id}`],
    ['post', `/ucs/${id}/topics`],
  ] as const)('%s %s dá 401 sem sessão', async (metodo, rota) => {
    const res = await api()[metodo](`/api${rota}`)
    expect(res.status).toBe(401)
    expect(res.body.error.code).toBe('UNAUTHORIZED')
  })

  it('recusa tokens inválidos, fora do prazo, com outro segredo ou outro algoritmo', async () => {
    const { id: eu, get } = await criarEstudante('Tiago', catalogo.curso._id)
    await get('/auth/me').expect(200)

    const segredo = env.JWT_SECRET!
    const maus = {
      inventado: 'abc.def.ghi',
      'fora do prazo': signToken(eu, -10),
      'outro segredo': jwt.sign({}, 'outro segredo', { subject: eu }),
      HS512: jwt.sign({}, segredo, { subject: eu, algorithm: 'HS512' }),
      'sem assinatura': jwt.sign({}, '', { subject: eu, algorithm: 'none' }),
    }
    for (const [caso, token] of Object.entries(maus)) {
      const res = await api().get('/api/auth/me').set('Authorization', `Bearer ${token}`)
      expect(res.status, caso).toBe(401)
    }
  })

  it('o token deixa de servir quando a conta é apagada', async () => {
    const { id: eu, get } = await criarEstudante('Vera', catalogo.curso._id)
    await get('/requests').expect(200)
    await User.deleteOne({ _id: eu })
    await get('/requests').expect(401)
  })
})
