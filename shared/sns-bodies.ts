/*
  ================================================================
  SNS の配信専用の問題（content/sns/body/）の本文の一覧
  ================================================================
  公開の問題ページ（/q/sns-0001）と、投稿する Lambda（snsDailyPost）の両方から使います。
  ここにあるのは本文だけです。正解・解説は src/lib/sns-keys.ts にあり、採点のとき（サーバー側）にだけ読みます。

  ■ ファイルを fs で読まずに、import で読み込む理由
    import で読み込んだ JSON は、ビルドのとき（プログラムを1つにまとめるとき）に中身ごと取り込まれます。
    Lambda にも、Amplify Hosting のサーバーにも、content/ フォルダは置かれないので、
    動いているときに fs（ファイルを読む機能）で読もうとすると「ファイルがない」になるおそれがあります。
    import なら、取り込まれた中身を使うので、どこで動いても同じように読めます。

  ■ 問題を足すとき
    content/sns/body/ と key/ にファイルを足して、`npm run sns:build` を実行します。
    全部の問題を1つにまとめたファイル（content/sns/bodies.generated.json）が作り直され、ここから読み込まれます。
    実行し忘れは、sns.test.ts（フォルダの中身と、まとめたファイルを比べるテスト）で気づけます。
*/

import bodiesJson from "../content/sns/bodies.generated.json";

import { snsQuestionBodySchema } from "./types/question-schema";
import type { QuestionBody, QuestionStatus } from "./types/question";

/** 読み込んだファイルの中身（まだ形を確かめていないので unknown） */
const SNS_BODY_FILES: unknown[] = bodiesJson;

/**
 * 配信専用の問題の本文（ID 順）。
 * 読み込んだ JSON は、スキーマで形を確かめてから使います（形が違えば、ここでエラーにして気づけるようにする）。
 */
export const SNS_BODIES: QuestionBody[] = SNS_BODY_FILES.map((data) => snsQuestionBodySchema.parse(data));

/**
 * 配信専用の問題の本文を1問返す。
 *
 * @param id 問題ID（例："sns-0001"）
 * @returns 本文。その ID の問題がなければ undefined（問題プールの alg-0001 などを渡しても undefined）
 */
export function getSnsBody(id: string): QuestionBody | undefined {
  return SNS_BODIES.find((body) => body.id === id);
}

/** 問題の状態を返す（配信の予定の確認と、投稿の前の確認に使う） */
export function snsStatusOf(id: string): QuestionStatus | undefined {
  return getSnsBody(id)?.status;
}
