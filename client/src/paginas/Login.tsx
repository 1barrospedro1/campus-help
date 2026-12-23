import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { useAutenticacao } from '../autenticacao/contexto.ts'
import Campo from '../componentes/Campo.tsx'
import { errosDoFormulario, SEM_ERROS } from '../erros.ts'
import comum from '../estilos/comum.module.css'

function Login() {
  const { utilizador, entrar } = useAutenticacao()
  // A página que o utilizador tentou abrir antes de ser mandado para o login.
  const estado = useLocation().state as { de?: string } | null
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [erros, setErros] = useState(SEM_ERROS)
  const [aEnviar, setAEnviar] = useState(false)

  // Com sessão iniciada (logo depois de entrar, ou se já estava), segue para o destino.
  if (utilizador) return <Navigate to={estado?.de ?? '/'} replace />

  async function submeter(evento: FormEvent) {
    evento.preventDefault()
    setAEnviar(true)
    setErros(SEM_ERROS)
    try {
      await entrar(email, password)
    } catch (e) {
      setErros(errosDoFormulario(e))
      setAEnviar(false)
    }
  }

  return (
    <main className={comum.estreita}>
      <title>Entrar · Campus Help</title>
      <form className={comum.cartao} onSubmit={(e) => void submeter(e)}>
        <h1 className={comum.titulo}>Entrar no Campus Help</h1>
        <p className={comum.nota}>A rede de entreajuda dos estudantes do IPVC.</p>
        {erros.geral && (
          <p className={comum.erro} role="alert">
            {erros.geral}
          </p>
        )}
        <Campo rotulo="Email do IPVC" erro={erros.campos.email}>
          {(a) => (
            <input
              {...a}
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}
        </Campo>
        <Campo rotulo="Password" erro={erros.campos.password}>
          {(a) => (
            <input
              {...a}
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}
        </Campo>
        <button type="submit" className={comum.botao} disabled={aEnviar}>
          {aEnviar ? 'A entrar…' : 'Entrar'}
        </button>
        <p className={comum.nota}>
          Ainda não tens conta?{' '}
          <Link to="/registo" state={estado}>
            Criar conta
          </Link>
        </p>
      </form>
    </main>
  )
}

export default Login
