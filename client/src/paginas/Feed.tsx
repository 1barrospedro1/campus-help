import { useEffect, useState } from 'react'
import { api, ErroApi } from '../api.ts'

// Feed de pedidos (wireframe 1), implementado no #20.
// Por agora só confirma que o cliente chega à API.
function Feed() {
  const [estadoApi, setEstadoApi] = useState('a verificar')

  useEffect(() => {
    api
      .get<{ status: string }>('/health')
      .then(() => setEstadoApi('ligada'))
      .catch((erro: unknown) =>
        setEstadoApi(erro instanceof ErroApi ? erro.message : 'sem ligação'),
      )
  }, [])

  return (
    <main>
      <h1>Pedidos de ajuda</h1>
      <p>
        API: <strong>{estadoApi}</strong>
      </p>
    </main>
  )
}

export default Feed
