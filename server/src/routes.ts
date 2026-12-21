import { Router } from 'express'
import { coursesRouter, ucsRouter } from './modules/courses/courses.routes.js'
import { healthRouter } from './modules/health/health.routes.js'
import { archiveRouter } from './modules/requests/archive.routes.js'
import { requestsRouter } from './modules/requests/requests.routes.js'
import { usersRouter } from './modules/users/users.routes.js'

/**
 * Todas as rotas da API, montadas em /api.
 * Cada módulo (auth, users, courses, requests...) tem a sua pasta em modules/ com
 * *.routes.ts, *.controller.ts, *.service.ts e *.model.ts, e regista-se aqui.
 */
export const apiRouter = Router()

apiRouter.use('/health', healthRouter)
apiRouter.use('/courses', coursesRouter)
apiRouter.use('/ucs', ucsRouter)
apiRouter.use('/requests', requestsRouter)
apiRouter.use('/users', usersRouter)
apiRouter.use('/archive', archiveRouter)
