import type { FormEvent } from 'react'
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router'
import { useAutenticacao } from '../autenticacao/contexto.ts'
import AvisoEmail from './AvisoEmail.tsx'
import styles from './Layout.module.css'
import SinoNotificacoes from './SinoNotificacoes.tsx'

// Barra de cima comum a todas as páginas com sessão iniciada (wireframe 1).
// O <Outlet /> é o sítio onde aparece a página da rota atual.
function Layout() {
  // Ao sair, a RotaProtegida deixa de ter utilizador e manda para o login.
  const { sair } = useAutenticacao()
  const navegar = useNavigate()
  const { pathname } = useLocation()
  const [parametros] = useSearchParams()
  const pesquisaAtual = pathname === '/arquivo' ? (parametros.get('q') ?? '') : ''

  // Pesquisa ao carregar em Enter e não a cada letra: o índice de texto da API só encontra
  // palavras completas.
  function pesquisar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const q = String(new FormData(evento.currentTarget).get('q') ?? '').trim()
    void navegar(q ? `/arquivo?${new URLSearchParams({ q })}` : '/arquivo')
  }

  return (
    <>
      <header className={styles.barra}>
        <div className={styles.conteudo}>
          <Link to="/" className={styles.logo}>
            Campus Help
          </Link>

          {/* A key repõe o texto quando a pesquisa muda por outro lado (ex.: botão de voltar). */}
          <form role="search" className={styles.formulario} onSubmit={pesquisar}>
            <input
              key={pesquisaAtual}
              type="search"
              name="q"
              defaultValue={pesquisaAtual}
              maxLength={200}
              className={styles.pesquisa}
              placeholder="Pesquisar no arquivo de dúvidas…"
              aria-label="Pesquisar no arquivo de dúvidas resolvidas"
            />
          </form>

          <nav className={styles.acoes}>
            <Link to="/pedidos/novo" className={styles.botaoPedir}>
              + Pedir ajuda
            </Link>
            <SinoNotificacoes />
            <Link to="/perfil" className={styles.perfil}>
              Perfil
            </Link>
            <button type="button" className={styles.sair} onClick={sair}>
              Sair
            </button>
          </nav>
        </div>
      </header>

      <AvisoEmail />
      <Outlet />
    </>
  )
}

export default Layout
