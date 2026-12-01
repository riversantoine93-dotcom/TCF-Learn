import {defineConfig} from '@playwright/test';

const baseURL = 'http://127.0.0.1:3187';

export default defineConfig({
  testDir: './tests/browser',
  timeout: 60_000,
  workers: 1,
  use: {
    baseURL,
    browserName: 'chromium',
    launchOptions: {executablePath: process.env.TCF_TEST_CHROMIUM},
  },
  webServer: {
    command: 'node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port 3187',
    url: baseURL + '/dashboard',
    env: {
      NEXT_PUBLIC_SUPABASE_URL: baseURL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'synthetic-browser-test-key',
      SUPABASE_SERVICE_ROLE_KEY: '',
    },
    timeout: 120_000,
    reuseExistingServer: false,
  },
});
