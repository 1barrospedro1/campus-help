import { useId, type ReactNode } from 'react'
import comum from '../estilos/comum.module.css'

type Acessibilidade = { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }

type Props = {
  rotulo: string
  erro?: string
  ajuda?: ReactNode
  // Recebe o id e os atributos que ligam a entrada ao rótulo e ao erro.
  children: (atributos: Acessibilidade & { className: string }) => ReactNode
}

// Um campo de formulário: rótulo, entrada, ajuda e erro.
//   <Campo rotulo="Email" erro={erros.campos.email}>
//     {(a) => <input {...a} type="email" value={email} onChange={...} />}
//   </Campo>
function Campo({ rotulo, erro, ajuda, children }: Props) {
  const id = useId()
  const nota = `${id}-nota`
  return (
    <div className={comum.campo}>
      <label htmlFor={id} className={comum.rotulo}>
        {rotulo}
      </label>
      {children({
        id,
        className: comum.entrada,
        'aria-invalid': Boolean(erro),
        'aria-describedby': erro || ajuda ? nota : undefined,
      })}
      {(erro || ajuda) && (
        <span id={nota} className={erro ? comum.erroCampo : comum.nota}>
          {erro ?? ajuda}
        </span>
      )}
    </div>
  )
}

export default Campo
