/*
  ================================================================
  Lambda getRetryQuestions：間違えた問題の解き直し（ログインした人）
  ================================================================
  だれが呼べるか：ログインしている人（本人の解答の記録から問題を選ぶため）
  受け取るもの：なし（だれの記録かは、ログイン情報の sub で決める）
  返すもの：
    total     … 解き直しの対象（まちがえたまま、まだ克服していない問題）の数
    questions … 出す順に、先頭から最大10問の本文（正解・解説は含まない）

  対象の決め方は shared/single-mode.ts の retryQuestionIds です。
  採点は 1問ずつモードと同じ submitSingle で行い、正解すると「克服済み」になって対象から外れます。
*/

import { retryQuestionIds, SINGLE_BATCH_SIZE } from "../../../shared/single-mode";
import type { Schema } from "../../data/resource";
import { getBodies, listHistory } from "../_lib/db";
import { requireSub } from "../_lib/identity";

export const handler: Schema["getRetryQuestions"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity);

  const ids = retryQuestionIds(await listHistory(sub));
  /*
    プールから外した問題（廃棄など）の記録が残っていることがあるので、見つからない問題は飛ばします。
    そのぶん10問より少なくなることがありますが、画面は「もう一度読む」で続きを受け取れます。
  */
  const bodies = await getBodies(ids.slice(0, SINGLE_BATCH_SIZE), true);

  return { total: ids.length, questions: bodies };
};
