/* eslint-env jest */
const { EventEmitter } = require('events');
const { default: axios } = require('axios');
const fs = require('fs');
const ProgressBar = require('progress');
const { chain } = require('stream-chain');

jest.mock('fs');
jest.mock('axios');
jest.mock('progress');
jest.mock('stream-chain', () => ({
  chain: jest.fn(),
}), { virtual: true });
jest.mock('./resources.util', () => ({
  default: {
    getProgressBar: jest.fn(),
    getWriteFork: jest.fn(),
    getPathFor: jest.fn(),
  },
}));

const resourcesUtil = require('./resources.util').default;
const {
  downloadMtgJsonZip,
  getMtgJsonVersion,
  getLocalMtgJsonVersion,
  getMtgJson,
} = require('./resources');

describe('resources.js', () => {
  let pipeHandler;
  let getMockData;

  beforeEach(() => {
    resourcesUtil.getProgressBar.mockImplementation((totalLength) => new ProgressBar(
      '-> downloading [:bar] :percent :etas',
      { total: parseInt(totalLength, 10) },
    ));
    resourcesUtil.getWriteFork.mockImplementation(() => ({}));
    resourcesUtil.getPathFor.mockImplementation(
      (fileName, type) => `/mock/${type}_${fileName.replace(/\.[^.]+$/, '')}`,
    );
    axios.mockImplementationOnce(() => getMockData(pipeHandler));
    jest.spyOn(console, 'info').mockImplementation(() => { });
    jest.spyOn(console, 'log').mockImplementation(() => { });
    jest.spyOn(console, 'error').mockImplementation(() => { });
  });
  afterEach(() => {
    jest.clearAllMocks();
    jest.resetAllMocks();
  });
  describe('downloadMtgJsonZip', () => {
    let dataOnFn;
    let dataChunkFn;
    let writerCloseFn;
    let writerEmitFn;
    let writerOnFn;
    beforeEach(() => {
      const mockDataEventHandlers = {};
      const mockWriterEventHandlers = {};
      dataOnFn = jest.fn((e, cb) => {
        mockDataEventHandlers[e] = cb;
      });
      getMockData = (pipe) => ({
        status: 200,
        data: {
          pipe,
          on: dataOnFn,
        },
        headers: { 'content-length': 100 },
      });

      dataChunkFn = jest.fn((chunk) => mockDataEventHandlers.data(chunk));

      writerCloseFn = jest.fn(() => mockWriterEventHandlers.close());
      writerOnFn = jest.fn((e, cb) => {
        mockWriterEventHandlers[e] = cb;
      });
      writerEmitFn = jest.fn((event, ...arg) => mockWriterEventHandlers[event](...arg));
      fs.createWriteStream.mockImplementationOnce(() => ({
        on: writerOnFn,
        close: writerCloseFn,
        emit: writerEmitFn,
      }));
    });
    it('fetches data from an URL sucessfully', async () => {
      expect.assertions(3);
      pipeHandler = (writer) => writer.close();
      await downloadMtgJsonZip();
      expect(dataOnFn).toHaveBeenCalledWith('data', expect.any(Function));
      expect(axios).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'https://mtgjson.com/api/v5/AllPrintings.json.gz',
        }),
      );
      expect(axios).toHaveBeenCalledWith(
        expect.objectContaining({ responseType: 'stream' }),
      );
    });
    it('ticks up the progress bar', async () => {
      expect.assertions(3);
      const chunk = { length: 10 };
      pipeHandler = (writer) => {
        dataChunkFn(chunk);
        writer.close();
      };
      const tickFn = jest.fn();

      ProgressBar.mockImplementationOnce(() => ({
        tick: tickFn,
        start: Date.now() - 1000,
      }));
      await downloadMtgJsonZip();
      expect(ProgressBar).toHaveBeenCalledWith(
        expect.stringContaining('downloading'),
        expect.objectContaining({
          total: 100,
        }),
      );
      expect(tickFn).toHaveBeenCalledWith(10);
      expect(console.info).toHaveBeenCalledWith(
        expect.stringMatching(/Completed in \d(.\d+)? seconds/),
      );
    });
    it('handles errors from the writer', async () => {
      expect.assertions(3);
      pipeHandler = (writer) => writer.emit('error', new Error('bang'));
      try {
        await downloadMtgJsonZip();
      } catch (exception) {
        expect(writerCloseFn).toHaveBeenCalled();
        expect(exception.message).toMatch('bang');
        expect(console.info).not.toHaveBeenCalledWith(
          expect.stringMatching(/Completed in \d(.\d+)? seconds/),
        );
      }
    });
  });
  describe('getMtgVersion', () => {
    const response = { meta: { version: 'testVersion' } };
    it('can get version', async () => {
      expect.assertions(1);
      getMockData = () => ({ data: response });
      const version = await getMtgJsonVersion();
      expect(version).toEqual('testVersion');
    });
    it('handles errors in fetching', async () => {
      expect.assertions(2);
      // getMockData = () => ({ data: response });
      axios.mockReset();
      axios.mockRejectedValueOnce(new Error('bang'));
      await expect(() => getMtgJsonVersion()).rejects.toThrow('bang');
      expect(console.error).toHaveBeenCalledWith(expect.stringContaining('bang'));
    });
    it('handles malformed data', async () => {
      expect.assertions(2);
      getMockData = () => ({ data: {} });
      await expect(() => getMtgJsonVersion()).rejects.toThrow(TypeError);
      expect(console.error).toHaveBeenCalledWith(expect.stringContaining('TypeError: Cannot read properties of undefined'));
    });
  });

  describe('getLocalMtgJsonVersion', () => {
    it('returns null when metadata file does not exist', () => {
      fs.existsSync.mockReturnValue(false);
      expect(getLocalMtgJsonVersion()).toBeNull();
    });

    it('returns version string from valid metadata file', () => {
      fs.existsSync.mockReturnValue(true);
      fs.readFileSync.mockReturnValue(JSON.stringify({ version: '5.2.0', date: '2026-01-01' }));
      expect(getLocalMtgJsonVersion()).toBe('5.2.0');
    });

    it('returns null and warns when metadata file is corrupt JSON', () => {
      jest.spyOn(console, 'warn').mockImplementation(() => {});
      fs.existsSync.mockReturnValue(true);
      fs.readFileSync.mockReturnValue('{invalid');
      expect(getLocalMtgJsonVersion()).toBeNull();
      expect(console.warn).toHaveBeenCalled();
    });

    it('returns null when metadata JSON lacks a string version', () => {
      fs.existsSync.mockReturnValue(true);
      fs.readFileSync.mockReturnValue(JSON.stringify({ version: 123 }));
      expect(getLocalMtgJsonVersion()).toBeNull();
    });
  });

  describe('getMtgJson', () => {
    const mockZipDownload = () => {
      const writerHandlers = {};
      fs.createWriteStream.mockReturnValueOnce({
        on: jest.fn((event, cb) => { writerHandlers[event] = cb; }),
        close: jest.fn(() => writerHandlers.close()),
      });
      ProgressBar.mockReturnValueOnce({ tick: jest.fn(), start: Date.now() });
      return {
        data: {
          on: jest.fn(),
          pipe: (writer) => writer.close(),
        },
        headers: { 'content-length': '10' },
      };
    };

    const mockPipeline = (event = 'finish', payload) => {
      chain.mockImplementationOnce(() => {
        const emitter = new EventEmitter();
        process.nextTick(() => emitter.emit(event, payload));
        return emitter;
      });
    };

    it('skips download and unzip when local version matches remote and data exists', async () => {
      axios.mockReset();
      axios.mockResolvedValueOnce({ data: { meta: { version: '5.2.0' } } });
      fs.existsSync.mockReturnValue(true);
      fs.readFileSync.mockReturnValue(JSON.stringify({ version: '5.2.0' }));

      const result = await getMtgJson();

      expect(result).toEqual({ version: '5.2.0', downloaded: false });
      expect(axios).toHaveBeenCalledTimes(1);
      expect(chain).not.toHaveBeenCalled();
    });

    it('downloads and unzips when local version is older than remote', async () => {
      axios.mockReset();
      axios
        .mockResolvedValueOnce({ data: { meta: { version: '5.3.0' } } })
        .mockResolvedValueOnce(mockZipDownload());
      fs.existsSync.mockReturnValue(true);
      fs.readFileSync.mockReturnValue(JSON.stringify({ version: '5.2.0' }));
      mockPipeline('finish');

      const result = await getMtgJson();

      expect(result).toEqual({ version: '5.3.0', downloaded: true });
      expect(axios).toHaveBeenCalledTimes(2);
      expect(chain).toHaveBeenCalledTimes(1);
    });

    it('unzips local archive without downloading when versions match but data is missing', async () => {
      axios.mockReset();
      axios.mockResolvedValueOnce({ data: { meta: { version: '5.2.0' } } });
      fs.existsSync.mockImplementation((filePath) => (
        filePath.includes('meta_') || filePath.endsWith('.json.gz')
      ));
      fs.readFileSync.mockReturnValue(JSON.stringify({ version: '5.2.0' }));
      mockPipeline('finish');

      const result = await getMtgJson();

      expect(result).toEqual({ version: '5.2.0', downloaded: false });
      expect(axios).toHaveBeenCalledTimes(1);
      expect(chain).toHaveBeenCalledTimes(1);
    });

    it('re-downloads when local archive extraction fails', async () => {
      jest.spyOn(console, 'warn').mockImplementation(() => {});
      axios.mockReset();
      axios
        .mockResolvedValueOnce({ data: { meta: { version: '5.2.0' } } })
        .mockResolvedValueOnce(mockZipDownload());
      fs.existsSync.mockImplementation((filePath) => (
        filePath.includes('meta_') || filePath.endsWith('.json.gz')
      ));
      fs.readFileSync.mockReturnValue(JSON.stringify({ version: '5.2.0' }));
      mockPipeline('error', new Error('corrupt gzip'));
      mockPipeline('finish');

      const result = await getMtgJson();

      expect(result).toEqual({ version: '5.2.0', downloaded: true });
      expect(axios).toHaveBeenCalledTimes(2);
      expect(chain).toHaveBeenCalledTimes(2);
    });

    it('downloads and unzips when local metadata is missing', async () => {
      axios.mockReset();
      axios
        .mockResolvedValueOnce({ data: { meta: { version: '5.2.0' } } })
        .mockResolvedValueOnce(mockZipDownload());
      fs.existsSync.mockReturnValue(false);
      mockPipeline('finish');

      const result = await getMtgJson();

      expect(result).toEqual({ version: '5.2.0', downloaded: true });
      expect(axios).toHaveBeenCalledTimes(2);
      expect(chain).toHaveBeenCalledTimes(1);
    });
  });
});
