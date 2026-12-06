"use client";
/*
  ================================================================
  GlossaryIndex：用語集の一覧（分類ごとの見出しと語の並び）と、絞り込みの欄（2026-12-06）
  ================================================================
  /glossary のページの中身です。語を分類ごとに並べ、上の欄に文字を入れると、合う語だけが残ります。

  ■ 絞り込みはブラウザの中だけ
    入れた文字は、どこにも送りません（サーバーに問い合わせない）。すべての語は、はじめから HTML に入っていて、
    合わない語を「隠す」だけです（hidden 属性）。こうすると、
      - 検索エンジンは、すべての語とリンクを読める（絞り込みの前の HTML に全部ある）
      - 文字を入れるたびの待ち時間がない
    という良いところがあります（docs/spec/20-glossary-badge-gauge.md 4章の決まり）。

  ■ 比べ方
    用語・読み・英語の名前・別名を、そろえてから比べます（normalizeTerm：NFKC で全角の英数字を半角に・カタカナをひらがなに・
    英字を小文字に・空白を消す）。「ＴＬＳ」「tls」、「ふぁいあうぉーる」「ファイアウォール」のどちらで探しても合います。
    空白で区切って複数の言葉を入れたときは、すべての言葉を含む語だけを残します。

  ■ "use client"
    入れた文字を覚えておく（useState）ために、ブラウザで動く部品にしています。
    サーバーで最初の HTML を作るときにも1回描かれるので、絞り込む前の一覧は、はじめの HTML に入ります。
*/

import { normalizeTerm } from "@study-shiken/cert-ui/glossary-link";
import Link from "next/link";
import { useId, useState } from "react";

/** 一覧に出す1語（意味の本文は入れない。ブラウザに送る量を小さくするため） */
export type GlossaryIndexItem = {
  slug: string;
  term: string;
  reading: string;
  en?: string;
  aliases?: readonly string[];
  summary: string;
};

/** 一覧の1つの分類 */
export type GlossaryIndexGroup = { id: string; name: string; items: GlossaryIndexItem[] };

/** リンクの見た目（記事の一覧と同じ） */
const LINK_CLASS =
  "text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/**
 * 1語の「探すための文字」（用語・読み・英語・別名をつなげて、そろえたもの）。
 *
 * @param it 語
 */
export function searchKey(it: GlossaryIndexItem): string {
  return normalizeTerm([it.term, it.reading, it.en ?? "", ...(it.aliases ?? [])].join(" "));
}

/**
 * 入れた文字に、語が合うか（空白で区切った言葉のすべてを含むか）。
 *
 * @param key searchKey で作った文字
 * @param query 入れた文字（空なら、すべて合う）
 */
export function matchesQuery(key: string, query: string): boolean {
  const words = query.split(/[\s　]+/).map(normalizeTerm).filter(Boolean);
  return words.every((w) => key.includes(w));
}

/**
 * 用語集の一覧と、絞り込みの欄。
 *
 * @param props.groups 分類ごとの語の並び（分類の順）
 */
export function GlossaryIndex({ groups }: { groups: readonly GlossaryIndexGroup[] }) {
  const [query, setQuery] = useState("");
  // useId ＝ ページの中で重ならない id を作る React の関数（欄と説明の文を結びつけるため）
  const inputId = useId();
  const keys = new Map(groups.flatMap((g) => g.items.map((it) => [it.slug, searchKey(it)] as const)));
  const total = keys.size;
  const hit = [...keys.values()].filter((k) => matchesQuery(k, query)).length;

  return (
    <div>
      <div className="mb-6 rounded-lg border border-line bg-paper p-4">
        <label htmlFor={inputId} className="block text-sm font-bold text-navy">
          用語を絞り込む
        </label>
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="例：TLS、こうかいかぎ、ファイアウォール"
          className="mt-2 w-full rounded-md border border-line bg-bg px-3 py-2 text-base"
          data-testid="glossary-filter"
          aria-describedby={`${inputId}-count`}
          autoComplete="off"
        />
        {/* aria-live ＝ 中身が変わったら、読み上げソフトが読んでくれる場所（絞り込んだ結果の数を伝える） */}
        <p id={`${inputId}-count`} className="mt-2 text-sm text-sub" aria-live="polite" data-testid="glossary-count">
          {query.trim() ? `${total} 語のうち ${hit} 語が合います。` : `${total} 語を、分類ごとに並べています。`}
        </p>
      </div>

      {/*
        分類の目次（ページの中の分類の見出しへ移動する）。丸い枠そのものがリンクだと分かるので、下線は付けない。
        絞り込んでいる間も出したままにする（文字を入れるたびに、下の一覧の位置が上下に動かないように）
      */}
      <nav aria-label="分類" className="mb-6">
        <ul className="flex flex-wrap gap-2 text-sm">
          {groups.map((g) => (
            <li key={g.id}>
              <a
                href={`#${g.id}`}
                className="inline-block rounded-full border border-navy/30 bg-paper px-3 py-1 text-navy hover:bg-sel/10 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
              >
                {g.name}（{g.items.length}）
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {hit === 0 && (
        <p className="mb-6 text-sm" data-testid="glossary-empty">
          合う用語がありませんでした。別の言い方（英語の略語・読みがな）でも試してみてください。
        </p>
      )}

      <div className="space-y-8">
        {groups.map((g) => {
          const shown = g.items.filter((it) => matchesQuery(keys.get(it.slug) ?? "", query));
          return (
            // 合う語が1つもない分類は、見出しごと隠す
            <section key={g.id} aria-labelledby={`cat-${g.id}`} hidden={shown.length === 0} data-testid={`glossary-group-${g.id}`}>
              <h2 id={g.id} className="section-title mb-3 scroll-mt-20">
                <span id={`cat-${g.id}`}>{g.name}</span>
              </h2>
              <ul className="space-y-3">
                {g.items.map((it) => (
                  <li
                    key={it.slug}
                    hidden={!matchesQuery(keys.get(it.slug) ?? "", query)}
                    className="rounded-lg border border-line bg-paper p-4"
                    data-testid="glossary-item"
                  >
                    <h3 className="text-base font-bold">
                      <Link href={`/glossary/${it.slug}`} className={LINK_CLASS}>
                        {it.term}
                      </Link>
                      {it.en && <span className="ml-2 text-xs font-normal text-sub">{it.en}</span>}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed">{it.summary}</p>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
