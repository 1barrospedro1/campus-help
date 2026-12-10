import { useEffect, useState } from 'react'

type ApiStatus = 'a verificar' | 'ligada' | 'sem ligação'

// Feed de pedidos (wireframe 1), implementado no #20.
// Por agora só confirma que o cliente chega à API.
function Feed() {
  const [api, setApi] = useState<ApiStatus>('a verificar')

  useEffect(() => {
    fetch('/api/health')
      .then((res) => setApi(res.ok ? 'ligada' : 'sem ligação'))
      .catch(() => setApi('sem ligação'))
  }, [])

  return (
    <main>
      <h1>Pedidos de ajuda</h1>
      <p>
        API: <strong>{api}</strong>
      </p>
    </main>
  )
}

export default Feed
