import { defineConfig, devices } from '@playwright/test'
const chromeArgs = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
export default defineConfig({
  testDir: './e2e', timeout: 90000, expect: { timeout: 20000 }, fullyParallel: false, workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: 'http://127.0.0.1:8788', trace: 'retain-on-failure' },
  webServer: { command: 'npm run build && npx wrangler dev --local --port 8788', url: 'http://127.0.0.1:8788', timeout: 180000, reuseExistingServer: false },
  projects: [
    {name:'chromium-1366', use:{...devices['Desktop Chrome'], viewport:{width:1366,height:768}, launchOptions:{args:chromeArgs}}},
    {name:'chromium-1920', use:{...devices['Desktop Chrome'], viewport:{width:1920,height:1080}, launchOptions:{args:chromeArgs}}},
    {name:'pixel-5', use:{...devices['Pixel 5'], launchOptions:{args:chromeArgs}}},
    {name:'firefox', use:{...devices['Desktop Firefox']}},
    {name:'webkit', use:{...devices['Desktop Safari']}},
    {name:'iphone-13', use:{...devices['iPhone 13']}},
    {name:'iphone-landscape', use:{...devices['iPhone 13 landscape']}},
  ],
})
