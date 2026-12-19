"use client";

/*
  ================================================================
  Service Worker を登録する部品（PWA。2026-11-29）
  ================================================================
  Service Worker ＝ ブラウザがページとは別に動かしておく小さなプログラム。
  ページが出すリクエスト（ページ・画像・JavaScript の読み込み）の間に入り、
  「キャッシュ（手元に取っておいたもの）から返す」「つながらないときは案内のページを返す」といったことができます。
  中身は各アプリの public/sw.js（3つのアプリで同じファイル）。何をキャッシュし、何をしないかは、そのファイルの先頭に書いています。

  この部品は画面には何も出さず、ページを開いたときに1回だけ sw.js を登録します。各アプリの layout.tsx に置いています。

  ■ 本番のビルドのときだけ登録する
    開発サーバー（npm run dev）では、ファイルを直すたびに JavaScript が作り直されます。
    そこで Service Worker が古いファイルをキャッシュから返すと、直したはずの画面が変わらず、原因がわかりにくくなります。
    そのため、開発サーバーでは登録しません。さらに、同じ URL（localhost:3000 など）で前に本番の形（npm run start）を
    動かして登録が残っていた場合に備えて、開発サーバーでは残っている登録を消します。

  ■ 失敗しても画面は動く
    Service Worker は「あるとオフラインのときに便利」なおまけです。古いブラウザで使えない・登録に失敗した、
    というときも、ふつうの Web サイトとしてそのまま動くよう、エラーは画面に出さずに無視します（コンソールに記録だけ残す）。

  "use client" ＝ この部品はブラウザで動く（navigator はブラウザにしかないため）。
*/

import { useEffect } from "react";

import { withBasePath } from "./base-path";

/**
 * Service Worker を登録する（画面には何も出さない）。
 * 受け取る値はありません。返す値は null（何も描かない）。
 */
export function ServiceWorkerRegister(): null {
  /*
    useEffect ＝ 画面が表示されたあとに、ブラウザで1回だけ動かす処理を書く場所（React のしくみ）。
    サーバーでページを作るときには動かないので、navigator（ブラウザの情報）を安全に使えます。
    第2引数の [] は「最初の1回だけ動かす」という意味です。
  */
  useEffect(() => {
    // Service Worker に対応していないブラウザでは、何もしない（ふつうの Web サイトとして動く）
    if (!("serviceWorker" in navigator)) return;

    // process.env.NODE_ENV は、ビルドのときに "production"（本番）か "development"（開発サーバー）に置き換わる
    if (process.env.NODE_ENV !== "production") {
      // 開発サーバーでは登録しない。前に残った登録があれば消す（ファイル先頭の説明）
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => Promise.all(regs.map((r) => r.unregister())))
        .catch(() => {});
      return;
    }

    /*
      scope ＝ この Service Worker が受け持つページの範囲。住所の頭（basePath）がないアプリでは "/"（サイトのすべてのページ）、
        ある試験のサイト（例："/clf"）では "/clf/" の下だけ。study-shiken.com の下にほかの試験のサイトも並ぶので、
        ほかの試験のページまで受け持たないように、範囲を自分の頭の下に限る（docs/spec/23-path-migration.md）。
        sw.js の場所も頭の下（/clf/sw.js）。Service Worker は、自分のファイルの場所より上の範囲は受け持てない決まりなので、これで合う。
      updateViaCache: "none" ＝ sw.js の更新を確かめるときに、ブラウザの HTTP キャッシュを使わない。
        新しい版を出したときに、古い sw.js がブラウザに残って更新が遅れないようにするためです（Next.js の公式の手順と同じ）。
      register は Promise（あとで結果が届く値）を返すので、失敗は .catch で受けて、画面には出さない。
    */
    navigator.serviceWorker.register(withBasePath("/sw.js"), { scope: withBasePath("/"), updateViaCache: "none" }).catch((error: unknown) => {
      console.warn("Service Worker の登録に失敗しました（画面はそのまま使えます）", error);
    });
  }, []);

  return null;
}
