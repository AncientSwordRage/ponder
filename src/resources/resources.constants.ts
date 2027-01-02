import { resolve } from 'node:path';

export const fileName = 'AllPrintings.json.gz';
export const url = `https://mtgjson.com/api/v5/${fileName}`;
export const metaUrl = 'https://mtgjson.com/api/v5/Meta.json';

/**
 * @constant
 * @type {string}
 */
export const zipPath: string = resolve(__dirname, 'resources', fileName);
