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
 * A documentação (#17) percorre esta lista: uma rota nova aparece lá sozinha, e o teste
 * openapi.test.ts falha enquanto não tiver descrição em docs/operations.ts.
 */
export const modules: { path: string; tag: string; router: Router }[] = [
  { path: '/health', tag: 'Estado', router: healthRouter },
  { path: '/auth', tag: 'Autenticação', router: authRouter },
  { path: '/courses', tag: 'Catálogo', router: coursesRouter },
  { path: '/ucs', tag: 'Catálogo', router: ucsRouter },
  // Antes de /requests: o router de pedidos não conhece /:id/messages.
  { path: '/requests/:id/messages', tag: 'Chat', router: messagesRouter },
  { path: '/requests', tag: 'Pedidos e ofertas', router: requestsRouter },
  { path: '/users', tag: 'Perfil', router: usersRouter },
  { path: '/archive', tag: 'Arquivo', router: archiveRouter },
  { path: '/notifications', tag: 'Alertas', router: notificationsRouter },
]

export const apiRouter = Router()
for (const { path, router } of modules) apiRouter.use(path, router)
