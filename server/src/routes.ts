import { Router } from 'express'
import { authRouter } from './modules/auth/auth.routes.js'
import { coursesRouter, ucsRouter } from './modules/courses/courses.routes.js'
import { healthRouter } from './modules/health/health.routes.js'
import { archiveRouter } from './modules/requests/archive.routes.js'
import { messagesRouter } from './modules/messages/messages.routes.js'
import { notificationsRouter } from './modules/notifications/notifications.routes.js'
import { requestsRouter } from './modules/requests/requests.routes.js'
import { usersRouter } from './modules/users/users.routes.js'

/**
 * Todas as rotas da API, montadas em /api.
 * Cada módulo (auth, users, courses, requests...) tem a sua pasta em modules/ com
 * *.routes.ts, *.controller.ts, *.service.ts e *.model.ts, e regista-se aqui.
 */
export const apiRouter = Router()

apiRouter.use('/health', healthRouter)
apiRouter.use('/auth', authRouter)
apiRouter.use('/courses', coursesRouter)
apiRouter.use('/ucs', ucsRouter)
// Antes de /requests: o router de pedidos não conhece /:id/messages.
apiRouter.use('/requests/:id/messages', messagesRouter)
apiRouter.use('/requests', requestsRouter)
apiRouter.use('/users', usersRouter)
apiRouter.use('/archive', archiveRouter)
apiRouter.use('/notifications', notificationsRouter)
