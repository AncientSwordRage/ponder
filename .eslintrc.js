module.exports = {
  extends: 'airbnb-base',
  ignorePatterns: ['dist/', 'node_modules'],
  settings: {
    'import/resolver': {
      node: {
        extensions: ['.js', '.mjs'],
      },
    },
  },
  rules: {
    'no-console': 'off',
    'no-restricted-syntax': [
      'error',
      {
        selector: "CallExpression[callee.object.name='console'][callee.property.name!=/^(log|warn|error|info|trace)$/]",
        message: 'Unexpected property on console object was called',
      },
    ],
    'import/extensions': ['off'],
    'import/no-unresolved': ['error', {
      // stream-json v3 wildcard exports aren't resolved correctly by eslint-import-resolver-node.
      ignore: [
        '^stream-json/stringer\\.js$',
        '^stream-json/filters/pick\\.js$',
      ],
    }],
  },
};
