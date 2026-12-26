import { beforeAll, describe, expect, it, vi } from 'vitest'
import { listRoutes } from '../src/docs/openapi.js'
import { operations } from '../src/docs/operations.js'
import { responses } from '../src/docs/responses.js'
import { sendVerificationEmail } from '../src/lib/email.js'
import { Notification } from '../src/models.js'
import { api, criarCatalogo, criarEstudante, type Estudante } from './ajudas.js'

const rotas = listRoutes()

describe('documentação da API (#17)', () => {
  it('todas as rotas estão descritas, e não há descrições a mais', () => {
    expect(rotas.map((r) => r.key).sort()).toEqual(Object.keys(operations).sort())
  })

  it('publica o Swagger UI em /api/docs e a especificação em /api/openapi.json', async () => {
    const pagina = await api().get('/api/docs/')
    expect(pagina.status).toBe(200)
    expect(pagina.text).toContain('API do Campus Help')
    const { body } = await api().get('/api/openapi.json').expect(200)
    expect(body.openapi).toBe('3.1.0')
    const n = Object.values(body.paths as object).flatMap((p) => Object.keys(p as object)).length
    expect(n).toBe(rotas.length)
  })

  it.each(rotas.map((r) => [r.key, r] as const))('%s: o cadeado bate certo', async (_, rota) => {
    const url = rota.path.replace(/\{\w+\}/g, '65a000000000000000000000')
    const res = await api()[rota.method as 'get'](`/api${url}`)
    if (rota.auth) expect(res.status).toBe(401)
    else expect(res.status).not.toBe(401)
  })

  it('os exemplos dos corpos passam na validação', () => {
    for (const { key, schemas } of rotas) {
      if (!schemas.body) continue
      const { success, error } = schemas.body.safeParse(operations[key]!.example)
      expect(success, `${key}: ${error?.message}`).toBe(true)
    }
  })
})

describe('as respostas têm o formato documentado', () => {
  const vistas = new Set<string>()
  type Resposta = { status: number; body: Record<string, never> }

  /** Confirma o código e o corpo de uma resposta com o que está em operations.ts. */
  async function conferir(key: string, pedido: PromiseLike<Resposta>) {
    const { status, body } = await pedido
    const [esperado, nome] = operations[key]!.ok
    expect(status, `${key}: ${JSON.stringify(body)}`).toBe(esperado)
    if (nome) {
      const { success, error } = responses[nome].safeParse(body)
      expect(success, `${key}: ${error?.message}`).toBe(true)
    }
    vistas.add(key)
    return body as unknown as { id: string; token: string; offers: { id: string }[] }
  }

  let catalogo: Awaited<ReturnType<typeof criarCatalogo>>
  let ana: Estudante
  let bruno: Estudante
  beforeAll(async () => {
    catalogo = await criarCatalogo()
    ana = await criarEstudante('Ana', catalogo.curso._id)
    bruno = await criarEstudante('Bruno', catalogo.curso._id, {
      skills: [catalogo.programacao._id],
    })
  })

  it('em todas as rotas', async () => {
    const curso = catalogo.curso._id.toString()
    const uc = catalogo.programacao._id.toString()
    const topic = catalogo.programacao.topics[0]!._id.toString()
    const email = 'nova.conta@ipvc.pt'
    const password = 'uma password de teste'

    await conferir('GET /health', api().get('/api/health'))
    await conferir('GET /courses', api().get('/api/courses'))
    await conferir('GET /courses/{id}/ucs', api().get(`/api/courses/${curso}/ucs`))
    await conferir('GET /ucs/{id}', api().get(`/api/ucs/${uc}`))

    const conta = { name: 'Nova Conta', email, password, course: curso, year: 1 }
    const { token } = await conferir(
      'POST /auth/register',
      api().post('/api/auth/register').send(conta),
    )
    const sessao = { Authorization: `Bearer ${token}` }
    await conferir(
      'POST /auth/resend-verification',
      api().post('/api/auth/resend-verification').set(sessao),
    )
    const link = vi.mocked(sendVerificationEmail).mock.lastCall![2]
    await conferir('GET /auth/verify', api().get('/api/auth/verify').query({ token: link }))
    await conferir('POST /auth/login', api().post('/api/auth/login').send({ email, password }))
    await conferir('GET /auth/me', api().get('/api/auth/me').set(sessao))

    await conferir('POST /ucs/{id}/topics', ana.post(`/ucs/${uc}/topics`, { name: 'Apontadores' }))
    const novo = { uc, topic, title: 'Como comparar strings?', description: 'Não percebo.' }
    const { id } = await conferir('POST /requests', ana.post('/requests', novo))
    const r = `/requests/${id}`
    await conferir('PATCH /requests/{id}', ana.patch(r, { title: 'Como comparar duas strings?' }))

    // Oferecer, retirar, voltar a oferecer, aceitar e reabrir; quem saiu não volta a ajudar.
    const oferecer = async (quem: Estudante, message?: string) =>
      (
        await conferir('POST /requests/{id}/offers', quem.post(`${r}/offers`, { message }))
      ).offers.at(-1)!.id
    await conferir(
      'DELETE /requests/{id}/offers/{offerId}',
      bruno.delete(`${r}/offers/${await oferecer(bruno)}`),
    )
    const nova = await criarEstudante('Carla', catalogo.curso._id)
    const aceitar = async (oferta: string) =>
      conferir(
        'POST /requests/{id}/offers/{offerId}/accept',
        ana.post(`${r}/offers/${oferta}/accept`),
      )
    await aceitar(await oferecer(nova))
    await conferir('POST /requests/{id}/reopen', ana.post(`${r}/reopen`))
    await aceitar(await oferecer(bruno, 'Posso explicar.'))

    await conferir('POST /requests/{id}/messages', bruno.post(`${r}/messages`, { text: 'Olá!' }))
    await conferir('GET /requests/{id}/messages', ana.get(`${r}/messages`))
    await conferir(
      'POST /requests/{id}/resolve',
      ana.post(`${r}/resolve`, { answer: 'Usa strcmp.' }),
    )
    const nota = { value: 'useful', comment: 'Obrigada!' }
    await conferir('POST /requests/{id}/rating', ana.post(`${r}/rating`, nota))
    await conferir('GET /requests/{id}', ana.get(r))
    await conferir('GET /requests', ana.get('/requests'))
    await conferir('GET /archive', ana.get('/archive'))
    await conferir('GET /archive', ana.get('/archive?q=strings'))

    await conferir('GET /users/me', ana.get('/users/me'))
    await conferir('PATCH /users/me', ana.patch('/users/me', { year: 2, skills: [uc] }))
    await conferir('GET /users/{id}', ana.get(`/users/${bruno.id}`))

    await conferir('GET /notifications', bruno.get('/notifications'))
    const alerta = await Notification.findOne({ recipient: bruno.id }).lean()
    await conferir(
      'POST /notifications/{id}/read',
      bruno.post(`/notifications/${alerta!._id}/read`),
    )
    await conferir('POST /notifications/read-all', bruno.post('/notifications/read-all'))

    const outro = await conferir('POST /requests', ana.post('/requests', { ...novo, topic: null }))
    await conferir('DELETE /requests/{id}', ana.delete(`/requests/${outro.id}`))

    // Se faltar aqui uma rota, a resposta dela não está a ser verificada.
    expect([...vistas].sort()).toEqual(rotas.map((x) => x.key).sort())
  })

  it('e os erros também', async () => {
    const erros = [
      ana.post('/requests', {}),
      ana.get('/requests/65a000000000000000000000'),
      api().get('/api/requests'),
    ]
    for (const { body } of await Promise.all(erros)) {
      expect(responses.ApiError.safeParse(body).success, JSON.stringify(body)).toBe(true)
    }
  })
})
