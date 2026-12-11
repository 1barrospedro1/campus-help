import type { ErrorRequestHandler } from 'express'
import mongoose from 'mongoose'
import { ZodError } from 'zod'
import { HttpError } from '../lib/http-error.js'

type ErrorBody = { code: string; message: string; details?: unknown }

function send(res: Parameters<ErrorRequestHandler>[2], status: number, error: ErrorBody) {
  res.status(status).json({ error })
}

/**
 * Tratador de erros único da API. Tem de ser o último middleware registado.
 * O Express 5 encaminha para aqui também os erros de handlers async (promessas rejeitadas).
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) return next(err)

  if (err instanceof HttpError) {
    return send(res, err.status, { code: err.code, message: err.message, details: err.details })
  }

  // Dados do pedido que não passaram a validação (middleware validate)
  if (err instanceof ZodError) {
    return send(res, 400, {
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos',
      details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    })
  }

  // Corpo do pedido que não é JSON válido, ou demasiado grande (express.json)
  if (err?.type === 'entity.parse.failed') {
    return send(res, 400, { code: 'INVALID_JSON', message: 'O corpo do pedido não é JSON válido' })
  }
  if (err?.type === 'entity.too.large') {
    return send(res, 413, {
      code: 'PAYLOAD_TOO_LARGE',
      message: 'O corpo do pedido é demasiado grande',
    })
  }

  // Erros do Mongoose: id mal formado e validação do schema
  if (err instanceof mongoose.Error.CastError) {
    return send(res, 400, { code: 'INVALID_ID', message: `Valor inválido para ${err.path}` })
  }
  if (err instanceof mongoose.Error.ValidationError) {
    return send(res, 400, {
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos',
      details: Object.values(err.errors).map((e) => ({ path: e.path, message: e.message })),
    })
  }

  // Índice único violado (ex.: email já registado). Os detalhes têm o mesmo formato que os da
  // validação, para o formulário mostrar o erro junto do campo. Assume-se que o campo do índice
  // tem o mesmo nome no corpo do pedido (ex.: email). O valor repetido nunca é devolvido.
  if (err?.code === 11000) {
    const fields = err.keyValue ? Object.keys(err.keyValue) : []
    return send(res, 409, {
      code: 'DUPLICATE',
      message: 'Já existe um registo com estes dados',
      details: fields.map((field) => ({
        path: `body.${field}`,
        message: 'Este valor já está registado',
      })),
    })
  }

  // Qualquer outro erro é um bug: regista no servidor e não expõe detalhes ao cliente.
  console.error(err)
  return send(res, 500, { code: 'INTERNAL_ERROR', message: 'Erro interno do servidor' })
}
