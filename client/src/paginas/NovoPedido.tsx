import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { api } from '../api.ts'
import { useAutenticacao } from '../autenticacao/contexto.ts'
import Campo from '../componentes/Campo.tsx'
import OpcoesUcs from '../componentes/OpcoesUcs.tsx'
import { errosDoFormulario, SEM_ERROS, textoDoErro, type ErrosFormulario } from '../erros.ts'
import comum from '../estilos/comum.module.css'
import type { DetalhePedido, ItemArquivo, Pagina, Tema } from '../tipos.ts'
import { useCatalogo } from '../useCatalogo.ts'
import { useDados } from '../useDados.ts'

// Dúvidas resolvidas parecidas com o título que se está a escrever (#28). Pesquisa meio segundo
// depois da última tecla e só a partir de 5 letras.
function Sugestoes({ titulo }: { titulo: string }) {
  const [q, setQ] = useState('')
  useEffect(() => {
    const relogio = setTimeout(() => setQ(titulo.trim()), 500)
    return () => clearTimeout(relogio)
  }, [titulo])

  const { dados } = useDados<Pagina<ItemArquivo>>(
    q.length >= 5 ? `/archive?${new URLSearchParams({ q, limit: '3' })}` : null,
  )
  if (!dados || dados.items.length === 0) return null

  return (
    <aside className={comum.cartao} aria-label="Dúvidas parecidas já resolvidas">
      <h2 className={comum.subtitulo}>Talvez já esteja respondido</h2>
      <ul className={comum.lista}>
        {dados.items.map((d) => (
          <li key={d.id}>
            {/* Noutro separador, para não perder o que já se escreveu. */}
            <a href={`/pedidos/${d.id}`} target="_blank" rel="noreferrer">
              {d.title}
            </a>
            {d.uc && <p className={comum.nota}>{d.uc.name}</p>}
          </li>
        ))}
      </ul>
    </aside>
  )
}

function NovoPedido() {
  const { utilizador } = useAutenticacao()
  const navegar = useNavigate()
  const [curso, setCurso] = useState(utilizador?.course ?? '')
  const [uc, setUc] = useState('')
  const [tema, setTema] = useState('')
  const [temaNovo, setTemaNovo] = useState<string | null>(null)
  const [titulo, setTitulo] = useState('')
  const [descricao, setDescricao] = useState('')
  const [aPreVer, setAPreVer] = useState(false)
  const [erros, setErros] = useState(SEM_ERROS)
  const [ocupado, setOcupado] = useState(false)

  const { cursos, ucs, erro: erroCatalogo, recarregarUcs } = useCatalogo(curso || null)
  const ucEscolhida = ucs.find((u) => u.id === uc)
  const temas = ucEscolhida?.topics ?? []

  function validar(): ErrosFormulario | null {
    const campos: Record<string, string> = {}
    if (!uc) campos.uc = 'Escolhe a UC'
    if (titulo.trim().length < 5) campos.title = 'Escreve um título com pelo menos 5 caracteres'
    if (!descricao.trim()) campos.description = 'Explica a tua dúvida'
    return Object.keys(campos).length > 0 ? { campos } : null
  }

  function preVer() {
    const invalidos = validar()
    setErros(invalidos ?? SEM_ERROS)
    if (!invalidos) setAPreVer(true)
  }

  async function sugerirTema() {
    const nome = temaNovo?.trim() ?? ''
    if (nome.length < 2) {
      setErros({ campos: { name: 'Escreve o nome do tema' } })
      return
    }
    setOcupado(true)
    try {
      const criado = await api.post<Tema>(`/ucs/${uc}/topics`, { name: nome })
      setTema(criado.id)
      setTemaNovo(null)
      setErros(SEM_ERROS)
      recarregarUcs()
    } catch (e) {
      const { campos } = errosDoFormulario(e)
      setErros({ campos: { name: campos.name ?? textoDoErro(e) } })
    } finally {
      setOcupado(false)
    }
  }

  async function publicar(evento: FormEvent) {
    evento.preventDefault()
    const invalidos = validar()
    setErros(invalidos ?? SEM_ERROS)
    if (invalidos) {
      setAPreVer(false)
      return
    }
    setOcupado(true)
    try {
      const criado = await api.post<DetalhePedido>('/requests', {
        uc,
        topic: tema || null,
        title: titulo,
        description: descricao,
      })
      void navegar(`/pedidos/${criado.id}`, { replace: true })
    } catch (e) {
      setErros(errosDoFormulario(e))
      setAPreVer(false)
      setOcupado(false)
    }
  }

  return (
    <main className={comum.pilha}>
      <title>Pedir ajuda · Campus Help</title>
      <h1 className={comum.titulo}>Pedir ajuda</h1>
      {(erros.geral ?? erroCatalogo) && (
        <p className={comum.erro} role="alert">
          {erros.geral ?? erroCatalogo}
        </p>
      )}

      <form className={comum.pilha} noValidate onSubmit={(e) => void publicar(e)}>
        {aPreVer ? (
          <article className={comum.cartao} aria-label="Pré-visualização">
            <p className={comum.nota}>É assim que os outros vão ver o teu pedido:</p>
            <h2 className={comum.subtitulo}>{titulo.trim()}</h2>
            <div className={comum.linha}>
              <span className={comum.etiqueta}>{ucEscolhida?.name}</span>
              <span className={comum.nota}>{temas.find((t) => t.id === tema)?.name}</span>
            </div>
            <p className={comum.texto}>{descricao.trim()}</p>
          </article>
        ) : (
          <div className={comum.cartao}>
            {cursos.length > 1 && (
              <Campo rotulo="Curso">
                {(a) => (
                  <select
                    {...a}
                    value={curso}
                    onChange={(e) => {
                      setCurso(e.target.value)
                      setUc('')
                      setTema('')
                    }}
                  >
                    {cursos.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}
              </Campo>
            )}
            <Campo rotulo="UC" erro={erros.campos.uc}>
              {(a) => (
                <select
                  {...a}
                  value={uc}
                  onChange={(e) => {
                    setUc(e.target.value)
                    setTema('')
                    setTemaNovo(null)
                  }}
                >
                  <option value="">Escolhe a UC</option>
                  <OpcoesUcs ucs={ucs} />
                </select>
              )}
            </Campo>
            {uc && temaNovo === null && (
              <>
                <Campo rotulo="Tema (opcional)" erro={erros.campos.topic}>
                  {(a) => (
                    <select {...a} value={tema} onChange={(e) => setTema(e.target.value)}>
                      <option value="">Sem tema</option>
                      {temas.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                          {t.suggested ? ' (sugerido)' : ''}
                        </option>
                      ))}
                    </select>
                  )}
                </Campo>
                <div className={comum.linha}>
                  <button
                    type="button"
                    className={comum.botaoSecundario}
                    onClick={() => setTemaNovo('')}
                  >
                    O tema não está na lista
                  </button>
                </div>
              </>
            )}
            {uc && temaNovo !== null && (
              <>
                <Campo
                  rotulo="Tema novo"
                  erro={erros.campos.name}
                  ajuda="Fica disponível para todos nesta UC."
                >
                  {(a) => (
                    <input
                      {...a}
                      maxLength={60}
                      value={temaNovo}
                      onChange={(e) => setTemaNovo(e.target.value)}
                      onKeyDown={(e) => {
                        // O Enter aqui acrescenta o tema em vez de publicar o pedido.
                        if (e.key !== 'Enter') return
                        e.preventDefault()
                        void sugerirTema()
                      }}
                    />
                  )}
                </Campo>
                <div className={comum.linha}>
                  <button
                    type="button"
                    className={comum.botaoSecundario}
                    disabled={ocupado}
                    onClick={() => void sugerirTema()}
                  >
                    Acrescentar tema
                  </button>
                  <button
                    type="button"
                    className={comum.botaoSecundario}
                    onClick={() => setTemaNovo(null)}
                  >
                    Cancelar
                  </button>
                </div>
              </>
            )}
            <Campo rotulo="Título" erro={erros.campos.title} ajuda="Resume a dúvida numa frase.">
              {(a) => (
                <input
                  {...a}
                  maxLength={120}
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                />
              )}
            </Campo>
            <Campo
              rotulo="Descrição"
              erro={erros.campos.description}
              ajuda="O que já tentaste e onde ficaste preso?"
            >
              {(a) => (
                <textarea
                  {...a}
                  rows={6}
                  maxLength={5000}
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                />
              )}
            </Campo>
          </div>
        )}

        {!aPreVer && <Sugestoes titulo={titulo} />}

        <div className={comum.linha}>
          <button
            type="submit"
            className={comum.botao}
            disabled={ocupado || !utilizador?.emailVerified}
          >
            Publicar pedido
          </button>
          <button
            type="button"
            className={comum.botaoSecundario}
            onClick={() => (aPreVer ? setAPreVer(false) : preVer())}
          >
            {aPreVer ? 'Continuar a editar' : 'Pré-visualizar'}
          </button>
          <Link to="/">Cancelar</Link>
        </div>
      </form>
    </main>
  )
}

export default NovoPedido
