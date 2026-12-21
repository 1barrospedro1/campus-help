const formatoRelativo = new Intl.RelativeTimeFormat('pt-PT', { numeric: 'auto', style: 'short' })
const formatoHora = new Intl.DateTimeFormat('pt-PT', { hour: '2-digit', minute: '2-digit' })
const formatoDiaHora = new Intl.DateTimeFormat('pt-PT', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

// Idade de uma data da API: "agora", "há 5 min", "há 3 h", "ontem", "há 4 dias".
export function haQuantoTempo(data: string): string {
  const minutos = Math.round((Date.now() - new Date(data).getTime()) / 60_000)
  if (minutos < 1) return 'agora'
  if (minutos < 60) return formatoRelativo.format(-minutos, 'minute')
  const horas = Math.round(minutos / 60)
  if (horas < 24) return formatoRelativo.format(-horas, 'hour')
  return formatoRelativo.format(-Math.round(horas / 24), 'day')
}

// Hora de uma mensagem: só a hora se for de hoje, dia e hora se for mais antiga.
export function horaDaMensagem(data: string): string {
  const d = new Date(data)
  const hoje = d.toDateString() === new Date().toDateString()
  return (hoje ? formatoHora : formatoDiaHora).format(d)
}
