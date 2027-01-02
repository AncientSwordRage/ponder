import antfu from '@antfu/eslint-config'

export default antfu({
  lessOpinionated: true,
  typescript: {
    tsconfigPath: 'tsconfig.json',
  },
  ignores: ['package-lock.json', 'package.json', 'tsconfig.json'],
  rules: {
    'no-console': 'off',
    'style/semi': ['error', 'always'],
    'style/brace-style': ['error', '1tbs', { allowSingleLine: true }],
    'style/member-delimiter-style': ['error', {
      multiline: {
        delimiter: 'semi',
        requireLast: true,
      },
      singleline: {
        delimiter: 'semi',
        requireLast: false,
      },
      multilineDetection: 'brackets',
    }],
    'prefer-destructuring': [
      'error',
      {
        VariableDeclarator: {
          array: true,
          object: true,
        },
        AssignmentExpression: {
          array: false,
          object: false,
        },
      },
    ],
  },
})
