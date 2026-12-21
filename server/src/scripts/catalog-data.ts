/**
 * Catálogo inicial (#13): Licenciatura em Engenharia Informática da ESTG-IPVC.
 * UCs, anos e semestres do plano de estudos publicado em
 * https://www.ipvc.pt/cursos/engenharia-informatica (consultado a 14/12/2026).
 * Os temas são uma lista inicial; os estudantes podem sugerir mais.
 */
export type CatalogUc = { name: string; year: 1 | 2 | 3; semester: 1 | 2; topics?: string[] }
export type CatalogCourse = { code: string; name: string; school: string; ucs: CatalogUc[] }

export const catalog: CatalogCourse[] = [
  {
    code: 'LEI',
    name: 'Engenharia Informática',
    school: 'ESTG',
    ucs: [
      // 1.º ano
      {
        name: 'Álgebra Linear e Geometria Analítica',
        year: 1,
        semester: 1,
        topics: ['Matrizes', 'Determinantes', 'Sistemas de equações lineares', 'Espaços vetoriais'],
      },
      {
        name: 'Algoritmos e Estruturas de Dados',
        year: 1,
        semester: 1,
        topics: ['Recursividade', 'Listas ligadas', 'Pilhas e filas', 'Árvores', 'Ordenação'],
      },
      {
        name: 'Análise Matemática',
        year: 1,
        semester: 1,
        topics: ['Limites', 'Derivadas', 'Integrais', 'Séries'],
      },
      {
        name: 'Arquiteturas e Sistemas de Computadores',
        year: 1,
        semester: 1,
        topics: ['Sistemas de numeração', 'Lógica digital', 'Assembly'],
      },
      {
        name: 'Matemática Discreta',
        year: 1,
        semester: 1,
        topics: ['Lógica proposicional', 'Conjuntos e relações', 'Indução', 'Grafos'],
      },
      {
        name: 'Estatística',
        year: 1,
        semester: 2,
        topics: [
          'Probabilidades',
          'Distribuições',
          'Intervalos de confiança',
          'Testes de hipóteses',
        ],
      },
      { name: 'Princípios de Gestão Empresarial', year: 1, semester: 2 },
      { name: 'Inglês Técnico', year: 1, semester: 2 },
      {
        name: 'Programação Imperativa',
        year: 1,
        semester: 2,
        topics: ['Ponteiros', 'Vetores e strings', 'Funções', 'Ficheiros'],
      },
      {
        name: 'Redes de Computadores',
        year: 1,
        semester: 2,
        topics: ['Modelo OSI e TCP/IP', 'Endereçamento IP e sub-redes', 'Encaminhamento'],
      },
      {
        name: 'Sistemas Operativos',
        year: 1,
        semester: 2,
        topics: ['Processos e threads', 'Escalonamento', 'Sincronização', 'Gestão de memória'],
      },
      // 2.º ano
      {
        name: 'Bases de Dados',
        year: 2,
        semester: 1,
        topics: ['Modelo entidade-relação', 'Normalização', 'SQL', 'Álgebra relacional'],
      },
      {
        name: 'Engenharia de Software I',
        year: 2,
        semester: 1,
        topics: ['Requisitos', 'UML', 'Casos de uso'],
      },
      {
        name: 'Investigação Operacional',
        year: 2,
        semester: 1,
        topics: ['Programação linear', 'Método simplex', 'Problemas de transporte'],
      },
      {
        name: 'Programação Orientada aos Objetos',
        year: 2,
        semester: 1,
        topics: ['Classes e objetos', 'Herança', 'Polimorfismo', 'Interfaces', 'Exceções'],
      },
      { name: 'Projeto I', year: 2, semester: 1 },
      {
        name: 'Administração Bases de Dados',
        year: 2,
        semester: 2,
        topics: ['Índices', 'Transações', 'Backups', 'Procedimentos e triggers'],
      },
      {
        name: 'Desenvolvimento de Aplicações Web',
        year: 2,
        semester: 2,
        topics: ['HTML e CSS', 'JavaScript', 'APIs REST', 'Autenticação'],
      },
      {
        name: 'Engenharia de Software II',
        year: 2,
        semester: 2,
        topics: ['Padrões de desenho', 'Testes', 'Git e integração contínua'],
      },
      {
        name: 'Interação Humano-Máquina',
        year: 2,
        semester: 2,
        topics: ['Usabilidade', 'Protótipos'],
      },
      { name: 'Projeto II', year: 2, semester: 2 },
      // 3.º ano
      { name: 'Gestão de Projetos Informáticos', year: 3, semester: 1 },
      {
        name: 'Integração de Sistemas e Tecnologias',
        year: 3,
        semester: 1,
        topics: ['Web services', 'Mensagens e filas', 'XML e JSON'],
      },
      {
        name: 'Inteligência Artificial',
        year: 3,
        semester: 1,
        topics: ['Procura', 'Aprendizagem automática', 'Redes neuronais'],
      },
      {
        name: 'Programação Móvel e Ubíqua',
        year: 3,
        semester: 1,
        topics: ['Android', 'Ciclo de vida das atividades', 'Persistência local'],
      },
      { name: 'Projeto III', year: 3, semester: 1 },
      { name: 'Ética e Deontologia Profissional', year: 3, semester: 2 },
      { name: 'Projeto IV', year: 3, semester: 2 },
      {
        name: 'Segurança de Sistemas e Redes',
        year: 3,
        semester: 2,
        topics: ['Criptografia', 'Firewalls', 'Vulnerabilidades web'],
      },
      { name: 'Sistemas de Apoio à Decisão', year: 3, semester: 2 },
      { name: 'Tecnologias Multimédia', year: 3, semester: 2 },
    ],
  },
]
