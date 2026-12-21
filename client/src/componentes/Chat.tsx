import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { api, ErroApi } from '../api.ts'
import { useAutenticacao } from '../autenticacao/contexto.ts'
import { horaDaMensagem } from '../tempo.ts'
import { usarSocket } from '../tempoReal.ts'
import styles from './Chat.module.css'

type Mensagem = {
  id: string
  request: string
  author: { id: string; name?: string }
  text: string
  createdAt: string
}

type Pagina = { items: Mensagem[]; hasMore: boolean }

type Props = {
  pedidoId: string
  // Com o pedido resolvido, o histórico continua visível mas já não se escreve.
  soLeitura?: boolean
}

// Junta mensagens sem repetir: a mesma pode chegar pela resposta da API e pelo Socket.IO.
function juntar(a: Mensagem[], b: Mensagem[]): Mensagem[] {
  const porId = new Map([...a, ...b].map((m) => [m.id, m]))
  return [...porId.values()].sort((x, y) => x.createdAt.localeCompare(y.createdAt))
}

const textoDoErro = (erro: unknown) =>
  erro instanceof ErroApi ? erro.message : 'Ocorreu um erro. Tenta outra vez.'

// Chat entre quem pediu e quem está a ajudar (#25). Mostrar só a essas duas pessoas e com o
// pedido em curso ou resolvido; a API recusa o acesso a qualquer outra.
//   <Chat pedidoId={pedido.id} soLeitura={pedido.status === 'resolved'} />
function Chat({ pedidoId, soLeitura = false }: Props) {
  // A key faz o chat recomeçar do zero quando muda o pedido.
  return <ChatDoPedido key={pedidoId} pedidoId={pedidoId} soLeitura={soLeitura} />
}

function ChatDoPedido({ pedidoId, soLeitura }: Required<Props>) {
  const { utilizador } = useAutenticacao()
  const [mensagens, setMensagens] = useState<Mensagem[]>([])
  const [haMais, setHaMais] = useState(false)
  const [aCarregar, setACarregar] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [texto, setTexto] = useState('')
  const [aEnviar, setAEnviar] = useState(false)
  const [outroEscreve, setOutroEscreve] = useState(false)

  const lista = useRef<HTMLDivElement>(null)
  const ultimoAviso = useRef(0)
  // Distância ao fundo antes de juntar as mensagens anteriores, para manter o sítio onde se estava.
  const distanciaAoFundo = useRef<number | null>(null)
  const ultimaId = mensagens.at(-1)?.id
  const primeiraId = mensagens[0]?.id

  useEffect(() => {
    const { socket, largar } = usarSocket()
    let ativo = true
    let carregado = false
    let relogio: ReturnType<typeof setTimeout> | undefined

    async function carregar() {
      try {
        const pagina = await api.get<Pagina>(`/requests/${pedidoId}/messages`)
        if (!ativo) return
        setMensagens((atuais) => juntar(atuais, pagina.items))
        // Numa religação não se mexe no haMais: já se podem ter carregado páginas anteriores.
        if (!carregado) setHaMais(pagina.hasMore)
        carregado = true
        setErro(null)
      } catch (e) {
        if (ativo) setErro(textoDoErro(e))
      } finally {
        if (ativo) setACarregar(false)
      }
    }

    // Em cada ligação (também depois de uma quebra de rede) entra na sala e só depois pede o
    // histórico, para não perder o que foi enviado entretanto.
    function aoLigar() {
      socket.emit('request:join', { requestId: pedidoId }, () => void carregar())
    }
    // Sem tempo real, o histórico e o envio continuam a funcionar pela API.
    function aoFalhar() {
      if (!carregado) void carregar()
    }
    function aoReceber(m: Mensagem) {
      if (m.request !== pedidoId) return
      setMensagens((atuais) => juntar(atuais, [m]))
      setOutroEscreve(false)
    }
    function aoEscrever(aviso: { requestId: string }) {
      if (aviso.requestId !== pedidoId) return
      setOutroEscreve(true)
      clearTimeout(relogio)
      relogio = setTimeout(() => setOutroEscreve(false), 3000)
    }

    socket.on('connect', aoLigar)
    socket.on('connect_error', aoFalhar)
    socket.on('message:new', aoReceber)
    socket.on('typing', aoEscrever)
    if (socket.connected) aoLigar()

    return () => {
      ativo = false
      clearTimeout(relogio)
      socket.off('connect', aoLigar)
      socket.off('connect_error', aoFalhar)
      socket.off('message:new', aoReceber)
      socket.off('typing', aoEscrever)
      if (socket.connected) socket.emit('request:leave', { requestId: pedidoId })
      largar()
    }
  }, [pedidoId])

  // Desce até ao fim quando chega uma mensagem nova (não ao carregar as anteriores).
  useEffect(() => {
    if (ultimaId && lista.current) lista.current.scrollTop = lista.current.scrollHeight
  }, [ultimaId])

  useLayoutEffect(() => {
    if (distanciaAoFundo.current === null || !lista.current) return
    lista.current.scrollTop = lista.current.scrollHeight - distanciaAoFundo.current
    distanciaAoFundo.current = null
  }, [primeiraId])

  async function carregarAnteriores() {
    const primeira = mensagens[0]
    if (!primeira) return
    try {
      const pagina = await api.get<Pagina>(
        `/requests/${pedidoId}/messages?before=${encodeURIComponent(primeira.createdAt)}`,
      )
      if (lista.current) {
        distanciaAoFundo.current = lista.current.scrollHeight - lista.current.scrollTop
      }
      setMensagens((atuais) => juntar(pagina.items, atuais))
      setHaMais(pagina.hasMore)
    } catch (e) {
      setErro(textoDoErro(e))
    }
  }

  async function enviar(evento?: FormEvent) {
    evento?.preventDefault()
    const limpo = texto.trim()
    if (!limpo || aEnviar) return
    setAEnviar(true)
    try {
      const enviada = await api.post<Mensagem>(`/requests/${pedidoId}/messages`, { text: limpo })
      setMensagens((atuais) => juntar(atuais, [enviada]))
      // Só limpa se o texto não mudou: pode-se ter continuado a escrever durante o envio.
      setTexto((atual) => (atual === texto ? '' : atual))
      setErro(null)
    } catch (e) {
      // O texto fica na caixa, para se poder tentar outra vez.
      setErro(textoDoErro(e))
    } finally {
      setAEnviar(false)
    }
  }

  function aoMudarTexto(valor: string) {
    setTexto(valor)
    // Avisa o outro lado de que se está a escrever, no máximo de 2 em 2 segundos.
    const agora = Date.now()
    if (!valor.trim() || agora - ultimoAviso.current < 2000) return
    ultimoAviso.current = agora
    const { socket, largar } = usarSocket()
    if (socket.connected) socket.emit('typing', { requestId: pedidoId })
    largar()
  }

  // Enter envia; Shift+Enter muda de linha.
  function aoCarregarTecla(evento: KeyboardEvent) {
    if (evento.key !== 'Enter' || evento.shiftKey || evento.nativeEvent.isComposing) return
    evento.preventDefault()
    void enviar()
  }

  return (
    <section className={styles.chat} aria-label="Chat do pedido">
      <div className={styles.lista} ref={lista} role="log" tabIndex={0} aria-label="Mensagens">
        {haMais && (
          <button
            type="button"
            className={styles.anteriores}
            onClick={() => void carregarAnteriores()}
          >
            Ver mensagens anteriores
          </button>
        )}
        {aCarregar && <p className={styles.nota}>A carregar mensagens…</p>}
        {!aCarregar && !erro && mensagens.length === 0 && (
          <p className={styles.nota}>
            {soLeitura ? 'Não houve mensagens neste pedido.' : 'Ainda não há mensagens. Diz olá!'}
          </p>
        )}
        {mensagens.map((m) => {
          const minha = m.author.id === utilizador?.id
          return (
            <div key={m.id} className={minha ? styles.minha : styles.outra}>
              {!minha && <span className={styles.autor}>{m.author.name ?? 'Utilizador'}</span>}
              <p className={styles.texto}>{m.text}</p>
              <time className={styles.hora} dateTime={m.createdAt}>
                {horaDaMensagem(m.createdAt)}
              </time>
            </div>
          )
        })}
      </div>

      <p className={styles.escrever} aria-live="polite">
        {outroEscreve ? 'A escrever…' : ''}
      </p>
      {erro && (
        <p className={styles.erro} role="alert">
          {erro}
        </p>
      )}

      {soLeitura ? (
        <p className={styles.fechado}>O pedido está resolvido: o chat é só de leitura.</p>
      ) : (
        <form className={styles.formulario} onSubmit={(e) => void enviar(e)}>
          <textarea
            className={styles.caixa}
            value={texto}
            onChange={(e) => aoMudarTexto(e.target.value)}
            onKeyDown={aoCarregarTecla}
            rows={2}
            maxLength={2000}
            placeholder="Escreve uma mensagem…"
            aria-label="Mensagem"
          />
          <button type="submit" className={styles.enviar} disabled={aEnviar || !texto.trim()}>
            Enviar
          </button>
        </form>
      )}
    </section>
  )
}

export default Chat
