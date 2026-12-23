import { BrowserRouter, Route, Routes } from 'react-router'
import FornecedorAutenticacao from './autenticacao/FornecedorAutenticacao.tsx'
import RotaProtegida from './autenticacao/RotaProtegida.tsx'
import Layout from './componentes/Layout.tsx'
import Arquivo from './paginas/Arquivo.tsx'
import ConfirmarEmail from './paginas/ConfirmarEmail.tsx'
import Feed from './paginas/Feed.tsx'
import Login from './paginas/Login.tsx'
import NaoEncontrada from './paginas/NaoEncontrada.tsx'
import NovoPedido from './paginas/NovoPedido.tsx'
import Pedido from './paginas/Pedido.tsx'
import Perfil from './paginas/Perfil.tsx'
import Registo from './paginas/Registo.tsx'

// Cada endereço mostra uma página.
function App() {
  return (
    <FornecedorAutenticacao>
      <BrowserRouter>
        <Routes>
          {/* Sem barra de cima: não precisam de sessão iniciada. */}
          <Route path="/login" element={<Login />} />
          <Route path="/registo" element={<Registo />} />
          <Route path="/confirmar-email" element={<ConfirmarEmail />} />

          {/* Só com sessão iniciada, e com a barra de cima à volta da página. */}
          <Route element={<RotaProtegida />}>
            <Route element={<Layout />}>
              <Route path="/" element={<Feed />} />
              <Route path="/pedidos/novo" element={<NovoPedido />} />
              <Route path="/pedidos/:id" element={<Pedido />} />
              <Route path="/perfil" element={<Perfil />} />
              <Route path="/perfil/:id" element={<Perfil />} />
              <Route path="/arquivo" element={<Arquivo />} />
              <Route path="*" element={<NaoEncontrada />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </FornecedorAutenticacao>
  )
}

export default App
