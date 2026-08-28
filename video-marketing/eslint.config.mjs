import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Le lint du code (le lint du montage, c'est `assertTimeline`) : les règles
 * recommandées de TypeScript et des hooks React, plus les règles écrites du socle —
 * couleurs, déterminisme, séparation des deux design systems. Le formatage est
 * l'affaire de Prettier (`npm run format`).
 */
const hooks =
  reactHooks.configs['recommended-latest'] ?? reactHooks.configs.flat?.recommended ?? reactHooks.configs.recommended;

const CHARTE = [
  {
    selector: 'Literal[value=/#[0-9a-fA-F]{3,8}$/]',
    message:
      "Couleur en dur : l'habillage passe par COLORS / SHADOW (src/brand), le produit par ERP / MOBILE / PORTAL (src/erp/theme.ts).",
  },
  {
    selector: 'Literal[value=/^rgba?\\(/]',
    message:
      "Couleur en dur : l'habillage passe par COLORS / SHADOW (src/brand), le produit par ERP / MOBILE / PORTAL (src/erp/theme.ts).",
  },
  {
    selector: "CallExpression[callee.object.name='Math'][callee.property.name='random']",
    message: 'Un rendu doit être déterministe : dériver de useCurrentFrame(), ou hash01() pour une trame dessinée.',
  },
  {
    selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
    message: 'Un rendu doit être déterministe : dériver de useCurrentFrame().',
  },
  {
    selector: 'Property[key.name=/^(transition|animation)$/]',
    message: "CSS transition/animation n'est pas synchronisé au rendu frame par frame : dériver de useCurrentFrame().",
  },
];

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
    files: ['src/**/*.{ts,tsx}', 'template/**/*.{ts,tsx}'],
    ignores: ['src/brand/colors/palette.ts', 'src/brand/shapes/shadows.ts', 'src/erp/theme.ts', '**/ink.ts'],
    rules: {'no-restricted-syntax': ['error', ...CHARTE]},
  },
  {
    files: ['src/erp/**/*.{ts,tsx}'],
    ignores: ['src/erp/focus.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/brand', '**/brand/**'],
              message:
                "Deux design systems, jamais mélangés : un écran de l'ERP s'habille avec src/erp/theme.ts, pas avec le kit du site.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/brand/**/*.{ts,tsx}', 'src/components/**/*.{ts,tsx}', 'src/montage/**/*.ts', 'src/animation/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/erp', '**/erp/**'],
              message:
                "Deux design systems, jamais mélangés : l'habillage de la vidéo ne connaît pas les couleurs du produit.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ['scripts/**/*.mjs', 'remotion.config.ts', 'eslint.config.mjs'],
    languageOptions: {globals: {...globals.node}},
  }
);
