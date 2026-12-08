import express from 'express'

// A aplicação Express fica separada do arranque (index.ts) para poder ser testada
// sem abrir uma porta (issue #31).
export const app = express()

app.use(express.json())

// Verificação mínima de que a API responde. O issue #8 acrescenta o estado da base de dados.
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' })
})
