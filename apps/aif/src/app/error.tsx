"use client";
/*
  ================================================================
  エラーの画面（error.tsx）
  ================================================================
  error.tsx は Next.js の決まった名前のファイルです。ページを作る途中で思いがけないエラーが起きたとき、
  そのページの代わりにこの画面が出ます（2026-12-01 の UI の点検で足した。それまでは英語の既定の画面だった）。
  エラーを受け止める部品は、ブラウザで動く部品（"use client"）でなければならない決まりです。

  中身は5つのアプリで共通の部品（packages/ui/src/ErrorView.tsx）です。
  「表示できませんでした」の説明・読み込み直すボタン・トップページへのリンクを出します。
  エラーの中身は、内部の情報が見えないように画面には出しません（ErrorView の説明）。
*/

import { ErrorView } from "@study-shiken/ui/ErrorView";

/**
 * エラーの画面。
 *
 * @param props.error 起きたエラー
 * @param props.retry もう一度読み込み直す関数（Next.js が渡す）
 */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorView error={error} retry={retry} />;
}
