import { Navigate, useLocation } from 'react-router'
import { useAutenticacao } from '../autenticacao/contexto.ts'

// Login, implementado no #19. Por agora só tem o botão de teste (ver FornecedorAutenticacao).
function Login() {
  const { utilizador, entrar } = useAutenticacao()
  // A página que o utilizador tentou abrir antes de ser mandado para o login.
  const destino = (useLocation().state as { de?: string } | null)?.de ?? '/'

  // Com sessão iniciada (logo depois de entrar, ou se já estava), segue para o destino.
  if (utilizador) return <Navigate to={destino} replace />

  return (
    <main>
      <h1>Entrar</h1>
      <button type="button" onClick={() => void entrar('teste@ipvc.pt', '')}>
        Entrar (teste)
      </button>
    </main>
  )
}

export default Login
