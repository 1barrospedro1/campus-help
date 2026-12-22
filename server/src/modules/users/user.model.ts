import { model, Schema, type InferSchemaType } from 'mongoose'

/**
 * Estudante (docs/modelo-de-dados.md, coleção `users`).
 * O registo, a confirmação de email e o login são dos issues #9, #10 e #11;
 * o perfil público e as competências são do #12.
 */
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[^\s@]+@([a-z0-9-]+\.)*ipvc\.pt$/,
    },
    passwordHash: { type: String, required: true, select: false },
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    year: { type: Number, required: true, min: 1, max: 3 },
    // UCs em que o estudante pode ajudar: quem recebe os alertas de novos pedidos (#26).
    skills: {
      type: [{ type: Schema.Types.ObjectId, ref: 'Uc' }],
      default: [],
      validate: {
        validator: (v: unknown[]) => v.length <= 30,
        message: 'No máximo 30 competências',
      },
    },
    emailVerified: { type: Boolean, default: false },
    verificationToken: {
      type: new Schema({ hash: String, expiresAt: Date }, { _id: false }),
      select: false,
    },
    // Contas de demonstração (#30): o seed repõe-nas sem tocar nas outras.
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true },
)

userSchema.index({ skills: 1 })
// Procurar a conta pelo token do link de confirmação (#10).
userSchema.index({ 'verificationToken.hash': 1 }, { sparse: true })

export type UserDoc = InferSchemaType<typeof userSchema>
export const User = model('User', userSchema)
