import { model, Schema, type InferSchemaType } from 'mongoose'

export const REQUEST_STATUS = ['open', 'in_progress', 'resolved'] as const
export const OFFER_STATUS = ['pending', 'accepted', 'declined'] as const
export const RATING_VALUES = ['useful', 'very_useful'] as const
export const MAX_OFFERS = 50

/** Oferta de ajuda, embebida no pedido (#15). */
const offerSchema = new Schema(
  {
    helper: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    message: { type: String, trim: true, maxlength: 500 },
    status: { type: String, enum: OFFER_STATUS, default: 'pending' },
    // Oferta do ajudante que saiu quando o pedido foi reaberto: fica recusada para sempre.
    released: { type: Boolean },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)

/**
 * Pedido de ajuda (coleção `helprequests`, docs/modelo-de-dados.md).
 * As ofertas, a resolução e a avaliação ficam embebidas: cada transição de estado é uma só
 * escrita atómica (ver requests.service.ts).
 */
const helpRequestSchema = new Schema(
  {
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    // Copiado da UC, para filtrar o feed por curso sem $lookup.
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    uc: { type: Schema.Types.ObjectId, ref: 'Uc', required: true },
    // Cópia do tema da UC no momento do pedido.
    topic: {
      type: new Schema({ _id: Schema.Types.ObjectId, name: String }, { _id: false }),
      default: undefined,
    },
    title: { type: String, required: true, trim: true, minlength: 5, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    status: { type: String, enum: REQUEST_STATUS, default: 'open' },
    offers: { type: [offerSchema], default: [] },
    // Total de ofertas no array; só muda com $push/$pull.
    offersCount: { type: Number, default: 0 },
    acceptedHelper: { type: Schema.Types.ObjectId, ref: 'User' },
    resolution: {
      type: new Schema(
        { answer: { type: String, required: true, maxlength: 5000 }, resolvedAt: Date },
        { _id: false },
      ),
      default: undefined,
    },
    rating: {
      type: new Schema(
        {
          value: { type: String, enum: RATING_VALUES, required: true },
          comment: { type: String, maxlength: 500 },
          ratedAt: Date,
        },
        { _id: false },
      ),
      default: undefined,
    },
  },
  { timestamps: true },
)

// Feed: igualdade (status, uc, course) → ordenação (createdAt).
helpRequestSchema.index({ status: 1, createdAt: -1 })
helpRequestSchema.index({ uc: 1, status: 1, createdAt: -1 })
helpRequestSchema.index({ course: 1, status: 1, createdAt: -1 })
// Perfil: os meus pedidos e as ajudas dadas.
helpRequestSchema.index({ author: 1, createdAt: -1 })
helpRequestSchema.index({ acceptedHelper: 1, status: 1 })
// Arquivo pesquisável (#27), em português; ignora acentos e maiúsculas.
helpRequestSchema.index(
  { title: 'text', 'resolution.answer': 'text', description: 'text' },
  {
    name: 'archive_text',
    default_language: 'portuguese',
    weights: { title: 10, 'resolution.answer': 5, description: 2 },
  },
)

export type HelpRequestDoc = InferSchemaType<typeof helpRequestSchema>
export const HelpRequest = model('HelpRequest', helpRequestSchema)
