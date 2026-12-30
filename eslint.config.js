import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import globals from 'globals'
import tseslint from 'typescript-eslint'

// Mensajes de las reglas de íconos del front (ver apps/web/CLAUDE.md, "Íconos", y
// docs/adr/0016-lucide-como-libreria-de-iconos.md).
const ICON_AS_TEXT_MESSAGE =
  'El ícono se pasa como componente de Lucide (icon={Bell}), no como texto: un texto se muestra ' +
  'tal cual y TypeScript no lo marca. Ver apps/web/CLAUDE.md, «Íconos».'
const ICON_NAMESPACE_IMPORT_MESSAGE =
  "Importá cada ícono por su nombre (import { Bell } from 'lucide-react'): import * mete todo " +
  'Lucide en el bundle.'
const ICON_DYNAMIC_IMPORT_MESSAGE =
  'Importá cada ícono por su nombre: DynamicIcon, icons y dynamicIconImports cargan aparte o ' +
  'meten el catálogo completo.'
const ICON_SUBPATH_IMPORT_MESSAGE = "Importá los íconos desde 'lucide-react', por su nombre."

export default tseslint.config(
  {
    ignores: ['**/dist/**', '**/coverage/**', '**/node_modules/**', 'apps/api/src/generated/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      globals: globals.node,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'no-console': 'warn',
      eqeqeq: ['error', 'always'],
      // Fastify espera plugins async aunque no siempre tengan un await adentro.
      '@typescript-eslint/require-await': 'off',
    },
  },
  {
    files: ['**/*.js'],
    ...tseslint.configs.disableTypeChecked,
  },
  {
    // Reglas propias del front: hooks de React, Fast Refresh e íconos de Lucide (ver
    // apps/web/CLAUDE.md, "Front" e "Íconos").
    files: ['apps/web/**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      ...reactHooks.configs.flat.recommended.rules,
      ...reactRefresh.configs.vite.rules,
      'no-restricted-syntax': [
        'error',
        {
          selector: 'JSXAttribute[name.name=/^(icon|actionIcon)$/] > Literal',
          message: ICON_AS_TEXT_MESSAGE,
        },
        {
          selector:
            'JSXAttribute[name.name=/^(icon|actionIcon)$/] > JSXExpressionContainer > Literal[raw=/^[\'"]/]',
          message: ICON_AS_TEXT_MESSAGE,
        },
        {
          selector:
            'JSXAttribute[name.name=/^(icon|actionIcon)$/] > JSXExpressionContainer > TemplateLiteral',
          message: ICON_AS_TEXT_MESSAGE,
        },
        {
          selector: "ImportDeclaration[source.value='lucide-react'] > ImportNamespaceSpecifier",
          message: ICON_NAMESPACE_IMPORT_MESSAGE,
        },
      ],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'lucide-react',
              importNames: ['DynamicIcon', 'icons', 'dynamicIconImports'],
              message: ICON_DYNAMIC_IMPORT_MESSAGE,
            },
          ],
          patterns: [{ group: ['lucide-react/*'], message: ICON_SUBPATH_IMPORT_MESSAGE }],
        },
      ],
    },
  },
  {
    // `@web-gastos/api-client` usa hooks de React (useHealth, useApiClient) pero no es una app
    // de Vite: sin react-refresh.
    files: ['packages/api-client/**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': reactHooks,
    },
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      ...reactHooks.configs.flat.recommended.rules,
    },
  },
  prettier,
)
