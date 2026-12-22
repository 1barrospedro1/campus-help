import { z } from 'zod'

// Lê o .env local, se existir. Em produção (Render) as variáveis vêm do ambiente.
// Tem de acontecer aqui, e não no index.ts: os imports são avaliados antes do resto do
// index.ts, por isso quem importa `env` já precisa das variáveis carregadas.
try {
  process.loadEnvFile()
} catch {
  // sem .env: usa as variáveis do ambiente
}

// Strings vazias no .env contam como "não definido".
const optional = z
  .string()
  .trim()
  .transform((v) => (v === '' ? undefined : v))
  .optional()

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    MONGODB_URI: optional,
    JWT_SECRET: optional,
    // Envio de emails (#10). Sem estas duas não se enviam emails (ver lib/email.ts).
    BREVO_API_KEY: optional,
    EMAIL_FROM: optional,
    // Uma ou várias origens separadas por vírgulas (ex.: produção + pré-visualizações da Vercel).
    CLIENT_URL: z
      .string()
      .default('http://localhost:5173')
      .transform((v) =>
        v
          .split(',')
          // Sem barra final: o browser envia a origem sem ela, e com a barra o CORS recusava tudo.
          .map((s) => s.trim().replace(/\/+$/, ''))
          .filter(Boolean),
      ),
  })
  // Em produção, uma variável esquecida tem de impedir o arranque em vez de aparecer mais tarde.
  .superRefine((v, ctx) => {
    if (v.NODE_ENV !== 'production') return
    for (const name of ['MONGODB_URI', 'JWT_SECRET'] as const) {
      if (!v[name])
        ctx.addIssue({ code: 'custom', path: [name], message: 'obrigatória em produção' })
    }
    // Um segredo curto pode ser adivinhado por força bruta, e quem o souber assina tokens de
    // qualquer conta. Gerar com: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
    if (v.JWT_SECRET && v.JWT_SECRET.length < 32) {
      ctx.addIssue({
        code: 'custom',
        path: ['JWT_SECRET'],
        message: 'tem de ter pelo menos 32 caracteres em produção',
      })
    }
  })

const parsed = schema.safeParse(process.env)

if (!parsed.success) {
  console.error('Variáveis de ambiente inválidas:')
  for (const issue of parsed.error.issues) {
    console.error(`  ${issue.path.join('.')}: ${issue.message}`)
  }
  process.exit(1)
}

export const env = parsed.data
export const isProduction = env.NODE_ENV === 'production'
