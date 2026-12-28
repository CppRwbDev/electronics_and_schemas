import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  retries: 0,
  use: {
    baseURL: 'http://localhost:5199',
    trace: 'on-first-retry',
  },
  webServer: {
    // Production preview on a dedicated port: avoids flakes from vite dev
    // on-demand transforms, HMR reloads and reuseExistingServer picking up a
    // developer's dev server mid-edit.
    command: 'pnpm build && pnpm exec vite preview --host 127.0.0.1 --port 5199 --strictPort',
    url: 'http://localhost:5199',
    reuseExistingServer: true,
    timeout: 120_000,
  },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium' },
    },
  ],
});
