import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { useAutenticacao } from '../autenticacao/contexto.ts'
import AvisoServidor from '../componentes/AvisoServidor.tsx'
import Campo from '../componentes/Campo.tsx'
import { errosDoFormulario, SEM_ERROS } from '../erros.ts'
import comum from '../estilos/comum.module.css'
import styles from './Login.module.css'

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
    <main className={styles.pagina}>
      <title>Entrar · Campus Help</title>
      <header>
        <h1 className={styles.marca}>Campus Help</h1>
        <p className={styles.lema}>A rede de entreajuda dos estudantes do IPVC.</p>
      </header>

      <form className={`${comum.cartao} ${styles.formulario}`} onSubmit={(e) => void submeter(e)}>
        <h2 className={comum.titulo}>Entrar</h2>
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
        {aEnviar && <AvisoServidor />}
        <p className={comum.nota}>
          Ainda não tens conta?{' '}
          <Link to="/registo" state={estado}>
            Criar conta
          </Link>
        </p>
      </form>

      <ul className={styles.passos}>
        <li>
          <h2>Pede ajuda</h2>
          <p className={comum.nota}>Publica a tua dúvida e escolhe quem te ajuda.</p>
        </li>
        <li>
          <h2>Ajuda os outros</h2>
          <p className={comum.nota}>Recebe alertas das UCs que dominas e responde no chat.</p>
        </li>
        <li>
          <h2>Encontra respostas</h2>
          <p className={comum.nota}>Pesquisa as dúvidas que outros estudantes já resolveram.</p>
        </li>
      </ul>
    </main>
  )
}

export default Login
