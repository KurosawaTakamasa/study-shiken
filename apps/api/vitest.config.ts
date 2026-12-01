/*
  API の結合テスト（Vitest）の設定（Cloudflare 移行の CF-2）。
  テストは tests/ にあり、手元の D1（wrangler の getPlatformProxy。tests/helpers.ts）に対して流します。
  ファイルごとに別の空の D1 を作るので、ファイルどうしが同時に動いても、記録が混ざりません。
*/
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    // 手元の D1 を立ち上げるのに数秒かかることがあるので、待ち時間を長めにする
    hookTimeout: 60_000,
    testTimeout: 30_000,
  },
});
