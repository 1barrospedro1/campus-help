import { Link } from 'react-router'

// Qualquer endereço que não corresponda a uma rota.
function NaoEncontrada() {
  return (
    <main>
      <h1>Página não encontrada</h1>
      <Link to="/">Voltar aos pedidos</Link>
    </main>
  )
}

export default NaoEncontrada
