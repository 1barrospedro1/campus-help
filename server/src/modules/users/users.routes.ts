import { Router } from 'express'
import { z } from 'zod'
import { idParams, objectId } from '../../lib/zod.js'
import { currentUserId, requireAuth } from '../../middleware/auth.js'
import { validate } from '../../middleware/validate.js'
import { getProfile, updateMyProfile } from './users.service.js'

/** Perfil e competências (#12). */
export const usersRouter = Router()
usersRouter.use(requireAuth)

const updateBody = z
  .object({
    course: objectId.optional(),
    year: z.number().int().min(1).max(3).optional(),
    skills: z.array(objectId).max(30).optional(),
  })
  .refine((b) => Object.values(b).some((v) => v !== undefined), 'Indica pelo menos um campo')

// Tem de vir antes de /:id, senão "me" seria lido como um id.
usersRouter.get('/me', async (req, res) => {
  res.json(await getProfile(currentUserId(req).toString()))
})

usersRouter.patch('/me', validate({ body: updateBody }), async (req, res) => {
  res.json(await updateMyProfile(currentUserId(req), req.body))
})

usersRouter.get('/:id', validate({ params: idParams }), async (req, res) => {
  res.json(await getProfile(req.params.id as string))
})
