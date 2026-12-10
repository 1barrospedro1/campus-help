import { useState, type ReactNode } from 'react'
import { guardarToken, lerToken } from '../api.ts'
import { ContextoAutenticacao, type Utilizador } from './contexto.ts'

// PROVISÓRIO até ao #11 (login com JWT): não há API de login, por isso entrar cria um
// utilizador de teste e um token falso. Quando o #11 estiver feito, só mudam as duas
// funções marcadas abaixo para chamar a API (POST /api/auth/login e GET /api/auth/me).
const TOKEN_TESTE = 'token-de-teste'

function utilizadorDeTeste(email: string): Utilizador {
  return { id: 'teste', nome: 'Estudante de teste', email }
}

// A trocar no #11: GET /api/auth/me com o token guardado.
function utilizadorDoToken(token: string | null): Utilizador | null {
  return token === TOKEN_TESTE ? utilizadorDeTeste('teste@ipvc.pt') : null
}

function FornecedorAutenticacao({ children }: { children: ReactNode }) {
  // Ao abrir a app, se já havia um token guardado, a sessão continua.
  const [utilizador, setUtilizador] = useState(() => utilizadorDoToken(lerToken()))

  // A trocar no #11: POST /api/auth/login com o email e a password, que devolve o token.
  async function entrar(email: string, _password: string) {
    guardarToken(TOKEN_TESTE)
    setUtilizador(utilizadorDeTeste(email))
  }

  function sair() {
    guardarToken(null)
    setUtilizador(null)
  }

  return (
    <ContextoAutenticacao.Provider value={{ utilizador, entrar, sair }}>
      {children}
    </ContextoAutenticacao.Provider>
  )
}

export default FornecedorAutenticacao
