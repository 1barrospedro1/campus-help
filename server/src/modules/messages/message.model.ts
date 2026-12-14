import { model, Schema, type InferSchemaType } from 'mongoose'

/**
 * Mensagem do chat de um pedido (coleção `messages`, #25). Coleção própria porque cresce sem
 * limite; só o autor do pedido e o ajudante aceite leem e escrevem.
 */
const messageSchema = new Schema(
  {
    request: { type: Schema.Types.ObjectId, ref: 'HelpRequest', required: true },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, trim: true, minlength: 1, maxlength: 2000 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)

messageSchema.index({ request: 1, createdAt: -1 })

export type MessageDoc = InferSchemaType<typeof messageSchema>
export const Message = model('Message', messageSchema)
