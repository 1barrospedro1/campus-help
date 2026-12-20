import type { EstadoPedido } from '../tipos.ts'
import styles from './EtiquetaEstado.module.css'

const NOMES: Record<EstadoPedido, string> = {
  open: 'Aberto',
  in_progress: 'Em curso',
  resolved: 'Resolvido',
}

function EtiquetaEstado({ estado }: { estado: EstadoPedido }) {
  return <span className={`${styles.etiqueta} ${styles[estado]}`}>{NOMES[estado]}</span>
}

export default EtiquetaEstado
