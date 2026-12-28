/*
  ================================================================
  ゲスト（ログインしない人）の出題と採点の中身（サーバー専用。AWS 認定 CLF・SAA・AIB と情報処理安全確保支援士 SC で共通）
  ================================================================
  各アプリの src/app/actions.ts（サーバーアクション）から呼びます。中身は AWS AI（apps/aif/src/app/actions.ts）と同じ考え方です。

  ■ なぜ「問題のファイル」を引数で受け取るのか
    問題のファイル（apps/api/src/content/clf-pool.json・saa-pool.json・aib-pool.json・sc-pool.json）は、試験ごとに違うファイルです。
    JSON の import は「ビルドのときにプログラムへ取り込む」書き方なので、どのファイルを取り込むかは、
    各アプリの src/lib/pool.server.ts に、決まった道（パス）で書く必要があります（Workers にはディスクがなく、動いている最中には読めないため。
    apps/aif/src/lib/questions.server.ts の説明）。そこで、取り込んだ中身を引数で受け取り、ここでは「どう使うか」だけを書きます。

  ■ "server-only"
    このファイルを、ブラウザ側の部品（"use client"）から読み込むと、ビルドがエラーで止まるようにする印です。
    扱う問題のファイルには正解・解説（key）が入っているので、うっかりブラウザに送るコードに混ざらないよう、ビルドで防ぎます
    （CLAUDE.md の「絶対に守るルール」1）。

  ■ なぜサーバーで採点するのか（セキュリティ）
    startGuest … その回の「問題文だけ」を返す。正解・解説は返さない
    submitGuest … 届いた解答を key と照らして採点し、そのあとで初めて正解・解説を返す
    採点する問題は、画面から ID の一覧を受け取らず、回の ID から決めます（好きな問題の正解を聞き出せないように）。
    ゲストが解ける回（模擬試験の第1回と、各分野の練習の第1回）かどうかも、ここで必ず確かめます
    （サーバーアクションはだれでも好きな値で呼べる「公開の入口」なので、画面でボタンを隠すだけでは足りない。CLAUDE.md のルール2）。
*/

import "server-only";

import type { ExamSpec } from "@study-shiken/cert-core/exam-spec";
import { gradeSet, parseAnswerMap, type GradedSet } from "@study-shiken/cert-core/grading";
import { canGuestTake, GUEST_LOGIN_REQUIRED_MESSAGE } from "@study-shiken/cert-core/guest-access";
import type { CertSet } from "@study-shiken/cert-core/sets";
import type { PublicQuestion } from "@study-shiken/cert-core/types";
import type { PoolFile, PoolQuestion } from "@study-shiken/cert-core/build-files";
import { withLessonMovies } from "@study-shiken/ui/lesson-movie.server";

/** 始めた回（画面に返すもの） */
export type StartedExam =
  | { ok: true; minutes: number | null; questions: PublicQuestion[] }
  | { ok: false; message: string; needsLogin?: boolean };

/** 採点の結果（画面に返すもの） */
export type GradedExam = ({ ok: true } & GradedSet) | { ok: false; message: string; needsLogin?: boolean };

/**
 * 回を ID で探す（URL や画面から届いた ID は信用せず、一覧の中にあるかで確かめる）。
 *
 * @param pool 問題のファイルの中身
 * @param id 回の ID（届いた値）
 * @returns 回。なければ null
 */
export function findPoolSet(pool: PoolFile, id: unknown): CertSet | null {
  if (typeof id !== "string") return null;
  return pool.sets.find((s) => s.id === id) ?? null;
}

/**
 * 1問を ID で探す。
 * Object.hasOwn で「このファイルに書いてある問題か」を確かめるのは、"__proto__" のような名前を渡されたときに、
 * JavaScript のオブジェクトがもともと持っている値を、問題とまちがえて返さないためです。
 *
 * @param pool 問題のファイルの中身
 * @param id 問題の ID
 * @returns 問題文・正解・解説
 * @throws Error 知らない ID のとき
 */
function findQuestion(pool: PoolFile, id: string): PoolQuestion {
  if (!Object.hasOwn(pool.questions, id)) throw new Error(`問題が見つかりません（${id}）`);
  return pool.questions[id];
}

/**
 * 1問の、画面に送ってよい部分だけを取り出す（正解・解説は入れない）。
 * 項目を1つずつ選んで新しいオブジェクトにするのは、正解・解説の項目をうっかり画面へ渡さないためです
 * （...q のように全部を写すと、answer・explanation まで付いていってしまう）。
 *
 * @param q 問題（正解・解説を含む）
 * @returns 画面に送る問題
 */
export function toPublic(q: PoolQuestion): PublicQuestion {
  return {
    id: q.id,
    domain: q.domain,
    topic: q.topic,
    question: q.question,
    ...(q.code ? { code: q.code } : {}),
    // SC の問題文の表・コードと、過去問の出典（問題文の一部なので送ってよい。ある問題だけ。2026-12-05）
    ...(q.blocks ? { blocks: q.blocks } : {}),
    ...(q.source ? { source: q.source } : {}),
    choices: q.choices,
    answerCount: q.answerCount,
    // 選択肢がコードの印（Python 3 実践試験の一部の問題だけ。画面が選択肢を等幅で出すのに使う。2026-12-15 の PY-4）
    ...(q.codeChoices ? { codeChoices: true as const } : {}),
  };
}

/**
 * ゲストが回を始める（問題文だけを返す）。
 *
 * @param spec 試験の設定（ゲストが解ける回の数に使う）
 * @param pool 問題のファイルの中身
 * @param setId 回の ID（画面から届いた値。信用せずに確かめる）
 * @returns 問題文の並びと制限時間。ゲストの範囲の外なら ok: false（needsLogin: true）
 */
export function startGuest(spec: ExamSpec, pool: PoolFile, setId: unknown): StartedExam {
  const set = findPoolSet(pool, setId);
  if (!set) return { ok: false, message: "回が見つかりません。" };
  if (!canGuestTake(spec, set)) return { ok: false, message: GUEST_LOGIN_REQUIRED_MESSAGE, needsLogin: true };
  return { ok: true, minutes: set.minutes, questions: set.questionIds.map((id) => toPublic(findQuestion(pool, id))) };
}

/**
 * ゲストの解答を採点する（保存しない）。
 *
 * @param spec 試験の設定（合格の目安・分野に使う）
 * @param pool 問題のファイルの中身
 * @param setId 回の ID
 * @param answers 問題の ID → 選んだ記号の並び（信用せずに形を確かめる）
 * @returns 正答率・分野別の成績・問題ごとの正誤と解説
 */
export function submitGuest(spec: ExamSpec, pool: PoolFile, setId: unknown, answers: unknown): GradedExam {
  const set = findPoolSet(pool, setId);
  if (!set) return { ok: false, message: "回が見つかりません。" };
  if (!canGuestTake(spec, set)) return { ok: false, message: GUEST_LOGIN_REQUIRED_MESSAGE, needsLogin: true };

  const questions = set.questionIds.map((id) => findQuestion(pool, id));
  // 解答の形を確かめる（知らない問題の ID・選択肢の数を超える記号・その試験の記号でないもの〈SC に "A" など〉は捨てる）
  const parsed = parseAnswerMap(
    answers,
    questions.map((q) => ({ id: q.id, choiceCount: q.choices.length })),
    spec.labels,
  );
  // 動画解説の情報は、採点したこの応答にだけ足す（startGuest には足さない。動画には正解が出るため）
  return { ok: true, ...withLessonMovies(spec.id, gradeSet(spec, questions, parsed)) };
}
