"use client";
/*
  ================================================================
  GlossaryLinksProvider：解説の中の用語を「用語集のページへのリンク」にするための設定を、画面の部品に配る（2026-12-06。SC）
  ================================================================
  解説を出す部品（ResultView・SingleView の中の AnswerSections → ExplanationView）は、回のページ・1問ずつ・見直しのページの
  深いところにあります。用語の一覧を props（部品に渡す値）でそこまで1段ずつ渡すと、間のたくさんの部品（ほかの試験とも共有）を
  変えることになります。そこで React の「コンテキスト」を使います。

  ■ コンテキスト（Context）とは
    外側の部品（Provider）に置いた値を、内側のどの深さの部品からでも useContext で読めるしくみです。
    間の部品は何も知らなくてよいので、共有の部品をほとんど変えずに済みます。
    Provider で囲まれていない画面（AWS 認定の CLF・SAA・AIB のサイト）では、値は null のままなので、リンクは1つも作られず、
    今までとまったく同じ表示になります。

  ■ どのページで囲むか（SC のアプリ側で決める）
    用語の一覧は、解説を出すページ（回のページ・1問ずつ・見直し）だけで囲みます。
    すべてのページ（レイアウト）で囲むと、解説のないページにも、用語の一覧（約180語）を毎回送ることになるためです。

  ■ "use client"
    コンテキストはブラウザで動く部品のしくみなので、この部品はブラウザ用（"use client"）です。
    サーバーの部品（ページ）から渡せるのは、文字や配列のような「ただのデータ」だけなので、
    用語の一覧（links）はただのデータで受け取り、探すための下ごしらえ（buildGlossaryMatcher）はここで1回だけ作ります。
*/

import { createContext, useContext, useMemo, type ReactNode } from "react";

import { buildGlossaryMatcher, type GlossaryLink, type GlossaryMatcher } from "../lib/glossary-link";

/** 解説の部品が使う、用語のリンクの設定 */
export type GlossaryLinkConfig = {
  /** 語を探すための下ごしらえ */
  matcher: GlossaryMatcher;
  /** 用語のページの URL の頭（例："/glossary"。URL は `${basePath}/${slug}`） */
  basePath: string;
  /** 新しいタブで開くか（解いている途中・答えたあとの画面では true。GlossaryLinksProvider の説明） */
  newTab: boolean;
};

/** コンテキストの入れ物（囲まれていなければ null ＝ リンクにしない） */
const GlossaryLinksContext = createContext<GlossaryLinkConfig | null>(null);

/**
 * 内側の解説の部品に、用語のリンクの設定を配る。
 *
 * @param props.links 用語の一覧（slug・term・aliases だけの小さな並び）
 * @param props.basePath 用語のページの URL の頭（省略すると "/glossary"）
 * @param props.newTab 新しいタブで開くか。
 *   回のページ（/sets/…）と1問ずつ（/single）は、答えたあとの結果が「その画面の中だけ」にある（ページを離れると消える）ので、
 *   同じタブで用語のページへ移ると、戻ったときに結果や解いていた続きが消えてしまう。そのため true（新しいタブ）にする。
 *   見直しのページ（/result/<ID>）は、戻ると同じ結果をサーバーから読み直せるので false（同じタブ）でよい。
 * @param props.children 中の画面
 */
export function GlossaryLinksProvider({
  links,
  basePath = "/glossary",
  newTab,
  children,
}: {
  links: readonly GlossaryLink[];
  basePath?: string;
  newTab: boolean;
  children: ReactNode;
}) {
  // useMemo ＝ 「links などが変わらない間は、前に作った値を使い回す」しくみ（画面を描き直すたびに下ごしらえを作り直さないため）
  const value = useMemo(() => ({ matcher: buildGlossaryMatcher(links), basePath, newTab }), [links, basePath, newTab]);
  return <GlossaryLinksContext.Provider value={value}>{children}</GlossaryLinksContext.Provider>;
}

/**
 * 用語のリンクの設定を読む（ブラウザ用の部品の中で使う）。
 *
 * @returns 設定。Provider で囲まれていなければ null（リンクにしない）
 */
export function useGlossaryLinks(): GlossaryLinkConfig | null {
  return useContext(GlossaryLinksContext);
}
