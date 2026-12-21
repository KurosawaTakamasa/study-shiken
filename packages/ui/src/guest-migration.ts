/*
  ================================================================
  ゲストの記録の引き継ぎ（2026-12-21。docs/spec/23-path-migration.md の 4章・PM-4）
  ================================================================
  基本情報・情報Ⅰ・生物のサイトを、サブドメイン（https://fe.study-shiken.com/…）から、入口の下の住所
  （https://study-shiken.com/fe/…）へ移しました。ブラウザの保存場所（localStorage）は「住所の頭」（オリジン ＝ https://〜 の部分）
  ごとに分かれているので、住所が変わると、ログインしないで解いた人（ゲスト）の記録が、新しい住所からは見えなくなります。
  そこで、新しい住所のページを初めて開いたときに、古い住所の保存場所から記録を写します。

  ■ 流れ
    1. 新しい住所のページ（https://study-shiken.com/fe/…）が、見えない枠（iframe）で、古い住所の
       https://fe.study-shiken.com/__migrate を開く。古い住所は、転送用の Worker（apps/redirect）が受け持っていて、
       この道だけは 301 にせず、小さなページを返す（apps/redirect/src/migrate.ts）。
    2. そのページは、古い住所の localStorage から、決まった頭の鍵（fe なら "kamokub:"）だけを集め、
       postMessage（別の住所のページどうしで、決まった相手にだけデータを渡すしくみ）で、親（https://study-shiken.com）にだけ送る。
    3. 新しい住所のページは、届いた知らせが「古い住所から」「決まった形」かを確かめ、新しい localStorage に「まだない鍵だけ」書く。
       書いたら「済みの印」（ss-migrated:fe）を付け、次からは枠を開かない。何か書いたときだけ、ページを1回読み直して、画面に記録を出す。
    4. 数秒たっても返事がなければ（古い住所に届かない・オフラインなど）、あきらめる。印は付けないので、次に開いたときにまた試す。

  ■ ブラウザが同じ保存場所を見せてくれる理由
    最近のブラウザは、枠の中のページの保存場所を「いちばん外のページのサイト」ごとに分けます（よそのサイトが枠を使って
    人を追いかけるのを防ぐため）。でも fe.study-shiken.com と study-shiken.com は、どちらも「study-shiken.com」という
    同じサイトの仲間なので、枠の中でも、前に fe.study-shiken.com を直接開いたときと同じ保存場所が見えます。

  ■ 安全のための決まり
    - 知らせを受け取るのは、event.origin が古い住所とぴったり同じで、event.source が自分で開いた枠のときだけ。
      ほかのページが同じ形の知らせを送ってきても、無視します。
    - 書くのは、その試験の決まった頭の鍵だけ（ほかの鍵が混ざっていても書かない）。値は文字だけ。
    - 新しい住所にもう同じ鍵があれば、上書きしない（新しい住所で解いた記録を、古い記録で消さないため）。
    - 本番（https://study-shiken.com）のときだけ動く。dev（workers.dev）や手元（localhost）には古い住所がないので、何もしない。

  ■ いつ外すか
    計画書の PM-6（半年ほどあと）で、この部品と、転送用の Worker の /__migrate を外します。

  この部品は、ブラウザの道具（document・localStorage・window）を引数で受け取る形にしています。
  単体テスト（guest-migration.test.ts）で、まねの道具を渡して確かめるためです。画面の部品は GuestDataMigration.tsx。
*/

/** 本番の新しい住所（入口のサイト）。ここで開いたときだけ引き継ぎを動かす */
export const NEW_SITE_ORIGIN = "https://study-shiken.com";

/** 古い住所のページが送る知らせの種類（apps/redirect/src/migrate.ts と同じ値） */
export const MIGRATE_MESSAGE_TYPE = "ss-migrate";

/** 古い住所の引き継ぎのページの道（apps/redirect/src/migrate.ts と同じ値） */
export const MIGRATE_PATH = "/__migrate";

/** 返事を待つ長さ（ミリ秒）。過ぎたらあきらめる（印は付けないので、次に開いたときにまた試す） */
export const MIGRATE_TIMEOUT_MS = 8000;

/**
 * 引き継ぐサイトと、そのサイトの記録の鍵の頭（apps/redirect/src/migrate.ts の MIGRATE_PREFIXES と同じ中身）。
 * 鍵の名前は、各アプリのコードで確かめたもの（2026-12-21）：
 *   fe    … "kamokub:exam-date"・"kamokub:exam-session"・"kamokub:last-result:…"・"kamokub:playground:source" など（apps/fe/src/lib/guest-storage.ts ほか）
 *   joho1 … "joho1.guest-records.v1"・"joho1.word-progress.v1"・"joho1.single-record.v1"（apps/joho1/src/lib/）
 *   bio   … "study-shiken-bio-history-v1"・"study-shiken-bio-words-v1"・"study-shiken-bio-single-v1"（apps/bio/src/lib/）
 * 表示の設定（ss-view・ss-theme など）は、全部の試験で共有する決まり（計画書の Q5）なので、引き継がない。
 */
export const MIGRATE_PREFIXES: Readonly<Record<string, string>> = {
  fe: "kamokub:",
  joho1: "joho1.",
  bio: "study-shiken-bio-",
};

/**
 * 住所の頭（"/fe"）から、引き継ぎに使う名前（"fe"）を取り出す。引き継ぐサイトでなければ null。
 *
 * @param basePath このアプリの住所の頭（例："/fe"）
 * @returns 名前（例："fe"）か null
 */
export function siteKeyOf(basePath: string): string | null {
  const key = basePath.replace(/^\//, "");
  return Object.hasOwn(MIGRATE_PREFIXES, key) ? key : null;
}

/**
 * 済みの印の鍵（例："ss-migrated:fe"）。
 *
 * @param siteKey 引き継ぐサイトの名前（例："fe"）
 * @returns localStorage の鍵
 */
export function migratedFlagKey(siteKey: string): string {
  return `ss-migrated:${siteKey}`;
}

/**
 * 今開いているページで、引き継ぎを動かすかを決め、動かすなら古い住所を返す。
 * 本番の新しい住所（https://study-shiken.com）で、引き継ぐサイト（fe・joho1・bio）のときだけ動かす。
 *
 * @param basePath このアプリの住所の頭（例："/fe"）
 * @param currentOrigin 今開いているページのオリジン（location.origin）
 * @returns 古い住所（例："https://fe.study-shiken.com"）か、動かさないときは null
 */
export function legacyOriginFor(basePath: string, currentOrigin: string): string | null {
  if (currentOrigin !== NEW_SITE_ORIGIN) return null;
  const key = siteKeyOf(basePath);
  return key ? `https://${key}.study-shiken.com` : null;
}

/**
 * 届いた知らせの中身を確かめ、写してよい記録だけを取り出す。
 * 形が違う・送り主が違うときは null（その知らせは無視する）。
 *
 * @param data 届いた知らせの中身（event.data）
 * @param origin 送り主のオリジン（event.origin）
 * @param expectedOrigin 古い住所（legacyOriginFor の値）
 * @param prefix そのサイトの記録の鍵の頭（例："kamokub:"）
 * @returns 写してよい記録（鍵 → 値の文字）か null
 */
export function readMigrateMessage(
  data: unknown,
  origin: string,
  expectedOrigin: string,
  prefix: string,
): Record<string, string> | null {
  // 送り主のオリジンは、ぴったり同じものだけ（"…study-shiken.com.evil.example" のような似た名前を通さない）
  if (origin !== expectedOrigin) return null;
  if (typeof data !== "object" || data === null) return null;
  const msg = data as { type?: unknown; items?: unknown };
  if (msg.type !== MIGRATE_MESSAGE_TYPE) return null;
  if (typeof msg.items !== "object" || msg.items === null || Array.isArray(msg.items)) return null;
  const items: Record<string, string> = {};
  for (const [key, value] of Object.entries(msg.items as Record<string, unknown>)) {
    // そのサイトの記録の鍵で、値が文字のものだけ（ほかの鍵や、形の違う値は写さない）
    if (key.startsWith(prefix) && typeof value === "string") items[key] = value;
  }
  return items;
}

/** 引き継ぎで使う保存場所の道具（localStorage と同じ形の一部） */
export type MigrateStorage = Pick<Storage, "getItem" | "setItem">;

/**
 * 記録を、新しい保存場所の「まだない鍵だけ」に書く。
 *
 * @param storage 新しい住所の localStorage
 * @param items 写す記録（readMigrateMessage の値）
 * @returns 書いた鍵の数（書けなかったものは数えない）
 */
export function writeMissing(storage: MigrateStorage, items: Readonly<Record<string, string>>): number {
  let written = 0;
  for (const [key, value] of Object.entries(items)) {
    try {
      // 新しい住所にもう値があれば、上書きしない（新しい住所で解いた記録を残す）
      if (storage.getItem(key) !== null) continue;
      storage.setItem(key, value);
      written += 1;
    } catch {
      // 保存場所がいっぱい・使えないときは、その鍵はあきらめる（ほかの鍵は続けて試す）
    }
  }
  return written;
}

/** 引き継ぎを動かすのに使う、ブラウザの道具（テストでは、まねのものを渡す） */
export type MigrateEnv = {
  /** このアプリの住所の頭（例："/fe"） */
  basePath: string;
  /** 今開いているページのオリジン（location.origin） */
  origin: string;
  /** localStorage を返す（使えないブラウザでは投げてよい） */
  storage: () => MigrateStorage;
  /** 見えない枠を作ってページに置き、その枠を返す */
  openFrame: (src: string) => { contentWindow: unknown; remove: () => void };
  /** 知らせ（message）を受け取る関数を付ける・外す */
  addMessageListener: (fn: (event: { data: unknown; origin: string; source: unknown }) => void) => void;
  removeMessageListener: (fn: (event: { data: unknown; origin: string; source: unknown }) => void) => void;
  /** 時間がたったら動かす（setTimeout・clearTimeout と同じ） */
  setTimer: (fn: () => void, ms: number) => unknown;
  clearTimer: (id: unknown) => void;
  /** ページを読み直す（location.reload） */
  reload: () => void;
};

/**
 * 引き継ぎを始める。動かさないとき（本番でない・済みの印がある・保存場所が使えない）は、何もしない。
 *
 * @param env ブラウザの道具（MigrateEnv の説明）
 * @returns 途中でやめるための関数（画面の部品が消えるときに呼ぶ）
 */
export function startGuestMigration(env: MigrateEnv): () => void {
  const noop = () => {};
  const legacy = legacyOriginFor(env.basePath, env.origin);
  const key = siteKeyOf(env.basePath);
  if (!legacy || !key) return noop;
  const prefix = MIGRATE_PREFIXES[key];
  const flag = migratedFlagKey(key);

  let storage: MigrateStorage;
  try {
    storage = env.storage();
    // もう済んでいれば、枠を開かない
    if (storage.getItem(flag) !== null) return noop;
  } catch {
    // localStorage が使えないブラウザ（設定で止めている・使えない窓など）では、写す先がないので何もしない
    return noop;
  }

  const frame = env.openFrame(`${legacy}${MIGRATE_PATH}`);
  let finished = false;
  // あきらめるための時計（下で始める。後片付けで止める）
  let timer: unknown = undefined;

  /** 後片付け（知らせの受け取りをやめ、時計を止め、枠を外す）。2回呼んでも1回分だけ動く */
  const cleanup = () => {
    if (finished) return;
    finished = true;
    env.removeMessageListener(onMessage);
    env.clearTimer(timer);
    frame.remove();
  };

  /** 知らせを受け取ったとき */
  function onMessage(event: { data: unknown; origin: string; source: unknown }) {
    // 自分で開いた枠から来たものだけ（ほかの枠・窓からの知らせは無視する）
    if (event.source !== frame.contentWindow) return;
    const items = readMigrateMessage(event.data, event.origin, legacy!, prefix);
    if (!items) return;
    cleanup();
    /*
      済みの印を、記録を書くより先に付ける。印が付けられないとき（保存場所がいっぱいなど）は、読み直さない。
      読み直したあとにまた引き継ぎが動き、読み直しがくり返されるのを防ぐためです。
    */
    try {
      storage.setItem(flag, new Date().toISOString());
    } catch {
      return;
    }
    const written = writeMissing(storage, items);
    // 何か書いたときだけ、ページを1回読み直す（記録を読む部品は、開いたときに1回だけ読むものが多いため）
    if (written > 0) env.reload();
  }

  env.addMessageListener(onMessage);
  // 返事が来ないまま時間が過ぎたら、あきらめる（印は付けないので、次に開いたときにまた試す）
  timer = env.setTimer(cleanup, MIGRATE_TIMEOUT_MS);
  return cleanup;
}
