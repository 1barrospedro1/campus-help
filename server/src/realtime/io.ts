import type { Server } from 'socket.io'

/**
 * Acesso ao servidor Socket.IO a partir dos services, sem dependências circulares.
 * Antes de initRealtime (ex.: scripts de seed) os emits não fazem nada.
 *
 * Salas: `user:<id>` (alertas de cada utilizador) e `request:<id>` (chat e atualizações de um
 * pedido, só para o autor e o ajudante aceite).
 */
let io: Server | null = null

export function setIo(server: Server) {
  io = server
}

export const userRoom = (userId: string) => `user:${userId}`
export const requestRoom = (requestId: string) => `request:${requestId}`

export function emitToUser(userId: string, event: string, payload: unknown) {
  io?.to(userRoom(userId)).emit(event, payload)
}

export function emitToUsers(userIds: string[], event: string, payload: unknown) {
  if (io && userIds.length > 0) io.to(userIds.map(userRoom)).emit(event, payload)
}

export function emitToRequest(requestId: string, event: string, payload: unknown) {
  io?.to(requestRoom(requestId)).emit(event, payload)
}

/** Para todos os ligados (ex.: um pedido novo aparece no feed de todos). */
export function emitToAll(event: string, payload: unknown) {
  io?.emit(event, payload)
}

/** Tira um utilizador da sala de um pedido (ex.: o ajudante deixou de o ser ao reabrir). */
export function removeUserFromRequest(userId: string, requestId: string) {
  io?.in(userRoom(userId)).socketsLeave(requestRoom(requestId))
}
