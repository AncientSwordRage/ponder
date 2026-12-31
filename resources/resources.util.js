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
 * @param {string} str Filename with an extension
 * @returns {string} Filename without the last extension token
 */
const removeExtension = (str) => str.substr(0, str.lastIndexOf('.'));

/**
 * Determines the file path.
 *
 * @param {string} fileName Original gzip filename
 * @param {string} type Type of data to be written
 * @returns {string} File path
 */
const getPathFor = (fileName, type) => resolve(
  __dirname,
  'resources',
  `${type}_${removeExtension(fileName)}`,
);

/**
 * Creates a pipeline that parses, filters, stringifies and writes JSON.
 *
 * @param {string} fileName Name of the file to write
 * @param {string} type Type of data
 * @returns Pipeline for that type of data
 */
const getWritePipelineFor = (fileName, type) => {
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
 * @param {string} fileName Name of the file to write
 * @param {string[]} types Types of file
 * @returns {ReturnType<typeof fork>} Multiple streams as a fork
 */
const getWriteFork = (fileName, types) => fork(
  types.map((type) => getWritePipelineFor(fileName, type)),
);

const progressTemplate = '-> downloading [:bar] :percent :etas';

/**
 * Returns a ProgressBar object.
 *
 * @param {string} totalLength
 * @returns {ProgressBar}
 */
const getProgressBar = (totalLength) => new ProgressBar(progressTemplate, {
  width: 40,
  complete: '=',
  incomplete: ' ',
  renderThrottle: 1,
  total: parseInt(totalLength, 10),
});

export default {
  getProgressBar,
  getPathFor,
  getWriteFork,
  removeExtension,
};
