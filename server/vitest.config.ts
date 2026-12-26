import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    globalSetup: 'tests/mongo.ts',
    setupFiles: 'tests/preparar.ts',
    // Têm prioridade sobre o server/.env. Vazias contam como "não definidas": os testes nunca tocam
    // no Atlas nem enviam emails, mesmo no computador de quem tem as chaves no .env.
    env: {
      NODE_ENV: 'test',
      MONGODB_URI: '',
      BREVO_API_KEY: '',
      EMAIL_FROM: '',
      JWT_SECRET: 'segredo-so-para-os-testes-sem-valor-nenhum',
    },
  },
})
