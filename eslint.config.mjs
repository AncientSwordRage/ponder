import path from "path";
import { fileURLToPath } from "url";
import { defineConfig, globalIgnores } from "@eslint/config-helpers";
import { FlatCompat } from "@eslint/eslintrc";
import { fixupConfigRules } from "@eslint/compat";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});
export default defineConfig([
  globalIgnores(["node_modules/", "downloads/*", "dist/*", 'dist/', 'node_modules', '**/*.spec.js']),
  {
    extends: fixupConfigRules(compat.extends(
      "airbnb-base"
    )),
    rules: {
      "no-console": 'off',
      "no-restricted-syntax": [
        'error',
        {
          selector: "CallExpression[callee.object.name='console'][callee.property.name!=/^(log|warn|error|info|trace)$/]",
          message: 'Unexpected property on console object was called',
        },
      ],
      "import/extensions": ['off'],
      "import/no-unresolved": ['error', {
        // stream-json v3 wildcard exports aren't resolved correctly by eslint-import-resolver-node.
        ignore: [
          '^stream-json/stringer\\.js$',
          '^stream-json/filters/pick\\.js$',
        ],
      }]
    },
  }
]);
