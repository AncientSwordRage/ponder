import { resolve } from 'node:path';

const fileName = 'AllPrintings.json.gz';
const url = `https://mtgjson.com/api/v5/${fileName}`;
const metaUrl = 'https://mtgjson.com/api/v5/Meta.json';

/**
 * @constant
 * @type {string}
 */
const zipPath = resolve(__dirname, 'resources', fileName);

export default {
  fileName,
  url,
  metaUrl,
  zipPath,
};
