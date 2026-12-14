import { createContext, useContext } from 'react'

export type Utilizador = {
  id: string
  nome: string
  email: string
}

type ValorAutenticacao = {
  // null quando não há sessão iniciada
  utilizador: Utilizador | null
  entrar: (email: string, password: string) => Promise<void>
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
