import { io, type Socket } from 'socket.io-client'
import { lerToken } from './api.ts'

// Ligação em tempo real (Socket.IO), uma só para toda a app.
// Em desenvolvimento liga ao próprio Vite, que reencaminha /socket.io para a API.
// O token é lido em cada ligação, por isso uma sessão nova usa sempre o token certo.
const socket: Socket = io(import.meta.env.VITE_API_URL || window.location.origin, {
  autoConnect: false,
  auth: (enviar) => enviar({ token: lerToken() }),
})

let emUso = 0

// Cada componente que precisa de tempo real chama usarSocket() num efeito e devolve a função
// `largar` na limpeza. Liga com o primeiro e desliga com o último (ex.: ao sair da sessão).
export function usarSocket(): { socket: Socket; largar: () => void } {
  emUso += 1
  if (emUso === 1) socket.connect()

  let largado = false
  return {
    socket,
    largar: () => {
      if (largado) return
      largado = true
      emUso -= 1
      if (emUso === 0) socket.disconnect()
    },
  }
}
