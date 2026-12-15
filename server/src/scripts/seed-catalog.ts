import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { connectDatabase, disconnectDatabase } from '../config/db.js'
import { env } from '../config/env.js'
import { Course } from '../modules/courses/course.model.js'
import { Uc } from '../modules/courses/uc.model.js'
import { catalog } from './catalog-data.js'

/**
 * Cria ou atualiza o catálogo de cursos, UCs e temas (#13). Pode correr-se várias vezes:
 * não duplica nada, não apaga temas sugeridos e só acrescenta os temas iniciais em falta.
 */
export async function seedCatalog() {
  let ucCount = 0
  let topicCount = 0

  for (const c of catalog) {
    const course = await Course.findOneAndUpdate(
      { code: c.code },
      { $set: { name: c.name, school: c.school } },
      { upsert: true, returnDocument: 'after' },
    )

    for (const u of c.ucs) {
      const uc = await Uc.findOneAndUpdate(
        { course: course._id, name: u.name },
        { $set: { year: u.year, semester: u.semester } },
        { upsert: true, returnDocument: 'after' },
      )
      ucCount++

      const existing = new Set(uc.topics.map((t) => t.name.toLocaleLowerCase('pt')))
      const missing = (u.topics ?? []).filter((t) => !existing.has(t.toLocaleLowerCase('pt')))
      if (missing.length > 0) {
        await Uc.updateOne(
          { _id: uc._id },
          { $push: { topics: { $each: missing.map((name) => ({ name })) } } },
        )
        topicCount += missing.length
      }
    }
  }

  return { courses: catalog.length, ucs: ucCount, newTopics: topicCount }
}

// Quando corre como script: npm run seed:catalog -w server
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!env.MONGODB_URI) {
    console.error('MONGODB_URI não está definido no server/.env')
    process.exit(1)
  }
  await connectDatabase(env.MONGODB_URI)
  await Promise.all([Course.syncIndexes(), Uc.syncIndexes()])
  const result = await seedCatalog()
  console.log(
    `Catálogo: ${result.courses} curso(s), ${result.ucs} UCs, ${result.newTopics} tema(s) novo(s)`,
  )
  await disconnectDatabase()
}
