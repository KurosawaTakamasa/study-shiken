/*
  ================================================================
  NewTabLink：法務ページ（利用規約など）を「新しいタブ」で開くリンク
  ================================================================
  新規登録の入力欄の近くに置くリンクです。
  同じタブで開くと、ページが入れ替わって、入力中のメールアドレスや、表示中の支払いフォームが
  消えてしまいます。そこで、新しいタブで開き、元の画面はそのまま残るようにします。

  ■ target="_blank" と rel="noopener noreferrer"
    target="_blank" ＝ リンク先を新しいタブで開く指定です。
    rel="noopener" ＝ 開いた先のページから、元のページ（window.opener）を操作できないようにする指定です。
    付けないと、開いた先のページが元のタブを偽のページに書きかえる悪用（タブナビング）ができてしまうためです。
    noreferrer ＝ 開いた先に「どのページから来たか」を伝えない指定です（noopener と同じ効果も含みます）。

  ■ 「新しいタブで開く」ことの伝え方
    急に新しいタブが開くと、目の見えにくい人などが「戻る」で元の画面に戻れず、迷うことがあります。
    そのため、新しいタブで開くことを、近くの文で伝えます（noteId でその文と結びます）。
    aria-describedby ＝ 「この要素の補足の説明は、この id の要素に書いてある」と読み上げソフトに伝える属性です。
    リンクの名前（読み上げられる名前）は「利用規約」のまま変えず、補足として「新しいタブで開きます」を読ませます。

  "use client" を付けていないので、サーバー側の部品からも、ブラウザ側の部品からも使えます。

  ■ 基本情報のアプリ（apps/fe）からのコピー（2026-11-29 MX-7 後半）
    AWS AI のアプリも、基本情報と同じ Cognito のアカウントでログインします（docs/spec/10-multi-exam.md 2-3）。
    このファイルは apps/fe の同じ名前のファイルをコピーして、AWS AI 用に少しだけ直したものです。
    共通の部品（packages/）にまとめると、基本情報の画面にも手が入るため、今回はコピーにしました。
    片方を直すときは、もう片方も同じように直してください（まとめるかどうかは、あとで決める）。
*/

import Link from "next/link";
import type { ReactNode } from "react";

/** 文中のリンクの見た目（下線つき。キーボードで選んだときに太い枠を出す。docs/design/guidelines.md） */
const LINK_CLASS =
  "font-bold text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/**
 * 新しいタブで開くリンク。
 *
 * @param props.href 開くページ（AWS AI のアプリでは、基本情報のサイトの規約などの URL）
 * @param props.noteId 「新しいタブで開きます」と書いた文の id（読み上げソフトに補足として伝える）
 * @param props.children リンクの文字（例：「利用規約」）
 */
export function NewTabLink({ href, noteId, children }: { href: string; noteId: string; children: ReactNode }) {
  return (
    <Link href={href} target="_blank" rel="noopener noreferrer" aria-describedby={noteId} className={LINK_CLASS}>
      {children}
    </Link>
  );
}
