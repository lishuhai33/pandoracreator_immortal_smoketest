const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  testMatch: ['**/formula.spec.js'],
  timeout: 300_000,
  expect: { timeout: 30_000 },
  fullyParallel: false,
  retries: 0,
  workers: 1,
  reporter: [['list'], ['html', { outputFolder: 'reports/formula-report', open: 'never' }]],
  use: { actionTimeout: 15_000 },
  outputDir: 'reports/test-results',
});
