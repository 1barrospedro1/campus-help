import path from 'node:path'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcryptjs'
import { Types } from 'mongoose'
import { connectDatabase, disconnectDatabase } from '../config/db.js'
import { env } from '../config/env.js'
import { signToken } from '../middleware/auth.js'
import { Course } from '../modules/courses/course.model.js'
import { Uc } from '../modules/courses/uc.model.js'
import { Message } from '../modules/messages/message.model.js'
import { Notification } from '../modules/notifications/notification.model.js'
import { HelpRequest } from '../modules/requests/help-request.model.js'
import { User } from '../modules/users/user.model.js'
import { seedCatalog } from './seed-catalog.js'

/**
 * Dados e contas de demonstração (#30), para a avaliação da Fase 3.
 *
 *   npm run seed:demo -w server
 *
 * Repõe tudo o que é de demonstração: apaga as contas com `isDemo: true` e os pedidos,
 * mensagens e notificações delas, e volta a criá-los. Não toca em contas reais.
 * As contas já vêm com o email confirmado. A password é DEMO_PASSWORD (ou a de omissão).
 */
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'CampusHelp2026'

const people = [
  { key: 'ana', name: 'Ana Ribeiro', year: 1, skills: [] as string[] },
  {
    key: 'bruno',
    name: 'Bruno Costa',
    year: 2,
    skills: ['Algoritmos e Estruturas de Dados', 'Programação Imperativa', 'Matemática Discreta'],
  },
  {
    key: 'carla',
    name: 'Carla Sousa',
    year: 3,
    skills: [
      'Bases de Dados',
      'Desenvolvimento de Aplicações Web',
      'Programação Orientada aos Objetos',
    ],
  },
  {
    key: 'diogo',
    name: 'Diogo Martins',
    year: 3,
    skills: ['Redes de Computadores', 'Sistemas Operativos', 'Segurança de Sistemas e Redes'],
  },
  {
    key: 'eva',
    name: 'Eva Fernandes',
    year: 2,
    skills: ['Análise Matemática', 'Álgebra Linear e Geometria Analítica', 'Estatística'],
  },
  { key: 'filipe', name: 'Filipe Gomes', year: 1, skills: [] as string[] },
] as const

type Key = (typeof people)[number]['key']

type DemoRequest = {
  author: Key
  uc: string
  topic?: string
  title: string
  description: string
  daysAgo: number
  offers?: { helper: Key; message?: string }[]
  accepted?: Key
  chat?: [Key, string][]
  answer?: string
  rating?: { value: 'useful' | 'very_useful'; comment?: string }
}

const requests: DemoRequest[] = [
  // Resolvidos: alimentam o arquivo (#27)
  {
    author: 'ana',
    uc: 'Algoritmos e Estruturas de Dados',
    topic: 'Recursividade',
    title: 'Não percebo recursividade em listas ligadas',
    description:
      'Tenho de inverter uma lista ligada de forma recursiva e fico sempre com o último nó perdido. Qual é o caso base?',
    daysAgo: 12,
    offers: [{ helper: 'bruno', message: 'Já fiz esse exercício, posso explicar.' }],
    accepted: 'bruno',
    chat: [
      ['bruno', 'Olá Ana! Qual é o teu caso base neste momento?'],
      ['ana', 'Paro quando o nó é null.'],
      ['bruno', 'Experimenta parar quando o próximo é null: esse nó passa a ser a nova cabeça.'],
      ['ana', 'Funcionou!! Obrigada 🙌'],
    ],
    answer:
      'O caso base é a lista vazia ou com um só nó (esse nó é a nova cabeça). No passo recursivo inverte-se o resto da lista e liga-se o nó atual no fim: no.next.next = no; no.next = null.',
    rating: { value: 'very_useful', comment: 'Explicou passo a passo.' },
  },
  {
    author: 'filipe',
    uc: 'Bases de Dados',
    topic: 'SQL',
    title: 'Diferença entre LEFT JOIN e INNER JOIN',
    description:
      'Nos exercícios da ficha 4 os resultados dão diferentes e não percebo porquê. Quando devo usar cada um?',
    daysAgo: 9,
    offers: [{ helper: 'carla' }],
    accepted: 'carla',
    chat: [
      ['carla', 'O INNER só devolve as linhas que existem nas duas tabelas.'],
      ['carla', 'O LEFT devolve todas as da esquerda, com NULL onde não há correspondência.'],
    ],
    answer:
      'INNER JOIN devolve só as linhas com correspondência nas duas tabelas. LEFT JOIN devolve todas as linhas da tabela da esquerda e preenche com NULL as colunas da direita quando não há correspondência. Usa LEFT JOIN quando queres, por exemplo, todos os alunos mesmo os que não têm notas.',
    rating: { value: 'useful' },
  },
  {
    author: 'ana',
    uc: 'Análise Matemática',
    topic: 'Limites',
    title: 'Limite com indeterminação 0/0',
    description: 'Como resolvo lim x→0 de sin(x)/x sem usar a regra de L’Hôpital?',
    daysAgo: 7,
    offers: [{ helper: 'eva', message: 'Isso é um limite notável!' }],
    accepted: 'eva',
    answer:
      'É um limite notável: lim x→0 sin(x)/x = 1. Pode justificar-se geometricamente com o círculo trigonométrico e o teorema das funções enquadradas (cos x ≤ sin x / x ≤ 1).',
    rating: { value: 'very_useful' },
  },
  {
    author: 'filipe',
    uc: 'Redes de Computadores',
    topic: 'Endereçamento IP e sub-redes',
    title: 'Como calcular o número de hosts numa sub-rede /26?',
    description: 'No teste vai sair subnetting e ainda me confundo com as máscaras.',
    daysAgo: 5,
    offers: [{ helper: 'diogo' }],
    accepted: 'diogo',
    answer:
      'Uma /26 deixa 32 − 26 = 6 bits para hosts: 2^6 = 64 endereços, menos o de rede e o de broadcast, ou seja 62 hosts. A máscara é 255.255.255.192.',
  },
  // Em curso: com chat
  {
    author: 'ana',
    uc: 'Programação Imperativa',
    topic: 'Ponteiros',
    title: 'Segmentation fault ao usar ponteiros para structs',
    description:
      'O meu programa em C rebenta quando acedo a aluno->nome dentro de uma função. Já fiz malloc, acho eu.',
    daysAgo: 1,
    offers: [{ helper: 'bruno', message: 'Mostra-me o código da função?' }, { helper: 'carla' }],
    accepted: 'bruno',
    chat: [
      ['bruno', 'Estás a passar o ponteiro ou uma cópia da struct?'],
      ['ana', 'Passo struct Aluno a e depois faço &a dentro da função…'],
    ],
  },
  // Abertos: com e sem ofertas
  {
    author: 'filipe',
    uc: 'Sistemas Operativos',
    topic: 'Sincronização',
    title: 'Semáforos vs mutex: qual uso no problema do produtor-consumidor?',
    description: 'Não percebo bem quando preciso de um semáforo de contagem em vez de um mutex.',
    daysAgo: 0,
    offers: [{ helper: 'diogo', message: 'Posso hoje depois das 18h.' }],
  },
  {
    author: 'ana',
    uc: 'Matemática Discreta',
    topic: 'Indução',
    title: 'Prova por indução de uma soma',
    description:
      'Tenho de provar que 1 + 2 + … + n = n(n+1)/2. Não sei como fazer o passo de indução.',
    daysAgo: 0,
  },
  {
    author: 'filipe',
    uc: 'Estatística',
    topic: 'Intervalos de confiança',
    title: 'Quando uso a distribuição t de Student?',
    description: 'Num intervalo de confiança para a média, quando uso a normal e quando uso a t?',
    daysAgo: 2,
    offers: [{ helper: 'eva' }],
  },
  {
    author: 'bruno',
    uc: 'Desenvolvimento de Aplicações Web',
    topic: 'APIs REST',
    title: 'CORS a bloquear o fetch para a minha API',
    description:
      'O frontend em localhost:5173 não consegue chamar a API em localhost:3000. Aparece um erro de CORS na consola.',
    daysAgo: 0,
  },
]

const daysAgo = (d: number, extraMinutes = 0) =>
  new Date(Date.now() - d * 24 * 60 * 60 * 1000 + extraMinutes * 60 * 1000)

export async function seedDemo() {
  await seedCatalog()
  const course = await Course.findOne({ code: 'LEI' }).lean()
  if (!course) throw new Error('O catálogo não tem o curso LEI')
  const ucs = await Uc.find({ course: course._id }).lean()
  const ucByName = new Map(ucs.map((u) => [u.name, u]))
  const ucId = (name: string) => {
    const uc = ucByName.get(name)
    if (!uc) throw new Error(`UC inexistente no catálogo: ${name}`)
    return uc
  }

  // Repor: apagar tudo o que é de demonstração.
  const oldUsers = await User.find({ isDemo: true }).select('_id').lean()
  const oldIds = oldUsers.map((u) => u._id)
  const oldRequests = await HelpRequest.find({ author: { $in: oldIds } })
    .select('_id')
    .lean()
  const oldRequestIds = oldRequests.map((r) => r._id)
  await Promise.all([
    Message.deleteMany({ request: { $in: oldRequestIds } }),
    Notification.deleteMany({
      $or: [{ recipient: { $in: oldIds } }, { request: { $in: oldRequestIds } }],
    }),
  ])
  await HelpRequest.deleteMany({ _id: { $in: oldRequestIds } })
  await User.deleteMany({ _id: { $in: oldIds } })

  // Contas
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10)
  const ids = {} as Record<Key, Types.ObjectId>
  for (const p of people) {
    const user = await User.create({
      name: p.name,
      email: `demo.${p.key}@ipvc.pt`,
      passwordHash,
      course: course._id,
      year: p.year,
      skills: p.skills.map((s) => ucId(s)._id),
      emailVerified: true,
      isDemo: true,
    })
    ids[p.key] = user._id
  }

  // Pedidos
  for (const r of requests) {
    const uc = ucId(r.uc)
    const topic = r.topic ? uc.topics.find((t) => t.name === r.topic) : undefined
    const created = daysAgo(r.daysAgo, -120)
    const offers = (r.offers ?? []).map((o, i) => ({
      _id: new Types.ObjectId(),
      helper: ids[o.helper],
      message: o.message,
      status: r.accepted ? (o.helper === r.accepted ? 'accepted' : 'declined') : 'pending',
      createdAt: daysAgo(r.daysAgo, -100 + i * 5),
    }))
    const resolvedAt = r.answer ? daysAgo(r.daysAgo, 60) : undefined

    const doc = await HelpRequest.create({
      author: ids[r.author],
      course: course._id,
      uc: uc._id,
      topic: topic ? { _id: topic._id, name: topic.name } : undefined,
      title: r.title,
      description: r.description,
      status: r.answer ? 'resolved' : r.accepted ? 'in_progress' : 'open',
      offers,
      offersCount: offers.length,
      acceptedHelper: r.accepted ? ids[r.accepted] : undefined,
      resolution: r.answer ? { answer: r.answer, resolvedAt } : undefined,
      rating: r.rating ? { ...r.rating, ratedAt: resolvedAt } : undefined,
      createdAt: created,
      updatedAt: resolvedAt ?? created,
    })

    if (r.chat) {
      await Message.insertMany(
        r.chat.map(([who, text], i) => ({
          request: doc._id,
          author: ids[who],
          text,
          createdAt: daysAgo(r.daysAgo, -60 + i * 3),
        })),
      )
    }
  }

  return { ids, requests: requests.length }
}

// Quando corre como script: npm run seed:demo -w server
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!env.MONGODB_URI) {
    console.error('MONGODB_URI não está definido no server/.env')
    process.exit(1)
  }
  await connectDatabase(env.MONGODB_URI)
  await Promise.all(
    [Course, Uc, User, HelpRequest, Message, Notification].map((m) => m.syncIndexes()),
  )
  const { ids, requests: n } = await seedDemo()

  console.log(`\nDemonstração reposta: ${people.length} contas e ${n} pedidos.`)
  console.log(`Password de todas as contas: ${DEMO_PASSWORD}\n`)
  for (const p of people) {
    console.log(`  demo.${p.key}@ipvc.pt`.padEnd(26), p.name)
  }
  if (env.JWT_SECRET && env.NODE_ENV !== 'production') {
    console.log('\nTokens para testar a API antes do login (#11), válidos 7 dias:')
    for (const p of people) console.log(`  ${p.key}: ${signToken(ids[p.key].toString())}`)
  }
  await disconnectDatabase()
}
