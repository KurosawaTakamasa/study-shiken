/*
  ================================================================
  採点の結果に、動画解説の情報を足す（サーバー側だけで使う。docs/spec/26-lesson-movies.md）
  ================================================================
  問題 ID と動画の対応表（src/content/lesson-movies.json）を読むのは、このファイルだけです。
    API（apps/api の routes）… ここを直接読む
    画面のアプリのサーバー側 … packages/ui/src/lesson-movie.server.ts を通して読む
      （"server-only" の印が付いていて、ブラウザ側の部品から読むとビルドが止まる）

  ■ 使ってよいのは「採点が終わったあと」だけ（セキュリティ。CLAUDE.md の「絶対に守るルール」1）
    動画には正解が出ます。問題文を返す操作（start・resume・single など）の応答に足してはいけません。
    そのため、「問題 ID から動画を探す」形ではなく、「採点の結果に足す」形の関数を基本にしています。
    解説を見てよいかの判定は、ここでは行いません。採点の結果（正解・解説）を返してよいと決まったところで呼ぶので、
    動画を見られる人は、解説を見られる人とちょうど同じになります。

  ■ 配信元の URL
    R2（Cloudflare のファイルの置き場所）のバケットに付けた独自ドメインです。変えるときは、下の1行だけを直します。
    環境変数 LESSON_MOVIE_ORIGIN があれば、そちらを使います（手元で、別の場所の動画を出して確かめるため）。
*/

import {
  findLessonMovie,
  type LessonMovie,
  type LessonMovieExam,
  type LessonMovieTable,
} from "../../../fe/shared/lesson-movie";
import tableJson from "../content/lesson-movies.json";

/** 動画の配信元（本番）。最後に / を付けない */
const DEFAULT_ORIGIN = "https://movie.study-shiken.com";

/**
 * 1問の動画を探す。採点のあとにだけ呼ぶこと。
 *
 * @param exam 試験
 * @param questionId 問題 ID
 * @returns 動画の情報。動画のない問題なら undefined
 */
export function lessonMovieOf(exam: LessonMovieExam, questionId: string): LessonMovie | undefined {
  // JSON の中身は書きかわっていくので、TypeScript が推し量った細かい形ではなく、対応表の型として扱う
  return findLessonMovie(tableJson as unknown as LessonMovieTable, process.env.LESSON_MOVIE_ORIGIN || DEFAULT_ORIGIN, exam, questionId);
}

/**
 * 1問の採点の結果に、動画の情報（movie）を足す。
 *
 * @param exam 試験
 * @param graded 採点の結果（id が問題 ID）
 * @returns movie を足した新しい結果。動画のない問題では、movie の項目そのものを付けない
 */
export function withLessonMovie<T extends { id: string }>(exam: LessonMovieExam, graded: T): T & { movie?: LessonMovie } {
  const movie = lessonMovieOf(exam, graded.id);
  return movie ? { ...graded, movie } : graded;
}

/**
 * 1回分の採点の結果（items に問題ごとの結果が並ぶもの）に、動画の情報を足す。
 *
 * @param exam 試験
 * @param result 1回分の採点の結果
 * @returns items の1つずつに movie を足した、新しい結果
 */
export function withLessonMovies<I extends { id: string }, T extends { items: I[] }>(exam: LessonMovieExam, result: T): T {
  return { ...result, items: result.items.map((item) => withLessonMovie(exam, item)) };
}
