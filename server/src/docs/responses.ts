import { z } from 'zod'
import { objectId } from '../lib/zod.js'
import { NOTIFICATION_TYPES } from '../modules/notifications/notification.model.js'
import {
  OFFER_STATUS,
  RATING_VALUES,
  REQUEST_STATUS,
} from '../modules/requests/help-request.model.js'

/**
 * Formato das respostas da API, para a documentação (#17). A API não as usa: quem garante que
 * batem certo com o que ela devolve é o teste openapi.test.ts, que valida respostas reais.
 */
const id = objectId.meta({ examples: ['65a1f0c2b7e4d90012ab34cd'] })
const date = z.iso.datetime().meta({ examples: ['2026-12-23T18:00:00.000Z'] })
const year = z
  .number()
  .int()
  .meta({ examples: [2] })
const count = (example: number) =>
  z
    .number()
    .int()
    .meta({ examples: [example] })
const text = (example: string) => z.string().meta({ examples: [example] })

const person = z.strictObject({ id, name: text('Bruno Costa') })
const courseRef = z.strictObject({ id, code: text('LEI'), name: text('Engenharia Informática') })
const ucRef = z.strictObject({ id, name: text('Programação Imperativa') })
const topicRef = z.strictObject({ id, name: text('Vetores e strings') })
const rating = z.enum(RATING_VALUES)

const Topic = z.strictObject({ ...topicRef.shape, suggested: z.boolean() })
const Course = z.strictObject({ ...courseRef.shape, school: text('ESTG').nullable() })
const Uc = z.strictObject({
  ...ucRef.shape,
  course: id,
  year,
  semester: z.number().int(),
  topics: z.array(Topic),
})

const SessionUser = z.strictObject({
  id,
  name: text('Ana Ribeiro'),
  email: text('demo.ana@ipvc.pt'),
  emailVerified: z.boolean(),
  course: id,
  year,
})
const Session = z.strictObject({ token: text('eyJhbGciOiJIUzI1NiIs…'), user: SessionUser })
const NewAccount = z.strictObject({ ...Session.shape, emailSent: z.boolean() })

const RequestSummary = z.strictObject({
  id,
  title: text('Como comparar duas strings em C?'),
  description: text('Uso if (opcao == "sair"), mas nunca entra no if.'),
  status: z.enum(REQUEST_STATUS),
  course: courseRef.nullable(),
  uc: ucRef.nullable(),
  topic: topicRef.nullable(),
  author: person.nullable(),
  offersCount: count(1),
  createdAt: date,
})
const Offer = z.strictObject({
  id,
  helper: person.nullable(),
  message: text('Já tive esse problema, posso explicar.').nullable(),
  status: z.enum(OFFER_STATUS),
  createdAt: date,
})
const RequestDetail = z.strictObject({
  ...RequestSummary.shape,
  acceptedHelper: person.nullable(),
  offers: z.array(Offer),
  resolution: z
    .strictObject({ answer: text('Usa strcmp(opcao, "sair") == 0.'), resolvedAt: date })
    .nullable(),
  rating: z
    .strictObject({ value: rating, comment: z.string().optional(), ratedAt: date })
    .nullable(),
  updatedAt: date,
})

const page = { total: count(1), page: count(1), pages: count(1) }
const RequestList = z.strictObject({ items: z.array(RequestSummary), ...page })
const ArchiveList = z.strictObject({
  items: z.array(
    z.strictObject({
      id,
      title: text('Como comparar duas strings em C?'),
      description: text('Uso if (opcao == "sair"), mas nunca entra no if.').nullable(),
      answer: text('Usa strcmp(opcao, "sair") == 0.').nullable(),
      course: courseRef.nullable(),
      uc: ucRef.nullable(),
      topic: topicRef.nullable(),
      rating: rating.nullable(),
      resolvedAt: date.nullable(),
      score: z.number().optional().meta({ description: 'Relevância. Só vem quando há `q`.' }),
    }),
  ),
  ...page,
})

const Message = z.strictObject({
  id,
  request: id,
  author: person,
  text: text('Usa strcmp.'),
  createdAt: date,
})
const MessageList = z.strictObject({ items: z.array(Message), hasMore: z.boolean() })

const Profile = z.strictObject({
  id,
  name: text('Bruno Costa'),
  course: courseRef.nullable(),
  year,
  skills: z.array(z.strictObject({ ...ucRef.shape, year })),
  stats: z.strictObject({ requestsMade: count(2), helpsGiven: count(5) }),
  resolvedHelps: z.array(
    z.strictObject({
      id,
      title: text('Como comparar duas strings em C?'),
      uc: ucRef.nullable(),
      rating: rating.nullable(),
      resolvedAt: date.nullable(),
    }),
  ),
  createdAt: date,
})

const NotificationList = z.strictObject({
  items: z.array(
    z.strictObject({
      id,
      type: z.enum(NOTIFICATION_TYPES),
      request: z.strictObject({ id, title: text('Como comparar duas strings em C?') }).nullable(),
      actor: person.nullable(),
      readAt: date.nullable(),
      createdAt: date,
    }),
  ),
  total: count(1),
  unread: count(1),
  page: count(1),
})

const ApiError = z.strictObject({
  error: z.strictObject({
    code: text('VALIDATION_ERROR'),
    message: text('Dados inválidos'),
    details: z
      .array(z.strictObject({ path: text('body.title'), message: z.string() }))
      .optional()
      .meta({ description: 'Um por campo, nos `VALIDATION_ERROR` e nos `DUPLICATE`.' }),
  }),
})

const Health = z.strictObject({
  status: z.enum(['ok', 'degraded']),
  database: text('connected'),
  uptime: count(120),
})

export const responses = {
  ApiError,
  ArchiveList,
  Course,
  CourseList: z.array(Course),
  EmailSent: z.strictObject({ emailSent: z.boolean() }),
  Health,
  Message,
  MessageList,
  NewAccount,
  NotificationList,
  Profile,
  RequestDetail,
  RequestList,
  Session,
  SessionUser,
  Topic,
  Uc,
  UcList: z.array(Uc),
  Verified: z.strictObject({ verified: z.literal(true) }),
}
export type ResponseName = keyof typeof responses
