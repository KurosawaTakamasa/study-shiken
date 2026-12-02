/*
  ================================================================
  Better Auth が要る表の SQL を表示する（Cloudflare 移行の CF-3）
  ================================================================
  使い方：cd apps/api && npx tsx scripts/print-auth-schema.ts
  Better Auth の設定（src/auth/index.ts）から、要る表（user・session・account・verification・rateLimit）の
  CREATE TABLE を作って表示します。手元に空の D1 を作り、そこに対して「足りない表」を求めるので、表示されるのは全部の表です。
  表示された SQL を見て、migrations/ の新しいファイルに写します（Better Auth の版を上げて表が変わったときも、これで確かめる）。
  画面に出すだけで、どこにも書きこみません。
*/

import { getMigrations } from "better-auth/db/migration";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";

import { createAuth } from "../src/auth";
import type { Bindings } from "../src/env";
import { logMailer } from "../src/lib/mail";

const mf = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    script: "export default { fetch() { return new Response('') } }",
    d1Databases: { DB: "schema" },
  }),
);
const env: Bindings = {
  DB: (await mf.getD1Database("DB")) as unknown as D1Database,
  BETTER_AUTH_SECRET: "print-schema-only-0123456789abcdef",
  AUTH_BASE_URL: "http://localhost:8787",
  TRUSTED_ORIGINS: "http://localhost:8787",
  MAIL_MODE: "log",
  SHARE_TOKEN_SECRET: "print-schema-only",
  FE_ORIGIN: "http://localhost:3000",
  AIF_ORIGIN: "http://localhost:3001",
  CLF_ORIGIN: "http://localhost:3005",
  SAA_ORIGIN: "http://localhost:3006",
};
const auth = createAuth(env, { mailer: () => logMailer, legacy: () => null });
const { compileMigrations } = await getMigrations(auth.options);
console.log(await compileMigrations());
await mf.dispose();
