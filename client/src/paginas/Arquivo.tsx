import { Link, useSearchParams } from 'react-router'
import Paginacao from '../componentes/Paginacao.tsx'
import comum from '../estilos/comum.module.css'
import { NOME_AVALIACAO, type ItemArquivo, type Pagina } from '../tipos.ts'
import { useDados } from '../useDados.ts'

// Arquivo de dúvidas resolvidas (#28). A pesquisa vem da barra de cima, em `?q=`.
function Arquivo() {
  const [parametros, setParametros] = useSearchParams()
  const q = parametros.get('q') ?? ''
  const pagina = Number(parametros.get('page')) || 1
  const { dados, erro } = useDados<Pagina<ItemArquivo>>(
    `/archive?${new URLSearchParams({ q, page: String(pagina), limit: '10' })}`,
  )

  function mudarPagina(nova: number) {
    setParametros({ ...(q ? { q } : {}), page: String(nova) })
    window.scrollTo(0, 0)
  }

  return (
    <main className={comum.pilha}>
      <title>Arquivo · Campus Help</title>
      <h1 className={comum.titulo}>
        {q ? `Dúvidas resolvidas sobre “${q}”` : 'Dúvidas resolvidas'}
      </h1>
      {erro && (
        <p className={comum.erro} role="alert">
          {erro}
        </p>
      )}
      {!dados && !erro && (
        <p className={comum.nota} role="status">
          A pesquisar…
        </p>
      )}
      {dados && (
        <p className={comum.nota} role="status">
          {dados.total === 0
            ? 'Não encontrámos nenhuma dúvida resolvida.'
            : dados.total === 1
              ? '1 resultado'
              : `${dados.total} resultados`}
        </p>
      )}
      <ul className={comum.lista}>
        {dados?.items.map((d) => (
          <li key={d.id} className={comum.cartao}>
            <h2 className={comum.subtitulo}>
              <Link to={`/pedidos/${d.id}`}>{d.title}</Link>
            </h2>
            <div className={comum.linha}>
              {d.uc && <span className={comum.etiqueta}>{d.uc.name}</span>}
              {d.topic && <span className={comum.nota}>{d.topic.name}</span>}
              {d.rating && <span className={comum.nota}>{NOME_AVALIACAO[d.rating]}</span>}
            </div>
            {d.answer && <p className={comum.texto}>{d.answer}</p>}
          </li>
        ))}
      </ul>
      {dados && <Paginacao pagina={dados.page} paginas={dados.pages} mudar={mudarPagina} />}
      {dados && (
        <p className={comum.nota}>
          Não encontraste o que procuravas? <Link to="/pedidos/novo">Pede ajuda</Link>.
        </p>
      )}
    </main>
  )
}

export default Arquivo
