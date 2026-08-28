import js from '@eslint/js';
import globals from 'globals';

export default [
  {ignores: ['node_modules/**', '.run/**']},
  js.configs.recommended,
  {languageOptions: {ecmaVersion: 2023, sourceType: 'module', globals: {...globals.node}}},
  {files: ['public/app.js'], languageOptions: {globals: {...globals.browser}}},
];
