/*
  ================================================================
  ブラウザから API の操作を呼ぶ（Cloudflare 移行の CF-6）
  ================================================================
  今の Amplify の client.queries.〇〇(…)・client.mutations.〇〇(…) を置きかえる関数です。
    今：const res = await client.mutations.updateMySettings({ examDate }, { authMode: "userPool" });
    新：const settings = await callApi<MySettings>("updateMySettings", { examDate });
  呼ぶ先は、いま開いているサイトの /api/v1/<操作の名前> です（画面の Worker が API の Worker へ取り次ぐ。proxy.ts）。
  ログインの印（cookie）は、同じサイトへの通信なので、ブラウザが自動で付けます。

  ■ エラー
    API は、画面に見せてよいエラーを { error: 文言 } と状態番号で返します（apps/api/src/lib/errors.ts）。
    ここでは、その文言を持つ ApiCallError を投げます。画面は今までどおり、エラーの文言（message）で見分けられます。
    状態番号（status）でも見分けられます（401＝ログインが必要、403＝使えない、404＝見つからない、409＝提出済みなど）。
*/

import { withBasePath } from "../base-path";

/** API が返したエラー */
export class ApiCallError extends Error {
  /**
   * @param status HTTP の状態番号（通信そのものが失敗したときは 0）
   * @param message 画面に出してよい文言
   */
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiCallError";
  }
}

/** 通信そのものができなかったときの文言 */
export const NETWORK_ERROR_MESSAGE = "通信できませんでした。インターネットの接続を確かめて、もう一度お試しください";

/**
 * API の操作を1つ呼ぶ。
 *
 * @param op 操作の名前（例："getSet"。今の AppSync の操作の名前と同じ）
 * @param args 引数（JSON にして送る。省略なら {}）
 * @returns 結果（JSON を読んだもの。型は呼ぶ側で決める）
 * @throws ApiCallError API がエラーを返したとき・通信できなかったとき
 */
export async function callApi<T>(op: string, args: Record<string, unknown> = {}): Promise<T> {
  let res: Response;
  try {
    // 住所の頭（basePath。例："/clf"）を付ける。付けないと、入口（study-shiken.com）の /api に届いてしまう（base-path.ts）
    res = await fetch(withBasePath(`/api/v1/${op}`), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(args),
      credentials: "same-origin", // 同じサイトへの通信なので cookie を付ける（既定と同じだが、はっきり書く）
    });
  } catch {
    throw new ApiCallError(0, NETWORK_ERROR_MESSAGE);
  }
  const text = await res.text();
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    // JSON でない応答（取り次ぎの失敗のページなど）
  }
  if (!res.ok) {
    const message =
      json && typeof json === "object" && "error" in json && typeof json.error === "string"
        ? json.error
        : "サーバーで問題が起きました。時間をおいてもう一度お試しください";
    throw new ApiCallError(res.status, message);
  }
  return json as T;
}
