/*
  ================================================================
  間をあけてくり返す（用語の復習の予定を決める）
  ================================================================
  人は、覚えたことを時間がたつと忘れます。忘れかけたころにもう一度思い出すと、次は長く覚えていられます。
  そこで「覚えた」と答えた用語は、1日後 → 3日後 → 7日後と、だんだん間をあけてもう一度出します。
  「まだ」と答えた用語（覚えていない用語）は、段階を最初に戻し、その日のうちにまた出します。
  このような覚え方を「間隔反復（spaced repetition）」と呼びます。

  ■ 決まり（単純な間隔）
    段階（level）0 … まだ覚えていない（「まだ」と答えた、または一度も見ていない）
    段階 1・2・3 … 「覚えた」と続けて答えた回数。次に出す日は、段階 1 なら1日後、2 なら3日後、3 なら7日後
    段階 3 で「覚えた」と答えたら、段階は 3 のまま、また7日後に出す（ときどき確かめ続ける）

  ■ 純粋な関数だけ
    このファイルの関数は、受け取った値だけから答えを決め、画面や localStorage には触れません（純粋な関数）。
    「今日」も引数で受け取ります。そうすると、単体テスト（word-review.test.ts）で「7日後」などを決まった日付で確かめられるためです。
    記録の保存（localStorage）は apps/joho1/src/lib/word-progress.ts が行います。

  ■ 日付は "2026-11-29" の形の文字
    時刻を持たない「日付」だけで考えます。時刻まで比べると、夜に覚えた用語が「次の日の朝」にはまだ出てこない、といったずれが起きるためです。
*/

/** 「覚えた」と答えたあと、次に出すまでの日数（段階 1・2・3 の順） */
export const REVIEW_INTERVALS = [1, 3, 7] as const;

/** いちばん上の段階（これより上には上がらない） */
export const MAX_LEVEL = REVIEW_INTERVALS.length;

/** 用語1つの覚え具合（端末の中に残すもの） */
export type WordProgress = {
  /** 段階（0〜MAX_LEVEL） */
  level: number;
  /** 次に出す日（"2026-11-29" の形。この日以降なら復習に出す） */
  due: string;
  /** 答えた回数 */
  seen: number;
  /** 「まだ」（4択ではまちがい）と答えた回数 */
  lapses: number;
  /** 最後に答えた日 */
  last: string;
};

/** 答え（覚えた／まだ）。4択では、正解が "know"、まちがいが "again" */
export type ReviewResult = "know" | "again";

/** 日付の形（YYYY-MM-DD）かどうか */
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * 日付の形の文字かどうかを返す。
 *
 * @param s 調べる文字
 * @returns "2026-11-29" の形で、本当にある日付なら true
 */
export function isIsoDate(s: unknown): s is string {
  if (typeof s !== "string" || !DATE_RE.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

/**
 * 日付に日数を足す。
 * Date.UTC（世界時）で計算するのは、住んでいる地域の時差や夏時間で、1日が23時間・25時間になって日付がずれるのを防ぐためです。
 *
 * @param iso "2026-11-29" の形の日付
 * @param days 足す日数（負なら引く）
 * @returns 足したあとの日付（同じ形）
 */
export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/**
 * 端末の時計の「今日」の日付を返す（画面から呼ぶ。日本の端末なら日本の日付）。
 *
 * @param now 今の時刻（テストでは決まった時刻を渡す）
 * @returns "2026-11-29" の形の日付
 */
export function localToday(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * 答えを受けて、用語の覚え具合を新しくする。
 *
 * @param prev 今までの覚え具合（初めて答えるときは undefined）
 * @param result 答え（覚えた／まだ）
 * @param today 今日の日付
 * @returns 新しい覚え具合（prev は書き換えない）
 */
export function applyReview(prev: WordProgress | undefined, result: ReviewResult, today: string): WordProgress {
  const seen = (prev?.seen ?? 0) + 1;
  const lapses = prev?.lapses ?? 0;
  if (result === "again") {
    // 覚えていなかったので、段階を最初に戻し、今日のうちにまた出す
    return { level: 0, due: today, seen, lapses: lapses + 1, last: today };
  }
  const level = Math.min((prev?.level ?? 0) + 1, MAX_LEVEL);
  return { level, due: addDays(today, REVIEW_INTERVALS[level - 1]), seen, lapses, last: today };
}

/**
 * 今日、復習に出す時期が来ているかを返す。
 *
 * @param p 覚え具合
 * @param today 今日の日付
 * @returns 次に出す日が今日か、それより前なら true
 */
export function isDue(p: WordProgress, today: string): boolean {
  return p.due <= today; // "YYYY-MM-DD" の形の文字は、そのまま大小を比べると日付の前後と同じになる
}

/**
 * 今日の学習の順番（用語の slug の並び）を作る。
 * 1. 復習の時期が来た用語 … 段階の低い（覚えていない）用語ほど先。同じ段階なら、出す日が早く来ていた用語ほど先
 * 2. まだ一度も見ていない新しい用語 … order の順（重要度の順）に、newLimit 個まで
 * 時期が来ていない用語（たとえば3日後に出す用語）は入れません。
 *
 * @param order 対象の用語の slug（重要度の順）
 * @param progress 用語ごとの覚え具合（slug → 覚え具合）
 * @param today 今日の日付
 * @param opts.newLimit 新しい用語を何個まで入れるか
 * @param opts.max 全体で何個まで入れるか
 * @returns slug の並び
 */
export function buildQueue(
  order: readonly string[],
  progress: Readonly<Record<string, WordProgress>>,
  today: string,
  opts: { newLimit: number; max: number },
): string[] {
  const index = new Map(order.map((s, i) => [s, i]));
  const due = order
    .filter((s) => progress[s] && isDue(progress[s], today))
    .sort((a, b) => {
      const pa = progress[a];
      const pb = progress[b];
      if (pa.level !== pb.level) return pa.level - pb.level;
      if (pa.due !== pb.due) return pa.due < pb.due ? -1 : 1;
      return (index.get(a) ?? 0) - (index.get(b) ?? 0);
    });
  const fresh = order.filter((s) => !progress[s]).slice(0, opts.newLimit);
  return [...due, ...fresh].slice(0, opts.max);
}

/**
 * 「まだ」と答えた用語を、同じ回の少しあとにもう一度入れる（すぐ次だと、覚えたのではなく直前に見たから答えられてしまうため）。
 *
 * @param queue 残りの順番（先頭が次に出す用語）
 * @param slug もう一度出す用語
 * @param gap 何枚あとに入れるか（残りが少なければ最後に）
 * @returns 入れたあとの順番（queue は書き換えない。同じ用語がすでにあとにあれば、そのまま）
 */
export function requeue(queue: readonly string[], slug: string, gap = 3): string[] {
  if (queue.includes(slug)) return [...queue];
  const at = Math.min(gap, queue.length);
  return [...queue.slice(0, at), slug, ...queue.slice(at)];
}

/** 覚え具合のまとめ（画面の「覚えた数」などに使う） */
export type ProgressSummary = {
  /** 対象の用語の数 */
  total: number;
  /** 一度でも「覚えた」まで進んだ（今の段階が1以上の）用語の数 */
  learned: number;
  /** いちばん上の段階の用語の数 */
  mastered: number;
  /** 今日、復習の時期が来ている用語の数 */
  due: number;
  /** まだ一度も見ていない用語の数 */
  fresh: number;
};

/**
 * 覚え具合をまとめる。
 *
 * @param order 対象の用語の slug
 * @param progress 用語ごとの覚え具合
 * @param today 今日の日付
 * @returns まとめ
 */
export function summarizeProgress(
  order: readonly string[],
  progress: Readonly<Record<string, WordProgress>>,
  today: string,
): ProgressSummary {
  let learned = 0;
  let mastered = 0;
  let due = 0;
  let fresh = 0;
  for (const s of order) {
    const p = progress[s];
    if (!p) {
      fresh++;
      continue;
    }
    if (p.level >= 1) learned++;
    if (p.level >= MAX_LEVEL) mastered++;
    if (isDue(p, today)) due++;
  }
  return { total: order.length, learned, mastered, due, fresh };
}
