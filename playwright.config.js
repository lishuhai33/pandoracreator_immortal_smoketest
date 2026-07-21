const { defineConfig } = require('@playwright/test');
const path = require('path');

const GAME_URL = process.env.GAME_URL || 'http://localhost:7456';

module.exports = defineConfig({
  testDir: './tests',
  testIgnore: ['**/formula.spec.js'],
  timeout: 300_000,
  expect: { timeout: 30_000 },
  fullyParallel: false,
  retries: 0,
  workers: 1,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'reports/playwright-report', open: 'never' }],
    ['./tests/reporter.js'],
  ],
  use: {
    actionTimeout: 15_000,
  },
  outputDir: 'reports/test-results',
});
