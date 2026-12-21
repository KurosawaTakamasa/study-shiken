/*
  ================================================================
  「解いている途中の回」の一覧の形（2026-12-06）
  ================================================================
  API（apps/api）の次の操作が返し、各サイトのホームの「あなたの欄」・マイページ、入口のホーム・マイページが表示します。
    listInProgressSessions … 基本情報
    listAifInProgress      … AWS AI プラクティショナー
    listCertInProgress     … CLF・SAA・AIB・SC・G検定・Python 3 実践試験（試験の ID を受け取る）
    getPortalOverview      … 入口。全部の試験をまとめたものを inProgress に入れる
  API と画面で同じ形を使うため、型をここ1か所に書きます（portal-overview.ts と同じやり方。画面は相対パスでこのファイルを読みます）。

  ■ 返すのは「数」だけ（CLAUDE.md の「絶対に守るルール」1）
    選んだ答えの中身・正解・解説は入れません。「何問に答えたか」の数と、全部の問題の数だけです。
    一覧は「どこまで進んだか」を見せるためのもので、答えの中身は、続きを開いたときに本人のセッションから読めば足りるためです。

  ■ 本人の分だけ
    だれのセッションかは、API がログインの印から決めます（本文の userId などは使わない）。
*/

/** 試験の ID（入口の apps/portal/src/lib/exams.ts の id と同じ） */
// gk ＝ G検定（2026-12-13 の GK-4）。入口の一覧（roadmap）の id は "g-kentei" なので、gk だけは exams.ts の id と違う
// pyj ＝ Python 3 実践試験（2026-12-15 の PY-4）。道（roadmap）の id も "pyj" で同じ
// dva ＝ AWS デベロッパー アソシエイト（2026-12-21）。道（roadmap）の id も "dva" で同じ
export type InProgressExamId = "fe" | "aif" | "clf" | "saa" | "aib" | "sc" | "gk" | "pyj" | "dva";

/** 解いている途中の回1つ分 */
export type InProgressItem = {
  /** どの試験の回か */
  exam: InProgressExamId;
  /** 解答のセッションの ID（本人のもの。続きを開くときに使う） */
  sessionId: string;
  /** 回の ID（例："mock-01"、"clf-mock-01"） */
  setId: string;
  /** 回の名前（例："模擬試験 第1回"） */
  title: string;
  /** 回の種類（模擬試験か、練習か） */
  mode: "mock" | "practice";
  /** 答えた問題の数（選んだ答えの中身は返さない。数だけ） */
  answered: number;
  /** その回の全部の問題の数 */
  total: number;
  /** 最後に触った（途中保存した）日時（ISO 形式）。一覧はこの新しい順 */
  lastTouchedAt: string;
  /** 終了の時刻（ISO 形式）。時間なしの練習は null */
  deadline: string | null;
  /**
   * 続きを開くリンク。
   *   各試験の API … そのサイトの中の道（"/sets/mock-01" の形）
   *   入口の API   … その試験のサイトの絶対 URL（"https://fe.study-shiken.com/sets/mock-01" の形）
   */
  href: string;
};

/** 一覧の長さの上限（画面に出すのは多くても数件。ずっと放っておいた回が何十も返らないように） */
export const IN_PROGRESS_LIMIT = 20;

/**
 * いくつかの一覧をまとめて、最後に触った日時の新しい順に並べる（入口で、試験をまたいで並べるときに使う）。
 *
 * ISO 形式の日時は、文字の順に並べると時刻の順になります（年 → 月 → 日 → 時刻の順に、桁をそろえて書くため）。
 *
 * @param lists 試験ごとの一覧
 * @param limit 返す数の上限
 * @returns まとめた一覧（新しい順・最大 limit 件）
 */
export function mergeInProgress(lists: readonly (readonly InProgressItem[])[], limit = IN_PROGRESS_LIMIT): InProgressItem[] {
  return lists
    .flat()
    .sort((a, b) => (a.lastTouchedAt < b.lastTouchedAt ? 1 : a.lastTouchedAt > b.lastTouchedAt ? -1 : 0))
    .slice(0, limit);
}
