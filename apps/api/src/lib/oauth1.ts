/*
  ================================================================
  OAuth 1.0a の署名（X の API を、自分のアカウントとして呼ぶための「合言葉」づくり）
  ================================================================
  X の API に「このアプリが、このアカウントとして投稿します」と伝えるには、リクエストごとに署名を付けます。
  署名＝リクエストの中身と、秘密の鍵から計算した短い文字列。X の側でも同じ計算をして、一致すれば
  「鍵を知っている本人からのリクエストで、途中で書き換えられていない」と分かります。
  鍵そのものは送らないので、通信を見られても鍵は漏れません。

  ■ 使う4つの値（Amplify の secret() で受け取る。コードやログには書かない）
    API Key / API Key Secret           … アプリを表す鍵（consumer key / secret ともいう）
    Access Token / Access Token Secret … 「このアカウントとして操作してよい」という許可を表す鍵

  ■ 署名の作り方（OAuth 1.0a の決まり。RFC 5849）
    1. oauth_〜 で始まる項目（鍵の名前・時刻・1回きりの文字列など）と、URL の後ろやフォームの項目を集める
    2. 名前の順に並べて「名前=値」を & でつなぐ
    3. 「メソッド & URL & 2 の文字列」を、それぞれ URL 用に書き換えて（パーセントエンコード）つなぐ ＝ 署名のもと
    4. 「API Key Secret & Access Token Secret」を鍵にして、HMAC-SHA1 で 3 を計算し、Base64 にする ＝ 署名
    本文が JSON や multipart（ファイルの送信）のときは、本文は 1 に入れません（決まりで、フォームの項目だけが対象）。

  ■ ライブラリを使わない理由
    必要な計算は数十行で、Node.js に最初から入っている crypto だけで書けます。
    外のライブラリを足すと、その中身の安全も確かめ続ける必要が出るので、自分で書いて単体テストで確かめています
    （X の公式ドキュメントに載っている例と、同じ署名になることを oauth1.test.ts で確認）。
  （Cloudflare 移行の CF-7 で、Lambda の部品 apps/fe/amplify/functions/_lib/oauth1.ts から移した。計算は同じ。
   Workers でも nodejs_compat で node:crypto が使える）
*/

import { createHmac, randomBytes } from "node:crypto";

/** X の API を呼ぶための4つの鍵 */
export type OAuth1Credentials = {
  apiKey: string;
  apiSecret: string;
  accessToken: string;
  accessTokenSecret: string;
};

/**
 * URL 用の書き換え（パーセントエンコード）。OAuth の決まり（RFC 3986）どおりにする。
 * encodeURIComponent は ! ' ( ) * を書き換えないので、その5つだけ自分で書き換えます。
 */
export function percentEncode(text: string): string {
  return encodeURIComponent(text).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

/**
 * Authorization ヘッダー（リクエストに付ける「署名つきの名札」）を作る。
 *
 * @param method HTTP のメソッド（"POST" など）
 * @param url 呼ぶ URL（? より後ろは含めない）
 * @param credentials 4つの鍵
 * @param extraParams 署名に含める、URL の後ろやフォームの項目（JSON や multipart の本文は入れない）
 * @param fixed テスト用：1回きりの文字列（nonce）と時刻を決め打ちにする。ふだんは渡さない
 * @returns "OAuth oauth_consumer_key=…, …" の形の文字列
 */
export function oauth1Header(
  method: string,
  url: string,
  credentials: OAuth1Credentials,
  extraParams: Record<string, string> = {},
  fixed?: { nonce: string; timestamp: string },
): string {
  const oauthParams: Record<string, string> = {
    oauth_consumer_key: credentials.apiKey,
    // nonce ＝ 1回きりの文字列。同じリクエストを盗んで送り直されても、X が「もう使われた」と気づける
    oauth_nonce: fixed?.nonce ?? randomBytes(16).toString("hex"),
    oauth_signature_method: "HMAC-SHA1",
    // 時刻（1970年からの秒数）。古すぎるリクエストを X が断れる
    oauth_timestamp: fixed?.timestamp ?? String(Math.floor(Date.now() / 1000)),
    oauth_token: credentials.accessToken,
    oauth_version: "1.0",
  };

  // 2. 名前と値を書き換えてから、名前の順に並べて & でつなぐ
  const paramString = Object.entries({ ...extraParams, ...oauthParams })
    .map(([name, value]) => [percentEncode(name), percentEncode(value)] as const)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([name, value]) => `${name}=${value}`)
    .join("&");

  // 3. 署名のもと
  const baseString = [method.toUpperCase(), percentEncode(url), percentEncode(paramString)].join("&");

  // 4. 2つの秘密の鍵をつないだものを鍵にして、HMAC-SHA1 で計算する
  const signingKey = `${percentEncode(credentials.apiSecret)}&${percentEncode(credentials.accessTokenSecret)}`;
  const signature = createHmac("sha1", signingKey).update(baseString).digest("base64");

  // ヘッダーには、oauth_〜 の項目と署名だけを入れる（値は "…" で囲む）
  const headerParams = { ...oauthParams, oauth_signature: signature };
  return (
    "OAuth " +
    Object.entries(headerParams)
      .map(([name, value]) => `${percentEncode(name)}="${percentEncode(value)}"`)
      .join(", ")
  );
}
