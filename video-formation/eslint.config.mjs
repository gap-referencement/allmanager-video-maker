import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Le lint du code (le lint du montage, c'est `assertTimeline`) : les règles
 * recommandées de TypeScript et des hooks React, rien de plus. Le formatage est
 * l'affaire de Prettier (`npm run format`).
 */
const hooks =
  reactHooks.configs['recommended-latest'] ?? reactHooks.configs.flat?.recommended ?? reactHooks.configs.recommended;

export default tseslint.config(
  {ignores: ['node_modules/**', 'public/**', 'videos/**/out/**', 'videos/**/frames/**', 'videos/**/raw/**']},
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    plugins: {'react-hooks': reactHooks},
    rules: {...hooks.rules},
    languageOptions: {globals: {...globals.browser}},
  },
  {
    files: ['scripts/**/*.mjs', 'remotion.config.ts', 'eslint.config.mjs'],
    languageOptions: {globals: {...globals.node}},
  }
);
