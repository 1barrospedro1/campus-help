import type { ResponseName } from './responses.js'

export type Operation = {
  summary: string
  description?: string
  /** Resposta de sucesso: o código e o nome em responses.ts. Sem nome, não tem corpo. */
  ok: [status: 200 | 201 | 204, body?: ResponseName]
  /** Exemplo do corpo do pedido. */
  example?: Record<string, unknown>
  /**
   * Erros próprios da rota. Os comuns juntam-se sozinhos em openapi.ts: 400 com dados inválidos,
   * 401 sem sessão, 403 com o email por confirmar e 429 nas rotas com limite de pedidos.
   */
  errors?: Partial<Record<400 | 401 | 403 | 404 | 409 | 503, string>>
}

const ID = '65a1f0c2b7e4d90012ab34cd'
const NO_REQUEST = 'O pedido não existe'

/** Descrição de cada rota, pela chave "MÉTODO /caminho". O resto da documentação vem do código. */
export const operations: Record<string, Operation> = {
  'GET /health': {
    summary: 'Estado da API e da base de dados',
    ok: [200, 'Health'],
    errors: { 503: 'Sem ligação à base de dados' },
  },

  // Autenticação
  'POST /auth/register': {
    summary: 'Criar conta',
    description:
      'Só com email do IPVC. Envia um email de confirmação **verdadeiro** e inicia logo a sessão, mas sem confirmar o email não se publica nada. O exemplo dá 409 onde houver contas de demonstração: troca o email pelo teu.',
    ok: [201, 'NewAccount'],
    example: {
      name: 'Ana Ribeiro',
      email: 'demo.ana@ipvc.pt',
      password: 'uma password com 8 ou mais caracteres',
      course: ID,
      year: 1,
    },
    errors: { 409: 'O email já está registado (`DUPLICATE`)' },
  },
  'POST /auth/login': {
    summary: 'Entrar',
    description:
      'Devolve o `token`. Copia-o para o botão **Authorize**, em cima, para experimentar as rotas com cadeado.',
    ok: [200, 'Session'],
    example: { email: 'demo.ana@ipvc.pt', password: 'a password das contas de demonstração' },
    errors: { 401: 'Email ou password errados. A mensagem é a mesma nos dois casos' },
  },
  'GET /auth/me': { summary: 'A minha conta', ok: [200, 'SessionUser'] },
  'GET /auth/verify': {
    summary: 'Confirmar o email',
    description: 'O `token` vem no link do email e é válido durante 24 horas.',
    ok: [200, 'Verified'],
    errors: { 400: 'Link inválido ou fora do prazo (`INVALID_TOKEN`)' },
  },
  'POST /auth/resend-verification': {
    summary: 'Pedir outro email de confirmação',
    description: 'O link anterior deixa de servir.',
    ok: [200, 'EmailSent'],
    errors: { 409: 'O email já está confirmado' },
  },

  // Catálogo
  'GET /courses': { summary: 'Listar os cursos', ok: [200, 'CourseList'] },
  'GET /courses/{id}/ucs': {
    summary: 'Listar as UCs de um curso, com os temas',
    ok: [200, 'UcList'],
    errors: { 404: 'O curso não existe' },
  },
  'GET /ucs/{id}': {
    summary: 'Ver uma UC e os seus temas',
    ok: [200, 'Uc'],
    errors: { 404: 'A UC não existe' },
  },
  'POST /ucs/{id}/topics': {
    summary: 'Sugerir um tema novo',
    description: 'Fica logo visível para todos, marcado como sugerido.',
    ok: [201, 'Topic'],
    example: { name: 'Apontadores' },
    errors: {
      404: 'A UC não existe',
      409: 'Já há um tema com este nome, sem contar com acentos nem maiúsculas',
    },
  },

  // Pedidos e ofertas
  'POST /requests': {
    summary: 'Publicar um pedido de ajuda',
    description: 'Avisa em tempo real quem tem a UC nas competências.',
    ok: [201, 'RequestDetail'],
    example: {
      uc: ID,
      topic: null,
      title: 'Como comparar duas strings em C?',
      description: 'Uso if (opcao == "sair"), mas nunca entra no if.',
    },
  },
  'GET /requests': {
    summary: 'Listar pedidos',
    description:
      'Do mais recente para o mais antigo. `mine` mostra só os meus, e `helping` os que estou ou estive a ajudar.',
    ok: [200, 'RequestList'],
  },
  'GET /requests/{id}': {
    summary: 'Ver um pedido, com as ofertas',
    ok: [200, 'RequestDetail'],
    errors: { 404: NO_REQUEST },
  },
  'PATCH /requests/{id}': {
    summary: 'Editar um pedido',
    description: 'Só os campos enviados mudam. `topic: null` tira o tema.',
    ok: [200, 'RequestDetail'],
    example: { title: 'Como comparar o texto de duas strings em C?' },
    errors: { 403: 'Só o autor pode editar', 404: NO_REQUEST, 409: 'Já não está aberto' },
  },
  'DELETE /requests/{id}': {
    summary: 'Apagar um pedido',
    description: 'Apaga também as mensagens e os alertas do pedido.',
    ok: [204],
    errors: { 403: 'Só o autor pode apagar', 404: NO_REQUEST, 409: 'Já não está aberto' },
  },
  'POST /requests/{id}/offers': {
    summary: 'Oferecer ajuda',
    ok: [201, 'RequestDetail'],
    example: { message: 'Já tive esse problema, posso explicar.' },
    errors: {
      403: 'O pedido é teu',
      404: NO_REQUEST,
      409: 'Já te ofereceste, o pedido não está aberto ou tem 50 ofertas',
    },
  },
  'DELETE /requests/{id}/offers/{offerId}': {
    summary: 'Retirar a minha oferta',
    ok: [200, 'RequestDetail'],
    errors: {
      403: 'A oferta é de outra pessoa',
      404: 'O pedido ou a oferta não existe',
      409: 'A oferta já foi aceite ou recusada',
    },
  },
  'POST /requests/{id}/offers/{offerId}/accept': {
    summary: 'Aceitar uma oferta',
    description: 'O pedido passa a `in_progress`, abre o chat e recusa as outras ofertas.',
    ok: [200, 'RequestDetail'],
    errors: {
      403: 'Só o autor pode aceitar',
      404: 'O pedido ou a oferta não existe',
      409: 'O pedido não está aberto ou a oferta não está pendente',
    },
  },
  'POST /requests/{id}/reopen': {
    summary: 'Reabrir para escolher outra pessoa',
    description:
      'Quem estava a ajudar perde o acesso ao chat e não volta a poder ser aceite. As outras ofertas voltam a pendentes.',
    ok: [200, 'RequestDetail'],
    errors: { 403: 'Só o autor pode reabrir', 404: NO_REQUEST, 409: 'Não está em curso' },
  },
  'POST /requests/{id}/resolve': {
    summary: 'Marcar como resolvido, com a resposta final',
    description: 'A resposta fica no arquivo e o chat passa a ser só de leitura.',
    ok: [200, 'RequestDetail'],
    example: { answer: 'Usa strcmp(opcao, "sair") == 0, da biblioteca string.h.' },
    errors: { 403: 'Só o autor pode resolver', 404: NO_REQUEST, 409: 'Não está em curso' },
  },
  'POST /requests/{id}/rating': {
    summary: 'Avaliar a ajuda',
    ok: [200, 'RequestDetail'],
    example: { value: 'very_useful', comment: 'Explicou passo a passo.' },
    errors: {
      403: 'Só o autor pode avaliar',
      404: NO_REQUEST,
      409: 'Não está resolvido ou já foi avaliado',
    },
  },

  // Chat
  'GET /requests/{id}/messages': {
    summary: 'Ler o chat',
    description:
      'Por ordem cronológica. Para as mais antigas, `before` leva a data da primeira mensagem que já se tem.',
    ok: [200, 'MessageList'],
    errors: { 403: 'Só o autor e quem está a ajudar', 404: NO_REQUEST },
  },
  'POST /requests/{id}/messages': {
    summary: 'Enviar uma mensagem',
    description: 'O site envia-as pelo Socket.IO (evento `message:send`). O efeito é o mesmo.',
    ok: [201, 'Message'],
    example: { text: 'Usa strcmp.' },
    errors: {
      403: 'Só o autor e quem está a ajudar',
      404: NO_REQUEST,
      409: 'O pedido não está em curso',
    },
  },

  // Perfil
  'GET /users/me': { summary: 'O meu perfil', ok: [200, 'Profile'] },
  'PATCH /users/me': {
    summary: 'Editar o meu perfil',
    description: '`skills` são as UCs em que posso ajudar, e substituem as anteriores.',
    ok: [200, 'Profile'],
    example: { year: 2, skills: [ID] },
  },
  'GET /users/{id}': {
    summary: 'Ver o perfil de um estudante',
    description: 'Não inclui o email.',
    ok: [200, 'Profile'],
    errors: { 404: 'O estudante não existe' },
  },

  // Arquivo
  'GET /archive': {
    summary: 'Pesquisar dúvidas resolvidas',
    description:
      'Ignora acentos e maiúsculas e ordena por relevância. Sem `q`, lista as mais recentes. `"duas palavras"` procura a frase exata e `-palavra` exclui.',
    ok: [200, 'ArchiveList'],
  },

  // Alertas
  'GET /notifications': {
    summary: 'Os meus alertas',
    description:
      'Com `unread=true`, só os que estão por ler. `unread` na resposta conta-os a todos.',
    ok: [200, 'NotificationList'],
  },
  'POST /notifications/read-all': { summary: 'Marcar todos como lidos', ok: [204] },
  'POST /notifications/{id}/read': {
    summary: 'Marcar um alerta como lido',
    ok: [204],
    errors: { 404: 'O alerta não existe ou é de outra pessoa' },
  },
}
