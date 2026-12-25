/*
  診断士の記事の本文で使う小さな部品（章・表・リンクの見た目）。
*/
import type { ReactNode } from "react";

/** 本文の中のリンクの見た目（下線つき。色だけでリンクだと伝えないため） */
export const LINK = "font-bold text-navy underline underline-offset-4 hover:no-underline";

/**
 * 記事の中の1つの章。
 *
 * @param props.id 目次からの行き先
 * @param props.title 見出し
 */
export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="pt-4">
      <h2 id={id} className="section-title mb-4 scroll-mt-6">
        {title}
      </h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

/**
 * 表。スマホで列が入りきらないときは、表の中だけを横に動かす（ページ全体が横に動くと読みにくいため）。
 *
 * @param props.caption 何の表か（読み上げソフトにも伝わる）
 * @param props.head 列の見出し
 * @param props.rows 中身（各行の1つ目は、行の見出し）
 */
export function Table({ caption, head, rows }: { caption: string; head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto" tabIndex={0} role="group" aria-label={caption}>
      <table className="w-full border-collapse text-[15px] leading-6">
        <caption className="mb-2 text-left text-sm font-bold text-sub">{caption}</caption>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="border border-line bg-bg px-3 py-2 text-left whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) =>
                j === 0 ? (
                  <th key={j} scope="row" className="border border-line px-3 py-2 text-left font-bold">
                    {cell}
                  </th>
                ) : (
                  <td key={j} className="border border-line px-3 py-2 tabular-nums">
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
