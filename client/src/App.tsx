import { useEffect, useState } from 'react'

type ApiStatus = 'a verificar' | 'ligada' | 'sem ligação'

// Página provisória: só confirma que o cliente chega à API.
// O layout e as rotas da aplicação entram no issue #18.
function App() {
  const [api, setApi] = useState<ApiStatus>('a verificar')

  useEffect(() => {
    fetch('/api/health')
      .then((res) => setApi(res.ok ? 'ligada' : 'sem ligação'))
      .catch(() => setApi('sem ligação'))
  }, [])

  return (
    <main>
      <h1>Campus Help</h1>
      <p>Rede de entreajuda académica do IPVC.</p>
      <p>
        API: <strong>{api}</strong>
      </p>
    </main>
  )
}

export default App
