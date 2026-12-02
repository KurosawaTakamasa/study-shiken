/*
  ================================================================
  X の API を呼ぶ部品（画像を送る・代替テキストを付ける・投稿する）
  ================================================================
  投稿の流れ（shared/sns.ts の runDailyPost）が使う「X の API」の本物です。
  単体テストでは、これの代わりに偽物を渡すので、テストで本当に投稿されることはありません。

  ■ 使う API（2026-11-15 に X の公式ドキュメント docs.x.com で確認）
    POST https://api.x.com/2/media/upload    画像を送る（1回で送る形。5MB まで）。返ってきた ID を投稿に付ける
    POST https://api.x.com/2/media/metadata  画像に代替テキスト（画像の説明。1000字まで）を付ける
    POST https://api.x.com/2/tweets          投稿する
  X の API の形と料金はよく変わります。動かなくなったら、まず公式ドキュメントを確かめてください。

  ■ 認証
    OAuth 1.0a（src/lib/oauth1.ts）。期限のない4つの鍵で、自分のアカウントとして呼びます。

  ■ ログに出さないもの（CLAUDE.md「絶対に守るルール」3）
    鍵と、Authorization ヘッダー（署名）は、ログにもエラーの文にも出しません。
    失敗したときは、状態コード（401 など）と、X が返した本文の先頭だけを出します。
  （Cloudflare 移行の CF-7 で、Lambda の部品 apps/fe/amplify/functions/sns-daily-post/x-client.ts から移した）
*/

import { oauth1Header, type OAuth1Credentials } from "./oauth1";

const API_BASE = "https://api.x.com/2";

/** 画像の大きさの上限（X の決まり：画像は 5MB まで） */
export const X_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

/**
 * X の API を1回呼び、返ってきた JSON を返す。
 *
 * @param credentials 4つの鍵
 * @param path API の場所（例："/tweets"）
 * @param body 送る中身。JSON の文字列か、FormData（ファイルを送るときの形）
 * @param contentType 本文の種類。FormData のときは undefined（区切りの文字列を fetch が自動で付けるため）
 * @returns X が返した JSON
 */
async function callX(
  credentials: OAuth1Credentials,
  path: string,
  body: string | FormData,
  contentType: string | undefined,
): Promise<unknown> {
  const url = `${API_BASE}${path}`;
  const headers: Record<string, string> = {
    // 本文が JSON や FormData のときは、本文を署名に含めない決まりなので、追加の項目は渡さない
    Authorization: oauth1Header("POST", url, credentials),
  };
  if (contentType) headers["Content-Type"] = contentType;

  // fetch ＝ HTTP のリクエストを送る関数（Node.js に最初から入っている）
  const response = await fetch(url, { method: "POST", headers, body });
  const text = await response.text();
  if (!response.ok) {
    // X が返した理由（「権限がない」「クレジットが足りない」など）の先頭だけを出す。鍵や署名は入っていない
    throw new Error(`X の API（${path}）が失敗しました：${response.status} ${text.slice(0, 300)}`);
  }
  return text ? JSON.parse(text) : {};
}

/** 返ってきた JSON から data.id（画像や投稿の ID）を取り出す。なければエラーにする */
function dataId(json: unknown, what: string): string {
  const id = (json as { data?: { id?: unknown } }).data?.id;
  if (typeof id !== "string" || id === "") throw new Error(`X の API の返事に、${what}の ID がありません`);
  return id;
}

/**
 * X の API の部品を作る（shared/sns.ts の DailyPostDeps["x"] の形）。
 *
 * @param credentials 4つの鍵
 */
export function createXClient(credentials: OAuth1Credentials) {
  return {
    /** 画像（PNG）を送り、画像の ID を返す */
    async uploadImage(image: Uint8Array): Promise<string> {
      if (image.byteLength > X_IMAGE_MAX_BYTES) throw new Error("画像が大きすぎます（X の上限は 5MB）");
      // FormData ＝ ファイルと項目をまとめて送るときの形（multipart/form-data）
      const form = new FormData();
      // new Uint8Array(image) で写しを作ってから渡す（Blob が受け取れる、ふつうのメモリ上のバイト列にするため）
      form.append("media", new Blob([new Uint8Array(image)], { type: "image/png" }), "question.png");
      form.append("media_category", "tweet_image");
      form.append("media_type", "image/png");
      return dataId(await callX(credentials, "/media/upload", form, undefined), "画像");
    },

    /** 画像に、代替テキストを付ける */
    async setAltText(mediaId: string, altText: string): Promise<void> {
      const body = JSON.stringify({ id: mediaId, metadata: { alt_text: { text: altText } } });
      await callX(credentials, "/media/metadata", body, "application/json");
    },

    /** 画像つきで投稿し、投稿の ID を返す */
    async createPost(text: string, mediaId: string): Promise<string> {
      const body = JSON.stringify({ text, media: { media_ids: [mediaId] } });
      return dataId(await callX(credentials, "/tweets", body, "application/json"), "投稿");
    },
  };
}
