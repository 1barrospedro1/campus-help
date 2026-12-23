import { useState } from 'react'
import { api } from '../api.ts'
import { useAutenticacao } from '../autenticacao/contexto.ts'
import { textoDoErro } from '../erros.ts'
import styles from './AvisoEmail.module.css'

// Faixa por baixo da barra enquanto o email não estiver confirmado (#10): até lá não se publica.
function AvisoEmail() {
  const { utilizador } = useAutenticacao()
  const [aEnviar, setAEnviar] = useState(false)
  const [mensagem, setMensagem] = useState<string | null>(null)

  if (!utilizador || utilizador.emailVerified) return null

  async function reenviar() {
    setAEnviar(true)
    try {
      const { emailSent } = await api.post<{ emailSent: boolean }>('/auth/resend-verification')
      setMensagem(
        emailSent
          ? 'Enviámos outro email. Vê também na pasta do lixo.'
          : 'Não foi possível enviar o email. Tenta mais tarde.',
      )
    } catch (e) {
      setMensagem(textoDoErro(e))
    } finally {
      setAEnviar(false)
    }
  }

  return (
    <div className={styles.faixa}>
      <div className={styles.conteudo}>
        <span role="status">
          {mensagem ??
            `Confirma o teu email (${utilizador.email}) para publicares pedidos e ofereceres ajuda.`}
        </span>
        <button
          type="button"
          className={styles.botao}
          disabled={aEnviar}
          onClick={() => void reenviar()}
        >
          Reenviar email
        </button>
      </div>
    </div>
  )
}

export default AvisoEmail
