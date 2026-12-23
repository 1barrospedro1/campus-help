import { Types } from 'mongoose'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { HelpRequest, Message, Notification } from '../src/models.js'
import type { NotificationType } from '../src/modules/notifications/notification.model.js'
import { criarCatalogo, criarEstudante, type Estudante } from './ajudas.js'

const RESPOSTA = 'Usa strcmp para comparar o texto de duas strings.'

let catalogo: Awaited<ReturnType<typeof criarCatalogo>>
let ana: Estudante // pede ajuda
let bruno: Estudante // domina Programação Imperativa
let carla: Estudante
let diogo: Estudante

beforeAll(async () => {
  catalogo = await criarCatalogo()
  const curso = catalogo.curso._id
  ;[ana, bruno, carla, diogo] = await Promise.all([
    criarEstudante('Ana', curso),
    criarEstudante('Bruno', curso, { skills: [catalogo.programacao._id] }),
    criarEstudante('Carla', curso),
    criarEstudante('Diogo', curso),
  ])
})

let id: string // o pedido de cada teste, publicado pela Ana

const dados = (extra: object = {}) => ({
  uc: catalogo.programacao._id.toString(),
  title: 'Como comparar duas strings?',
  description: 'O operador == nunca dá verdadeiro.',
  ...extra,
})

beforeEach(async () => {
  const res = await ana.post('/requests', dados()).expect(201)
  id = res.body.id
})

/** Oferece ajuda e devolve o id da oferta. */
async function oferecer(quem: Estudante): Promise<string> {
  const res = await quem.post(`/requests/${id}/offers`).expect(201)
  return res.body.offers.find((o: { helper: { id: string } }) => o.helper.id === quem.id).id
}
const aceitar = (oferta: string, quem = ana) => quem.post(`/requests/${id}/offers/${oferta}/accept`)
const resolver = (quem = ana) => quem.post(`/requests/${id}/resolve`, { answer: RESPOSTA })
const avaliar = (quem = ana) => quem.post(`/requests/${id}/rating`, { value: 'very_useful' })
const reabrir = (quem = ana) => quem.post(`/requests/${id}/reopen`)
const escrever = (quem: Estudante) => quem.post(`/requests/${id}/messages`, { text: 'Olá!' })

/** O estado de cada oferta do pedido, pelo nome de quem ofereceu. */
async function ofertas(): Promise<Record<string, string>> {
  const { body } = await ana.get(`/requests/${id}`).expect(200)
  return Object.fromEntries(
    body.offers.map((o: { helper: { name: string }; status: string }) => [o.helper.name, o.status]),
  )
}

describe('do pedido ao arquivo (#14, #15, #16, #27)', () => {
  it('pedir → oferecer → aceitar → conversar → resolver → avaliar → encontrar', async () => {
    const doBruno = await oferecer(bruno)
    await oferecer(carla)

    const aceite = await aceitar(doBruno).expect(200)
    expect(aceite.body).toMatchObject({ status: 'in_progress', acceptedHelper: { id: bruno.id } })
    expect(await ofertas()).toEqual({ Bruno: 'accepted', Carla: 'declined' })

    await escrever(bruno).expect(201)
    await escrever(ana).expect(201)

    // Enquanto não está resolvido, não aparece no arquivo.
    const arquivo = async () => (await carla.get('/archive?q=comparar')).body.items
    const noArquivo = async () => (await arquivo()).some((p: { id: string }) => p.id === id)
    expect(await noArquivo()).toBe(false)

    await resolver().expect(200)
    const final = await avaliar().expect(200)
    expect(final.body).toMatchObject({
      status: 'resolved',
      resolution: { answer: RESPOSTA },
      rating: { value: 'very_useful' },
    })
    expect(await noArquivo()).toBe(true)

    // Depois de resolvido, o chat fica só de leitura.
    await escrever(ana).expect(409)
    const chat = await bruno.get(`/requests/${id}/messages`).expect(200)
    expect(chat.body.items).toHaveLength(2)
  })

  it('avisa quem domina a UC, o autor e o ajudante, e mais ninguém (#26)', async () => {
    const avisados = async (type: NotificationType) =>
      (await Notification.find({ request: id, type }).lean()).map((a) => a.recipient.toString())

    // Este aviso é criado depois de a API responder.
    await vi.waitFor(async () => expect(await avisados('new_request')).toEqual([bruno.id]))
    await aceitar(await oferecer(bruno)).expect(200)
    await resolver().expect(200)
    expect(await avisados('new_offer')).toEqual([ana.id])
    expect(await avisados('offer_accepted')).toEqual([bruno.id])
    expect(await avisados('request_resolved')).toEqual([bruno.id])
  })
})

describe('permissões', () => {
  it('só o autor edita e apaga o pedido', async () => {
    await bruno.patch(`/requests/${id}`, { title: 'Título trocado' }).expect(403)
    await bruno.delete(`/requests/${id}`).expect(403)
    await ana.patch(`/requests/${id}`, { title: 'Título corrigido' }).expect(200)
    await ana.delete(`/requests/${id}`).expect(204)
    await ana.get(`/requests/${id}`).expect(404)
  })

  it('só o autor aceita, reabre, resolve e avalia; nem o ajudante o pode fazer', async () => {
    const oferta = await oferecer(bruno)
    await aceitar(oferta, bruno).expect(403)
    await aceitar(oferta).expect(200)
    for (const quem of [bruno, carla]) {
      await reabrir(quem).expect(403)
      await resolver(quem).expect(403)
    }
    await resolver().expect(200)
    await avaliar(bruno).expect(403)
  })

  it('ninguém se oferece no próprio pedido nem retira a oferta de outra pessoa', async () => {
    await ana.post(`/requests/${id}/offers`).expect(403)
    const oferta = await oferecer(bruno)
    await carla.delete(`/requests/${id}/offers/${oferta}`).expect(403)
    await bruno.delete(`/requests/${id}/offers/${oferta}`).expect(200)
    expect(await ofertas()).toEqual({})
  })

  it('só o autor e o ajudante aceite leem e escrevem no chat', async () => {
    const oferta = await oferecer(bruno)
    await oferecer(carla)
    await bruno.get(`/requests/${id}/messages`).expect(403)
    await aceitar(oferta).expect(200)
    for (const fora of [carla, diogo]) {
      await fora.get(`/requests/${id}/messages`).expect(403)
      await escrever(fora).expect(403)
    }
    await bruno.get(`/requests/${id}/messages`).expect(200)
  })

  it('o perfil de outra pessoa não mostra o email', async () => {
    const res = await bruno.get(`/users/${ana.id}`).expect(200)
    expect(JSON.stringify(res.body)).not.toContain(ana.email)
  })
})

describe('estados do pedido', () => {
  it('um pedido aberto não se resolve, não se avalia nem se reabre', async () => {
    await resolver().expect(409)
    await avaliar().expect(409)
    await reabrir().expect(409)
  })

  it('um pedido em curso não se edita, não se apaga nem recebe ofertas', async () => {
    const oferta = await oferecer(bruno)
    await aceitar(oferta).expect(200)
    await ana.patch(`/requests/${id}`, { title: 'Título novo' }).expect(409)
    await ana.delete(`/requests/${id}`).expect(409)
    await carla.post(`/requests/${id}/offers`).expect(409)
    await bruno.delete(`/requests/${id}/offers/${oferta}`).expect(409)
    await aceitar(oferta).expect(409)
  })

  it('um pedido resolvido não volta atrás e só se avalia uma vez', async () => {
    await aceitar(await oferecer(bruno)).expect(200)
    await resolver().expect(200)
    await resolver().expect(409)
    await reabrir().expect(409)
    await avaliar().expect(200)
    await avaliar().expect(409)
  })

  it('ao reabrir, quem saiu não volta a poder ser aceite, nem à segunda vez', async () => {
    const doBruno = await oferecer(bruno)
    const daCarla = await oferecer(carla)
    await oferecer(diogo)

    await aceitar(doBruno).expect(200)
    await escrever(bruno).expect(201)
    const reaberto = await reabrir().expect(200)
    expect(reaberto.body).toMatchObject({ status: 'open', acceptedHelper: null })
    expect(await ofertas()).toEqual({ Bruno: 'declined', Carla: 'pending', Diogo: 'pending' })
    await bruno.get(`/requests/${id}/messages`).expect(403)
    await bruno.post(`/requests/${id}/offers`).expect(409)

    await aceitar(daCarla).expect(200)
    await reabrir().expect(200)
    expect(await ofertas()).toEqual({ Bruno: 'declined', Carla: 'declined', Diogo: 'pending' })
  })

  it('apagar um pedido reaberto apaga também as mensagens e os alertas', async () => {
    await aceitar(await oferecer(bruno)).expect(200)
    await escrever(bruno).expect(201)
    await reabrir().expect(200)
    // O aviso de pedido novo é criado depois da resposta: espera-se por ele antes de apagar.
    await vi.waitFor(async () =>
      expect(await Notification.exists({ request: id, type: 'new_request' })).toBeTruthy(),
    )
    await ana.delete(`/requests/${id}`).expect(204)
    expect(await Message.countDocuments({ request: id })).toBe(0)
    expect(await Notification.countDocuments({ request: id })).toBe(0)
  })
})

describe('ao mesmo tempo', () => {
  it('aceitar duas ofertas: só uma fica aceite', async () => {
    const duas = [await oferecer(bruno), await oferecer(carla)]
    const respostas = await Promise.all(duas.map((o) => aceitar(o)))
    expect(respostas.map((r) => r.status).sort()).toEqual([200, 409])
    expect(Object.values(await ofertas()).sort()).toEqual(['accepted', 'declined'])
  })

  it('a mesma pessoa a oferecer-se várias vezes: fica só uma oferta', async () => {
    const respostas = await Promise.all(
      Array.from({ length: 5 }, () => bruno.post(`/requests/${id}/offers`)),
    )
    expect(respostas.filter((r) => r.status === 201)).toHaveLength(1)
    const pedido = await HelpRequest.findById(id).lean()
    expect(pedido!.offers).toHaveLength(1)
    expect(pedido!.offersCount).toBe(1)
  })
})

describe('dados inválidos', () => {
  it('recusa uma UC que não existe e um tema de outra UC', async () => {
    const semUc = await ana.post('/requests', dados({ uc: new Types.ObjectId().toString() }))
    expect(semUc.status).toBe(400)
    const topic = catalogo.redes.topics[0]!._id.toString()
    const outroTema = await ana.post('/requests', dados({ topic }))
    expect(outroTema.status).toBe(400)
    expect(outroTema.body.error.details[0].path).toBe('body.topic')
  })

  it('recusa um título curto, uma resposta final curta e um id mal formado', async () => {
    await ana.post('/requests', dados({ title: 'Olá' })).expect(400)
    await aceitar(await oferecer(bruno)).expect(200)
    await ana.post(`/requests/${id}/resolve`, { answer: 'ok' }).expect(400)
    await ana.get('/requests/abc').expect(400)
    await ana.get(`/requests/${new Types.ObjectId()}`).expect(404)
  })
})
