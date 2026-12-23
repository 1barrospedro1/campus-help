import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { api, definirAoExpirar, guardarToken, lerToken } from '../api.ts'
import { textoDoErro } from '../erros.ts'
import { ContextoAutenticacao, type DadosRegisto, type Utilizador } from './contexto.ts'

type Sessao = { token: string; user: Utilizador }

// Guarda quem está com sessão iniciada e partilha-o com toda a app (ver contexto.ts).
function FornecedorAutenticacao({ children }: { children: ReactNode }) {
  const [utilizador, setUtilizador] = useState<Utilizador | null>(null)
  // Ao abrir a app, se já havia um token guardado, pergunta-se à API de quem é.
  const [aCarregar, setACarregar] = useState(() => lerToken() !== null)
  const [erro, setErro] = useState<string | null>(null)

  const sair = useCallback(() => {
    guardarToken(null)
    setUtilizador(null)
    setErro(null)
  }, [])

  const atualizar = useCallback(async () => {
    const token = lerToken()
    if (!token) return
    try {
      const eu = await api.get<Utilizador>('/auth/me')
      if (lerToken() !== token) return
      setUtilizador(eu)
      setErro(null)
    } catch (e) {
      // Um token recusado já terminou a sessão (definirAoExpirar). Aqui fica a falta de ligação,
      // que não deve obrigar a entrar outra vez.
      if (lerToken() === token) setErro(textoDoErro(e))
    } finally {
      setACarregar(false)
    }
  }, [])

  useEffect(() => {
    definirAoExpirar(sair)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- só muda o estado depois da resposta
    void atualizar()
  }, [sair, atualizar])

  function iniciar({ token, user }: Sessao) {
    guardarToken(token)
    setErro(null)
    setUtilizador(user)
  }

  async function entrar(email: string, password: string) {
    iniciar(await api.post<Sessao>('/auth/login', { email, password }))
  }

  async function registar(dados: DadosRegisto) {
    iniciar(await api.post<Sessao>('/auth/register', dados))
  }

  return (
    <ContextoAutenticacao.Provider
      value={{ utilizador, aCarregar, erro, entrar, registar, atualizar, sair }}
    >
      {children}
    </ContextoAutenticacao.Provider>
  )
}

export default FornecedorAutenticacao
