import { Types } from 'mongoose'
import { HttpError } from '../../lib/http-error.js'
import { Course } from '../courses/course.model.js'
import { Uc } from '../courses/uc.model.js'
import { HelpRequest } from '../requests/help-request.model.js'
import { User } from './user.model.js'

/**
 * Perfil público (#12): nunca inclui o email, a password nem o estado da confirmação.
 * Os contadores calculam-se a partir dos pedidos (índices author e acceptedHelper+status).
 */
export async function getProfile(userId: string) {
  const user = await User.findById(userId)
    .select('name course year skills createdAt')
    .populate([
      { path: 'course', select: 'code name' },
      { path: 'skills', select: 'name year semester' },
    ])
    .lean()
  if (!user) throw HttpError.notFound('Utilizador não encontrado')

  const [requestsMade, helpsGiven, resolvedHelps] = await Promise.all([
    HelpRequest.countDocuments({ author: user._id }),
    HelpRequest.countDocuments({ acceptedHelper: user._id, status: 'resolved' }),
    HelpRequest.find({ acceptedHelper: user._id, status: 'resolved' })
      .select('title uc resolution.resolvedAt rating.value')
      .sort({ 'resolution.resolvedAt': -1 })
      .limit(10)
      .populate({ path: 'uc', select: 'name' })
      .lean(),
  ])

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- documentos lean com populate
  const course = user.course as any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const skills = user.skills as any[]

  return {
    id: user._id.toString(),
    name: user.name,
    course: course ? { id: course._id.toString(), code: course.code, name: course.name } : null,
    year: user.year,
    skills: skills.map((s) => ({ id: s._id.toString(), name: s.name, year: s.year })),
    stats: { requestsMade, helpsGiven },
    resolvedHelps: resolvedHelps.map((r) => ({
      id: r._id.toString(),
      title: r.title,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      uc: r.uc ? { id: (r.uc as any)._id.toString(), name: (r.uc as any).name } : null,
      rating: r.rating?.value ?? null,
      resolvedAt: r.resolution?.resolvedAt ?? null,
    })),
    createdAt: user.createdAt,
  }
}

/** Edita o curso, o ano e as competências do próprio utilizador. */
export async function updateMyProfile(
  me: Types.ObjectId,
  input: { course?: string; year?: number; skills?: string[] },
) {
  const set: Record<string, unknown> = {}
  const details: { path: string; message: string }[] = []

  if (input.course !== undefined) {
    if (!(await Course.exists({ _id: input.course }))) {
      details.push({ path: 'body.course', message: 'Curso não encontrado' })
    }
    set.course = new Types.ObjectId(input.course)
  }
  if (input.year !== undefined) set.year = input.year
  if (input.skills !== undefined) {
    const unique = [...new Set(input.skills)]
    const found = await Uc.countDocuments({ _id: { $in: unique } })
    if (found !== unique.length) {
      details.push({ path: 'body.skills', message: 'Há UCs que não existem' })
    }
    set.skills = unique.map((id) => new Types.ObjectId(id))
  }
  if (details.length > 0) throw HttpError.badRequest('Dados inválidos', details)

  const updated = await User.findByIdAndUpdate(me, { $set: set }, { runValidators: true })
  if (!updated) throw HttpError.notFound('Utilizador não encontrado')
  return getProfile(me.toString())
}
