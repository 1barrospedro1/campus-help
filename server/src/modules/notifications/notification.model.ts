import { model, Schema, type InferSchemaType } from 'mongoose'

export const NOTIFICATION_TYPES = [
  'new_request',
  'new_offer',
  'offer_accepted',
  'request_reopened',
  'request_resolved',
] as const

/** Alerta para um utilizador (coleção `notifications`, #26). Apagado ao fim de 90 dias. */
const notificationSchema = new Schema(
  {
    recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    request: { type: Schema.Types.ObjectId, ref: 'HelpRequest' },
    actor: { type: Schema.Types.ObjectId, ref: 'User' },
    readAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)

notificationSchema.index({ recipient: 1, readAt: 1, createdAt: -1 })
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 })

export type NotificationType = (typeof NOTIFICATION_TYPES)[number]
export type NotificationDoc = InferSchemaType<typeof notificationSchema>
export const Notification = model('Notification', notificationSchema)
