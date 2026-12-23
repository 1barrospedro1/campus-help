import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useAutenticacao } from '../autenticacao/contexto.ts'
import comum from '../estilos/comum.module.css'
import { useDados } from '../useDados.ts'

// Página aberta pelo link do email de confirmação (#10). Funciona com ou sem sessão iniciada.
function ConfirmarEmail() {
  const token = useSearchParams()[0].get('token')
  const { utilizador, atualizar } = useAutenticacao()
  const { dados, erro } = useDados<{ verified: boolean }>(
    token ? `/auth/verify?token=${encodeURIComponent(token)}` : null,
  )
  const confirmado = dados?.verified === true

  // Com sessão iniciada neste browser, o aviso de email por confirmar desaparece logo.
  useEffect(() => {
    if (confirmado) void atualizar()
  }, [confirmado, atualizar])

  return (
    <main className={comum.estreita}>
      <title>Confirmar email · Campus Help</title>
      <div className={comum.cartao}>
        <h1 className={comum.titulo}>Confirmar email</h1>
        {confirmado ? (
          <p className={comum.sucesso} role="status">
            Email confirmado. Já podes publicar pedidos e oferecer ajuda.
          </p>
        ) : erro || !token ? (
          <p className={comum.erro} role="alert">
            {erro ?? 'Falta o código no endereço. Abre o link completo que está no email.'}
          </p>
        ) : (
          <p className={comum.nota} role="status">
            A confirmar…
          </p>
        )}
        <Link to={utilizador ? '/' : '/login'} className={comum.botao}>
          {utilizador ? 'Ir para os pedidos' : 'Entrar'}
        </Link>
      </div>
    </main>
  )
}

export default ConfirmarEmail
