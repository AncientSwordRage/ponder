import { defineConfig } from 'jest';

export default defineConfig({
  verbose: true,
  testEnvironment: 'node',
  maxWorkers: 4,
  testTimeout: 20000,
});
