import { useState } from 'react'
import comum from '../estilos/comum.module.css'

type Props = { texto: string; pergunta: string; ocupado: boolean; aoConfirmar: () => void }

// Botão para ações que não se desfazem: o primeiro clique mostra a pergunta e só o segundo faz.
function BotaoConfirmar({ texto, pergunta, ocupado, aoConfirmar }: Props) {
  const [aPerguntar, setAPerguntar] = useState(false)

  if (!aPerguntar) {
    return (
      <button
        type="button"
        className={comum.botaoSecundario}
        disabled={ocupado}
        onClick={() => setAPerguntar(true)}
      >
        {texto}
      </button>
    )
  }
  return (
    <div className={comum.linha} role="group" aria-label={pergunta}>
      <span>{pergunta}</span>
      <button
        type="button"
        className={comum.botao}
        disabled={ocupado}
        onClick={() => {
          setAPerguntar(false)
          aoConfirmar()
        }}
      >
        Sim, {texto.toLowerCase()}
      </button>
      <button type="button" className={comum.botaoSecundario} onClick={() => setAPerguntar(false)}>
        Não
      </button>
    </div>
  )
}

export default BotaoConfirmar
