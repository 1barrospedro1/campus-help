import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env, isProduction } from './config/env.js'
import { docsRouter } from './docs/docs.routes.js'
import { errorHandler } from './middleware/error-handler.js'
import { notFound } from './middleware/not-found.js'
import './models.js'
import { apiRouter } from './routes.js'

// A aplicação Express fica separada do arranque (index.ts) para poder ser testada
// sem abrir uma porta (issue #31).
export const app = express()

// No Render há três proxies à frente da API (Cloudflare e dois da rede interna do Render). Com um
// número menor, o limite de pedidos conta o IP de um proxy e bloqueia toda a gente ao mesmo tempo;
// com um maior, dava para fugir ao limite com um X-Forwarded-For falso. Como medir: docs/deploy.md.
if (isProduction) app.set('trust proxy', 3)

app.disable('x-powered-by')
app.use(helmet())
app.use(cors({ origin: env.CLIENT_URL, credentials: true }))
app.use(express.json({ limit: '100kb' }))

app.use('/api', docsRouter)
app.use('/api', apiRouter)
app.use('/api', notFound)

app.use(errorHandler)
