import { Types } from 'mongoose'
import { HttpError } from '../../lib/http-error.js'
import { emitToUsers } from '../../realtime/io.js'
import { HelpRequest } from '../requests/help-request.model.js'
import { User } from '../users/user.model.js'
import { Notification, type NotificationType } from './notification.model.js'

type Id = Types.ObjectId

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- documento lean com populate
function dto(n: any) {
  return {
    id: n._id.toString(),
    type: n.type as NotificationType,
    request: n.request ? { id: n.request._id.toString(), title: n.request.title } : null,
    actor: n.actor ? { id: n.actor._id.toString(), name: n.actor.name } : null,
    readAt: n.readAt ?? null,
    createdAt: n.createdAt,
  }
}

/**
 * Guarda uma notificação para cada destinatário (para quem está offline) e envia-a em tempo
 * real para a sala `user:<id>` de quem está ligado (evento `notification:new`).
 * Um erro aqui não deve desfazer a ação que o causou: fica só no log.
 */
export async function notify(recipients: Id[], type: NotificationType, request: Id, actor: Id) {
  const unique = [...new Map(recipients.map((r) => [r.toString(), r])).values()].filter(
    (r) => !r.equals(actor),
  )
  if (unique.length === 0) return

  try {
    const created = await Notification.insertMany(
      unique.map((recipient) => ({ recipient, type, request, actor })),
    )
    const [req, who] = await Promise.all([
      HelpRequest.findById(request).select('title').lean(),
      User.findById(actor).select('name').lean(),
    ])
    for (const n of created) {
      emitToUsers([n.recipient.toString()], 'notification:new', {
        ...dto({ ...n.toObject(), request: req, actor: who }),
      })
    }
  } catch (err) {
    console.error('Erro ao criar notificações:', err)
  }
}

/**
 * Avisa quem tem a UC nas competências de que há um pedido novo (#26).
 * É chamada sem await, por isso nunca pode rejeitar: uma promessa rejeitada sem tratamento
 * termina o processo da API.
 */
export async function notifyNewRequest(request: Id, uc: Id, author: Id) {
  try {
    const helpers = await User.find({ skills: uc, _id: { $ne: author } })
      .select('_id')
      .lean()
    await notify(
      helpers.map((h) => h._id),
      'new_request',
      request,
      author,
    )
  } catch (err) {
    console.error('Erro ao avisar quem domina a UC:', err)
  }
}

export async function listNotifications(
  me: Id,
  q: { unread?: boolean; page: number; limit: number },
) {
  const filter = { recipient: me, ...(q.unread ? { readAt: null } : {}) }
  const [items, total, unread] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((q.page - 1) * q.limit)
      .limit(q.limit)
      .populate([
        { path: 'request', select: 'title' },
        { path: 'actor', select: 'name' },
      ])
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: me, readAt: null }),
  ])
  return { items: items.map(dto), total, unread, page: q.page }
}

export async function markRead(me: Id, id: string) {
  const n = await Notification.findOneAndUpdate(
    { _id: id, recipient: me },
    { $set: { readAt: new Date() } },
  )
  if (!n) throw HttpError.notFound('Notificação não encontrada')
}

export async function markAllRead(me: Id) {
  await Notification.updateMany({ recipient: me, readAt: null }, { $set: { readAt: new Date() } })
}
