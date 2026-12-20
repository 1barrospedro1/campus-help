import { Router } from 'express'
import { z } from 'zod'
import { idParams } from '../../lib/zod.js'
import { currentUserId, requireAuth, requireVerified } from '../../middleware/auth.js'
import { validate } from '../../middleware/validate.js'
import { getUc, listCourses, listUcsOfCourse, suggestTopic } from './courses.service.js'

/** Catálogo (#13): cursos, UCs e temas, para os filtros, o registo e as competências. */
export const coursesRouter = Router()

coursesRouter.get('/', async (_req, res) => {
  res.json(await listCourses())
})

coursesRouter.get('/:id/ucs', validate({ params: idParams }), async (req, res) => {
  res.json(await listUcsOfCourse(req.params.id as string))
})

export const ucsRouter = Router()

ucsRouter.get('/:id', validate({ params: idParams }), async (req, res) => {
  res.json(await getUc(req.params.id as string))
})

const topicBody = z.object({ name: z.string().trim().min(2).max(60) })

ucsRouter.post(
  '/:id/topics',
  requireAuth,
  requireVerified,
  validate({ params: idParams, body: topicBody }),
  async (req, res) => {
    const topic = await suggestTopic(req.params.id as string, req.body.name, currentUserId(req))
    res.status(201).json(topic)
  },
)
