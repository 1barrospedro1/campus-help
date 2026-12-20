import { Navigate, Outlet, useLocation } from 'react-router'
import { useAutenticacao } from './contexto.ts'

// Envolve as rotas que precisam de sessão. Sem sessão, manda para o login e
// guarda a página pedida em `de`, para o login voltar lá depois de entrar.
function RotaProtegida() {
  const { utilizador } = useAutenticacao()
  const local = useLocation()

  if (!utilizador) return <Navigate to="/login" replace state={{ de: local.pathname }} />

  return <Outlet />
}

export default RotaProtegida
