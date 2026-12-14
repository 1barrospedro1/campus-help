// Regista todos os modelos Mongoose de uma vez. O populate só encontra um modelo
// (ex.: 'User' em author) se o ficheiro dele já tiver sido importado.
export { Course } from './modules/courses/course.model.js'
export { Uc } from './modules/courses/uc.model.js'
export { Message } from './modules/messages/message.model.js'
export { Notification } from './modules/notifications/notification.model.js'
export { HelpRequest } from './modules/requests/help-request.model.js'
export { User } from './modules/users/user.model.js'
