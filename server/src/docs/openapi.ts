import type { Router } from 'express'
import { z, type ZodType } from 'zod'
import { requireAuth, requireVerified } from '../middleware/auth.js'
import { authLimiter, loginLimiter } from '../middleware/rate-limit.js'
import type { Schemas } from '../middleware/validate.js'
import { modules } from '../routes.js'
import { operations } from './operations.js'
import { responses } from './responses.js'

/**
 * Gera a especificação OpenAPI (#17) a partir das próprias rotas: os caminhos, os parâmetros, os
 * corpos, quem exige sessão e que rotas têm limite vêm do código e não se escrevem à mão.
 * Só os textos (operations.ts) e as respostas (responses.ts) são escritos à parte.
 */
type Layer = {
  handle: unknown
  route?: { path: string; stack: { method: string; handle: unknown }[] }
}
export type ApiRoute = {
  key: string
  method: string
  path: string
  tag: string
  auth: boolean
  verified: boolean
  limited: boolean
  schemas: Schemas
}

const hasSchemas = (h: unknown): h is { schemas: Schemas } =>
  typeof h === 'function' && 'schemas' in h

/** Todas as rotas registadas em routes.ts, com o que cada uma exige. */
export function listRoutes(): ApiRoute[] {
  return modules.flatMap(({ path: prefix, tag, router }) => {
    const layers = (router as Router & { stack: Layer[] }).stack as Layer[]
    // Os `router.use(...)` só se aplicam às rotas que vêm a seguir.
    const shared: unknown[] = []
    return layers.flatMap(({ route, handle }) => {
      if (!route) {
        shared.push(handle)
        return []
      }
      const handlers = [...shared, ...route.stack.map((s) => s.handle)]
      const path = `${prefix}${route.path === '/' ? '' : route.path}`.replace(/:(\w+)/g, '{$1}')
      const method = route.stack[0]!.method
      return {
        key: `${method.toUpperCase()} ${path}`,
        method,
        path,
        tag,
        auth: handlers.includes(requireAuth),
        verified: handlers.includes(requireVerified),
        limited: handlers.includes(authLimiter) || handlers.includes(loginLimiter),
        schemas: handlers.find(hasSchemas)?.schemas ?? {},
      }
    })
  })
}

type JsonSchema = Record<string, unknown>

/** O que o cliente envia (antes das conversões do zod). */
function inputSchema(schema: ZodType): JsonSchema {
  const { $schema: _, ...rest } = z.toJSONSchema(schema, { io: 'input' }) as JsonSchema
  return rest
}

function parameters(schema: ZodType | undefined, where: 'path' | 'query') {
  if (!schema) return []
  const { properties = {}, required = [] } = inputSchema(schema) as {
    properties?: Record<string, JsonSchema>
    required?: string[]
  }
  return Object.entries(properties).map(([name, s]) => ({
    name,
    in: where,
    required: where === 'path' || required.includes(name),
    schema: s,
  }))
}

const json = (schema: JsonSchema, example?: unknown) => ({
  'application/json': { schema, ...(example ? { example } : {}) },
})
const schemaRef = (name: string) => ({ $ref: `#/components/schemas/${name}` })

function componentSchemas() {
  const registry = z.registry<{ id: string }>()
  for (const [id, schema] of Object.entries(responses)) registry.add(schema as ZodType, { id })
  const { schemas } = z.toJSONSchema(registry, { uri: (id) => schemaRef(id).$ref })
  return Object.fromEntries(
    Object.entries(schemas).map(([name, schema]) => {
      const { $schema: _s, $id: _i, ...rest } = schema as JsonSchema
      return [name, rest]
    }),
  )
}

const ERROR_CODES: Record<string, string> = {
  400: 'VALIDATION_ERROR',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  429: 'TOO_MANY_REQUESTS',
}

function errorResponse(status: string, texts: string[]) {
  const description = texts.join('. ')
  // O /health responde com o mesmo formato também quando falha.
  if (status === '503') return { description, content: json(schemaRef('Health')) }
  // O código do exemplo é o que a descrição indica entre parênteses, ou o habitual desse estado.
  const code = /\(`([A-Z_]+)`\)/.exec(description)?.[1] ?? ERROR_CODES[status]
  const message = texts[0]!.replace(/ \(`[A-Z_]+`\)/, '')
  const example = { error: { code, message } }
  // O dos dados inválidos vem do schema, que mostra também os `details`.
  return {
    description,
    content: json(schemaRef('ApiError'), code === 'VALIDATION_ERROR' ? undefined : example),
  }
}

function describe(route: ApiRoute) {
  const op = operations[route.key]
  const { params, query, body } = route.schemas
  const errors: Record<string, string[]> = {}
  const add = (status: number, text: string) => (errors[status] ??= []).push(text)
  if (params || query || body) add(400, 'Dados inválidos (`VALIDATION_ERROR`)')
  if (route.auth) add(401, 'Sem sessão, ou sessão inválida ou expirada')
  if (route.verified) add(403, 'Email por confirmar (`EMAIL_NOT_VERIFIED`)')
  if (route.limited) add(429, 'Demasiadas tentativas a partir da mesma rede')
  for (const [status, text] of Object.entries(op?.errors ?? {})) add(Number(status), text)

  const [okStatus, okBody] = op?.ok ?? [200]
  return {
    tags: [route.tag],
    summary: op?.summary ?? 'Por documentar',
    ...(op?.description ? { description: op.description } : {}),
    operationId: route.key.replace(/[^A-Za-z]+/g, '_').replace(/_$/, ''),
    security: route.auth ? [{ sessao: [] }] : [],
    parameters: [...parameters(params, 'path'), ...parameters(query, 'query')],
    ...(body
      ? { requestBody: { required: true, content: json(inputSchema(body), op?.example) } }
      : {}),
    responses: {
      [okStatus]: {
        description: okBody ? 'Correu bem' : 'Correu bem, sem corpo',
        ...(okBody ? { content: json(schemaRef(okBody)) } : {}),
      },
      ...Object.fromEntries(
        Object.entries(errors).map(([status, texts]) => [status, errorResponse(status, texts)]),
      ),
    },
  }
}

export function buildOpenApi() {
  const paths: Record<string, Record<string, unknown>> = {}
  for (const route of listRoutes()) (paths[route.path] ??= {})[route.method] = describe(route)
  return {
    openapi: '3.1.0',
    info: {
      title: 'API do Campus Help',
      version: '1.0.0',
      description: [
        'Rede de entreajuda académica do IPVC. Projeto de Sistemas de Informação em Rede, 2026/27.',
        '**Para experimentar:** usa **POST /auth/login**, copia o `token` da resposta e cola-o em **Authorize**. Os pedidos feitos aqui são a sério: criam e apagam dados.',
        'O chat e os alertas também chegam em tempo real por Socket.IO, que não cabe no OpenAPI.',
      ].join('\n\n'),
    },
    servers: [{ url: '/api' }],
    tags: [...new Set(modules.map((m) => m.tag))].map((name) => ({ name })),
    paths,
    components: {
      securitySchemes: { sessao: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
      schemas: componentSchemas(),
    },
  }
}
