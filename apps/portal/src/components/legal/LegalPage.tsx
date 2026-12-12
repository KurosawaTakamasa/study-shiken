/*
  ================================================================
  LegalPage など：法務ページ（利用規約・プライバシーポリシー）の共通の部品
  ================================================================
  docs/spec/07-legal.md。2026-11-29 に基本情報のアプリ（apps/fe）から入口のアプリに移した。2つのページで、見出し・制定日・節（第1条など）の見た目をそろえるための部品です。

  ■ ToFill（【要記入】）について
  運営者の氏名・連絡先など、開発者にしか分からないことは、Claude Code が勝手に書かず、
  ToFill で「【要記入：…】」と目立つ形で残しています。公開の前に、開発者が実際の内容に書き換えます
  （docs/progress.md の「公開前チェック」）。
  法務ページの文面は一般的なひな形です。法的に正しいかは保証できないので、必要に応じて専門家に確認してもらいます。

  どれも、だれが見ても同じ内容なので、サーバーコンポーネント（"use client" なし）です。
*/

import type { ReactNode } from "react";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { PageHeader } from "@/components/ui/Card";

/**
 * 法務ページの外枠。
 *
 * 見出しの上に、パンくず（トップ ＞ このページ）を出します（2026-11-29 の SEO の点検。検索エンジンにページの位置を伝え、トップへ戻りやすくするため）。
 *
 * @param props.title ページの見出し（パンくずの最後の項目にも使う）
 * @param props.path ページの URL のパス（例："/legal/terms"。パンくずの構造化データの URL になる）
 * @param props.updated 制定日・改定日の表示（例：「2026年○月○日 制定」）
 * @param props.children 本文
 */
export function LegalPage({
  title,
  path,
  updated,
  children,
}: {
  title: string;
  path: string;
  updated: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: title, href: path },
        ]}
      />
      <PageHeader title={title} />
      {/* 法律の文章は長いので、行の間を広めにして読みやすくする。スマホでは左右の余白を 12px に詰めて、1行に入る文字を増やす（max-sm:p-3。2026-12-12） */}
      <div className="space-y-6 rounded-md border border-line bg-paper p-5 leading-relaxed max-sm:p-3 sm:p-8">{children}</div>
      <p className="mt-4 text-right text-sm text-sub">{updated}</p>
    </main>
  );
}

/**
 * 1つの節（「第1条（適用）」など）。
 *
 * @param props.title 節の見出し
 * @param props.children 節の本文
 */
export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="section-title mb-2">{title}</h2>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

/**
 * 番号つきの箇条書き（規約の「1. …」「2. …」）。
 * <ol> ＝ 番号つきの一覧を表す HTML の要素。読み上げソフトにも「一覧・○項目」と伝わります。
 *
 * @param props.items 各項目の文
 */
export function NumberedList({ items }: { items: ReactNode[] }) {
  return (
    <ol className="list-decimal space-y-1 pl-6">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ol>
  );
}

/**
 * 開発者が書き込む場所の目印（【要記入：…】）。公開の前に、実際の内容に置き換える。
 * 色だけでなく【】の文字でも分かるようにしている（色が見分けにくい人のため）。
 *
 * @param props.children 何を書くかの説明（例：「運営者の氏名」）
 */
export function ToFill({ children }: { children: ReactNode }) {
  return <mark className="rounded-sm bg-yellow-100 px-1 font-bold text-ink">【要記入：{children}】</mark>;
}
