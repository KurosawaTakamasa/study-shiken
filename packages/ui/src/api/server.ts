/*
  ================================================================
  サーバー側（Next.js のサーバーの処理）から API の操作を呼ぶ（Cloudflare 移行の CF-6）
  ================================================================
  シェアのカードのページ（だれでも見られる）のように、サーバーで HTML を作るときに API の記録を読む場合に使います。
  今の Amplify の runWithAmplifyServerContext ＋ client.models.〇〇 の置きかえです。
  呼ぶ口は proxy.ts の apiFetcher と同じ（Cloudflare の上は Service Binding の env.API、手元の開発は API_ORIGIN）。

  ■ ログインの印は送らない
    ここから呼ぶのは「だれが呼んでも同じ答え」の操作（getShareCard など）だけにします。
    利用者ごとの記録は、ブラウザから callApi（client.ts）で読みます（"use cache" の中で人ごとのデータを読まない決まりと同じ考え方）。
*/

import { apiFetcher } from "./proxy";

/**
 * API の操作を1つ、ゲストとして呼ぶ。
 *
 * @param op 操作の名前
 * @param args 引数
 * @returns 結果
 * @throws Error API がエラーを返したとき・API につなげないとき（中身は利用者の情報を含まない）
 */
export async function callApiFromServer<T>(op: string, args: Record<string, unknown> = {}): Promise<T> {
  const api = await apiFetcher();
  if (!api) throw new Error("API の Worker につなぐ口（Service Binding の API）が設定されていません");
  const res = await api.fetch(
    new Request(`https://api.internal/v1/${op}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(args),
    }),
  );
  const json = (await res.json().catch(() => null)) as unknown;
  if (!res.ok) {
    const message = json && typeof json === "object" && "error" in json ? String(json.error) : `状態番号 ${res.status}`;
    throw new Error(`API の ${op} が失敗しました：${message}`);
  }
  return json as T;
}
