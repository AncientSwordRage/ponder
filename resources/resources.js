const Fs = require('fs');
const { default: axios } = require('axios');
const { chain } = require('stream-chain');

const zlib = require('zlib');
const { getProgressBar, getWriteFork, getPathFor } = require('./resources.util').default;
const {
  url, metaUrl, zipPath, fileName,
} = require('./resources.constants');

/**
 * @typedef {import('stream-chain')} Chain
 */

/**
 * Gets the current latest version of MTG JSON
 * @returns {Promise<string>} latest json version
 */
async function getMtgJsonVersion() {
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
 * Reads the version from the locally extracted MTG JSON metadata file.
 * @returns {string|null} local json version, or null if missing or unreadable
 */
function getLocalMtgJsonVersion() {
  const metaPath = getPathFor(fileName, 'meta');
  if (!Fs.existsSync(metaPath)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Fs.readFileSync(metaPath, 'utf8'));
    if (parsed && typeof parsed.version === 'string') {
      return parsed.version;
    }
    return null;
  } catch (error) {
    console.warn(`Could not read local MTG JSON metadata: ${error}`);
    return null;
  }
}

/**
 *  unzip json into two separate files, the metadata and the card data
 * @returns {Promise<void>}
 */
function unzipJson() {
  const fork = getWriteFork(fileName, ['meta', 'data']);
  console.info('Attempting to read zip');
  const pipeline = chain([
    Fs.createReadStream(zipPath),
    zlib.createGunzip(),
    fork,
  ]);
  // use the chain, and save the result to a file
  return new Promise((resolve, reject) => {
    pipeline.on('error', (pipeError) => {
      console.log(pipeError);
      reject(pipeError);
    });
    pipeline.on('finish', resolve);
  });
}

/**
 * Stream the GZIP file containing the MTG JSON of all sets
 * to file.
 * @async
 * @returns {Promise.<Boolean>} gzip stream of the MTG JSON
 */
async function downloadMtgJsonZip() {
  const writer = Fs.createWriteStream(zipPath);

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
    let error = null;
    const totalLength = headers['content-length'];
    const progressBar = getProgressBar(totalLength);
    console.info('...starting download...');
    // set up data and writer listeners
    data.on('data', (chunk) => progressBar.tick(chunk.length));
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
async function getMtgJson() {
  // check version vs current json file
  const remoteVersion = await getMtgJsonVersion();
  const localVersion = getLocalMtgJsonVersion();
  const dataPath = getPathFor(fileName, 'data');
  console.log(remoteVersion);

  if (localVersion && localVersion === remoteVersion) {
    if (Fs.existsSync(dataPath)) {
      console.info(`MTG JSON is already up to date (version ${localVersion})`);
      return { version: localVersion, downloaded: false };
    }
    if (Fs.existsSync(zipPath)) {
      console.info(`MTG JSON data missing for version ${localVersion}, extracting local archive`);
      try {
        await unzipJson();
        return { version: localVersion, downloaded: false };
      } catch (error) {
        console.warn(`Could not extract local MTG JSON archive, re-downloading: ${error}`);
      }
    }
  }

  // axios fetch new json.zip
  await downloadMtgJsonZip();
  // unzip the new json.zip
  await unzipJson();
  return { version: remoteVersion, downloaded: true };
}

module.exports = {
  downloadMtgJsonZip,
  URL: url,
  getMtgJsonVersion,
  getLocalMtgJsonVersion,
  getMtgJson,
  unzipJson,
};
