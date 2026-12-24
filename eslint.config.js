// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    // Copied from Magic UI: kept close to the original so updates are easy to compare.
    files: ['src/components/magicui/**'],
    rules: { 'react-hooks/set-state-in-effect': 'off', '@typescript-eslint/array-type': 'off' },
  },
]);
