import { Navigate, Outlet, useLocation } from 'react-router'
import comum from '../estilos/comum.module.css'
import { useAutenticacao } from './contexto.ts'

// Envolve as rotas que precisam de sessão. Sem sessão, manda para o login e guarda em `de` a
// página pedida, com os filtros do URL, para o login voltar lá depois de entrar.
function RotaProtegida() {
  const { utilizador, aCarregar, erro, atualizar, sair } = useAutenticacao()
  const local = useLocation()

  if (utilizador) return <Outlet />

  if (aCarregar) {
    return (
      <main>
        <p className={comum.nota} role="status">
          A abrir o Campus Help… Se o servidor estiver parado, pode demorar cerca de um minuto.
        </p>
      </main>
    )
  }

  if (erro) {
    return (
      <main className={comum.pilha}>
        <p className={comum.erro} role="alert">
          {erro}
        </p>
        <div className={comum.linha}>
          <button type="button" className={comum.botao} onClick={() => void atualizar()}>
            Tentar outra vez
          </button>
          <button type="button" className={comum.botaoSecundario} onClick={sair}>
            Sair
          </button>
        </div>
      </main>
    )
  }

  return <Navigate to="/login" replace state={{ de: local.pathname + local.search }} />
}

export default RotaProtegida
