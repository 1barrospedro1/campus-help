import { Types, type QueryFilter, type UpdateQuery } from 'mongoose'
import { HttpError } from '../../lib/http-error.js'
import { Uc } from '../courses/uc.model.js'
import { Message } from '../messages/message.model.js'
import { Notification } from '../notifications/notification.model.js'
import { notify, notifyNewRequest } from '../notifications/notifications.service.js'
import { emitToAll, emitToUsers, removeUserFromRequest } from '../../realtime/io.js'
import {
  HelpRequest,
  MAX_OFFERS,
  type HelpRequestDoc,
  type REQUEST_STATUS,
} from './help-request.model.js'

type Id = Types.ObjectId
type Status = (typeof REQUEST_STATUS)[number]

// ---------------------------------------------------------------------------------------------
// Respostas (DTO). Os ids saem como texto e as referências como { id, name }.
// ---------------------------------------------------------------------------------------------

type Ref = { _id: Id; name?: string; code?: string } | Id | null | undefined

function ref(r: Ref) {
  if (!r) return null
  if (r instanceof Types.ObjectId) return { id: r.toString() }
  return { id: r._id.toString(), name: r.name, ...(r.code ? { code: r.code } : {}) }
}

const POPULATE = [
  { path: 'author', select: 'name' },
  { path: 'course', select: 'code name' },
  { path: 'uc', select: 'name' },
  { path: 'acceptedHelper', select: 'name' },
  { path: 'offers.helper', select: 'name' },
]

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- documento lean com populate
type Lean = any

function summaryDto(r: Lean) {
  return {
    id: r._id.toString(),
    title: r.title,
    description: r.description.length > 200 ? `${r.description.slice(0, 200)}…` : r.description,
    status: r.status as Status,
    course: ref(r.course),
    uc: ref(r.uc),
    topic: r.topic ? { id: r.topic._id.toString(), name: r.topic.name } : null,
    author: ref(r.author),
    offersCount: r.offersCount as number,
    createdAt: r.createdAt as Date,
  }
}

function detailDto(r: Lean) {
  return {
    ...summaryDto(r),
    description: r.description as string,
    acceptedHelper: ref(r.acceptedHelper),
    offers: (r.offers as Lean[]).map((o) => ({
      id: o._id.toString(),
      helper: ref(o.helper),
      message: o.message ?? null,
      status: o.status,
      createdAt: o.createdAt,
    })),
    resolution: r.resolution ?? null,
    rating: r.rating ?? null,
    updatedAt: r.updatedAt as Date,
  }
}

export type RequestDetail = ReturnType<typeof detailDto>

export async function getRequest(id: string | Id): Promise<RequestDetail> {
  const r = await HelpRequest.findById(id).populate(POPULATE).lean()
  if (!r) throw HttpError.notFound('Pedido não encontrado')
  return detailDto(r)
}

// ---------------------------------------------------------------------------------------------
// Criar, listar, editar, apagar (#14)
// ---------------------------------------------------------------------------------------------

async function resolveUcAndTopic(ucId: string, topicId: string | null | undefined) {
  const uc = await Uc.findById(ucId).lean()
  if (!uc) {
    throw HttpError.validation([{ path: 'body.uc', message: 'UC não encontrada' }])
  }
  if (!topicId) return { uc, topic: undefined }
  const topic = uc.topics.find((t) => t._id.toString() === topicId)
  if (!topic) {
    throw HttpError.validation([
      { path: 'body.topic', message: 'Este tema não pertence à UC escolhida' },
    ])
  }
  return { uc, topic: { _id: topic._id, name: topic.name } }
}

export async function createRequest(
  author: Id,
  input: { uc: string; topic?: string | null; title: string; description: string },
) {
  const { uc, topic } = await resolveUcAndTopic(input.uc, input.topic)
  const created = await HelpRequest.create({
    author,
    course: uc.course,
    uc: uc._id,
    topic,
    title: input.title,
    description: input.description,
  })
  const detail = await getRequest(created._id)
  // Tempo real (#26): o pedido aparece no feed de quem está ligado e nos alertas de quem
  // tem a UC nas competências.
  emitToAll('request:new', { ...detail, offers: undefined })
  void notifyNewRequest(created._id, uc._id, author)
  return detail
}

export type ListQuery = {
  course?: string
  uc?: string
  topic?: string
  status?: Status
  mine?: boolean
  helping?: boolean
  page: number
  limit: number
}

export async function listRequests(me: Id, q: ListQuery) {
  const filter: QueryFilter<HelpRequestDoc> = {}
  if (q.course) filter.course = new Types.ObjectId(q.course)
  if (q.uc) filter.uc = new Types.ObjectId(q.uc)
  if (q.topic) filter['topic._id'] = new Types.ObjectId(q.topic)
  if (q.status) filter.status = q.status
  if (q.mine) filter.author = me
  if (q.helping) filter.acceptedHelper = me

  const [items, total] = await Promise.all([
    HelpRequest.find(filter)
      .select('-offers -resolution -rating')
      .sort({ createdAt: -1 })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit)
      .populate(POPULATE.filter((p) => !p.path.startsWith('offers')))
      .lean(),
    HelpRequest.countDocuments(filter),
  ])

  return {
    items: items.map(summaryDto),
    total,
    page: q.page,
    pages: Math.max(1, Math.ceil(total / q.limit)),
  }
}

export async function updateRequest(
  me: Id,
  id: string,
  input: { title?: string; description?: string; topic?: string | null },
) {
  const set: Record<string, unknown> = {}
  const unset: Record<string, 1> = {}
  if (input.title !== undefined) set.title = input.title
  if (input.description !== undefined) set.description = input.description

  if (input.topic !== undefined) {
    const current = await HelpRequest.findById(id).select('uc').lean()
    if (!current) throw HttpError.notFound('Pedido não encontrado')
    const { topic } = await resolveUcAndTopic(current.uc.toString(), input.topic)
    if (topic) set.topic = topic
    else unset.topic = 1
  }

  const update: UpdateQuery<HelpRequestDoc> = {}
  if (Object.keys(set).length) update.$set = set
  if (Object.keys(unset).length) update.$unset = unset
  await transition(id, me, 'author', { author: me, status: 'open' }, update, {
    forbidden: 'Só o autor pode editar o pedido',
    conflict: 'Só se pode editar um pedido enquanto está aberto',
  })
  return getRequest(id)
}

export async function deleteRequest(me: Id, id: string) {
  const deleted = await HelpRequest.findOneAndDelete({ _id: id, author: me, status: 'open' })
  if (!deleted) {
    await explainFailure(id, me, 'author', {
      forbidden: 'Só o autor pode apagar o pedido',
      conflict: 'Só se pode apagar um pedido enquanto está aberto',
    })
  }
  // Um pedido reaberto já pode ter mensagens e notificações: não ficam órfãs.
  await Promise.all([Message.deleteMany({ request: id }), Notification.deleteMany({ request: id })])
}

// ---------------------------------------------------------------------------------------------
// Transições atómicas e códigos de erro
// ---------------------------------------------------------------------------------------------

type Messages = { forbidden: string; conflict: string; notFound?: string }

/**
 * Aplica uma transição num só findOneAndUpdate, com todas as condições no filtro.
 * Se não encontrar o documento, lê o pedido para responder com o código certo
 * (404 não existe, 403 sem permissão, 409 o estado já não o permite).
 */
async function transition(
  id: string,
  me: Id,
  who: 'author' | 'other',
  conditions: QueryFilter<HelpRequestDoc>,
  update: UpdateQuery<HelpRequestDoc>,
  messages: Messages,
  options: { arrayFilters?: Record<string, unknown>[] } = {},
) {
  const updated = await HelpRequest.findOneAndUpdate({ _id: id, ...conditions }, update, {
    returnDocument: 'after',
    runValidators: true,
    ...options,
  })
  if (updated) return updated
  return explainFailure(id, me, who, messages)
}

async function explainFailure(
  id: string,
  me: Id | undefined,
  who: 'author' | 'other',
  messages: Messages,
): Promise<never> {
  const current = await HelpRequest.findById(id).select('author').lean()
  if (!current) throw HttpError.notFound(messages.notFound ?? 'Pedido não encontrado')
  const isAuthor = me ? current.author.equals(me) : false
  if (who === 'author' && !isAuthor) throw HttpError.forbidden(messages.forbidden)
  if (who === 'other' && isAuthor) throw HttpError.forbidden(messages.forbidden)
  throw HttpError.conflict(messages.conflict)
}

/** Avisa quem está envolvido no pedido de que ele mudou (o frontend volta a pedir o detalhe). */
function emitUpdated(r: {
  _id: Id
  author: Id
  status: string
  offersCount: number
  acceptedHelper?: Id | null
  offers: { helper: Id }[]
}) {
  const people = [
    r.author,
    ...(r.acceptedHelper ? [r.acceptedHelper] : []),
    ...r.offers.map((o) => o.helper),
  ]
  emitToUsers([...new Set(people.map((p) => p.toString()))], 'request:updated', {
    id: r._id.toString(),
    status: r.status,
    offersCount: r.offersCount,
  })
}

// ---------------------------------------------------------------------------------------------
// Ofertas (#15)
// ---------------------------------------------------------------------------------------------

export async function offerHelp(me: Id, id: string, message?: string) {
  const updated = await transition(
    id,
    me,
    'other',
    {
      status: 'open',
      author: { $ne: me },
      'offers.helper': { $ne: me },
      [`offers.${MAX_OFFERS - 1}`]: { $exists: false },
    },
    { $push: { offers: { helper: me, message, status: 'pending' } }, $inc: { offersCount: 1 } },
    {
      forbidden: 'Não podes oferecer ajuda no teu próprio pedido',
      conflict: 'Já te ofereceste, o pedido já não está aberto ou atingiu o limite de ofertas',
    },
  )
  emitUpdated(updated)
  await notify([updated.author], 'new_offer', updated._id, me)
  return getRequest(id)
}

export async function withdrawOffer(me: Id, id: string, offerId: string) {
  const offer = new Types.ObjectId(offerId)
  const updated = await HelpRequest.findOneAndUpdate(
    { _id: id, offers: { $elemMatch: { _id: offer, helper: me, status: 'pending' } } },
    { $pull: { offers: { _id: offer } }, $inc: { offersCount: -1 } },
    { returnDocument: 'after' },
  )
  if (!updated) {
    const current = await HelpRequest.findOne({ _id: id }).select('offers').lean()
    if (!current) throw HttpError.notFound('Pedido não encontrado')
    const o = current.offers.find((x) => x._id.equals(offer))
    if (!o) throw HttpError.notFound('Oferta não encontrada')
    if (!o.helper.equals(me)) throw HttpError.forbidden('Só podes retirar as tuas ofertas')
    throw HttpError.conflict('Esta oferta já foi aceite ou recusada')
  }
  emitUpdated(updated)
  return getRequest(id)
}

export async function acceptOffer(me: Id, id: string, offerId: string) {
  const offer = new Types.ObjectId(offerId)
  const current = await HelpRequest.findById(id).select('offers').lean()
  const helper = current?.offers.find((o) => o._id.equals(offer))?.helper
  if (current && !helper) throw HttpError.notFound('Oferta não encontrada')

  const updated = await transition(
    id,
    me,
    'author',
    { author: me, status: 'open', offers: { $elemMatch: { _id: offer, status: 'pending' } } },
    {
      $set: {
        status: 'in_progress',
        acceptedHelper: helper,
        'offers.$[other].status': 'declined',
        'offers.$[chosen].status': 'accepted',
      },
    },
    {
      forbidden: 'Só o autor pode aceitar ofertas',
      conflict: 'O pedido já não está aberto ou a oferta já não está pendente',
    },
    { arrayFilters: [{ 'other._id': { $ne: offer } }, { 'chosen._id': offer }] },
  )
  emitUpdated(updated)
  if (updated.acceptedHelper) {
    await notify([updated.acceptedHelper], 'offer_accepted', updated._id, me)
  }
  return getRequest(id)
}

// ---------------------------------------------------------------------------------------------
// Reabrir, resolver e avaliar (#16)
// ---------------------------------------------------------------------------------------------

/** O ajudante aceite desapareceu: o pedido volta a aberto e o autor pode escolher outra oferta. */
export async function reopenRequest(me: Id, id: string) {
  const before = await HelpRequest.findById(id).select('acceptedHelper').lean()
  const updated = await transition(
    id,
    me,
    'author',
    { author: me, status: 'in_progress' },
    {
      $set: {
        status: 'open',
        'offers.$[accepted].status': 'declined',
        'offers.$[accepted].released': true,
        'offers.$[declined].status': 'pending',
      },
      $unset: { acceptedHelper: 1 },
    },
    {
      forbidden: 'Só o autor pode reabrir o pedido',
      conflict: 'Só se pode reabrir um pedido em curso',
    },
    {
      arrayFilters: [
        { 'accepted.status': 'accepted' },
        { 'declined.status': 'declined', 'declined.released': { $ne: true } },
      ],
    },
  )
  const former = before?.acceptedHelper
  if (former) {
    removeUserFromRequest(former.toString(), id)
    await notify([former], 'request_reopened', updated._id, me)
  }
  emitUpdated(updated)
  return getRequest(id)
}

export async function resolveRequest(me: Id, id: string, answer: string) {
  const updated = await transition(
    id,
    me,
    'author',
    { author: me, status: 'in_progress' },
    { $set: { status: 'resolved', resolution: { answer, resolvedAt: new Date() } } },
    {
      forbidden: 'Só o autor pode marcar o pedido como resolvido',
      conflict: 'Só se pode resolver um pedido em curso',
    },
  )
  emitUpdated(updated)
  if (updated.acceptedHelper) {
    await notify([updated.acceptedHelper], 'request_resolved', updated._id, me)
  }
  return getRequest(id)
}

export async function rateHelp(
  me: Id,
  id: string,
  input: { value: 'useful' | 'very_useful'; comment?: string },
) {
  await transition(
    id,
    me,
    'author',
    { author: me, status: 'resolved', rating: { $exists: false } },
    { $set: { rating: { ...input, ratedAt: new Date() } } },
    {
      forbidden: 'Só o autor pode avaliar a ajuda',
      conflict: 'O pedido ainda não está resolvido ou já foi avaliado',
    },
  )
  return getRequest(id)
}
