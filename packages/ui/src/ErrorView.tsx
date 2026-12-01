"use client";
/*
  ================================================================
  ErrorView：思いがけないエラーが起きたときの画面（5つのアプリで共通）
  ================================================================
  2026-12-01 の UI の点検で作りました。各アプリの src/app/error.tsx から使います。

  ■ error.tsx とは
    Next.js の決まった名前のファイルです。画面を作る途中でエラーが起きると（データが読めなかった、など）、
    そのページの代わりに error.tsx の画面が出ます。これまでは置いていなかったので、
    Next.js が用意した英語の画面が出て、来た人が行き止まりになっていました。
    中身は React の「エラーバウンダリ」（エラーを受け止めて、代わりの画面を出すしくみ）で、
    ブラウザで動く部品（"use client"）でなければなりません。

  ■ 「読み込み直す」ボタン（retry）
    通信が一時的に切れただけのエラーなら、もう一度読み込めば直ることが多いので、ボタンを置きます。
    retry は Next.js 16.3 から使える関数で、ページのデータをもう一度取りに行き、画面を作り直します
    （古い reset はデータを取り直さないので、こちらを使う）。

  ■ セキュリティ上の注意
    エラーの中身（error.message）は画面に出しません。本番では、サーバー側のエラーの文は
    Next.js が伏せて届けますが、ブラウザ側のエラーはそのまま届くため、
    内部の情報（ファイルの場所など）が見えてしまうおそれがあるからです。
    代わりに、問い合わせのときに照らし合わせられる「エラーの番号」（digest）だけを小さく出します。
*/

import Link from "next/link";
import { useEffect } from "react";

import { Button, buttonClass } from "./Button";
import { PageHeader } from "./Card";

/**
 * エラーの画面。
 *
 * @param props.error 起きたエラー（Error とはかぎらないので、使う前に確かめる）
 * @param props.retry もう一度読み込み直す関数（Next.js が渡す）
 * @returns 「表示できませんでした」の画面
 */
export function ErrorView({ error, retry }: { error: unknown; retry: () => void }) {
  // 開発者が原因を調べられるよう、ブラウザの開発者ツール（コンソール）には出しておく
  useEffect(() => {
    console.error(error);
  }, [error]);

  // digest ＝ サーバーで起きたエラーに Next.js が付ける番号。サーバーのログと照らし合わせるのに使う
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : undefined;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12">
      <PageHeader
        title="表示できませんでした"
        description="ページを読み込むときに、問題が起きました。通信の状態を確かめて、もう一度読み込んでみてください。"
      />
      <div className="flex flex-col gap-3 sm:flex-row">
        {/* いちばん先に試してほしい操作なので primary にする */}
        <Button size="lg" onClick={() => retry()}>
          読み込み直す
        </Button>
        <Link href="/" className={buttonClass("secondary", "lg")}>
          トップページへ
        </Link>
      </div>
      {digest && <p className="mt-6 text-xs text-sub">エラーの番号：{digest}</p>}
    </main>
  );
}
