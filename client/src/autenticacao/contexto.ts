import { createContext, useContext } from 'react'

// O próprio utilizador, como a API o devolve em /api/auth/me.
export type Utilizador = {
  id: string
  name: string
  email: string
  emailVerified: boolean
  course: string
  year: number
}

export type DadosRegisto = {
  name: string
  email: string
  password: string
  course: string
  year: number
}

type ValorAutenticacao = {
  // null quando não há sessão iniciada
  utilizador: Utilizador | null
  // true ao abrir a app, enquanto se confirma com a API a sessão guardada
  aCarregar: boolean
  // a API não respondeu ao confirmar a sessão guardada
  erro: string | null
  entrar: (email: string, password: string) => Promise<void>
  registar: (dados: DadosRegisto) => Promise<void>
  // volta a pedir os dados do utilizador (ex.: depois de confirmar o email)
  atualizar: () => Promise<void>
  sair: () => void
}

export const ContextoAutenticacao = createContext<ValorAutenticacao | null>(null)

// Qualquer componente dentro do <FornecedorAutenticacao> sabe quem está com sessão iniciada:
// const { utilizador, entrar, sair } = useAutenticacao()
export function useAutenticacao(): ValorAutenticacao {
  const valor = useContext(ContextoAutenticacao)
  if (!valor) throw new Error('useAutenticacao tem de estar dentro de <FornecedorAutenticacao>')
  return valor
}
