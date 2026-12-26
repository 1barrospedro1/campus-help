import type { Types } from 'mongoose'
import request from 'supertest'
import { app } from '../src/app.js'
import { signToken } from '../src/middleware/auth.js'
import { Course, Uc, User } from '../src/models.js'

export const api = () => request(app)

let n = 0

/** Um curso com duas UCs, cada uma com um tema. */
export async function criarCatalogo() {
  const curso = await Course.create({ code: `C${++n}`, name: 'Engenharia Informática' })
  const uc = (name: string, topic: string) =>
    Uc.create({ course: curso._id, name, year: 1, semester: 1, topics: [{ name: topic }] })
  const [programacao, redes] = await Promise.all([
    uc('Programação Imperativa', 'Vetores e strings'),
    uc('Redes de Computadores', 'Sub-redes'),
  ])
  return { curso, programacao, redes }
}

type Opcoes = { emailVerified?: boolean; skills?: Types.ObjectId[]; isDemo?: boolean }

/** Cria um estudante na base de dados e devolve-o com a sessão iniciada. */
export async function criarEstudante(nome: string, curso: Types.ObjectId, opcoes: Opcoes = {}) {
  const user = await User.create({
    name: nome,
    email: `${nome.toLowerCase()}.${++n}@ipvc.pt`,
    passwordHash: 'sem-password: estes testes entram com o token',
    course: curso,
    year: 1,
    emailVerified: true,
    ...opcoes,
  })
  const id = user._id.toString()
  const auth = `Bearer ${signToken(id)}`
  type Metodo = 'get' | 'post' | 'patch' | 'delete'
  const pedir = (metodo: Metodo, rota: string, corpo?: object) => {
    const r = api()[metodo](`/api${rota}`).set('Authorization', auth)
    return corpo ? r.send(corpo) : r
  }
  return {
    id,
    email: user.email,
    get: (rota: string) => pedir('get', rota),
    post: (rota: string, corpo: object = {}) => pedir('post', rota, corpo),
    patch: (rota: string, corpo: object) => pedir('patch', rota, corpo),
    delete: (rota: string) => pedir('delete', rota),
  }
}

export type Estudante = Awaited<ReturnType<typeof criarEstudante>>
