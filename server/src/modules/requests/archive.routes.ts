import { Router } from 'express'
import { Types, type QueryFilter } from 'mongoose'
import { z } from 'zod'
import { objectId } from '../../lib/zod.js'
import { requireAuth } from '../../middleware/auth.js'
import { validate } from '../../middleware/validate.js'
import { HelpRequest, type HelpRequestDoc } from './help-request.model.js'

/**
 * Arquivo pesquisável de dúvidas resolvidas (#27).
 * Usa o índice de texto `archive_text` (título, resposta final e descrição, em português):
 * ignora acentos e maiúsculas e reduz as palavras à raiz ("listas" encontra "lista").
 * Sem `q`, lista as resolvidas mais recentes.
 */
export const archiveRouter = Router()
archiveRouter.use(requireAuth)

const query = z.object({
  q: z.string().trim().max(200).optional(),
  course: objectId.optional(),
  uc: objectId.optional(),
  topic: objectId.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})

const excerpt = (s: string | undefined, n = 300) =>
  !s ? null : s.length > n ? `${s.slice(0, n)}…` : s

archiveRouter.get('/', validate({ query }), async (req, res) => {
  const q = req.query as unknown as z.infer<typeof query>
  const filter: QueryFilter<HelpRequestDoc> = { status: 'resolved' }
  if (q.course) filter.course = new Types.ObjectId(q.course)
  if (q.uc) filter.uc = new Types.ObjectId(q.uc)
  if (q.topic) filter['topic._id'] = new Types.ObjectId(q.topic)
  if (q.q) filter.$text = { $search: q.q }

  const find = HelpRequest.find(filter, q.q ? { score: { $meta: 'textScore' } } : {})
    .select('title description uc course topic resolution rating createdAt')
    .sort(q.q ? { score: { $meta: 'textScore' } } : { 'resolution.resolvedAt': -1 })
    .skip((q.page - 1) * q.limit)
    .limit(q.limit)
    .populate([
      { path: 'uc', select: 'name' },
      { path: 'course', select: 'code name' },
    ])
    .lean()

  const [items, total] = await Promise.all([find, HelpRequest.countDocuments(filter)])

  res.json({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- documentos lean com populate
    items: items.map((r: any) => ({
      id: r._id.toString(),
      title: r.title,
      description: excerpt(r.description, 200),
      answer: excerpt(r.resolution?.answer),
      course: r.course
        ? { id: r.course._id.toString(), code: r.course.code, name: r.course.name }
        : null,
      uc: r.uc ? { id: r.uc._id.toString(), name: r.uc.name } : null,
      topic: r.topic ? { id: r.topic._id.toString(), name: r.topic.name } : null,
      rating: r.rating?.value ?? null,
      resolvedAt: r.resolution?.resolvedAt ?? null,
      ...(q.q ? { score: r.score } : {}),
    })),
    total,
    page: q.page,
    pages: Math.max(1, Math.ceil(total / q.limit)),
  })
})
