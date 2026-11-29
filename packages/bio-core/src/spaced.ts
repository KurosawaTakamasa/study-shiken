/*
  ================================================================
  間をあけてくり返す（用語の復習の順番を決める。純粋な関数）
  ================================================================
  覚えたことは、時間がたつと忘れていきます。そこで、
    ・覚えていない用語は、すぐ（同じ回のうちに）もう一度出す
    ・覚えた用語は、1日後 → 3日後 → 7日後 → 14日後 → 30日後 と、だんだん間をあけて出す
  という、単純な決まりで復習の時期を決めます（「ライトナー方式」と呼ばれる、箱を使う方法を簡単にしたもの）。

  ■ 箱（box）の考え方
    用語ごとに 0〜5 の「箱」の番号を持たせます。
      「覚えた」（カードで覚えた・クイズで正解）… 箱を1つ上げる。上の箱ほど、次に出すまでの間が長い
      「まだ」（カードでまだ・クイズで不正解）   … 箱を 0 に戻す。0 の箱は「すぐ出す」
    箱の番号と間の日数の表（INTERVAL_DAYS）を変えるだけで、間のあけ方を変えられます。

  ■ 時刻を引数で受け取る理由
    中で「今の時刻」（Date.now()）を読むと、テストのたびに結果が変わってしまいます。
    時刻（now。1970年1月1日からのミリ秒）を外から渡すと、テストで「3日後」なども確かめられます。

  記録は、画面（apps/bio/src/lib/word-progress.ts）が、この端末の localStorage にだけ保存します。
*/

/** 1日のミリ秒 */
export const DAY_MS = 24 * 60 * 60 * 1000;

/** 箱の番号ごとの、次に出すまでの日数（箱 0 は「すぐ」） */
export const INTERVAL_DAYS = [0, 1, 3, 7, 14, 30] as const;

/** いちばん上の箱の番号 */
export const MAX_BOX = INTERVAL_DAYS.length - 1;

/** 「覚えた」と数える箱の番号（2回続けて覚えていた用語。1回だけだと、たまたまのこともあるため） */
export const MASTERED_BOX = 2;

/** 同じ回の中で「まだ」の用語をもう一度出すまでの枚数（すぐ次だと、覚えたてで答えられてしまうため、少し後ろに入れる） */
export const RETRY_GAP = 3;

/** 1回に出す用語の数（スマホで1回に続けやすい数） */
export const SESSION_SIZE = 10;

/** 用語1つの記録 */
export type CardRecord = {
  /** 箱の番号（0〜MAX_BOX） */
  box: number;
  /** 次に出す時刻（ミリ秒） */
  due: number;
  /** 覚えていた回数・覚えていなかった回数 */
  right: number;
  wrong: number;
  /** 最後に見た時刻（ミリ秒） */
  last: number;
};

/** すべての用語の記録（slug ごと） */
export type Progress = Record<string, CardRecord>;

/**
 * 1回答えたあとの記録を作る。
 *
 * @param rec 今の記録（初めての用語なら undefined）
 * @param knew 覚えていたら true（カードで「覚えた」・クイズで正解）
 * @param now 今の時刻（ミリ秒）
 * @returns 新しい記録
 */
export function review(rec: CardRecord | undefined, knew: boolean, now: number): CardRecord {
  const before = rec ?? { box: 0, due: now, right: 0, wrong: 0, last: now };
  // 初めての用語で「覚えた」なら箱1へ。「まだ」ならどの箱からでも0へ戻す
  const box = knew ? Math.min(before.box + 1, MAX_BOX) : 0;
  return {
    box,
    due: now + INTERVAL_DAYS[box] * DAY_MS,
    right: before.right + (knew ? 1 : 0),
    wrong: before.wrong + (knew ? 0 : 1),
    last: now,
  };
}

/**
 * 1回に出す用語の並びを決める。
 *   1. 復習の時期が来た用語（箱の番号の小さい＝覚えていない用語から。同じ箱なら時期の早い順）
 *   2. まだ一度も見ていない用語（データの順＝授業の順）
 * 時期がまだの用語は出しません（ahead が true のときだけ、時期の早い順に足す）。
 *
 * @param slugs 対象の用語（選んだ章の用語。授業の順）
 * @param progress 今の記録
 * @param now 今の時刻
 * @param limit いくつまで出すか
 * @param ahead 時期がまだの用語も先取りで出すか（今日の分が終わったあとに「先取りで復習する」を押したとき）
 * @returns 出す用語の slug の並び
 */
export function buildQueue(slugs: readonly string[], progress: Progress, now: number, limit = SESSION_SIZE, ahead = false): string[] {
  const seen = slugs.filter((s) => progress[s]);
  const due = seen
    .filter((s) => progress[s].due <= now)
    .sort((a, b) => progress[a].box - progress[b].box || progress[a].due - progress[b].due);
  const fresh = slugs.filter((s) => !progress[s]);
  const later = ahead ? seen.filter((s) => progress[s].due > now).sort((a, b) => progress[a].due - progress[b].due) : [];
  return [...due, ...fresh, ...later].slice(0, limit);
}

/**
 * 1枚答えたあとの、残りの並びを作る。「まだ」なら、RETRY_GAP 枚あとにもう一度入れる。
 *
 * @param queue 今の並び（先頭が今の用語）
 * @param knew 覚えていたら true
 * @returns 残りの並び
 */
export function nextQueue(queue: readonly string[], knew: boolean): string[] {
  const [current, ...rest] = queue;
  if (knew || current === undefined) return rest;
  const at = Math.min(RETRY_GAP, rest.length);
  return [...rest.slice(0, at), current, ...rest.slice(at)];
}

/** 記録のまとめ（章ごと・全体の数） */
export type ProgressSummary = {
  total: number;
  /** 覚えた（箱 MASTERED_BOX 以上） */
  mastered: number;
  /** 練習中（見たが、まだ覚えたに届かない） */
  learning: number;
  /** まだ見ていない */
  unseen: number;
  /** 今、復習の時期が来ている */
  due: number;
  /** 次に復習の時期が来る時刻（ミリ秒。今来ているものがあるか、記録がなければ null） */
  nextDue: number | null;
};

/**
 * 記録をまとめる。
 *
 * @param slugs 対象の用語
 * @param progress 今の記録
 * @param now 今の時刻
 */
export function summarize(slugs: readonly string[], progress: Progress, now: number): ProgressSummary {
  let mastered = 0;
  let learning = 0;
  let due = 0;
  let nextDue: number | null = null;
  for (const s of slugs) {
    const r = progress[s];
    if (!r) continue;
    if (r.box >= MASTERED_BOX) mastered++;
    else learning++;
    if (r.due <= now) due++;
    else if (nextDue === null || r.due < nextDue) nextDue = r.due;
  }
  return { total: slugs.length, mastered, learning, unseen: slugs.length - mastered - learning, due, nextDue: due > 0 ? null : nextDue };
}

/**
 * 保存されていた記録（JSON を読んだもの）を確かめて、正しい形のものだけを残す。
 * localStorage の中身は利用者が書き換えられるので、形の違うものを読んで画面が壊れないようにするためです。
 *
 * @param data JSON.parse した値
 * @param known 今のデータにある用語の slug（ない用語の記録は捨てる。用語を消したり名前を変えたりしたとき用）
 * @returns 記録
 */
export function sanitizeProgress(data: unknown, known?: ReadonlySet<string>): Progress {
  const out: Progress = {};
  if (!data || typeof data !== "object" || Array.isArray(data)) return out;
  for (const [slug, r] of Object.entries(data as Record<string, unknown>)) {
    if (known && !known.has(slug)) continue;
    if (!r || typeof r !== "object") continue;
    const { box, due, right, wrong, last } = r as Record<string, unknown>;
    const ok = [box, due, right, wrong, last].every((v) => typeof v === "number" && Number.isFinite(v));
    if (!ok || !Number.isInteger(box) || (box as number) < 0 || (box as number) > MAX_BOX) continue;
    out[slug] = { box: box as number, due: due as number, right: right as number, wrong: wrong as number, last: last as number };
  }
  return out;
}
