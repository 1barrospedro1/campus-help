import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'
import tseslint from 'typescript-eslint'

// Uma só configuração para o monorepo: regras comuns de TypeScript em todo o lado,
// regras de React só no cliente e globais de Node só no servidor.
export default defineConfig([
  globalIgnores(['**/dist/', '**/node_modules/', '**/coverage/']),

  js.configs.recommended,
  tseslint.configs.recommended,
  {
    rules: {
      // Variáveis começadas por _ podem ficar por usar (ex.: _req num handler do Express).
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },

  {
    files: ['client/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended, reactRefresh.configs.vite],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['server/**/*.ts', 'client/vite.config.ts', '*.js'],
    languageOptions: { globals: globals.node },
  },

  // Fica no fim: desliga as regras de estilo que chocam com o Prettier.
  prettier,
])
