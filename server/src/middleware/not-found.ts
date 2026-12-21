import type { RequestHandler } from 'express'
import { HttpError } from '../lib/http-error.js'

/** Rotas da API que não existem respondem 404 no formato JSON padrão. */
export const notFound: RequestHandler = (req, _res, next) => {
  next(HttpError.notFound(`Rota não encontrada: ${req.method} ${req.originalUrl}`))
}
