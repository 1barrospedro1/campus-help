import { model, Schema, type InferSchemaType } from 'mongoose'

/** Curso do IPVC (coleção `courses`). Preenchido pelo seed do catálogo (#13). */
const courseSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    school: { type: String, trim: true },
  },
  { timestamps: true },
)

export type CourseDoc = InferSchemaType<typeof courseSchema>
export const Course = model('Course', courseSchema)
