import { Router } from 'express'
import { z } from 'zod'
import { idParams } from '../../lib/zod.js'
import { currentUserId, requireAuth } from '../../middleware/auth.js'
import { validate } from '../../middleware/validate.js'
import { listMessages, sendMessage } from './messages.service.js'

/**
 * Chat de um pedido (#25), montado em /api/requests/:id/messages.
 * O histórico carrega-se por aqui ao abrir o pedido; as mensagens novas chegam pelo Socket.IO.
 * O POST existe como alternativa ao evento `message:send` (ex.: testes, sem ligação em tempo real).
 */
export const messagesRouter = Router({ mergeParams: true })
messagesRouter.use(requireAuth)

const listQuery = z.object({
  before: z.iso.datetime().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
})

const text = z.string().trim().min(1).max(2000)

messagesRouter.get('/', validate({ params: idParams, query: listQuery }), async (req, res) => {
  const q = req.query as unknown as z.infer<typeof listQuery>
  res.json(await listMessages(req.params.id as string, currentUserId(req), q))
})

messagesRouter.post(
  '/',
  validate({ params: idParams, body: z.object({ text }) }),
  async (req, res) => {
    res
      .status(201)
      .json(await sendMessage(req.params.id as string, currentUserId(req), req.body.text))
  },
)

export const messageTextSchema = text
