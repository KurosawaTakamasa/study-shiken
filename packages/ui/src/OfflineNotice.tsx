"use client";

/*
  ================================================================
  オフラインのときの案内（PWA。2026-11-29）
  ================================================================
  インターネットにつながらないときに、Service Worker（各アプリの public/sw.js）が、
  開こうとしたページのかわりに返す「/offline」のページの中身です。3つのアプリで共通の文言なので、ここに置いています。
  各アプリの src/app/offline/page.tsx が、この部品を表示します。

  「もう一度読み込む」ボタンは、今の URL をもう一度開きます（つながっていれば、本来のページが出る）。
  ページの URL は「開こうとしたページ」のままなので（sw.js がそのページのかわりに、この中身を返すため）、
  読み込み直すだけで元のページに戻れます。

  "use client" ＝ ブラウザで動く部品（ボタンを押したときの処理が、ブラウザの window を使うため）。
*/

import { buttonClass } from "./Button";

/** OfflineNotice が受け取る値 */
type Props = {
  /** アプリの名前（例：「基本情報技術者試験科目B模試」）。案内の文に入れる */
  appName: string;
};

/**
 * オフラインの案内を出す。
 *
 * @param props.appName アプリの名前
 * @returns 案内の見出し・説明・「もう一度読み込む」ボタン
 */
export function OfflineNotice({ appName }: Props) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12" data-testid="offline-notice">
      <h1 className="text-2xl font-bold text-navy">インターネットにつながっていません</h1>
      <p className="mt-4 leading-relaxed">
        {appName}のページを開くには、インターネットへの接続が必要です。Wi-Fi やモバイルデータ通信がつながっているかを確かめてから、もう一度読み込んでください。
      </p>
      <p className="mt-2 text-sm leading-relaxed text-sub">
        問題・解説・学習の記録は、いつも最新のものをサーバーから読み込んでいます。そのため、つながっていないあいだは表示できません。
      </p>
      <p className="mt-6">
        {/* location.reload() ＝ 今のページを読み込み直す（ブラウザの「再読み込み」と同じ） */}
        <button type="button" className={buttonClass("primary")} onClick={() => window.location.reload()}>
          もう一度読み込む
        </button>
      </p>
    </main>
  );
}
