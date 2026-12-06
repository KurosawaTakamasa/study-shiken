/*
  ================================================================
  答えのページ（/q/<配信の問題の ID>）に出してよい問題を選ぶ（S-2。5つの試験のサイトで共通）
  ================================================================
  X の「今日の1問」の夜の枠（支援士・CLF・SAA・AWS AI・AIB）の答えのページと、その画像の URL、Proxy の3か所から使います
  （同じ決まりを3か所に書かないため。基本情報の apps/fe/src/lib/sns-questions.ts と同じ考え方）。

  ■ 出してよい問題
    1. 配信の問題の ID の形（<試験>-sns-0001）であること。練習・模擬試験の問題（sc-a2-0001・clf-0001 など）は、
       一覧（生成ファイル bodies.generated.json）にも入っていないので、ID を指定されても見つかりません。
       ID を順に試して、セットの中で解くはずの問題を前もって見られないようにするためです（404 にする）。
    2. 本番では、開発者が確認した問題（status が reviewed か published）だけ。
       手元の開発サーバー（next dev）では、確認前の問題（draft）も出して、見た目を確かめられるようにしています。
       process.env.NODE_ENV は、開発サーバーでは "development"、ビルドしたもの（本番など）では "production" になる値です。

  ■ このファイルに正解は入れない
    ここで扱うのは本文（bodies.generated.json）と配信の予定（queue.json）だけです。正解・解説（keys.generated.json）は、
    各アプリの src/lib/sns-keys.server.ts（import "server-only"）だけが読みます。
    このファイルは Proxy（ページを作る前に動く処理）からも読むので、正解が入っていない形にしておきます。
*/

import { explBlocksOf, type CertExplBlock } from "@study-shiken/cert-core/explanation";
import {
  gradeSnsChoice,
  isPostableSnsStatus,
  isSnsExplanationPublic,
  isSnsQuestionId,
  parseSnsQueue,
  type SnsBody,
  type SnsExamId,
  type SnsKey,
  type SnsQueueItem,
} from "@study-shiken/cert-core/sns";

/** 1つの試験の配信の問題（本文と予定）と、それを使う関数 */
export type SnsContent = {
  exam: SnsExamId;
  /** 配信の予定（形を確かめたもの） */
  queue: SnsQueueItem[];
  /**
   * 答えのページに出してよい問題の本文を返す。
   * @param id URL の問題の ID
   * @returns 本文。出せない（形が違う・ない・確認前）なら undefined
   */
  getPublicBody: (id: string) => SnsBody | undefined;
  /** 答えのページに出してよい問題の ID の一覧（ビルドのときに作るページの一覧と、Proxy に使う） */
  publicIds: () => string[];
  /**
   * 解説を最初から載せてよいか（配信の翌日から。cert-core の isSnsExplanationPublic）。
   * @param id 問題の ID
   * @param today 今日の日付（日本の日付）
   */
  isExplanationPublic: (id: string, today: string) => boolean;
  /**
   * 配信の日（承認済みの予定のうち、いちばん早い日）。予定になければ undefined。
   * @param id 問題の ID
   */
  deliveredOn: (id: string) => string | undefined;
};

/**
 * 1つの試験の配信の問題を読み込む。各アプリの src/lib/sns.ts が、取り込んだ生成ファイルと予定を渡して1回だけ呼ぶ。
 *
 * @param exam 試験の ID
 * @param bodies 本文の生成ファイル（apps/<試験>/content/sns/bodies.generated.json）の中身
 * @param queueRaw 配信の予定（apps/<試験>/content/sns/queue.json）の中身
 * @returns 配信の問題を使う関数のまとまり
 * @throws 予定の形が違うとき（形の違う予定でページを作らないため）
 */
export function createSnsContent(exam: SnsExamId, bodies: readonly SnsBody[], queueRaw: unknown): SnsContent {
  const queue = parseSnsQueue(queueRaw, exam);
  const getPublicBody = (id: string) => {
    // まず ID の形を見る（練習・模擬試験の問題の ID は、一覧を探す前に断る）
    if (!isSnsQuestionId(exam, id)) return undefined;
    const body = bodies.find((b) => b.id === id && b.exam === exam);
    if (!body) return undefined;
    if (process.env.NODE_ENV === "production" && !isPostableSnsStatus(body.status)) return undefined;
    return body;
  };
  return {
    exam,
    queue,
    getPublicBody,
    publicIds: () => bodies.map((b) => b.id).filter((id) => getPublicBody(id) !== undefined),
    isExplanationPublic: (id, today) => isSnsExplanationPublic(queue, id, today),
    deliveredOn: (id) =>
      queue
        .filter((item) => item.questionId === id && item.approved)
        .map((item) => item.date)
        .sort()[0],
  };
}

/**
 * まだ出してよい問題が1つもないときに、ビルドのときに作るページの一覧へ代わりに入れる ID。
 * Cache Components が有効なとき、generateStaticParams は1つ以上の値を返す決まりです（0件だとビルドが止まる）。
 * この ID は配信の問題の形ではないので、ページは 404 になり、Proxy も先に 404 へ回します（回のページの NO_SETS_YET と同じ考え方）。
 */
export const NO_SNS_YET = "__no-sns-yet";

/**
 * ビルドのときに作るページの一覧（generateStaticParams の戻り値）。
 *
 * @param content 配信の問題
 * @returns [{ questionId }] の並び（出してよい問題がなければ、上の代わりの ID を1つ）
 */
export function snsStaticParams(content: SnsContent): { questionId: string }[] {
  const ids = content.publicIds();
  return (ids.length > 0 ? ids : [NO_SNS_YET]).map((questionId) => ({ questionId }));
}

/**
 * 答えのページの採点の結果（サーバーの関数からブラウザの部品へ返す値）。
 *   ok: true  … 採点できた。正誤・選んだ答え・正解・解説・選択肢ごとの説明
 *   ok: false … 問題がない・出せない、または送られた値の形が違う
 * 正解・解説は、採点のあとにだけ、この形でブラウザに届きます（CLAUDE.md の「絶対に守るルール」1）。
 */
export type SnsGradeResult =
  | { ok: true; correct: boolean; selected: string[]; answer: string[]; expl: CertExplBlock[]; choiceNotes: [string, string][] }
  | { ok: false };

/** 採点するサーバーの関数の形（各アプリの src/app/q/[questionId]/actions.ts。"use server"） */
export type SnsGradeAction = (questionId: string, selected: string[]) => Promise<SnsGradeResult>;

/**
 * 答えのページで送られた答えを採点する（各アプリのサーバーの関数〈Server Action〉の中身）。
 *
 * ■ 届いた値を信じない
 *   Server Action は、URL を知っていればだれでも、画面を通さずにどんな値でも送れます。
 *   そこで、問題の ID が「出してよい配信の問題」（getPublicBody）であることを必ず確かめます。
 *   確かめないと、練習・模擬試験の問題の ID を送って、セットの問題の正解を解かずに引き出されるおそれがあるためです。
 *   答えの形（記号・数）は cert-core の gradeSnsChoice が確かめます。
 *
 * @param content その試験の配信の問題
 * @param getKey 問題の ID → 正解・解説（サーバーだけが読むファイルから）
 * @param questionId 送られた問題の ID
 * @param selected 送られた答え
 * @returns 採点の結果
 */
export function gradeSnsAnswer(content: SnsContent, getKey: (id: string) => SnsKey | undefined, questionId: unknown, selected: unknown): SnsGradeResult {
  if (typeof questionId !== "string") return { ok: false };
  const body = content.getPublicBody(questionId);
  if (!body) return { ok: false };
  const key = getKey(body.id);
  if (!key) return { ok: false };
  const graded = gradeSnsChoice(body, key, selected);
  if (!graded.ok) return { ok: false };
  return { ok: true, correct: graded.correct, selected: graded.selected, answer: key.answer, expl: explBlocksOf(key), choiceNotes: key.choiceNotes ?? [] };
}
