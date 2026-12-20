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

// O que fazer quando a API recusa o token (expirou ou a conta já não existe). Quem define é o
// FornecedorAutenticacao, que termina a sessão; a RotaProtegida manda depois para o login.
let aoExpirar: () => void = () => {}
export function definirAoExpirar(funcao: () => void): void {
  aoExpirar = funcao
}

// Um problema num campo, nos erros de validação (ex.: { caminho: 'body.email', mensagem: '...' }).
export type DetalheErro = { caminho: string; mensagem: string }

// Erro devolvido pela API (ou falta de ligação, com estado 0).
// O ecrã mostra a `message` ao utilizador e pode decidir pelo `estado` ou pelo `codigo`
// (ex.: 'VALIDATION_ERROR', 'DUPLICATE'; lista em docs/api.md).
// Os formulários usam os `detalhes` para mostrar cada erro junto do campo certo.
export class ErroApi extends Error {
  readonly estado: number
  readonly codigo: string | null
  readonly detalhes: DetalheErro[]

  constructor(
    estado: number,
    mensagem: string,
    codigo: string | null = null,
    detalhes: DetalheErro[] = [],
  ) {
    super(mensagem)
    this.name = 'ErroApi'
    this.estado = estado
    this.codigo = codigo
    this.detalhes = detalhes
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
  if (!resposta.ok) {
    // Só se o token recusado ainda for o atual: a resposta pode ser de uma sessão anterior.
    if (resposta.status === 401 && token && token === lerToken()) aoExpirar()
    throw erroDaResposta(dados, resposta.status)
  }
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

// A API responde sempre { error: { code, message, details } } (formato do #8, em docs/api.md).
// Se a resposta não vier nesse formato (ex.: erro de um proxy), usa a mensagem por estado.
function erroDaResposta(dados: unknown, estado: number): ErroApi {
  const erro = (dados as { error?: unknown } | undefined)?.error
  if (!erro || typeof erro !== 'object') return new ErroApi(estado, mensagemPorEstado(estado))

  const { code, message, details } = erro as {
    code?: unknown
    message?: unknown
    details?: unknown
  }
  return new ErroApi(
    estado,
    typeof message === 'string' && message ? message : mensagemPorEstado(estado),
    typeof code === 'string' ? code : null,
    lerDetalhes(details),
  )
}

// Fica só com os detalhes que têm caminho e mensagem em texto.
function lerDetalhes(details: unknown): DetalheErro[] {
  if (!Array.isArray(details)) return []
  return details.flatMap((d) => {
    const { path, message } = (d ?? {}) as { path?: unknown; message?: unknown }
    return typeof path === 'string' && typeof message === 'string'
      ? [{ caminho: path, mensagem: message }]
      : []
  })
}

function mensagemPorEstado(estado: number): string {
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
