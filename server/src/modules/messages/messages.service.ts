import { Types } from 'mongoose'
import { HttpError } from '../../lib/http-error.js'
import { emitToRequest } from '../../realtime/io.js'
import { HelpRequest } from '../requests/help-request.model.js'
import { Message } from './message.model.js'

type Id = Types.ObjectId

/**
 * Só o autor do pedido e o ajudante aceite acedem ao chat (#15, #25).
 * Lê-se o histórico em curso e depois de resolvido; escreve-se só em curso.
 */
export async function chatAccess(requestId: string, me: Id) {
  const r = await HelpRequest.findById(requestId).select('author acceptedHelper status').lean()
  if (!r) throw HttpError.notFound('Pedido não encontrado')
  const isParticipant = r.author.equals(me) || Boolean(r.acceptedHelper?.equals(me))
  if (!isParticipant) {
    throw HttpError.forbidden('Só quem pediu e quem está a ajudar têm acesso ao chat')
  }
  return { status: r.status }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- documento lean com populate
export function messageDto(m: any) {
  return {
    id: m._id.toString(),
    request: m.request.toString(),
    author: m.author?._id
      ? { id: m.author._id.toString(), name: m.author.name }
      : { id: m.author.toString() },
    text: m.text as string,
    createdAt: m.createdAt as Date,
  }
}

/** Histórico por páginas: as `limit` mensagens antes de `before`, em ordem cronológica. */
export async function listMessages(
  requestId: string,
  me: Id,
  q: { before?: string; limit: number },
) {
  await chatAccess(requestId, me)
  const filter: Record<string, unknown> = { request: new Types.ObjectId(requestId) }
  if (q.before) filter.createdAt = { $lt: new Date(q.before) }

  const page = await Message.find(filter)
    .sort({ createdAt: -1 })
    .limit(q.limit + 1)
    .populate({ path: 'author', select: 'name' })
    .lean()

  const hasMore = page.length > q.limit
  return { items: page.slice(0, q.limit).reverse().map(messageDto), hasMore }
}

/** Guarda a mensagem e envia-a para a sala do pedido (evento `message:new`). */
export async function sendMessage(requestId: string, me: Id, text: string) {
  const { status } = await chatAccess(requestId, me)
  if (status !== 'in_progress') {
    throw HttpError.conflict('Só se pode escrever no chat enquanto o pedido está em curso')
  }
  const created = await Message.create({ request: requestId, author: me, text })
  await created.populate({ path: 'author', select: 'name' })
  const dto = messageDto(created.toObject())
  emitToRequest(requestId, 'message:new', dto)
  return dto
}
