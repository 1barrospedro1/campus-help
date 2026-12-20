import { useCallback, useEffect, useState } from 'react'
import { api } from './api.ts'
import { textoDoErro } from './erros.ts'

type Resultado<T> = { caminho: string; versao: number; dados?: T; erro?: string }

// Faz um GET à API e volta a fazê-lo quando o caminho muda ou quando se chama recarregar().
// Com caminho null não pede nada. Ao recarregar, os dados antigos ficam no ecrã até chegarem os
// novos; ao mudar de caminho, desaparecem logo.
//   const { dados, erro, aCarregar, recarregar } = useDados<Curso[]>('/courses')
export function useDados<T>(caminho: string | null) {
  const [versao, setVersao] = useState(0)
  const [resultado, setResultado] = useState<Resultado<T> | null>(null)

  useEffect(() => {
    if (caminho === null) return
    // Uma resposta que chega depois de se ter mudado de caminho é ignorada.
    let ativo = true
    api
      .get<T>(caminho)
      .then((dados) => {
        if (ativo) setResultado({ caminho, versao, dados })
      })
      .catch((e: unknown) => {
        if (!ativo) return
        setResultado((antes) => ({
          caminho,
          versao,
          dados: antes?.caminho === caminho ? antes.dados : undefined,
          erro: textoDoErro(e),
        }))
      })
    return () => {
      ativo = false
    }
  }, [caminho, versao])

  const recarregar = useCallback(() => setVersao((v) => v + 1), [])
  const atual = resultado?.caminho === caminho ? resultado : null
  return {
    dados: atual?.dados,
    erro: atual?.erro,
    aCarregar: caminho !== null && atual?.versao !== versao,
    recarregar,
  }
}
