import globals from 'globals';
import react from 'eslint-plugin-react';
import hooks from 'eslint-plugin-react-hooks';

export default [
  { ignores: ['dist/**'] },
  { files: ['**/*.{js,jsx}'], languageOptions: {
    parserOptions: { ecmaFeatures: { jsx: true } },
    globals: { ...globals.node, ...globals.browser }
  }, plugins: { react, 'react-hooks': hooks }, rules: {
    'no-undef': 'error', 'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    'react/jsx-uses-vars': 'error', 'react-hooks/rules-of-hooks': 'error',
    'react-hooks/exhaustive-deps': 'error'
  } }
];
