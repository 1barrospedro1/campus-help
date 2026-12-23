import { Link } from 'react-router'
import comum from '../estilos/comum.module.css'
import { haQuantoTempo } from '../tempo.ts'
import type { ResumoPedido } from '../tipos.ts'
import styles from './CartaoPedido.module.css'
import EtiquetaEstado from './EtiquetaEstado.tsx'

const ofertas = (n: number) => (n === 0 ? 'sem ofertas' : n === 1 ? '1 oferta' : `${n} ofertas`)

// `filtros`: os do feed (ex.: "uc=...&page=2"), para a página do pedido saber voltar a eles.
type Props = { pedido: ResumoPedido; filtros?: string }

// Um pedido numa lista (wireframe 1): UC, idade e número de ofertas. O cartão todo é clicável.
function CartaoPedido({ pedido, filtros }: Props) {
  return (
    <li className={styles.cartao}>
      <div className={styles.topo}>
        <h2 className={styles.titulo}>
          <Link to={`/pedidos/${pedido.id}`} state={{ filtros }} className={styles.ligacao}>
            {pedido.title}
          </Link>
        </h2>
        <EtiquetaEstado estado={pedido.status} />
      </div>
      <div className={comum.linha}>
        {pedido.uc && <span className={comum.etiqueta}>{pedido.uc.name}</span>}
        {pedido.topic && <span className={comum.nota}>{pedido.topic.name}</span>}
      </div>
      <p className={comum.nota}>
        {pedido.author?.name ?? 'Conta apagada'} ·{' '}
        <time dateTime={pedido.createdAt}>{haQuantoTempo(pedido.createdAt)}</time> ·{' '}
        {ofertas(pedido.offersCount)}
      </p>
    </li>
  )
}

export default CartaoPedido
