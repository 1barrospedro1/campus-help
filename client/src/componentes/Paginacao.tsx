import comum from '../estilos/comum.module.css'

type Props = { pagina: number; paginas: number; mudar: (pagina: number) => void }

function Paginacao({ pagina, paginas, mudar }: Props) {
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
