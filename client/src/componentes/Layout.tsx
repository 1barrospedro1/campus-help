import { Link, Outlet } from 'react-router'
import { useAutenticacao } from '../autenticacao/contexto.ts'
import styles from './Layout.module.css'

// Barra de cima comum a todas as páginas com sessão iniciada (wireframe 1).
// O <Outlet /> é o sítio onde aparece a página da rota atual.
function Layout() {
  // Ao sair, a RotaProtegida deixa de ter utilizador e manda para o login.
  const { sair } = useAutenticacao()

  return (
    <>
      <header className={styles.barra}>
        <div className={styles.conteudo}>
          <Link to="/" className={styles.logo}>
            Campus Help
          </Link>

          {/* Só desenhada por agora: a pesquisa no arquivo é o #28. */}
          <input
            type="search"
            className={styles.pesquisa}
            placeholder="Pesquisar dúvidas, UC, temas…"
            aria-label="Pesquisar"
          />

          <nav className={styles.acoes}>
            <Link to="/pedidos/novo" className={styles.botaoPedir}>
              + Pedir ajuda
            </Link>
            <Link to="/perfil" className={styles.perfil}>
              Perfil
            </Link>
            <button type="button" className={styles.sair} onClick={sair}>
              Sair
            </button>
          </nav>
        </div>
      </header>

      <Outlet />
    </>
  )
}

export default Layout
