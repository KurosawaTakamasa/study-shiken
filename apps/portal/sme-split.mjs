/*
  診断士の1問を、「解く前に見せてよい分（本文）」と「採点のあとにだけ返す分（正解・解説）」に分ける。
  配るデータを作る sme-pack.mjs と、手元の開発サーバー（src/lib/sme-data.server.ts）が、同じこの関数を使います。

  ■ 本文のほうを「見せてよい項目の一覧」で決める理由（セキュリティ）
    「正解と解説を除く」という書き方だと、あとから解説の項目が増えたときに、除き忘れてブラウザへ届いてしまいます。
    一覧にない項目はすべて採点のあと、と決めておけば、忘れても安全な側に倒れます。
*/
const BODY_FIELDS = ["id", "field", "difficulty", "calc", "question", "question_figure", "choices", "new"];

/**
 * @param {Record<string, unknown>} question content/sme の1問（本文と正解・解説がまとまったもの）
 * @returns {{ body: Record<string, unknown>, key: Record<string, unknown> }} body ＝ 解く前に見せてよい分、key ＝ 採点のあとの分
 */
export function splitQuestion(question) {
  const body = {};
  const key = {};
  for (const [name, value] of Object.entries(question)) (BODY_FIELDS.includes(name) ? body : key)[name] = value;
  return { body, key };
}
