import { Router } from 'express'
import swaggerUi from 'swagger-ui-express'
import { buildOpenApi } from './openapi.js'

/** Documentação da API (#17): Swagger UI em /api/docs e a especificação em /api/openapi.json. */
export const docsRouter = Router()

const spec = buildOpenApi()

docsRouter.get('/openapi.json', (_req, res) => {
  res.json(spec)
})
docsRouter.use(
  '/docs',
  swaggerUi.serve,
  swaggerUi.setup(spec, {
    customSiteTitle: 'API do Campus Help',
    swaggerOptions: { persistAuthorization: true, displayRequestDuration: true },
  }),
)
