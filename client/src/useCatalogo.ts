import type { Curso, Uc } from './tipos.ts'
import { useDados } from './useDados.ts'

// Cursos, e as UCs (com os temas) do curso escolhido. Para os filtros e os formulários.
export function useCatalogo(curso: string | null) {
  const cursos = useDados<Curso[]>('/courses')
  const ucs = useDados<Uc[]>(curso ? `/courses/${encodeURIComponent(curso)}/ucs` : null)
  return {
    cursos: cursos.dados ?? [],
    ucs: ucs.dados ?? [],
    erro: cursos.erro ?? ucs.erro,
    recarregarUcs: ucs.recarregar,
  }
}
