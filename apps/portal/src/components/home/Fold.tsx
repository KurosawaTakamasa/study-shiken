/*
  ================================================================
  押すと開く欄（トップの比べる表・ほかの記事・よくある質問で使う）
  ================================================================
  2026-12-06（G-3）に、530行あった src/app/page.tsx を部品に分けたときに、ここへ移しました（中身は変えていません）。
  <details> と <summary> は、HTML だけで開け閉めできる要素です（JavaScript が要らない）。
  長い表・記事の一覧・質問の答えを、見たい人だけが開けるようにして、ページを短く保つために使います。
  たたんだ中身も HTML には入っているので、検索エンジンは読めます。
*/

import type { ReactNode } from "react";

/**
 * 押すと開く欄。
 *
 * @param props.summary 閉じているときにも見える見出し（文字、または <h3> などの見出し）
 * @param props.children 開くと見える中身
 * @param props.testId テスト用の印（省略できる）
 */
export function Fold({ summary, children, testId }: { summary: ReactNode; children: ReactNode; testId?: string }) {
  return (
    <details className="group rounded-lg border border-line bg-paper shadow-sm" data-testid={testId}>
      {/*
        list-none と [&::-webkit-details-marker]:hidden で、ブラウザが付ける三角の印を消し、
        右はしに自前の「＋／−」を出す（開いているかどうかを、group-open: で切り替える）。
      */}
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-bold text-navy [&::-webkit-details-marker]:hidden">
        {/* 見出し（<h3> など）は <summary> の直下に置く決まりなので、文字のときだけ <span> で包む */}
        {typeof summary === "string" ? <span>{summary}</span> : summary}
        <span aria-hidden="true" className="shrink-0 text-lg leading-none text-sub">
          <span className="group-open:hidden">＋</span>
          <span className="hidden group-open:inline">−</span>
        </span>
      </summary>
      <div className="border-t border-line px-4 py-3">{children}</div>
    </details>
  );
}
