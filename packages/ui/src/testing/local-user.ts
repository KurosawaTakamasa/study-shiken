/*
  ================================================================
  E2E（Playwright）のテスト用の利用者を、手元の API（cf dev）に作る（Cloudflare 移行の CF-6。テストだけで使う）
  ================================================================
  以前は、AWS の sandbox の Cognito に、管理者の操作で利用者を作っていました（apps/fe/tests/integration/test-users.ts）。
  これからは、手元で動かしている API の Worker（cd apps/api && npm run dev ＝ cf dev。http://localhost:8787）に作ります。

  ■ 作り方
    1. API の新規登録の入口（/auth/sign-up/email）で登録する（もう登録してあれば、そのまま使う）
    2. メールの確認コードは、手元ではメールを送らずにログに出すだけなので、テストからは読めない。
       そこで、手元の D1 を直接書き換えて「メールアドレスを確かめた」ことにする。管理者にするときは role も書き換える。
    D1 を書き換えるのは、動いている cf dev の「手元の確かめ用の入口」（/cdn-cgi/local/explorer/api の d1 の raw）です。
    以前は cf d1 raw --local（別のプロセスが同じ SQLite のファイルを開く）を使っていましたが、E2E を並行で流して
    同時にたくさん呼んだときに、手元の D1 のファイルが壊れました（2026-12-02）。動いている cf dev の中で流せば、
    ファイルを開くのは cf dev だけなので、壊れません。
    これは手元の cf dev（localhost）だけにある入口です。本番・dev の D1 には触りません。

  パスワードは、テストのたびに同じ決まった値です（手元だけの、テスト用の値。本物の利用者のものではない）。

  ■ dev の環境に当てるとき（CF-8）
    E2E_BASE_URL（dev の画面の URL）と E2E_D1_ID（dev の D1 の ID）を付けて流すと、
    登録は dev の画面の /api/auth/sign-up/email へ、SQL は cf d1 raw <ID>（Cloudflare の上の dev の D1。手元のファイルではない）へ送ります。
    本番の D1 の ID は渡さないこと（本番の利用者の表を書き換えてしまうため）。dev の D1 は study-shiken-dev だけです。
*/

import { execFile } from "node:child_process";
import { promisify } from "node:util";

/** API の手元の URL（cf dev） */
export const LOCAL_API_ORIGIN = process.env.API_ORIGIN ?? "http://localhost:8787";

/** 手元の D1 の仮の ID（apps/api/cloudflare.config.ts の LOCAL_D1_ID と同じ） */
const LOCAL_D1_ID = "00000000-0000-4000-8000-000000000001";

/** dev の環境に当てるときの、画面の URL と dev の D1 の ID（ファイル先頭の説明）。両方そろったときだけ dev に当てる */
const REMOTE_BASE = process.env.E2E_BASE_URL;
const REMOTE_D1_ID = process.env.E2E_D1_ID;
const REMOTE = Boolean(REMOTE_BASE && REMOTE_D1_ID);

/**
 * dev の D1 に SQL を1つ流す（cf d1 raw。Cloudflare の上の D1 なので、手元のファイルを開くことはない）。
 * 同時にたくさん呼ぶと Cloudflare の API の回数の制限にかかるので、1つずつ順に流す（queue）。
 */
let remoteQueue: Promise<unknown> = Promise.resolve();
async function remoteSql(sql: string, params: string[]): Promise<Record<string, unknown>[]> {
  const run = async () => {
    const args = ["cf", "d1", "raw", REMOTE_D1_ID as string, "--sql", sql, ...(params.length > 0 ? ["--params", ...params] : []), "--quiet"];
    const { stdout } = await promisify(execFile)("npx", args, { maxBuffer: 10 * 1024 * 1024 });
    const json = JSON.parse(stdout) as { success?: boolean; results?: { columns: string[]; rows: unknown[][] } }[];
    const r = json[0]?.results;
    if (!json[0]?.success || !r) return [];
    return r.rows.map((row) => Object.fromEntries(r.columns.map((c, i) => [c, row[i]])));
  };
  const p = remoteQueue.then(run, run);
  remoteQueue = p.catch(() => undefined);
  return p;
}

/** テスト用の利用者 */
export type LocalTestUser = { email: string; password: string };

/** テスト用のパスワード（手元だけ。パスワードの決まり＝8文字以上・英大文字・英小文字・数字・記号 を満たす） */
const TEST_PASSWORD = "E2e-Test-Passw0rd!";

/**
 * 手元の D1 に SQL を1つ流す（動いている cf dev の中で。ファイル先頭の説明）。
 * テストの中で、表の中身を確かめたり、用意したりするときにも使える。
 *
 * @param sql SQL（値は ? で書き、params で渡す）
 * @param params ? に入れる値
 * @returns 結果の行（列の名前 → 値）
 */
export async function localSql(sql: string, params: (string | number | null)[] = []): Promise<Record<string, unknown>[]> {
  if (REMOTE) {
    return remoteSql(
      sql,
      params.map((v) => {
        if (v === null) throw new Error("localSql には null を渡せません。SQL に NULL と直接書いてください");
        return String(v);
      }),
    );
  }
  const res = await fetch(`${LOCAL_API_ORIGIN}/cdn-cgi/local/explorer/api/d1/database/${LOCAL_D1_ID}/raw`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    /*
      この入口は、? に入れる値として文字列しか受け付けない（数を渡すと「Invalid input」になる。2026-12-02 に確かめた）。
      数は文字列に直して渡す（INTEGER の列に入れると、SQLite が数に直す）。NULL は値で渡せないので、SQL に NULL と直接書く
    */
    body: JSON.stringify({
      sql,
      params: params.map((v) => {
        if (v === null) throw new Error("localSql には null を渡せません。SQL に NULL と直接書いてください");
        return String(v);
      }),
    }),
  });
  const json = (await res.json().catch(() => null)) as {
    success?: boolean;
    result?: { results?: { columns: string[]; rows: unknown[][] } }[];
  } | null;
  if (!res.ok || !json?.success) throw new Error(`手元の D1 に SQL を流せませんでした（状態番号 ${res.status}）`);
  const r = json.result?.[0]?.results;
  if (!r) return [];
  return r.rows.map((row) => Object.fromEntries(r.columns.map((c, i) => [c, row[i]])));
}

/**
 * テスト用の利用者を用意する（なければ作り、メールアドレスを確かめた状態にする）。
 *
 * @param label 利用者の見分け（例："e2e"。メールアドレスに入る）
 * @param options.admin 管理者にするか
 * @param options.origin 登録の要求を送ったことにする画面のサイト（API の TRUSTED_ORIGINS にあるもの）
 * @returns メールアドレスとパスワード
 */
export async function ensureLocalUser(
  label: string,
  options: { admin?: boolean; origin?: string } = {},
): Promise<LocalTestUser> {
  const email = `${label}@e2e.example.com`;
  // dev に当てるときは、dev の画面の取り次ぎ（/api/auth/…）を通して登録する（dev の API は外から直接呼べないため）
  const url = REMOTE ? `${REMOTE_BASE}/api/auth/sign-up/email` : `${LOCAL_API_ORIGIN}/auth/sign-up/email`;
  const origin = REMOTE ? (REMOTE_BASE as string) : (options.origin ?? "http://localhost:3000");
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", origin },
    body: JSON.stringify({ email, password: TEST_PASSWORD, name: "" }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { code?: string };
    // もう登録してある（前のテストで作った）なら、そのまま使う
    if (!String(body.code ?? "").startsWith("USER_ALREADY_EXISTS")) {
      throw new Error(`テスト用の利用者を作れませんでした（状態番号 ${res.status}。apps/api で npm run dev を動かしていますか）`);
    }
  }
  await localSql('UPDATE "user" SET emailVerified = 1, role = ? WHERE email = ?', [options.admin ? "admin" : "user", email]);
  return { email, password: TEST_PASSWORD };
}
