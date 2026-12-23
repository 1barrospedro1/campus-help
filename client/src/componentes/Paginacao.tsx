import comum from '../estilos/comum.module.css'

type Props = { pagina: number; paginas: number; mudar: (pagina: number) => void }

function Paginacao({ pagina, paginas, mudar }: Props) {
  // Acontece com um link antigo, ou se a lista encolheu entretanto.
  if (pagina > paginas) {
    return (
      <nav className={comum.linha} aria-label="Páginas">
        <span className={comum.nota}>Esta página não existe.</span>
        <button type="button" className={comum.botaoSecundario} onClick={() => mudar(paginas)}>
          Ir para a última página
        </button>
      </nav>
    )
  }
  if (paginas <= 1) return null
  return (
    <nav className={comum.linha} aria-label="Páginas">
      <button
        type="button"
        className={comum.botaoSecundario}
        disabled={pagina <= 1}
        onClick={() => mudar(pagina - 1)}
      >
        Anterior
      </button>
      <span className={comum.nota}>
        Página {pagina} de {paginas}
      </span>
      <button
        type="button"
        className={comum.botaoSecundario}
        disabled={pagina >= paginas}
        onClick={() => mudar(pagina + 1)}
      >
        Seguinte
      </button>
    </nav>
  )
}

export default Paginacao
