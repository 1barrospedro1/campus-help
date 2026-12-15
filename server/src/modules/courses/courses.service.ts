import { Types } from 'mongoose'
import { HttpError } from '../../lib/http-error.js'
import { Course } from './course.model.js'
import { Uc } from './uc.model.js'

// Comparação de nomes de temas sem distinguir maiúsculas nem acentos ("Recursão" = "recursao").
const ptInsensitive = { locale: 'pt', strength: 1 } as const

type TopicLike = { _id: Types.ObjectId; name: string; suggestedBy?: Types.ObjectId | null }
type UcLike = {
  _id: Types.ObjectId
  course: Types.ObjectId
  name: string
  year: number
  semester: number
  topics: TopicLike[]
}

export function topicDto(t: TopicLike) {
  return { id: t._id.toString(), name: t.name, suggested: Boolean(t.suggestedBy) }
}

export function ucDto(uc: UcLike) {
  return {
    id: uc._id.toString(),
    course: uc.course.toString(),
    name: uc.name,
    year: uc.year,
    semester: uc.semester,
    topics: uc.topics.map(topicDto),
  }
}

export async function listCourses() {
  const courses = await Course.find().sort({ name: 1 }).lean()
  return courses.map((c) => ({
    id: c._id.toString(),
    code: c.code,
    name: c.name,
    school: c.school ?? null,
  }))
}

export async function listUcsOfCourse(courseId: string) {
  if (!(await Course.exists({ _id: courseId }))) throw HttpError.notFound('Curso não encontrado')
  const ucs = await Uc.find({ course: courseId }).sort({ year: 1, semester: 1, name: 1 }).lean()
  return ucs.map(ucDto)
}

export async function getUc(ucId: string) {
  const uc = await Uc.findById(ucId).lean()
  if (!uc) throw HttpError.notFound('UC não encontrada')
  return ucDto(uc)
}

/**
 * Sugere um tema novo numa UC. Fica logo visível a todos (sem moderação no MVP).
 * Recusa um nome igual a outro da UC, ignorando maiúsculas e acentos, numa só escrita atómica.
 */
export async function suggestTopic(ucId: string, name: string, userId: Types.ObjectId) {
  const updated = await Uc.findOneAndUpdate(
    { _id: ucId, 'topics.name': { $ne: name } },
    { $push: { topics: { name, suggestedBy: userId } } },
    { returnDocument: 'after', collation: ptInsensitive, runValidators: true },
  ).lean()

  if (!updated) {
    if (!(await Uc.exists({ _id: ucId }))) throw HttpError.notFound('UC não encontrada')
    throw HttpError.conflict('Já existe um tema com este nome nesta UC')
  }
  return topicDto(updated.topics[updated.topics.length - 1]!)
}
