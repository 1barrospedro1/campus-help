import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { useAutenticacao } from '../autenticacao/contexto.ts'
import AvisoServidor from '../componentes/AvisoServidor.tsx'
import Campo from '../componentes/Campo.tsx'
import { errosDoFormulario, SEM_ERROS, type ErrosFormulario } from '../erros.ts'
import comum from '../estilos/comum.module.css'
import type { Curso } from '../tipos.ts'
import { useDados } from '../useDados.ts'

// A mesma regra da API: o domínio principal ou um subdomínio (ex.: estg.ipvc.pt).
const EMAIL_IPVC = /^[^\s@]+@([a-z0-9-]+\.)*ipvc\.pt$/i

function Registo() {
  const { utilizador, registar } = useAutenticacao()
  const estado = useLocation().state as { de?: string } | null
  const cursos = useDados<Curso[]>('/courses')
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [cursoEscolhido, setCurso] = useState('')
  const [ano, setAno] = useState('')
  const [erros, setErros] = useState(SEM_ERROS)
  const [aEnviar, setAEnviar] = useState(false)

  if (utilizador) return <Navigate to={estado?.de ?? '/'} replace />

  // Enquanto só houver um curso no catálogo, já vem escolhido.
  const unico = cursos.dados?.length === 1 ? cursos.dados[0]?.id : undefined
  const curso = cursoEscolhido || unico || ''

  function validar(): ErrosFormulario | null {
    const campos: Record<string, string> = {}
    if (nome.trim().length < 2) campos.name = 'Escreve o teu nome'
    if (!EMAIL_IPVC.test(email.trim())) campos.email = 'Usa o teu email do IPVC (@ipvc.pt)'
    if (password.length < 8) campos.password = 'A password tem de ter pelo menos 8 caracteres'
    if (!curso) campos.course = 'Escolhe o curso'
    if (!ano) campos.year = 'Escolhe o ano'
    return Object.keys(campos).length > 0 ? { campos } : null
  }

  async function submeter(evento: FormEvent) {
    evento.preventDefault()
    const invalidos = validar()
    setErros(invalidos ?? SEM_ERROS)
    if (invalidos) return
    setAEnviar(true)
    try {
      await registar({ name: nome, email, password, course: curso, year: Number(ano) })
    } catch (e) {
      setErros(errosDoFormulario(e))
      setAEnviar(false)
    }
  }

  return (
    <main className={comum.estreita}>
      <title>Criar conta · Campus Help</title>
      <form className={comum.cartao} noValidate onSubmit={(e) => void submeter(e)}>
        <h1 className={comum.titulo}>Criar conta</h1>
        {(erros.geral ?? cursos.erro) && (
          <p className={comum.erro} role="alert">
            {erros.geral ?? cursos.erro}
          </p>
        )}
        <Campo rotulo="Nome" erro={erros.campos.name}>
          {(a) => (
            <input
              {...a}
              autoComplete="name"
              maxLength={80}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
          )}
        </Campo>
        <Campo
          rotulo="Email do IPVC"
          erro={erros.campos.email}
          ajuda="Vamos enviar um link para confirmares que é teu."
        >
          {(a) => (
            <input
              {...a}
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}
        </Campo>
        <Campo rotulo="Password" erro={erros.campos.password} ajuda="No mínimo 8 caracteres.">
          {(a) => (
            <input
              {...a}
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}
        </Campo>
        <Campo rotulo="Curso" erro={erros.campos.course}>
          {(a) => (
            <select {...a} value={curso} onChange={(e) => setCurso(e.target.value)}>
              <option value="">{cursos.aCarregar ? 'A carregar…' : 'Escolhe o curso'}</option>
              {cursos.dados?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
        </Campo>
        <Campo rotulo="Ano" erro={erros.campos.year}>
          {(a) => (
            <select {...a} value={ano} onChange={(e) => setAno(e.target.value)}>
              <option value="">Escolhe o ano</option>
              {[1, 2, 3].map((n) => (
                <option key={n} value={n}>
                  {n}.º ano
                </option>
              ))}
            </select>
          )}
        </Campo>
        <button type="submit" className={comum.botao} disabled={aEnviar}>
          {aEnviar ? 'A criar a conta…' : 'Criar conta'}
        </button>
        {aEnviar && <AvisoServidor />}
        <p className={comum.nota}>
          Já tens conta?{' '}
          <Link to="/login" state={estado}>
            Entrar
          </Link>
        </p>
      </form>
    </main>
  )
}

export default Registo
