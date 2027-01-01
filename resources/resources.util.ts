import { resolve } from 'node:path';
import { createWriteStream } from 'node:fs';
import ProgressBar from 'progress';
import fork from 'stream-fork';
import { chain } from 'stream-chain';
import { parser } from 'stream-json';
import { stringer } from 'stream-json/stringer.js';
import { pick } from 'stream-json/filters/pick.js';

/**
 * Removes the last extension token from a filename.
 *
 * @param str Filename with an extension
 * @returns Filename without the last extension token
 */
const removeExtension = (str: string): string => str.substring(0, str.lastIndexOf('.'));

/**
 * Determines the file path.
 *
 * @param {string} fileName Original gzip filename
 * @param {string} type Type of data to be written
 * @returns {string} File path
 */
export const getPathFor = (fileName: string, type: string): string => resolve(
  __dirname,
  'resources',
  `${type}_${removeExtension(fileName)}`,
);

/**
 * Creates a pipeline that parses, filters, stringifies and writes JSON.
 *
 * @param fileName Name of the file to write
 * @param type Type of data
 * @returns Pipeline for that type of data
 */
export const getWritePipelineFor = (fileName: string, type: string) => {
  const writePath = getPathFor(fileName, type);

  return chain([
    parser(),
    pick({ filter: type }),
    stringer(),
    createWriteStream(writePath),
  ]);
};

/**
 * Creates multiple writing pipelines per file.
 *
 * @param fileName Name of the file to write
 * @param types Types of file
 * @returns Multiple streams as a fork
 */
export const getWriteFork = (fileName: string, types: string[]): ReturnType<typeof fork> => fork(
  types.map((type) => getWritePipelineFor(fileName, type)),
);

const progressTemplate = '-> downloading [:bar] :percent :etas';

/**
 * Returns a ProgressBar object.
 *
 * @param totalLength
 * @returns progress bar
 */
export const getProgressBar = (totalLength: string): ProgressBar => new ProgressBar(progressTemplate, {
  width: 40,
  complete: '=',
  incomplete: ' ',
  renderThrottle: 1,
  total: parseInt(totalLength, 10),
});


