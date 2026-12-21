import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useAutenticacao } from '../autenticacao/contexto.ts'
import CartaoPedido from '../componentes/CartaoPedido.tsx'
import OpcoesUcs from '../componentes/OpcoesUcs.tsx'
import Paginacao from '../componentes/Paginacao.tsx'
import comum from '../estilos/comum.module.css'
import { usarSocket } from '../tempoReal.ts'
import type { Pagina, ResumoPedido } from '../tipos.ts'
import { useCatalogo } from '../useCatalogo.ts'
import { useDados } from '../useDados.ts'
import styles from './Feed.module.css'

const ESTADOS = [
  ['', 'Todos'],
  ['open', 'Abertos'],
  ['in_progress', 'Em curso'],
  ['resolved', 'Resolvidos'],
] as const

const FILTROS = ['course', 'uc', 'topic', 'status'] as const

// Feed de pedidos (wireframe 1). Os filtros vivem no URL, com os mesmos nomes da API: podem ser
// partilhados e o botão de voltar funciona.
function Feed() {
  const { utilizador } = useAutenticacao()
  const [parametros, setParametros] = useSearchParams()
  const [novos, setNovos] = useState(0)

  const curso = parametros.get('course') ?? ''
  const uc = parametros.get('uc') ?? ''
  const tema = parametros.get('topic') ?? ''
  const estado = parametros.get('status') ?? ''
  const pagina = Number(parametros.get('page')) || 1

  // Sem curso escolhido, a lista de UCs é a do curso do próprio utilizador.
  const { cursos, ucs } = useCatalogo(curso || (utilizador?.course ?? null))
  const temas = ucs.find((u) => u.id === uc)?.topics ?? []

  const consulta = new URLSearchParams({ limit: '15', page: String(pagina) })
  for (const nome of FILTROS) {
    const valor = parametros.get(nome)
    if (valor) consulta.set(nome, valor)
  }
  const { dados, erro, aCarregar, recarregar } = useDados<Pagina<ResumoPedido>>(
    `/requests?${consulta}`,
  )

  // Pedidos de outras pessoas criados entretanto, que passem nos filtros. Não entram logo na
  // lista, para ela não saltar enquanto se está a ler.
  const eu = utilizador?.id
  useEffect(() => {
    const { socket, largar } = usarSocket()
    function aoCriar(p: ResumoPedido) {
      const passa =
        p.author?.id !== eu &&
        (!curso || p.course?.id === curso) &&
        (!uc || p.uc?.id === uc) &&
        (!tema || p.topic?.id === tema) &&
        (!estado || p.status === estado)
      if (passa) setNovos((n) => n + 1)
    }
    socket.on('request:new', aoCriar)
    return () => {
      socket.off('request:new', aoCriar)
      largar()
    }
  }, [eu, curso, uc, tema, estado])

  // Muda filtros no URL e volta à primeira página.
  function filtrar(mudancas: Record<string, string>) {
    const seguintes = new URLSearchParams(parametros)
    seguintes.delete('page')
    for (const [nome, valor] of Object.entries(mudancas)) {
      if (valor) seguintes.set(nome, valor)
      else seguintes.delete(nome)
    }
    setNovos(0)
    setParametros(seguintes)
  }

  function mudarPagina(nova: number) {
    const seguintes = new URLSearchParams(parametros)
    seguintes.set('page', String(nova))
    setParametros(seguintes)
    window.scrollTo(0, 0)
  }

  function mostrarNovos() {
    filtrar({})
    recarregar()
  }

  const comFiltros = Boolean(curso || uc || tema || estado)

  return (
    <main className={styles.pagina}>
      <title>Pedidos de ajuda · Campus Help</title>

      <aside className={styles.filtros} aria-label="Filtros">
        <label className={comum.campo}>
          <span className={comum.rotulo}>Curso</span>
          <select
            className={comum.entrada}
            value={curso}
            onChange={(e) => filtrar({ course: e.target.value, uc: '', topic: '' })}
          >
            <option value="">Todos</option>
            {cursos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className={comum.campo}>
          <span className={comum.rotulo}>UC</span>
          <select
            className={comum.entrada}
            value={uc}
            onChange={(e) => filtrar({ uc: e.target.value, topic: '' })}
          >
            <option value="">Todas</option>
            <OpcoesUcs ucs={ucs} />
          </select>
        </label>
        <label className={comum.campo}>
          <span className={comum.rotulo}>Tema</span>
          <select
            className={comum.entrada}
            value={tema}
            disabled={temas.length === 0}
            onChange={(e) => filtrar({ topic: e.target.value })}
          >
            <option value="">{uc ? 'Todos' : 'Escolhe primeiro a UC'}</option>
            {temas.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label className={comum.campo}>
          <span className={comum.rotulo}>Estado</span>
          <select
            className={comum.entrada}
            value={estado}
            onChange={(e) => filtrar({ status: e.target.value })}
          >
            {ESTADOS.map(([valor, nome]) => (
              <option key={valor} value={valor}>
                {nome}
              </option>
            ))}
          </select>
        </label>
        {comFiltros && (
          <button
            type="button"
            className={comum.botaoSecundario}
            onClick={() => filtrar({ course: '', uc: '', topic: '', status: '' })}
          >
            Limpar filtros
          </button>
        )}
      </aside>

      <section className={comum.pilha} aria-busy={aCarregar}>
        <div className={styles.topo}>
          <h1 className={comum.titulo}>Pedidos de ajuda</h1>
          <Link to="/arquivo">Ver dúvidas resolvidas</Link>
        </div>

        {novos > 0 && (
          <button type="button" className={styles.novos} onClick={mostrarNovos}>
            {novos === 1 ? 'Mostrar 1 pedido novo' : `Mostrar ${novos} pedidos novos`}
          </button>
        )}
        {erro && (
          <div className={comum.erro} role="alert">
            {erro}{' '}
            <button type="button" className={comum.botaoSecundario} onClick={recarregar}>
              Tentar outra vez
            </button>
          </div>
        )}
        {!dados && !erro && (
          <p className={comum.nota} role="status">
            A carregar pedidos…
          </p>
        )}
        {dados && dados.total === 0 && (
          <div className={comum.cartao}>
            <p className={comum.texto}>
              {comFiltros ? 'Nenhum pedido com estes filtros.' : 'Ainda não há pedidos.'}
            </p>
            <Link to="/pedidos/novo">Pedir ajuda</Link>
          </div>
        )}
        <ul className={comum.lista}>
          {dados?.items.map((p) => (
            <CartaoPedido key={p.id} pedido={p} filtros={parametros.toString()} />
          ))}
        </ul>
        {dados && <Paginacao pagina={dados.page} paginas={dados.pages} mudar={mudarPagina} />}
      </section>
    </main>
  )
}

export default Feed
