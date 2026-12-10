// Cliente da API: todos os ecrãs falam com o servidor através daqui.
// Junta o token de login, converte o JSON e trata os erros sempre da mesma forma.

// Em desenvolvimento fica vazio e o Vite reencaminha /api para a API local.
// Em produção é o URL da API no Render (ver client/.env.example).
const URL_BASE = `${import.meta.env.VITE_API_URL ?? ''}/api`

const CHAVE_TOKEN = 'campus-help:token'

// O token fica no localStorage para a sessão sobreviver a um refresh da página.
// O acesso pode falhar (ex.: navegação privada), por isso está sempre num try/catch.
export function lerToken(): string | null {
  try {
    return localStorage.getItem(CHAVE_TOKEN)
  } catch {
    return null
  }
}

export function guardarToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(CHAVE_TOKEN, token)
    else localStorage.removeItem(CHAVE_TOKEN)
  } catch {
    // sem localStorage: a sessão dura só enquanto a página estiver aberta
  }
}

// Erro devolvido pela API (ou falta de ligação, com estado 0).
// O ecrã mostra a `message` ao utilizador e pode decidir pelo `estado`.
export class ErroApi extends Error {
  readonly estado: number

  constructor(estado: number, mensagem: string) {
    super(mensagem)
    this.name = 'ErroApi'
    this.estado = estado
  }
}

type Metodo = 'GET' | 'POST' | 'PATCH' | 'DELETE'

async function pedido<T>(metodo: Metodo, caminho: string, corpo?: unknown): Promise<T> {
  const cabecalhos: Record<string, string> = {}
  if (corpo !== undefined) cabecalhos['Content-Type'] = 'application/json'

  const token = lerToken()
  if (token) cabecalhos.Authorization = `Bearer ${token}`

  let resposta: Response
  try {
    resposta = await fetch(URL_BASE + caminho, {
      method: metodo,
      headers: cabecalhos,
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    })
  } catch {
    throw new ErroApi(0, 'Sem ligação ao servidor. Tenta outra vez daqui a pouco.')
  }

  const dados = await lerJson(resposta)
  if (!resposta.ok) throw new ErroApi(resposta.status, mensagemDeErro(dados, resposta.status))
  return dados as T
}

// Respostas sem corpo (ex.: 204) ou que não são JSON dão undefined.
async function lerJson(resposta: Response): Promise<unknown> {
  const texto = await resposta.text()
  if (!texto) return undefined
  try {
    return JSON.parse(texto)
  } catch {
    return undefined
  }
}

// O formato dos erros da API fica definido no #8. Por agora aceita { error } e { message }.
function mensagemDeErro(dados: unknown, estado: number): string {
  if (dados && typeof dados === 'object') {
    const { error, message } = dados as { error?: unknown; message?: unknown }
    if (typeof error === 'string') return error
    if (typeof message === 'string') return message
  }
  if (estado === 401) return 'A sessão terminou. Entra outra vez.'
  if (estado === 403) return 'Não tens permissão para fazer isto.'
  if (estado === 404) return 'Não encontrado.'
  if (estado >= 500) return 'Erro no servidor. Tenta outra vez daqui a pouco.'
  return `Ocorreu um erro (${estado}).`
}

export const api = {
  get: <T>(caminho: string) => pedido<T>('GET', caminho),
  post: <T>(caminho: string, corpo?: unknown) => pedido<T>('POST', caminho, corpo ?? {}),
  patch: <T>(caminho: string, corpo: unknown) => pedido<T>('PATCH', caminho, corpo),
  delete: <T>(caminho: string) => pedido<T>('DELETE', caminho),
}
