/* 一時的なスクリーンショット撮りの設定（作業が済んだら消す） */
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  timeout: 120_000,
  expect: { timeout: 20_000 },
  workers: 4,
  reporter: "line",
  use: { ...devices["Desktop Chrome"], baseURL: "http://localhost:3001" },
  webServer: { command: "npm run dev", url: "http://localhost:3001", reuseExistingServer: true, timeout: 120_000, cwd: "../.." },
});
