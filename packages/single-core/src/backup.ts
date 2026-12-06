/*
  ================================================================
  記録の書き出し・読み込み（引っ越し・バックアップ）の共通のしくみ（G-1。docs/spec/17-growth.md）
  ================================================================
  情報Ⅰ・生物のアプリにはログインがなく、記録は利用者のブラウザの中（localStorage）にだけあります。
  そのままだと、スマホを買いかえたり、ブラウザのデータを消したりすると、記録がなくなってしまいます。
  そこで、記録を1つの JSON のファイルに書き出し、別の端末（またはあとで同じ端末）で読み込めるようにします。

  ■ ファイルの形（開発者の承認：docs/spec/17-growth.md）
    { "format": "study-shiken-backup", "version": 1, "site": "joho1", "exportedAt": "2026-12-06T12:00:00+09:00",
      "data": { "<localStorage のキー>": <中身> } }
    - format … このファイルが「スタディしけんの記録」であることを示す決まった文字。ほかの JSON を読み違えないため
    - version … ファイルの形の版。形を変えたら 2 にする（古い形のファイルを、新しい形として読み違えないため）
    - site … どのサイトの記録か。情報Ⅰの記録を生物に入れるような取り違えを防ぐため
    - data … localStorage のキーごとの中身（文字ではなく、JSON の値のまま入れる。人が開いても読めるように）

  ■ ファイルは信じない（セキュリティ）
    読み込むファイルは、利用者が選んだものなら何でも入ってきます（書きかえたもの・ほかのサイトのもの・とても大きいもの）。
    そこで、
      1. 大きさは 1MB まで（とても大きいファイルで、ブラウザが固まらないように）
      2. JSON として読めるか・format・version・site を確かめる
      3. 知らないキーは捨てる（ほかの設定〈表示の色など〉を、ファイルから勝手に書きかえられないように）
      4. 中身は、そのサイトが localStorage を読むときと同じ関数（parse）で1件ずつ確かめ、形の違うものは捨てる
    の順に確かめます。ファイルはブラウザの中だけで読み、サーバーには送りません。

  ■ どのサイトでも使える形
    このファイルは、どのキーを扱うか・どう確かめるか・どう合わせるかを知りません。
    それは使う側（apps/joho1・apps/bio の src/lib/backup.ts）が BackupSpec として渡します。
    ここにあるのは、ブラウザに触れない「純粋な関数」だけです（単体テスト backup.test.ts）。
    ただし applyBackup だけは、localStorage の代わりになるもの（BackupStorage）を受け取って書き込みます
    （テストでは、ただの Map を渡せるようにするため）。
*/

import { MAX_ATTEMPTS, parseAttempts, type SingleAttempt } from "./record";

/** ファイルの種類を示す決まった文字 */
export const BACKUP_FORMAT = "study-shiken-backup";
/** ファイルの形の版 */
export const BACKUP_VERSION = 1;
/** 読み込めるファイルの大きさの上限（1MB。記録の上限〈回 100件・1問ずつ 2000件・用語 数百語〉でも 0.3MB ほど） */
export const MAX_BACKUP_BYTES = 1024 * 1024;

/**
 * 1つのキー（localStorage の項目）の扱い方。T はそのキーの中身を読んだあとの形（記録の並び・用語の表など）。
 */
export type BackupKeySpec<T> = {
  /** localStorage のキーの名前 */
  key: string;
  /** 画面に出す呼び名（「回の記録」など） */
  label: string;
  /** 数の単位（「件」「語」「問」） */
  unit: string;
  /** localStorage の文字（なければ null）を読み、形を確かめる（今ある parseRecords などをそのまま使う） */
  parse: (raw: string | null) => T;
  /** 画面に出す数（件数など） */
  count: (value: T) => number;
  /**
   * 今の中身と、ファイルの中身を合わせる（「合わせる」を選んだとき）。
   * 「置きかえる」のときは、空の中身（parse(null)）とファイルの中身を合わせる（上限で切るなどの決まりを同じにするため）。
   */
  merge: (current: T, incoming: T) => T;
};

/** サイト全体の扱い方（使う側が1つ作って渡す） */
export type BackupSpec = {
  /** サイトの名前（ファイルの site に入れる。"joho1" など） */
  site: string;
  /** 扱うキーの一覧（ここにないキーは、書き出さないし、読み込まない） */
  // any ＝ キーごとに中身の形が違うので、ここでは形を決めない（それぞれの BackupKeySpec の中で決まっている）
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  keys: readonly BackupKeySpec<any>[];
};

/** ファイルの中身の形 */
export type BackupFile = {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  site: string;
  exportedAt: string;
  data: Record<string, unknown>;
};

/** 読み込みを断った理由（画面で、理由ごとに文言を変えるため） */
export type BackupError = "too-large" | "not-json" | "not-backup" | "version" | "other-site" | "empty";

/** 画面に出す、キーごとの数 */
export type BackupCount = { key: string; label: string; unit: string; count: number };

/** parseBackup の結果 */
export type ParsedBackup =
  | {
      ok: true;
      /** ファイルを書き出した日時（ファイルにある文字のまま。読めないときは null） */
      exportedAt: string | null;
      /** キー → 確かめたあとの中身（ファイルにあったキーだけ） */
      values: Map<string, unknown>;
      /** 画面に出す数（ファイルにあったキーだけ） */
      counts: BackupCount[];
    }
  | { ok: false; error: BackupError };

/** 入れ方（合わせる・置きかえる） */
export type ImportMode = "merge" | "replace";

/**
 * localStorage の代わりになるもの（window.localStorage はこの形を満たす。テストでは Map で作る）。
 */
export type BackupStorage = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
};

/**
 * 日時を「2026-12-06T12:00:00+09:00」（日本の時刻）の形にする。
 * toISOString は世界標準時（末尾 Z）になり、日本の利用者がファイルを開いたときに分かりにくいため、日本の時刻にそろえる。
 *
 * @param now 日時
 * @returns 日本の時刻の ISO 8601 の文字
 */
export function toJstIso(now: Date): string {
  // 9時間ずらしてから世界標準時として読むと、日本の時刻の数字が取り出せる
  const jst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return `${jst.toISOString().slice(0, 19)}+09:00`;
}

/**
 * 書き出すファイルの名前（例：study-shiken-joho1-記録-2026-12-06.json）。
 * 日付を入れるのは、何回か書き出したときに、どれが新しいか分かるようにするため。
 *
 * @param site サイトの名前
 * @param now 日時
 * @returns ファイルの名前
 */
export function backupFileName(site: string, now: Date): string {
  return `study-shiken-${site}-記録-${toJstIso(now).slice(0, 10)}.json`;
}

/**
 * 書き出すファイルの中身を作る。
 * localStorage の中身も、書き出す前に parse で確かめる（壊れたものを、ほかの端末に持ち出さないように）。
 *
 * @param spec サイトの扱い方
 * @param read キーの名前から localStorage の文字を読む関数（なければ null）
 * @param now 書き出す日時
 * @returns ファイルの中身（JSON.stringify して保存する）
 */
export function buildBackup(spec: BackupSpec, read: (key: string) => string | null, now: Date): BackupFile {
  const data: Record<string, unknown> = {};
  for (const k of spec.keys) data[k.key] = k.parse(read(k.key));
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, site: spec.site, exportedAt: toJstIso(now), data };
}

/**
 * 読み込んだファイルの文字を確かめる（ファイル先頭の「ファイルは信じない」の 1〜4）。
 *
 * @param spec サイトの扱い方
 * @param text ファイルの文字
 * @returns 確かめた中身と数。だめなら理由
 */
export function parseBackup(spec: BackupSpec, text: string): ParsedBackup {
  // 1. 大きさ（文字の数ではなく、UTF-8 のバイト数で数える。日本語は1文字が3バイトになるため）
  if (new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES) return { ok: false, error: "too-large" };
  // 2. JSON として読めるか（壊れたファイルで JSON.parse がエラーを投げても、画面が止まらないよう try で包む）
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return { ok: false, error: "not-json" };
  }
  if (typeof file !== "object" || file === null || Array.isArray(file)) return { ok: false, error: "not-backup" };
  const f = file as Record<string, unknown>;
  if (f.format !== BACKUP_FORMAT) return { ok: false, error: "not-backup" };
  if (f.version !== BACKUP_VERSION) return { ok: false, error: "version" };
  if (f.site !== spec.site) return { ok: false, error: "other-site" };
  const data = f.data;
  if (typeof data !== "object" || data === null || Array.isArray(data)) return { ok: false, error: "not-backup" };

  // 3・4. 知っているキーだけを、そのキーの parse で確かめる（知らないキーは、ここで読まないので捨てられる）
  const values = new Map<string, unknown>();
  const counts: BackupCount[] = [];
  for (const k of spec.keys) {
    if (!Object.hasOwn(data, k.key)) continue;
    // parse は localStorage の「文字」を受け取る関数なので、いったん文字に戻して渡す（今ある関数をそのまま使うため）
    const value = k.parse(JSON.stringify((data as Record<string, unknown>)[k.key]));
    values.set(k.key, value);
    counts.push({ key: k.key, label: k.label, unit: k.unit, count: k.count(value) });
  }
  // 入れられるものが1つもないファイルは、入れても何も変わらないので断る
  if (counts.every((c) => c.count === 0)) return { ok: false, error: "empty" };

  const exportedAt = typeof f.exportedAt === "string" && !Number.isNaN(Date.parse(f.exportedAt)) ? f.exportedAt : null;
  return { ok: true, exportedAt, values, counts };
}

/**
 * 今の中身とファイルの中身から、入れたあとの中身を作る（まだ書き込まない）。
 *
 * ■ 置きかえるときも、ファイルにないキーは今のまま
 *   ふつうに書き出したファイルには、すべてのキーが入っています。キーがないのは、人が手で作ったファイルだけです。
 *   そのときに、ファイルにない記録まで消してしまうと取り返しがつかないので、ファイルにあるキーだけを置きかえます。
 *
 * @param spec サイトの扱い方
 * @param read キーの名前から今の localStorage の文字を読む関数
 * @param values parseBackup で確かめた中身
 * @param mode 入れ方
 * @returns キー → 書き込む文字（JSON）
 */
export function mergeBackup(
  spec: BackupSpec,
  read: (key: string) => string | null,
  values: ReadonlyMap<string, unknown>,
  mode: ImportMode,
): Map<string, string> {
  const out = new Map<string, string>();
  for (const k of spec.keys) {
    if (!values.has(k.key)) continue;
    const base = mode === "merge" ? k.parse(read(k.key)) : k.parse(null);
    out.set(k.key, JSON.stringify(k.merge(base, values.get(k.key))));
  }
  return out;
}

/**
 * 作った中身を書き込み、入れたあとの数を返す。
 *
 * @param spec サイトの扱い方
 * @param storage 書き込む先（ブラウザでは window.localStorage）
 * @param writes mergeBackup の結果
 * @returns 入れたあとのキーごとの数（「入れました」の知らせに使う）。書き込めないとき（容量がいっぱいなど）はエラーを投げる
 */
export function applyBackup(spec: BackupSpec, storage: BackupStorage, writes: ReadonlyMap<string, string>): BackupCount[] {
  const counts: BackupCount[] = [];
  for (const k of spec.keys) {
    const text = writes.get(k.key);
    if (text === undefined) continue;
    storage.setItem(k.key, text);
    counts.push({ key: k.key, label: k.label, unit: k.unit, count: k.count(k.parse(text)) });
  }
  return counts;
}

/**
 * 数の一覧を「回の記録 12件・用語 85語・1問ずつ 40問」の形の文にする。
 *
 * @param counts 数の一覧
 * @returns 文
 */
export function describeCounts(counts: readonly BackupCount[]): string {
  return counts.map((c) => `${c.label} ${c.count}${c.unit}`).join("・");
}

/* ----------------------------------------------------------------
   合わせ方の道具（使う側の merge で使う）
   ---------------------------------------------------------------- */

/**
 * 並び（記録の一覧）を合わせる：同じもの（keyOf が同じもの）を1つにし、日時の新しい順に並べて、上限まで残す。
 * 同じものがあるときは、今の端末のほうを残す（中身は同じはずなので、どちらでもよいが、決まった結果にするため）。
 *
 * @param current 今の並び
 * @param incoming ファイルの並び
 * @param keyOf 1件を見分ける文字を作る関数（例：回の ID と日時）
 * @param timeOf 1件の日時（ミリ秒）
 * @param limit 残す件数の上限
 * @returns 新しい順の並び
 */
export function mergeNewestFirst<T>(
  current: readonly T[],
  incoming: readonly T[],
  keyOf: (item: T) => string,
  timeOf: (item: T) => number,
  limit: number,
): T[] {
  const seen = new Set<string>();
  const all: T[] = [];
  for (const item of [...current, ...incoming]) {
    const k = keyOf(item);
    if (seen.has(k)) continue;
    seen.add(k);
    all.push(item);
  }
  // sort は、同じ日時のものの順を変えない（安定ソート）ので、同じ日時なら今の端末のものが先になる
  return all.sort((a, b) => (timeOf(b) || 0) - (timeOf(a) || 0)).slice(0, limit);
}

/**
 * 表（キー → 中身）を合わせる：キー（語など）ごとに、新しいほうを残す。
 * 日時が同じ・比べられないときは、ファイルのほうを残す（利用者が「入れたい」と選んだもののため）。
 *
 * @param current 今の表
 * @param incoming ファイルの表
 * @param timeOf 中身の日時（比べられる数。なければ NaN）
 * @returns 合わせた表
 */
export function mergeByNewer<V>(
  current: Readonly<Record<string, V>>,
  incoming: Readonly<Record<string, V>>,
  timeOf: (v: V) => number,
): Record<string, V> {
  const out: Record<string, V> = { ...current };
  for (const [k, v] of Object.entries(incoming)) {
    // "__proto__" という名前は、ふつうの代入で入れるとオブジェクトのしくみ（プロトタイプ）を書きかえてしまうので入れない
    if (k === "__proto__") continue;
    const cur = out[k];
    // 比べて「今のほうが新しい」とはっきり分かるときだけ、今のほうを残す（NaN との比べ算は false になる）
    if (cur !== undefined && timeOf(cur) > timeOf(v)) continue;
    out[k] = v;
  }
  return out;
}

/**
 * 1問ずつの記録（packages/single-core の record.ts）のキーの扱い方を作る（情報Ⅰ・生物で同じ形なので、ここに1つだけ置く）。
 *
 * ■ 合わせ方
 *   1問ずつの記録は「問題ごとの表」ではなく、解くたびに1件ずつ足す「解いた順の記録」です。
 *   正答率や「間違えた問題」は、この全部の記録から数えるので、問題ごとに新しい1件だけを残すと、解いた回数が減ってしまいます。
 *   そこで、両方の記録を足し合わせ、同じもの（問題の ID・日時・正解したか が同じもの）を1つにし、
 *   解いた順（古い順）に並べて、上限（MAX_ATTEMPTS 件）を超えたら古いものから消します。
 *   こうすると、問題ごとの「最後に解いたとき」（lastResults）は、自然にいちばん新しいものになります。
 *
 * @param key localStorage のキーの名前
 * @returns キーの扱い方
 */
export function singleAttemptsKey(key: string): BackupKeySpec<SingleAttempt[]> {
  return {
    key,
    label: "1問ずつ",
    unit: "問",
    parse: parseAttempts,
    // 画面に出す数は「解いた回数」ではなく「解いた問題の数」（同じ問題を何回解いても1問）
    count: (list) => new Set(list.map((a) => a.id)).size,
    merge: (current, incoming) =>
      mergeNewestFirst(current, incoming, (a) => `${a.id}|${a.at}|${a.correct}`, (a) => Date.parse(a.at), MAX_ATTEMPTS).reverse(),
  };
}

/* ----------------------------------------------------------------
   ブラウザで使う道具一式（画面の部品 packages/ui/src/BackupPanel.tsx に渡す）
   ---------------------------------------------------------------- */

/** createBackupController が返すもの（BackupPanel が使う3つの操作） */
export type BackupController = {
  /** 書き出すファイルの名前と中身を作る（localStorage が使えないときは null） */
  exportFile: () => { fileName: string; text: string } | null;
  /** 読み込んだファイルの文字を確かめる（まだ書き込まない） */
  inspect: (text: string) => ParsedBackup;
  /** 確かめた中身を入れる。入れたあとの数を返す（書き込めないときは null） */
  apply: (values: ReadonlyMap<string, unknown>, mode: ImportMode) => BackupCount[] | null;
};

/**
 * ブラウザの localStorage を使う、書き出し・読み込みの道具一式を作る。
 * window は、関数を呼んだときにだけ触ります（サーバーで読み込まれても、エラーにならないように）。
 *
 * ■ 入れたあとに画面を新しくする
 *   記録を読む部品は、それぞれ「記録が変わった」という出来事（Event）を待っています
 *   （例：情報Ⅰの use-guest-records.ts は "joho1-records-changed"、1問ずつの store.ts は "<キー>:changed"）。
 *   入れたあとに、その出来事を起こして、開いている画面の数や一覧を読み直してもらいます。
 *
 * @param spec サイトの扱い方
 * @param changedEvents 入れたあとに起こす出来事の名前（サイトの部品が待っているもの）
 * @returns 道具一式
 */
export function createBackupController(spec: BackupSpec, changedEvents: readonly string[]): BackupController {
  /** localStorage を読む（使えないブラウザでは null。プライベートブラウズなど） */
  const read = (key: string): string | null => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  return {
    exportFile() {
      try {
        // localStorage が使えるかを、先に1回確かめる（使えないのに空のファイルを渡すと、記録が入っていると思わせてしまう）
        void window.localStorage.length;
      } catch {
        return null;
      }
      const now = new Date();
      // null, 2 ＝ 2字ずつ字下げして書く（人がファイルを開いても読めるように）
      return { fileName: backupFileName(spec.site, now), text: JSON.stringify(buildBackup(spec, read, now), null, 2) };
    },
    inspect: (text) => parseBackup(spec, text),
    apply(values, mode) {
      try {
        const counts = applyBackup(spec, window.localStorage, mergeBackup(spec, read, values, mode));
        for (const name of changedEvents) window.dispatchEvent(new Event(name));
        return counts;
      } catch {
        return null; // 書き込めない（容量がいっぱい・プライベートブラウズなど）
      }
    },
  };
}
