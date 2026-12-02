/*
  ================================================================
  E2E のテスト用の利用者を、手元の API に用意する（Cloudflare 移行の CF-6。テストだけで使う）
  ================================================================
  中身は共通の部品 ensureLocalUser（packages/ui/src/testing/local-user.ts）です。
  ただし、テストのファイルから直接 import すると、Playwright で次のエラーになります。
    SyntaxError: Cannot use 'import.meta' outside a module
  Playwright は、TypeScript のファイルを「いちばん近い package.json の type」で、ES モジュールか CommonJS かを決めて変換します。
  packages/ui/package.json には "type": "module" がないので CommonJS に変換され、local-user.ts の import.meta（ES モジュールでだけ使える書き方）が使えないためです。

  そこで、別の node のプロセスで local-user.ts を読み込んで呼び、結果（JSON）だけを受け取ります。
  Node.js 26 は TypeScript の型を取り除いてそのまま動かせ、import のある .ts を ES モジュールとして読むので、import.meta も使えます。
  packages/ui/package.json に "type": "module" を足す（または local-user.ts を .mts にする）と、このファイルは要らなくなり、
  テストから直接 import できます（そのときは消してください）。

  ■ 回数の制限にかかったら、待ってからやり直す（入口のアプリで足したこと）
    手元の API の新規登録の入口には、回数の制限（1分に5回）があります。ensureLocalUser は、もう登録してある利用者でも
    新規登録の入口を呼んで確かめるので、ほかのアプリの E2E を同時に動かしていると、この制限に届いて 429 になることがあります
    （手元では送り元の IP が分からず、すべての要求が1つの数にまとめて数えられるため。./fixtures.ts の説明）。
    そこで 429 のときは、制限の時間（1分）が過ぎるのを待ってから、もう一度だけ試します。
    呼ぶ側の beforeAll では、待つ時間の分だけ、時間の上限をのばしてください（test.setTimeout）。

  ここで扱うパスワードは、手元だけのテスト用の決まった値です（本物の利用者のものではない。local-user.ts の説明）。
*/

import { execFile } from "node:child_process";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { promisify } from "node:util";

/** execFile を、結果を await で待てる形にしたもの（promisify ＝ 終わったら関数を呼ぶ形の関数を、Promise を返す形に直す） */
const run = promisify(execFile);

/** 回数の制限にかかったときに待つ時間（ミリ秒。制限の時間 60 秒より少し長く） */
export const RATE_LIMIT_WAIT_MS = 65_000;

/** テスト用の利用者 */
export type LocalTestUser = { email: string; password: string };

/** 共通の部品の場所（このファイルから数える。apps/portal/tests/e2e → リポジトリのいちばん上） */
const LOCAL_USER_MODULE = path.join(__dirname, "..", "..", "..", "..", "packages", "ui", "src", "testing", "local-user.ts");

/**
 * 共通の ensureLocalUser を、別の node のプロセスで1回呼ぶ。
 *
 * @param label 利用者の見分け
 * @param options.admin 管理者にするか
 * @returns メールアドレスとパスワード
 * @throws Error 作れなかったとき（message に、共通の部品が出した文と状態番号が入る）
 */
async function runOnce(label: string, options: { admin?: boolean }): Promise<LocalTestUser> {
  /*
    --input-type=module -e … ＝ 続く文字列を ES モジュールとして動かす。
    値（モジュールの場所・label・options）は、文字列に埋め込まず、引数（process.argv）で渡す（書き換えの事故を防ぐため）。
  */
  const script = [
    "const [file, label, options] = process.argv.slice(1);",
    "const { ensureLocalUser } = await import(file);",
    "const user = await ensureLocalUser(label, JSON.parse(options));",
    "process.stdout.write(JSON.stringify(user));",
  ].join("\n");
  try {
    const { stdout } = await run(
      process.execPath,
      ["--no-warnings", "--input-type=module", "-e", script, LOCAL_USER_MODULE, label, JSON.stringify(options)],
      { encoding: "utf8" },
    );
    return JSON.parse(stdout) as LocalTestUser;
  } catch (e) {
    // 失敗したプロセスのエラーの出力（stderr）に、共通の部品が投げた文（状態番号を含む）が入っている
    const stderr = (e as { stderr?: string }).stderr ?? "";
    throw new Error(`テスト用の利用者「${label}」を用意できませんでした：${stderr.split("\n").find((l) => l.startsWith("Error:")) ?? stderr}`);
  }
}

/**
 * テスト用の利用者を用意する（なければ手元の API に作り、メールアドレスを確かめた状態にする）。
 * 回数の制限（429）にかかったときは、RATE_LIMIT_WAIT_MS だけ待って、もう一度だけ試します。
 *
 * @param label 利用者の見分け（例："portal-e2e"。メールアドレスに入る）
 * @param options.admin 管理者にするか
 * @returns メールアドレスとパスワード
 */
export async function ensureLocalUser(label: string, options: { admin?: boolean } = {}): Promise<LocalTestUser> {
  try {
    return await runOnce(label, options);
  } catch (e) {
    if (!String(e).includes("状態番号 429")) throw e;
    await sleep(RATE_LIMIT_WAIT_MS);
    return runOnce(label, options);
  }
}
