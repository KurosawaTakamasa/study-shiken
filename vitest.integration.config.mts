/*
  認可のテスト（tests/integration/）用の Vitest の設定です。
  sandbox の本物のバックエンドに通信するので、ふだんの単体テスト（npm run test）とは分けて、
  npm run test:authz で実行します。通信に時間がかかるので、1つのテストの制限時間を長くしています。
  テストは1つずつ順番に動かします（同じ利用者でログインし直すため、並行して動かすと混ざる）。
*/
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/integration/**/*.test.ts"],
    testTimeout: 60_000,
    hookTimeout: 60_000,
    fileParallelism: false,
    sequence: { concurrent: false },
  },
});
