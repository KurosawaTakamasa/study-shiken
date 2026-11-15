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
    下の import と SNS_BODY_FILES に1行ずつ足します（src/lib/sns-keys.ts にも足す）。
    足し忘れは、sns-bodies.test.ts（フォルダの中身と、この一覧を比べるテスト）で気づけます。
*/

import sns0001 from "../content/sns/body/sns-0001.json";
import sns0002 from "../content/sns/body/sns-0002.json";
import sns0003 from "../content/sns/body/sns-0003.json";
import sns0004 from "../content/sns/body/sns-0004.json";
import sns0005 from "../content/sns/body/sns-0005.json";
import sns0006 from "../content/sns/body/sns-0006.json";
import sns0007 from "../content/sns/body/sns-0007.json";
import sns0008 from "../content/sns/body/sns-0008.json";

import { snsQuestionBodySchema } from "./types/question-schema";
import type { QuestionBody, QuestionStatus } from "./types/question";

/** 読み込んだファイルの中身（まだ形を確かめていないので unknown） */
const SNS_BODY_FILES: unknown[] = [sns0001, sns0002, sns0003, sns0004, sns0005, sns0006, sns0007, sns0008];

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
