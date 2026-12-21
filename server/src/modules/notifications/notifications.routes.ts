import { Router } from 'express'
import { z } from 'zod'
import { idParams } from '../../lib/zod.js'
import { currentUserId, requireAuth } from '../../middleware/auth.js'
import { validate } from '../../middleware/validate.js'
import { listNotifications, markAllRead, markRead } from './notifications.service.js'

/** Notificações do utilizador (#26): lista, contador de não lidas e marcar como lidas. */
export const notificationsRouter = Router()
notificationsRouter.use(requireAuth)

const listQuery = z.object({
  unread: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})

notificationsRouter.get('/', validate({ query: listQuery }), async (req, res) => {
  const q = req.query as unknown as z.infer<typeof listQuery>
  res.json(await listNotifications(currentUserId(req), q))
})

notificationsRouter.post('/read-all', async (req, res) => {
  await markAllRead(currentUserId(req))
  res.status(204).end()
})

notificationsRouter.post('/:id/read', validate({ params: idParams }), async (req, res) => {
  await markRead(currentUserId(req), req.params.id as string)
  res.status(204).end()
})
