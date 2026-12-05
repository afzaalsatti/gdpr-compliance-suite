// ESLint flat config: browser code (web, extension), Node code (server, CLI, scripts), engine (both).
'use strict';
const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
  { ignores: ['**/lib/gdpr-core.js', 'web/public/gdpr-core.js', 'web/public/**/index.html', 'dist/**', 'node_modules/**', 'store/demo-site/**'] },
  js.configs.recommended,
  {
    files: ['core/**/*.js', 'cli/**/*.js', 'scripts/**/*.js', 'web/server.js', 'web/seo/**/*.js', 'eslint.config.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs', globals: { ...globals.node } }
  },
  { files: ['core/gdpr-core.js'], languageOptions: { globals: { ...globals.node, ...globals.browser } } },
  {
    files: ['web/public/**/*.js', 'chrome-extension/**/*.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: { ...globals.browser, ...globals.webextensions, GDPRCore: 'readonly', importScripts: 'readonly' } }
  },
  { files: ['vscode-extension/**/*.js'], languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs', globals: { ...globals.node } } },
  { files: ['tests/**/*.mjs'], languageOptions: { ecmaVersion: 2022, sourceType: 'module', globals: { ...globals.node, ...globals.browser } } },
  { rules: { 'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }], 'no-empty': ['error', { allowEmptyCatch: true }] } }
];
