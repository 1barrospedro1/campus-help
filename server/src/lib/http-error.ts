/**
 * Erro com código HTTP, para lançar nos controllers e services.
 * O tratador de erros transforma-o na resposta JSON padrão:
 *   { "error": { "code": "NOT_FOUND", "message": "...", "details": ... } }
 */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message)
    this.name = 'HttpError'
  }

  static badRequest(message = 'Pedido inválido', details?: unknown) {
    return new HttpError(400, 'BAD_REQUEST', message, details)
  }

  /** Erros de campo detetados nos services, no mesmo formato que os do zod. */
  static validation(details: { path: string; message: string }[]) {
    return new HttpError(400, 'VALIDATION_ERROR', 'Dados inválidos', details)
  }

  static unauthorized(message = 'Autenticação necessária') {
    return new HttpError(401, 'UNAUTHORIZED', message)
  }

  static forbidden(message = 'Sem permissão para esta ação') {
    return new HttpError(403, 'FORBIDDEN', message)
  }

  static notFound(message = 'Recurso não encontrado') {
    return new HttpError(404, 'NOT_FOUND', message)
  }

  static conflict(message = 'O estado atual não permite esta ação') {
    return new HttpError(409, 'CONFLICT', message)
  }
}
