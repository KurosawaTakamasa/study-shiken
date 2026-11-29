/*
  ================================================================
  用語のページで共通に使う小さな部品（覚える画面への案内・章の練習の回への案内・用語のリンクの並び）
  ================================================================
  用語のページ（/words/[slug]）と章の用語の一覧のページ（/words/chapter/[chapter]）の両方で使います。
  だれが見ても同じ内容なので、サーバーコンポーネント（"use client" なし）です。

  ■ 内部リンクを多めに置く理由
    用語 ⇔ 章の一覧 ⇔ 章別の練習 をたがいにリンクでつなぐと、読む人が次に何をすればよいかが分かり、
    検索エンジンにも「どのページが同じ話題のまとまりか」が伝わりやすくなるためです（SEO の内部リンク）。
*/

import Link from "next/link";

import { fieldName } from "@study-shiken/bio-core/fields";
import type { Term } from "@study-shiken/bio-core/terms";

import { LinkButton } from "@/components/ui/Button";
import { loadSets } from "@/lib/questions.server";
import { termPath } from "@/lib/words";

/** 本文の中のリンクの見た目（下線つき。色だけでリンクだと伝えないため） */
export const LINK_CLASS = "text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/**
 * 用語のリンクを、押しやすい札（チップ）の形で並べる。
 *
 * @param props.terms 並べる用語
 * @param props.label 並びの名前（読み上げソフト用）
 */
export function TermChips({ terms, label }: { terms: Term[]; label: string }) {
  return (
    <ul className="flex flex-wrap gap-2" aria-label={label}>
      {terms.map((t) => (
        <li key={t.slug}>
          <Link
            href={termPath(t.slug)}
            className="inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 text-sm font-bold text-navy hover:border-navy focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
          >
            {t.term}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * 章の用語を覚える画面と、章別の練習の回への案内。
 *
 * @param props.field 章の番号
 */
export function StudyLinks({ field }: { field: number }) {
  // 章別の練習の回（だれが見ても同じ回の一覧。正解は含まない）
  const sets = loadSets().filter((s) => s.mode === "chapter" && s.chapter === field);
  return (
    <aside aria-label="この章を覚える・解く" className="rounded-lg border-2 border-navy/40 bg-[#f3f6fb] p-4">
      <p className="font-bold text-navy">
        第{field}章「{fieldName(field)}」の用語を覚える・問題を解く
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <LinkButton href={`/words/cards?ch=${field}`} size="lg">
          カードで覚える
        </LinkButton>
        <LinkButton href={`/words/quiz?ch=${field}`} size="lg" variant="secondary">
          4択クイズで確かめる
        </LinkButton>
      </div>
      <p className="mt-3 text-sm">章別の練習（共通テストの形の問題。登録なし・解説つき）：</p>
      {sets.length > 0 ? (
        <ul className="mt-1 list-disc space-y-1 pl-6 text-sm">
          {sets.map((s) => (
            <li key={s.id}>
              <Link href={`/sets/${s.id}`} className={LINK_CLASS}>
                {s.title}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm">
          この章の練習は準備中です。
          <Link href="/practice" className={LINK_CLASS}>
            章別の練習の一覧
          </Link>
          を見る
        </p>
      )}
    </aside>
  );
}
