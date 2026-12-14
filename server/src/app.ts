import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env, isProduction } from './config/env.js'
import { errorHandler } from './middleware/error-handler.js'
import { notFound } from './middleware/not-found.js'
import './models.js'
import { apiRouter } from './routes.js'

// A aplicação Express fica separada do arranque (index.ts) para poder ser testada
// sem abrir uma porta (issue #31).
export const app = express()

// No Render há um proxy à frente da API: sem isto, o limite de pedidos veria sempre o IP
// do proxy em vez do IP de quem faz o pedido.
if (isProduction) app.set('trust proxy', 1)

app.disable('x-powered-by')
app.use(helmet())
app.use(cors({ origin: env.CLIENT_URL, credentials: true }))
app.use(express.json({ limit: '100kb' }))

app.use('/api', apiRouter)
app.use('/api', notFound)

app.use(errorHandler)
