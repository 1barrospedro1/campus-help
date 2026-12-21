import type { Server as HttpServer } from 'node:http'
import { Types } from 'mongoose'
import { Server, type Socket } from 'socket.io'
import { env } from '../config/env.js'
import { HttpError } from '../lib/http-error.js'
import { authenticate } from '../middleware/auth.js'
import { messageTextSchema } from '../modules/messages/messages.routes.js'
import { chatAccess, sendMessage } from '../modules/messages/messages.service.js'
import { requestRoom, setIo, userRoom } from './io.js'

type Ack = (response: { ok: true; [k: string]: unknown } | { ok: false; error: ErrorBody }) => void
type ErrorBody = { code: string; message: string }

/** Converte um erro no mesmo formato das respostas de erro da API ({ code, message }). */
function toError(err: unknown): ErrorBody {
  if (err instanceof HttpError) return { code: err.code, message: err.message }
  console.error('Erro no Socket.IO:', err)
  return { code: 'INTERNAL_ERROR', message: 'Erro interno do servidor' }
}

function requestIdFrom(payload: unknown): string {
  const id = (payload as { requestId?: unknown } | null)?.requestId
  if (typeof id !== 'string' || !Types.ObjectId.isValid(id)) {
    throw HttpError.badRequest('requestId inválido')
  }
  return id
}

/** Corre um handler e responde pelo ack (se o cliente o pediu), sempre com { ok, ... }. */
function handle(socket: Socket, event: string, fn: (payload: unknown) => Promise<object | void>) {
  socket.on(event, async (payload: unknown, ack?: unknown) => {
    const reply = typeof ack === 'function' ? (ack as Ack) : () => {}
    try {
      reply({ ok: true, ...((await fn(payload)) ?? {}) })
    } catch (err) {
      reply({ ok: false, error: toError(err) })
    }
  })
}

/**
 * Socket.IO no mesmo servidor HTTP do Express (#24).
 *
 * Ligação: `io(URL, { auth: { token } })` com o mesmo JWT da API; sem token válido a ligação é
 * recusada (erro `UNAUTHORIZED` no `connect_error` do cliente). Cada utilizador entra logo na sala
 * `user:<id>`, onde recebe `notification:new` e `request:updated`.
 *
 * Eventos do cliente (todos respondem por ack com `{ ok: true }` ou `{ ok: false, error }`):
 *   request:join   { requestId }        entra na sala do pedido (só autor e ajudante aceite)
 *   request:leave  { requestId }        sai da sala
 *   message:send   { requestId, text }  guarda e envia `message:new` à sala; ack com { message }
 *   typing         { requestId }        envia `typing` aos outros da sala (sem ack)
 *
 * Eventos do servidor: `message:new`, `typing`, `notification:new`, `request:new` (todos),
 * `request:updated`.
 */
export function initRealtime(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    cors: { origin: env.CLIENT_URL },
    serveClient: false,
  })

  // A mesma verificação do requireAuth: token válido e de uma conta que ainda existe.
  io.use((socket, next) => {
    const token = (socket.handshake.auth as { token?: unknown })?.token
    if (typeof token !== 'string') return next(new Error('UNAUTHORIZED'))
    authenticate(token)
      .then((user) => {
        if (!user) return next(new Error('UNAUTHORIZED'))
        socket.data.userId = user.id
        next()
      })
      .catch((err: unknown) => {
        console.error('Erro ao autenticar a ligação Socket.IO:', err)
        next(new Error('INTERNAL_ERROR'))
      })
  })

  io.on('connection', (socket) => {
    const userId: string = socket.data.userId
    const me = new Types.ObjectId(userId)
    void socket.join(userRoom(userId))

    handle(socket, 'request:join', async (payload) => {
      const requestId = requestIdFrom(payload)
      await chatAccess(requestId, me)
      await socket.join(requestRoom(requestId))
    })

    handle(socket, 'request:leave', async (payload) => {
      await socket.leave(requestRoom(requestIdFrom(payload)))
    })

    handle(socket, 'message:send', async (payload) => {
      const requestId = requestIdFrom(payload)
      const parsed = messageTextSchema.safeParse((payload as { text?: unknown }).text)
      if (!parsed.success) throw HttpError.badRequest('A mensagem tem de ter 1 a 2000 caracteres')
      const message = await sendMessage(requestId, me, parsed.data)
      return { message }
    })

    socket.on('typing', (payload: unknown) => {
      try {
        const requestId = requestIdFrom(payload)
        const room = requestRoom(requestId)
        if (socket.rooms.has(room)) socket.to(room).emit('typing', { requestId, userId })
      } catch {
        // ignora pedidos mal formados
      }
    })
  })

  setIo(io)
  return io
}
