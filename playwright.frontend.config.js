import { defineConfig } from '@playwright/test'
import integration from './playwright.config.js'

// The production Worker suite retains API and response-header coverage.
// Vite serves the remaining frontend tests independently on a separate port.
export default defineConfig({
  ...integration,
  testIgnore: ['**/api.spec.js', '**/smoke.spec.js'],
  use: { ...integration.use, baseURL: 'http://127.0.0.1:5174' },
  webServer: {
    command: 'VITE_CACHE_DIR=node_modules/.vite-playwright npm run dev -- --host 127.0.0.1 --port 5174 --strictPort',
    url: 'http://127.0.0.1:5174', timeout: 180000, reuseExistingServer: false,
  },
})
