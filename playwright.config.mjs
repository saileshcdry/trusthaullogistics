import { defineConfig, devices } from '@playwright/test';

const customChromium = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.mjs',
  forbidOnly: Boolean(process.env.CI),
  use: {
    baseURL: 'http://127.0.0.1:4173',
    ...(customChromium ? { launchOptions: { executablePath: customChromium } } : {}),
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1024, height: 768 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'], defaultBrowserType: 'chromium', viewport: { width: 360, height: 700 } } },
  ],
  webServer: {
    command: 'python3 -m http.server 4173 --bind 0.0.0.0',
    url: 'http://127.0.0.1:4173/index.html',
    timeout: 15000,
  },
});
