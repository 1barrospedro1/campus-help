import { useEffect, useState } from 'react'
import comum from '../estilos/comum.module.css'

const ESPERA_MS = 5000

// O servidor gratuito adormece quando ninguém o usa e demora cerca de um minuto a acordar.
// Mostrar só enquanto se espera pela API: o aviso aparece se a resposta passar dos 5 segundos.
//   {aEnviar && <AvisoServidor />}
function AvisoServidor() {
  const [demora, setDemora] = useState(false)

  useEffect(() => {
    const espera = setTimeout(() => setDemora(true), ESPERA_MS)
    return () => clearTimeout(espera)
  }, [])

  if (!demora) return null
  return (
    <p className={comum.nota} role="status">
      O servidor está a acordar. Pode demorar cerca de um minuto, não feches a página.
    </p>
  )
}

export default AvisoServidor
