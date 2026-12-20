import { useParams } from 'react-router'

// Página do pedido (wireframe 2), implementada no #22.
function Pedido() {
  // O :id da rota /pedidos/:id. Em /pedidos/42, id = '42'.
  const { id } = useParams()

  return (
    <main>
      <h1>Pedido {id}</h1>
    </main>
  )
}

export default Pedido
