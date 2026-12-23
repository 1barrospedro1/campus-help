// Formato das respostas da API, com os nomes dos campos tal como ela os devolve
// (docs/api.md e docs/modelo-de-dados.md).

export type Referencia = { id: string; name?: string; code?: string }
export type Pessoa = { id: string; name?: string; year?: number }

export type Curso = { id: string; code: string; name: string; school: string | null }
export type Tema = { id: string; name: string; suggested: boolean }
export type Uc = {
  id: string
  course: string
  name: string
  year: number
  semester: number
  topics: Tema[]
}

export type EstadoPedido = 'open' | 'in_progress' | 'resolved'
export type ValorAvaliacao = 'useful' | 'very_useful'

export type ResumoPedido = {
  id: string
  title: string
  description: string
  status: EstadoPedido
  course: Referencia | null
  uc: Referencia | null
  topic: Referencia | null
  author: Pessoa | null
  offersCount: number
  createdAt: string
}

export type Oferta = {
  id: string
  helper: Pessoa | null
  message: string | null
  status: 'pending' | 'accepted' | 'declined'
  createdAt: string
}

export type DetalhePedido = ResumoPedido & {
  acceptedHelper: Pessoa | null
  offers: Oferta[]
  resolution: { answer: string; resolvedAt: string } | null
  rating: { value: ValorAvaliacao; comment?: string } | null
}

export type Pagina<T> = { items: T[]; total: number; page: number; pages: number }

export type ItemArquivo = {
  id: string
  title: string
  description: string | null
  answer: string | null
  uc: Referencia | null
  topic: Referencia | null
  rating: ValorAvaliacao | null
  resolvedAt: string | null
}

export type PerfilPublico = {
  id: string
  name: string
  course: Curso | null
  year: number
  skills: { id: string; name: string; year: number }[]
  stats: { requestsMade: number; helpsGiven: number }
  resolvedHelps: {
    id: string
    title: string
    uc: Referencia | null
    rating: ValorAvaliacao | null
    resolvedAt: string | null
  }[]
}

export const NOME_AVALIACAO: Record<ValorAvaliacao, string> = {
  useful: 'Ajuda útil',
  very_useful: 'Ajuda muito útil',
}
