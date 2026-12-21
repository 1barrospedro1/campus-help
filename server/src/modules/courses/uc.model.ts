import { model, Schema, type InferSchemaType } from 'mongoose'

/**
 * Tema de uma UC (subdocumento com _id próprio). Os da lista inicial não têm `suggestedBy`;
 * os sugeridos por estudantes ficam logo visíveis e o frontend marca-os como "sugerido".
 */
const topicSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    suggestedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)

/** Unidade curricular de um curso (coleção `ucs`), com os temas embebidos. */
const ucSchema = new Schema(
  {
    course: { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    name: { type: String, required: true, trim: true },
    year: { type: Number, required: true, min: 1, max: 3 },
    semester: { type: Number, required: true, enum: [1, 2] },
    topics: { type: [topicSchema], default: [] },
  },
  { timestamps: true },
)

ucSchema.index({ course: 1, name: 1 }, { unique: true })

export type UcDoc = InferSchemaType<typeof ucSchema>
export const Uc = model('Uc', ucSchema)
