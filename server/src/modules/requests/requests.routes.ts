import { Router } from 'express'
import { z } from 'zod'
import { idParams, objectId } from '../../lib/zod.js'
import { currentUserId, requireAuth, requireVerified } from '../../middleware/auth.js'
import { validate } from '../../middleware/validate.js'
import { RATING_VALUES, REQUEST_STATUS } from './help-request.model.js'
import {
  acceptOffer,
  createRequest,
  deleteRequest,
  getRequest,
  listRequests,
  offerHelp,
  rateHelp,
  reopenRequest,
  resolveRequest,
  updateRequest,
  withdrawOffer,
  type ListQuery,
} from './requests.service.js'

/**
 * Pedidos de ajuda (#14), ofertas (#15) e resolução (#16). Todas as rotas exigem sessão:
 * a aplicação é só para estudantes do IPVC.
 */
export const requestsRouter = Router()
requestsRouter.use(requireAuth)

const title = z.string().trim().min(5).max(120)
const description = z.string().trim().min(1).max(5000)
const flag = z
  .enum(['true', 'false'])
  .transform((v) => v === 'true')
  .optional()

const createBody = z.object({
  uc: objectId,
  topic: objectId.nullish(),
  title,
  description,
})

const updateBody = z
  .object({
    title: title.optional(),
    description: description.optional(),
    topic: objectId.nullish(),
  })
  .refine((b) => Object.values(b).some((v) => v !== undefined), 'Indica pelo menos um campo')

const listQuery = z.object({
  course: objectId.optional(),
  uc: objectId.optional(),
  topic: objectId.optional(),
  status: z.enum(REQUEST_STATUS).optional(),
  mine: flag,
  helping: flag,
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})

const offerParams = z.object({ id: objectId, offerId: objectId })

const id = (req: { params: Record<string, unknown> }) => req.params.id as string
const offerId = (req: { params: Record<string, unknown> }) => req.params.offerId as string

// #14: criar, listar, ver, editar, apagar
requestsRouter.post('/', requireVerified, validate({ body: createBody }), async (req, res) => {
  res.status(201).json(await createRequest(currentUserId(req), req.body))
})

requestsRouter.get('/', validate({ query: listQuery }), async (req, res) => {
  res.json(await listRequests(currentUserId(req), req.query as unknown as ListQuery))
})

requestsRouter.get('/:id', validate({ params: idParams }), async (req, res) => {
  res.json(await getRequest(id(req)))
})

requestsRouter.patch('/:id', validate({ params: idParams, body: updateBody }), async (req, res) => {
  res.json(await updateRequest(currentUserId(req), id(req), req.body))
})

requestsRouter.delete('/:id', validate({ params: idParams }), async (req, res) => {
  await deleteRequest(currentUserId(req), id(req))
  res.status(204).end()
})

// #15: ofertas
requestsRouter.post(
  '/:id/offers',
  requireVerified,
  validate({
    params: idParams,
    body: z.object({ message: z.string().trim().max(500).optional() }),
  }),
  async (req, res) => {
    res.status(201).json(await offerHelp(currentUserId(req), id(req), req.body.message))
  },
)

requestsRouter.delete(
  '/:id/offers/:offerId',
  validate({ params: offerParams }),
  async (req, res) => {
    res.json(await withdrawOffer(currentUserId(req), id(req), offerId(req)))
  },
)

requestsRouter.post(
  '/:id/offers/:offerId/accept',
  validate({ params: offerParams }),
  async (req, res) => {
    res.json(await acceptOffer(currentUserId(req), id(req), offerId(req)))
  },
)

// #16: reabrir, resolver, avaliar
requestsRouter.post('/:id/reopen', validate({ params: idParams }), async (req, res) => {
  res.json(await reopenRequest(currentUserId(req), id(req)))
})

requestsRouter.post(
  '/:id/resolve',
  validate({ params: idParams, body: z.object({ answer: z.string().trim().min(10).max(5000) }) }),
  async (req, res) => {
    res.json(await resolveRequest(currentUserId(req), id(req), req.body.answer))
  },
)

requestsRouter.post(
  '/:id/rating',
  validate({
    params: idParams,
    body: z.object({
      value: z.enum(RATING_VALUES),
      comment: z.string().trim().max(500).optional(),
    }),
  }),
  async (req, res) => {
    res.json(await rateHelp(currentUserId(req), id(req), req.body))
  },
)
