import type { Uc } from '../tipos.ts'

// As <option> das UCs, agrupadas por ano, para pôr dentro de um <select>.
function OpcoesUcs({ ucs }: { ucs: Uc[] }) {
  const anos = [...new Set(ucs.map((u) => u.year))].sort()
  return anos.map((ano) => (
    <optgroup key={ano} label={`${ano}.º ano`}>
      {ucs
        .filter((u) => u.year === ano)
        .map((u) => (
          <option key={u.id} value={u.id}>
            {u.name}
          </option>
        ))}
    </optgroup>
  ))
}

export default OpcoesUcs
