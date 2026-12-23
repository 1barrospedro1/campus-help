import type { RequestHandler } from 'express'
import { z, ZodError, type ZodType } from 'zod'

// Mensagens de validação do zod em português.
z.config(z.locales.pt())

export type Schemas = { body?: ZodType; params?: ZodType; query?: ZodType }

/**
 * Valida (e converte) o corpo, os parâmetros e a query com schemas zod.
 * Junta os erros das três partes num só ZodError (caminhos `body.title`, `params.id`...),
 * que o tratador de erros transforma em 400 VALIDATION_ERROR.
 * Se passar, os valores convertidos substituem os originais (ex.: números, valores por defeito).
 * Os schemas ficam em `.schemas`, para a documentação da API se gerar a partir deles (#17).
 *
 *   router.post('/requests', validate({ body: createRequestSchema }), createRequest)
 */
export function validate(schemas: Schemas): RequestHandler & { schemas: Schemas } {
  const handler: RequestHandler = (req, _res, next) => {
    const issues: ZodError['issues'] = []
    const values: Partial<Record<keyof Schemas, unknown>> = {}

    for (const part of ['params', 'query', 'body'] as const) {
      const schema = schemas[part]
      if (!schema) continue
      const result = schema.safeParse(req[part])
      if (result.success) values[part] = result.data
      else issues.push(...result.error.issues.map((i) => ({ ...i, path: [part, ...i.path] })))
    }

    if (issues.length > 0) return next(new ZodError(issues))

    if ('body' in values) req.body = values.body
    // No Express 5, req.query é só de leitura: redefine-se no próprio pedido.
    if ('params' in values) {
      Object.defineProperty(req, 'params', { value: values.params, writable: true })
    }
    if ('query' in values) {
      Object.defineProperty(req, 'query', { value: values.query, writable: true })
    }
    next()
  }
  return Object.assign(handler, { schemas })
}
