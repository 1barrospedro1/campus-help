import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { api } from '../api.ts'
import { haQuantoTempo } from '../tempo.ts'
import { usarSocket } from '../tempoReal.ts'
import styles from './SinoNotificacoes.module.css'

type Tipo = 'new_request' | 'new_offer' | 'offer_accepted' | 'request_reopened' | 'request_resolved'

type Notificacao = {
  id: string
  type: Tipo
  request: { id: string; title: string } | null
  actor: { id: string; name: string } | null
  readAt: string | null
  createdAt: string
}

type Resposta = { items: Notificacao[]; unread: number }

const MAXIMO = 15

const FRASES: Record<Tipo, string> = {
  new_request: 'pediu ajuda numa UC que dominas',
  new_offer: 'ofereceu-se para te ajudar',
  offer_accepted: 'aceitou a tua ajuda',
  request_reopened: 'reabriu o pedido em que estavas a ajudar',
  request_resolved: 'marcou como resolvido o pedido em que ajudaste',
}

// Sino com o contador de alertas por ler (#26), para a barra de cima. Os alertas novos chegam
// por Socket.IO. Só com sessão iniciada e dentro do <BrowserRouter>:
//   <SinoNotificacoes />
function SinoNotificacoes() {
  const navegar = useNavigate()
  const [alertas, setAlertas] = useState<Notificacao[]>([])
  const [porLer, setPorLer] = useState(0)
  const [aberto, setAberto] = useState(false)
  const [falhou, setFalhou] = useState(false)
  const caixa = useRef<HTMLDivElement>(null)
  const botao = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const { socket, largar } = usarSocket()
    let ativo = true

    async function carregar() {
      try {
        const r = await api.get<Resposta>(`/notifications?limit=${MAXIMO}`)
        if (!ativo) return
        setAlertas(r.items)
        setPorLer(r.unread)
        setFalhou(false)
      } catch {
        if (ativo) setFalhou(true)
      }
    }
    // Volta a pedir a lista em cada ligação: apanha o que chegou enquanto não havia rede.
    const aoLigar = () => void carregar()
    function aoReceber(n: Notificacao) {
      setAlertas((atuais) => [n, ...atuais.filter((a) => a.id !== n.id)].slice(0, MAXIMO))
      setPorLer((total) => total + 1)
    }

    socket.on('connect', aoLigar)
    socket.on('connect_error', aoLigar)
    socket.on('notification:new', aoReceber)
    if (socket.connected) aoLigar()

    return () => {
      ativo = false
      socket.off('connect', aoLigar)
      socket.off('connect_error', aoLigar)
      socket.off('notification:new', aoReceber)
      largar()
    }
  }, [])

  // Fecha ao clicar fora ou com Escape.
  useEffect(() => {
    if (!aberto) return
    function aoClicar(e: PointerEvent) {
      if (!caixa.current?.contains(e.target as Node)) setAberto(false)
    }
    function aoTeclar(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      setAberto(false)
      botao.current?.focus()
    }
    document.addEventListener('pointerdown', aoClicar)
    document.addEventListener('keydown', aoTeclar)
    return () => {
      document.removeEventListener('pointerdown', aoClicar)
      document.removeEventListener('keydown', aoTeclar)
    }
  }, [aberto])

  function abrir(n: Notificacao) {
    setAberto(false)
    if (!n.readAt) {
      const agora = new Date().toISOString()
      setAlertas((atuais) => atuais.map((a) => (a.id === n.id ? { ...a, readAt: agora } : a)))
      setPorLer((total) => Math.max(0, total - 1))
      // Se falhar, o alerta volta a aparecer por ler na próxima vez que a lista for pedida.
      api.post(`/notifications/${n.id}/read`).catch(() => {})
    }
    if (n.request) void navegar(`/pedidos/${n.request.id}`)
  }

  async function lerTodas() {
    try {
      await api.post('/notifications/read-all')
      const agora = new Date().toISOString()
      setAlertas((atuais) => atuais.map((a) => ({ ...a, readAt: a.readAt ?? agora })))
      setPorLer(0)
      setFalhou(false)
    } catch {
      setFalhou(true)
    }
  }

  return (
    <div className={styles.caixa} ref={caixa}>
      <button
        type="button"
        ref={botao}
        className={styles.sino}
        aria-label={porLer > 0 ? `Notificações, ${porLer} por ler` : 'Notificações'}
        aria-expanded={aberto}
        onClick={() => setAberto((a) => !a)}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path
            d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7 2.5 7h-17S6 15 6 9Zm4 11a2 2 0 0 0 4 0"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {porLer > 0 && <span className={styles.contador}>{porLer > 99 ? '99+' : porLer}</span>}
      </button>

      {aberto && (
        <section className={styles.painel} aria-label="Notificações">
          <div className={styles.topo}>
            <h2 className={styles.titulo}>Notificações</h2>
            {porLer > 0 && (
              <button type="button" className={styles.lerTodas} onClick={() => void lerTodas()}>
                Marcar todas como lidas
              </button>
            )}
          </div>
          {falhou && (
            <p className={styles.nota} role="alert">
              Não foi possível atualizar as notificações.
            </p>
          )}
          {!falhou && alertas.length === 0 && (
            <p className={styles.nota}>Ainda não tens notificações.</p>
          )}
          <ul className={styles.lista}>
            {alertas.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  className={n.readAt ? styles.alerta : styles.alertaPorLer}
                  onClick={() => abrir(n)}
                >
                  <span>
                    <strong>{n.actor?.name ?? 'Alguém'}</strong> {FRASES[n.type]}
                  </span>
                  {n.request && <span className={styles.pedido}>{n.request.title}</span>}
                  <time className={styles.quando} dateTime={n.createdAt}>
                    {haQuantoTempo(n.createdAt)}
                  </time>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

export default SinoNotificacoes
