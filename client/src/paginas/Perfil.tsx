import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { api } from '../api.ts'
import { useAutenticacao } from '../autenticacao/contexto.ts'
import Campo from '../componentes/Campo.tsx'
import CartaoPedido from '../componentes/CartaoPedido.tsx'
import Paginacao from '../componentes/Paginacao.tsx'
import { errosDoFormulario, idValido, SEM_ERROS } from '../erros.ts'
import comum from '../estilos/comum.module.css'
import { NOME_AVALIACAO, type Pagina, type PerfilPublico, type ResumoPedido } from '../tipos.ts'
import { useCatalogo } from '../useCatalogo.ts'
import { useDados } from '../useDados.ts'
import NaoEncontrada from './NaoEncontrada.tsx'
import styles from './Perfil.module.css'

// Editar o curso, o ano e as UCs em que se pode ajudar (são elas que decidem os alertas).
function EditarPerfil({ perfil, fechar }: { perfil: PerfilPublico; fechar: () => void }) {
  const { atualizar } = useAutenticacao()
  const [curso, setCurso] = useState(perfil.course?.id ?? '')
  const [ano, setAno] = useState(String(perfil.year))
  const [competencias, setCompetencias] = useState(perfil.skills.map((s) => s.id))
  const [erros, setErros] = useState(SEM_ERROS)
  const [ocupado, setOcupado] = useState(false)
  const { cursos, ucs, erro } = useCatalogo(curso || null)

  function alternar(uc: string) {
    setCompetencias((atuais) =>
      atuais.includes(uc) ? atuais.filter((id) => id !== uc) : [...atuais, uc],
    )
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault()
    setOcupado(true)
    try {
      await api.patch('/users/me', {
        course: curso || undefined,
        year: Number(ano),
        skills: competencias,
      })
      // O curso do utilizador também é usado nos filtros e no formulário de pedir ajuda.
      await atualizar()
      fechar()
    } catch (e) {
      setErros(errosDoFormulario(e))
      setOcupado(false)
    }
  }

  const anos = [...new Set(ucs.map((u) => u.year))].sort()
  const mensagem = erros.geral ?? erros.campos.skills ?? erro

  return (
    <form className={comum.cartao} onSubmit={(e) => void guardar(e)}>
      <h2 className={comum.subtitulo}>Editar perfil</h2>
      {mensagem && (
        <p className={comum.erro} role="alert">
          {mensagem}
        </p>
      )}
      <Campo rotulo="Curso" erro={erros.campos.course}>
        {(a) => (
          <select {...a} value={curso} onChange={(e) => setCurso(e.target.value)}>
            {cursos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
      </Campo>
      <Campo rotulo="Ano" erro={erros.campos.year}>
        {(a) => (
          <select {...a} value={ano} onChange={(e) => setAno(e.target.value)}>
            {[1, 2, 3].map((n) => (
              <option key={n} value={n}>
                {n}.º ano
              </option>
            ))}
          </select>
        )}
      </Campo>
      <p className={comum.nota}>
        Escolhe as UCs em que podes ajudar. Recebes um alerta quando alguém pedir ajuda numa delas.
      </p>
      {anos.map((n) => (
        <fieldset key={n} className={styles.ucs}>
          <legend className={comum.rotulo}>{n}.º ano</legend>
          {ucs
            .filter((u) => u.year === n)
            .map((u) => (
              <label key={u.id} className={styles.uc}>
                <input
                  type="checkbox"
                  checked={competencias.includes(u.id)}
                  onChange={() => alternar(u.id)}
                />
                {u.name}
              </label>
            ))}
        </fieldset>
      ))}
      <div className={comum.linha}>
        <button type="submit" className={comum.botao} disabled={ocupado}>
          Guardar
        </button>
        <button type="button" className={comum.botaoSecundario} onClick={fechar}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

type ListaProps = { titulo: string; filtro: 'mine' | 'helping'; vazio: string }

function ListaPedidos({ titulo, filtro, vazio }: ListaProps) {
  const [pagina, setPagina] = useState(1)
  const { dados, erro } = useDados<Pagina<ResumoPedido>>(
    `/requests?${filtro}=true&limit=5&page=${pagina}`,
  )
  return (
    <section className={comum.pilha}>
      <h2 className={comum.subtitulo}>{titulo}</h2>
      {erro && (
        <p className={comum.erro} role="alert">
          {erro}
        </p>
      )}
      {!dados && !erro && <p className={comum.nota}>A carregar…</p>}
      {dados?.items.length === 0 && <p className={comum.nota}>{vazio}</p>}
      <ul className={comum.lista}>
        {dados?.items.map((p) => (
          <CartaoPedido key={p.id} pedido={p} />
        ))}
      </ul>
      {dados && <Paginacao pagina={dados.page} paginas={dados.pages} mudar={setPagina} />}
    </section>
  )
}

function PaginaPerfil({ id }: { id: string }) {
  const { utilizador } = useAutenticacao()
  const souEu = id === utilizador?.id
  const { dados: perfil, erro, recarregar } = useDados<PerfilPublico>(`/users/${id}`)
  const [aEditar, setAEditar] = useState(false)

  if (!perfil) {
    return (
      <main>
        {erro ? (
          <p className={comum.erro} role="alert">
            {erro}
          </p>
        ) : (
          <p className={comum.nota} role="status">
            A carregar o perfil…
          </p>
        )}
      </main>
    )
  }

  return (
    <main className={comum.pilha}>
      <title>{`${perfil.name} · Campus Help`}</title>
      {aEditar ? (
        <EditarPerfil
          perfil={perfil}
          fechar={() => {
            setAEditar(false)
            recarregar()
          }}
        />
      ) : (
        <section className={comum.cartao}>
          <h1 className={comum.titulo}>{perfil.name}</h1>
          <p className={comum.nota}>
            {perfil.course ? `${perfil.course.name} · ` : ''}
            {perfil.year}.º ano
          </p>
          <dl className={styles.numeros}>
            <div>
              <dt>Dúvidas que ajudou a resolver</dt>
              <dd>{perfil.stats.helpsGiven}</dd>
            </div>
            <div>
              <dt>Pedidos feitos</dt>
              <dd>{perfil.stats.requestsMade}</dd>
            </div>
          </dl>
          <h2 className={comum.subtitulo}>Pode ajudar em</h2>
          {perfil.skills.length > 0 ? (
            <div className={comum.linha}>
              {perfil.skills.map((s) => (
                <span key={s.id} className={comum.etiqueta}>
                  {s.name}
                </span>
              ))}
            </div>
          ) : (
            <p className={comum.nota}>
              {souEu
                ? 'Ainda não escolheste nenhuma UC. Edita o perfil para receberes alertas.'
                : 'Ainda não escolheu nenhuma UC.'}
            </p>
          )}
          {souEu && (
            <div className={comum.linha}>
              <button
                type="button"
                className={comum.botaoSecundario}
                onClick={() => setAEditar(true)}
              >
                Editar perfil
              </button>
            </div>
          )}
        </section>
      )}

      {souEu ? (
        <>
          <ListaPedidos titulo="Os meus pedidos" filtro="mine" vazio="Ainda não pediste ajuda." />
          <ListaPedidos
            titulo="Onde estou a ajudar"
            filtro="helping"
            vazio="Ainda não ajudaste ninguém."
          />
        </>
      ) : (
        <section className={comum.pilha}>
          <h2 className={comum.subtitulo}>Dúvidas resolvidas com a sua ajuda</h2>
          {perfil.resolvedHelps.length === 0 && <p className={comum.nota}>Ainda nenhuma.</p>}
          <ul className={comum.lista}>
            {perfil.resolvedHelps.map((r) => (
              <li key={r.id} className={comum.cartao}>
                <Link to={`/pedidos/${r.id}`}>{r.title}</Link>
                <p className={comum.nota}>
                  {[r.uc?.name, r.rating && NOME_AVALIACAO[r.rating]].filter(Boolean).join(' · ')}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}

// /perfil é o meu; /perfil/:id é o de qualquer estudante.
function Perfil() {
  const { utilizador } = useAutenticacao()
  const id = useParams().id ?? utilizador?.id
  if (!idValido(id)) return <NaoEncontrada />
  return <PaginaPerfil key={id} id={id} />
}

export default Perfil
