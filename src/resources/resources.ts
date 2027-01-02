import { createReadStream, createWriteStream } from 'node:fs';
import { createGunzip } from 'node:zlib';
import axios from 'axios';

import { chain } from 'stream-chain';
import {
  fileName,
  metaUrl,
  url,
  zipPath,
} from './resources.constants.js';
import { getProgressBar, getWriteFork } from './resources.util.js';

/**
 * @typedef {import('stream-chain')} Chain
 */

/**
 * Gets the current latest version of MTG JSON
 * @returns {Promise<string>} latest json version
 */
export async function getMtgJsonVersion() {
  try {
    const response = await axios(metaUrl);
    const { data: { meta: { version } } } = response;
    return version;
  } catch (error) {
    console.error(`Could not fetch MTG JSON metadata: ${error}`);
    throw error;
  }
}

/**
 *  unzip json into two separate files, the metadata and the card data
 */
export function unzipJson() {
  const fork = getWriteFork(fileName, ['meta', 'data']);
  console.info('Attempting to read zip');
  const pipeline = chain([
    createReadStream(zipPath),
    createGunzip(),
    fork,
  ]);
  // use the chain, and save the result to a file
  pipeline.on('error', pipeError => console.log(pipeError));
}

/**
 * Stream the GZIP file containing the MTG JSON of all sets
 * to file.
 * @async
 * @returns {Promise.<boolean>} gzip stream of the MTG JSON
 */
export async function downloadMtgJsonZip() {
  const writer = createWriteStream(zipPath);

  console.info('...connecting...');
  const { data, headers } = await axios({
    url,
    method: 'GET',
    responseType: 'stream',
  });
  return new Promise((resolve, reject) => {
    const timeout = 50000;
    const timer = setTimeout(() => {
      writer.close();
      reject(new Error(`Promise timed out after ${timeout} ms`));
    }, timeout);
    let error: Error;
    const totalLength = headers['content-length'] as `${number}`;
    const progressBar = getProgressBar(totalLength);
    console.info('...starting download...');
    // set up data and writer listeners
    data.on('data', (chunk: unknown[]) => progressBar.tick(chunk.length));
    writer.on('error', (err) => {
      error = err;
      writer.close();
      reject(error);
    });
    writer.on('close', () => {
      clearTimeout(timer);
      if (!error) {
        const now = new Date();
        console.info(
          // @ts-ignore start exists on the progress bar
          `Completed in ${(now.getTime() - progressBar.start) / 1000} seconds`,
        );
        resolve(true);
      }
      // no need to call the reject here, as it will have been called in the
      // 'error' stream;
    });
    // finally call data.pipe with our writer
    data.pipe(writer);
  });
}

// get json (wrapping above funcs)
export async function getMtgJson() {
  // check version vs current json file
  const version = await getMtgJsonVersion();
  console.log(version);
  // maybe axios fetch new json.zip
  await downloadMtgJsonZip();
  // unzip the new json.zip
  unzipJson();
  // parse and return the json
}
