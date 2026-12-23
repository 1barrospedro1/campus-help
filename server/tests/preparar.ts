import { randomUUID } from 'node:crypto'
import mongoose from 'mongoose'
import { afterAll, beforeAll, inject, vi } from 'vitest'
import { env } from '../src/config/env.js'
import * as models from '../src/models.js'

// Nenhum teste envia emails: o envio é substituído, e os testes leem daqui o token do link.
vi.mock('../src/lib/email.js', () => ({ sendVerificationEmail: vi.fn(async () => true) }))

// Cada ficheiro de testes usa a sua base de dados, para poderem correr ao mesmo tempo.
beforeAll(async () => {
  if (env.MONGODB_URI || env.BREVO_API_KEY) {
    throw new Error('Os testes não podem usar as chaves do server/.env (ver vitest.config.ts)')
  }
  await mongoose.connect(inject('mongoUri'), { dbName: `teste-${randomUUID()}` })
  // Os índices únicos e o de texto têm de existir antes do primeiro teste.
  await Promise.all(Object.values(models).map((m) => m.init()))
})

afterAll(async () => {
  await mongoose.disconnect()
})
