import { BrowserRouter, Route, Routes } from 'react-router'
import Layout from './componentes/Layout.tsx'
import Feed from './paginas/Feed.tsx'
import Login from './paginas/Login.tsx'
import NaoEncontrada from './paginas/NaoEncontrada.tsx'
import NovoPedido from './paginas/NovoPedido.tsx'
import Pedido from './paginas/Pedido.tsx'
import Perfil from './paginas/Perfil.tsx'
import Registo from './paginas/Registo.tsx'

// Cada endereço mostra uma página. As páginas ainda estão vazias:
// cada uma é preenchida no seu issue (#19 a #23).
function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Sem barra de cima: ainda não há sessão iniciada. */}
        <Route path="/login" element={<Login />} />
        <Route path="/registo" element={<Registo />} />

        {/* Com a barra de cima: o Layout mostra a página dentro dele. */}
        <Route element={<Layout />}>
          <Route path="/" element={<Feed />} />
          <Route path="/pedidos/novo" element={<NovoPedido />} />
          <Route path="/pedidos/:id" element={<Pedido />} />
          <Route path="/perfil" element={<Perfil />} />
          <Route path="*" element={<NaoEncontrada />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
