import { ErroApi } from './api.ts'

export const textoDoErro = (erro: unknown): string =>
  erro instanceof ErroApi ? erro.message : 'Ocorreu um erro. Tenta outra vez.'

// Um id do MongoDB. Com outro formato no endereço, nem vale a pena perguntar à API.
export const idValido = (id: string | undefined): id is string => /^[a-f\d]{24}$/i.test(id ?? '')

// Erros de um formulário: um por campo (ex.: `email`) e, em `geral`, o que não é de nenhum campo.
export type ErrosFormulario = { geral?: string; campos: Record<string, string> }
export const SEM_ERROS: ErrosFormulario = { campos: {} }

// As regras do título e da descrição, iguais ao criar e ao editar um pedido. A API volta a
// verificá-las.
export function errosDoPedido(titulo: string, descricao: string): Record<string, string> {
  const campos: Record<string, string> = {}
  if (titulo.trim().length < 5) campos.title = 'Escreve um título com pelo menos 5 caracteres'
  if (!descricao.trim()) campos.description = 'Explica a tua dúvida'
  return campos
}

// A API diz o campo no caminho (`body.email`). Fica só o primeiro erro de cada campo.
export function errosDoFormulario(erro: unknown): ErrosFormulario {
  const campos: Record<string, string> = {}
  if (erro instanceof ErroApi) {
    for (const { caminho, mensagem } of erro.detalhes) {
      const campo = caminho.replace(/^body\./, '')
      if (caminho.startsWith('body.') && !campos[campo]) campos[campo] = mensagem
    }
  }
  return Object.keys(campos).length > 0 ? { campos } : { geral: textoDoErro(erro), campos }
}
