import { BrowserRouter, Route, Routes } from 'react-router'
import FornecedorAutenticacao from './autenticacao/FornecedorAutenticacao.tsx'
import RotaProtegida from './autenticacao/RotaProtegida.tsx'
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
    <FornecedorAutenticacao>
      <BrowserRouter>
        <Routes>
          {/* Sem barra de cima: ainda não há sessão iniciada. */}
          <Route path="/login" element={<Login />} />
          <Route path="/registo" element={<Registo />} />

          {/* Só com sessão iniciada, e com a barra de cima à volta da página. */}
          <Route element={<RotaProtegida />}>
            <Route element={<Layout />}>
              <Route path="/" element={<Feed />} />
              <Route path="/pedidos/novo" element={<NovoPedido />} />
              <Route path="/pedidos/:id" element={<Pedido />} />
              <Route path="/perfil" element={<Perfil />} />
              <Route path="*" element={<NaoEncontrada />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </FornecedorAutenticacao>
  )
}

export default App
