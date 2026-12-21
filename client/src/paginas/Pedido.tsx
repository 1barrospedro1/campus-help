import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { api } from '../api.ts'
import { useAutenticacao } from '../autenticacao/contexto.ts'
import BotaoConfirmar from '../componentes/BotaoConfirmar.tsx'
import Campo from '../componentes/Campo.tsx'
import Chat from '../componentes/Chat.tsx'
import EtiquetaEstado from '../componentes/EtiquetaEstado.tsx'
import { errosDoFormulario, errosDoPedido, idValido, SEM_ERROS, textoDoErro } from '../erros.ts'
import comum from '../estilos/comum.module.css'
import { haQuantoTempo } from '../tempo.ts'
import { usarSocket } from '../tempoReal.ts'
import {
  NOME_AVALIACAO,
  type DetalhePedido,
  type Oferta,
  type Pessoa,
  type ValorAvaliacao,
} from '../tipos.ts'
import { useDados } from '../useDados.ts'
import NaoEncontrada from './NaoEncontrada.tsx'

// Faz uma ação na API. Devolve se correu bem, para os formulários saberem se podem fechar.
type Fazer = (acao: () => Promise<unknown>) => Promise<boolean>

function NomePessoa({ pessoa }: { pessoa: Pessoa | null }) {
  if (!pessoa) return <>Conta apagada</>
  return <Link to={`/perfil/${pessoa.id}`}>{pessoa.name}</Link>
}

// Caixa de quem quer ajudar: a mensagem é opcional.
function FormularioOferta({ pedidoId, fazer, ocupado }: AcaoProps) {
  const { utilizador } = useAutenticacao()
  const [mensagem, setMensagem] = useState('')

  function submeter(evento: FormEvent) {
    evento.preventDefault()
    void fazer(() =>
      api.post(`/requests/${pedidoId}/offers`, { message: mensagem.trim() || undefined }),
    )
  }

  return (
    <form className={comum.cartao} onSubmit={submeter}>
      <h2 className={comum.subtitulo}>Sabes ajudar?</h2>
      <Campo rotulo="Mensagem (opcional)">
        {(a) => (
          <textarea
            {...a}
            rows={2}
            maxLength={500}
            value={mensagem}
            onChange={(e) => setMensagem(e.target.value)}
          />
        )}
      </Campo>
      <div className={comum.linha}>
        <button
          type="submit"
          className={comum.botao}
          disabled={ocupado || !utilizador?.emailVerified}
        >
          Oferecer ajuda
        </button>
      </div>
    </form>
  )
}

type AcaoProps = { pedidoId: string; fazer: Fazer; ocupado: boolean }

// O autor escreve a resposta final, que fica no arquivo para os próximos.
function FormularioResolver({ pedidoId, fazer, ocupado }: AcaoProps) {
  const [resposta, setResposta] = useState('')
  const [erro, setErro] = useState<string>()

  function submeter(evento: FormEvent) {
    evento.preventDefault()
    const answer = resposta.trim()
    if (answer.length < 10) {
      setErro('Escreve a resposta com pelo menos 10 caracteres')
      return
    }
    setErro(undefined)
    void fazer(() => api.post(`/requests/${pedidoId}/resolve`, { answer }))
  }

  return (
    <form className={comum.cartao} noValidate onSubmit={submeter}>
      <h2 className={comum.subtitulo}>A dúvida ficou esclarecida?</h2>
      <Campo
        rotulo="Resposta final"
        erro={erro}
        ajuda="Fica no arquivo, para quem tiver a mesma dúvida."
      >
        {(a) => (
          <textarea
            {...a}
            rows={4}
            maxLength={5000}
            value={resposta}
            onChange={(e) => setResposta(e.target.value)}
          />
        )}
      </Campo>
      <div className={comum.linha}>
        <button type="submit" className={comum.botao} disabled={ocupado}>
          Marcar como resolvido
        </button>
      </div>
    </form>
  )
}

function FormularioAvaliar({ pedidoId, fazer, ocupado }: AcaoProps) {
  const [valor, setValor] = useState<ValorAvaliacao>('useful')
  const [comentario, setComentario] = useState('')

  function submeter(evento: FormEvent) {
    evento.preventDefault()
    void fazer(() =>
      api.post(`/requests/${pedidoId}/rating`, {
        value: valor,
        comment: comentario.trim() || undefined,
      }),
    )
  }

  return (
    <form className={comum.cartao} onSubmit={submeter}>
      <h2 className={comum.subtitulo}>Como foi a ajuda?</h2>
      <div className={comum.linha} role="radiogroup" aria-label="Avaliação">
        {(Object.keys(NOME_AVALIACAO) as ValorAvaliacao[]).map((v) => (
          <label key={v}>
            <input
              type="radio"
              name="avaliacao"
              checked={valor === v}
              onChange={() => setValor(v)}
            />{' '}
            {NOME_AVALIACAO[v]}
          </label>
        ))}
      </div>
      <Campo rotulo="Comentário (opcional)">
        {(a) => (
          <textarea
            {...a}
            rows={2}
            maxLength={500}
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
          />
        )}
      </Campo>
      <div className={comum.linha}>
        <button type="submit" className={comum.botao} disabled={ocupado}>
          Avaliar
        </button>
      </div>
    </form>
  )
}

// O autor corrige o título e a descrição enquanto o pedido está aberto.
function FormularioEditar({ pedido, fechar }: { pedido: DetalhePedido; fechar: () => void }) {
  const [titulo, setTitulo] = useState(pedido.title)
  const [descricao, setDescricao] = useState(pedido.description)
  const [erros, setErros] = useState(SEM_ERROS)
  const [ocupado, setOcupado] = useState(false)

  async function submeter(evento: FormEvent) {
    evento.preventDefault()
    const campos = errosDoPedido(titulo, descricao)
    setErros({ campos })
    if (Object.keys(campos).length > 0) return
    setOcupado(true)
    try {
      await api.patch(`/requests/${pedido.id}`, { title: titulo, description: descricao })
      fechar()
    } catch (e) {
      setErros(errosDoFormulario(e))
      setOcupado(false)
    }
  }

  return (
    <form className={comum.cartao} noValidate onSubmit={(e) => void submeter(e)}>
      <h2 className={comum.subtitulo}>Editar pedido</h2>
      {erros.geral && (
        <p className={comum.erro} role="alert">
          {erros.geral}
        </p>
      )}
      <Campo rotulo="Título" erro={erros.campos.title}>
        {(a) => (
          <input
            {...a}
            maxLength={120}
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
          />
        )}
      </Campo>
      <Campo rotulo="Descrição" erro={erros.campos.description}>
        {(a) => (
          <textarea
            {...a}
            rows={6}
            maxLength={5000}
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
          />
        )}
      </Campo>
      <div className={comum.linha}>
        <button type="submit" className={comum.botao} disabled={ocupado}>
          Guardar
        </button>
        <button type="button" className={comum.botaoSecundario} onClick={fechar}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

type CartaoOfertaProps = AcaoProps & { oferta: Oferta; podeAceitar: boolean; minha: boolean }

function CartaoOferta({ oferta, podeAceitar, minha, pedidoId, fazer, ocupado }: CartaoOfertaProps) {
  const caminho = `/requests/${pedidoId}/offers/${oferta.id}`
  return (
    <li className={comum.cartao}>
      <p className={comum.texto}>
        <strong>
          <NomePessoa pessoa={oferta.helper} />
        </strong>{' '}
        <span className={comum.nota}>
          ofereceu-se {haQuantoTempo(oferta.createdAt)}
          {oferta.status === 'accepted' && ' · aceite'}
          {oferta.status === 'declined' && ' · não escolhida'}
        </span>
      </p>
      {oferta.message && <p className={comum.texto}>{oferta.message}</p>}
      {oferta.status === 'pending' && (podeAceitar || minha) && (
        <div className={comum.linha}>
          {podeAceitar && (
            <button
              type="button"
              className={comum.botao}
              disabled={ocupado}
              onClick={() => void fazer(() => api.post(`${caminho}/accept`))}
            >
              Aceitar ajuda
            </button>
          )}
          {minha && (
            <button
              type="button"
              className={comum.botaoSecundario}
              disabled={ocupado}
              onClick={() => void fazer(() => api.delete(caminho))}
            >
              Retirar oferta
            </button>
          )}
        </div>
      )}
    </li>
  )
}

// Página do pedido (wireframe 2). O que aparece depende de quem vê (autor, ajudante aceite ou outro
// estudante) e do estado do pedido. A API volta a verificar tudo.
function PaginaPedido({ id }: { id: string }) {
  const { utilizador } = useAutenticacao()
  const navegar = useNavigate()
  // Quem veio do feed volta aos mesmos filtros e à mesma página.
  const estado = useLocation().state as { filtros?: string } | null
  const feed = estado?.filtros ? `/?${estado.filtros}` : '/'
  const { dados: pedido, erro, recarregar } = useDados<DetalhePedido>(`/requests/${id}`)
  const [erroAcao, setErroAcao] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [aEditar, setAEditar] = useState(false)

  // Ofertas novas e mudanças de estado feitas pela outra pessoa. O pedido também se atualiza ao
  // religar, para apanhar o que mudou sem rede.
  useEffect(() => {
    const { socket, largar } = usarSocket()
    const aoMudar = (aviso: { id: string }) => {
      if (aviso.id === id) recarregar()
    }
    socket.on('request:updated', aoMudar)
    socket.io.on('reconnect', recarregar)
    return () => {
      socket.off('request:updated', aoMudar)
      socket.io.off('reconnect', recarregar)
      largar()
    }
  }, [id, recarregar])

  const fazer: Fazer = async (acao) => {
    setOcupado(true)
    setErroAcao(null)
    try {
      await acao()
      return true
    } catch (e) {
      setErroAcao(textoDoErro(e))
      return false
    } finally {
      setOcupado(false)
      // Também depois de um erro: um 409 quer dizer que o pedido mudou entretanto.
      recarregar()
    }
  }

  async function apagar() {
    setOcupado(true)
    try {
      await api.delete(`/requests/${id}`)
      void navegar(feed, { replace: true })
    } catch (e) {
      setErroAcao(textoDoErro(e))
      setOcupado(false)
    }
  }

  if (!pedido) {
    return (
      <main className={comum.pilha}>
        {erro ? (
          <p className={comum.erro} role="alert">
            {erro}
          </p>
        ) : (
          <p className={comum.nota} role="status">
            A carregar o pedido…
          </p>
        )}
        <Link to={feed}>Voltar aos pedidos</Link>
      </main>
    )
  }

  const eu = utilizador?.id
  const souAutor = pedido.author?.id === eu
  const souAjudante = pedido.acceptedHelper?.id === eu
  const aberto = pedido.status === 'open'
  const emCurso = pedido.status === 'in_progress'
  const jaOfereci = pedido.offers.some((o) => o.helper?.id === eu)
  const comChat = !aberto && (souAutor || souAjudante)
  const acao = { pedidoId: id, fazer, ocupado }

  return (
    <main className={comum.pilha}>
      <title>{`${pedido.title} · Campus Help`}</title>
      <Link to={feed}>‹ Voltar aos pedidos</Link>

      {(erroAcao ?? erro) && (
        <p className={comum.erro} role="alert">
          {erroAcao ?? erro}
        </p>
      )}

      {aEditar && aberto ? (
        <FormularioEditar
          pedido={pedido}
          fechar={() => {
            setAEditar(false)
            recarregar()
          }}
        />
      ) : (
        <article className={comum.cartao}>
          <div className={comum.linha}>
            <EtiquetaEstado estado={pedido.status} />
            {pedido.uc && <span className={comum.etiqueta}>{pedido.uc.name}</span>}
            {pedido.topic && <span className={comum.nota}>{pedido.topic.name}</span>}
          </div>
          <h1 className={comum.titulo}>{pedido.title}</h1>
          <p className={comum.nota}>
            <NomePessoa pessoa={pedido.author} /> · {haQuantoTempo(pedido.createdAt)}
            {pedido.acceptedHelper && (
              <>
                {' '}
                · com a ajuda de <NomePessoa pessoa={pedido.acceptedHelper} />
              </>
            )}
          </p>
          <p className={comum.texto}>{pedido.description}</p>
          {souAutor && aberto && (
            <div className={comum.linha}>
              <button
                type="button"
                className={comum.botaoSecundario}
                onClick={() => setAEditar(true)}
              >
                Editar
              </button>
              <BotaoConfirmar
                texto="Apagar"
                pergunta="Apagar o pedido de vez?"
                ocupado={ocupado}
                aoConfirmar={() => void apagar()}
              />
            </div>
          )}
        </article>
      )}

      {pedido.resolution && (
        <section className={comum.cartao}>
          <h2 className={comum.subtitulo}>Resposta final</h2>
          <p className={comum.texto}>{pedido.resolution.answer}</p>
          {pedido.rating && (
            <p className={comum.nota}>
              {NOME_AVALIACAO[pedido.rating.value]}
              {pedido.rating.comment && ` · “${pedido.rating.comment}”`}
            </p>
          )}
        </section>
      )}

      {souAutor && pedido.status === 'resolved' && !pedido.rating && (
        <FormularioAvaliar {...acao} />
      )}

      {!souAutor && aberto && !jaOfereci && <FormularioOferta {...acao} />}

      {aberto && (
        <section className={comum.pilha}>
          <h2 className={comum.subtitulo}>Ofertas de ajuda</h2>
          {pedido.offers.length === 0 && (
            <p className={comum.nota}>
              {souAutor
                ? 'Ainda ninguém se ofereceu. Recebes um alerta quando acontecer.'
                : 'Ainda ninguém se ofereceu.'}
            </p>
          )}
          <ul className={comum.lista}>
            {pedido.offers.map((o) => (
              <CartaoOferta
                key={o.id}
                oferta={o}
                podeAceitar={souAutor}
                minha={o.helper?.id === eu}
                {...acao}
              />
            ))}
          </ul>
        </section>
      )}

      {comChat && <Chat pedidoId={id} soLeitura={pedido.status === 'resolved'} />}

      {souAutor && emCurso && (
        <>
          <FormularioResolver {...acao} />
          <BotaoConfirmar
            texto="Reabrir pedido"
            pergunta="Deixar esta ajuda e escolher outra pessoa? Quem vier a seguir vai ver as mensagens deste chat."
            ocupado={ocupado}
            aoConfirmar={() => void fazer(() => api.post(`/requests/${id}/reopen`))}
          />
        </>
      )}

      {emCurso && !comChat && (
        <p className={comum.nota}>Este pedido já está a ser respondido por outra pessoa.</p>
      )}
    </main>
  )
}

function Pedido() {
  const { id } = useParams()
  if (!idValido(id)) return <NaoEncontrada />
  // A key faz a página recomeçar do zero ao saltar de um pedido para outro (ex.: pelo sino).
  return <PaginaPedido key={id} id={id} />
}

export default Pedido
