/*
  ================================================================
  比べる表1つ（トップの、分野の中のたたんだ欄に入れる）
  ================================================================
  2026-12-06（G-3）に src/app/page.tsx から移しました（見せ方は変えていません）。
  前はトップの下の「試験を比べる」にまとめていましたが、関係する分野の中（CategorySection.tsx）に出すようにしました。
*/

import { analyzeTable, bodyCellClass, headCellClass } from "@study-shiken/ui/table-layout";

import type { CompareTable } from "@/lib/home-content";

/**
 * 比べる表1つ。PC では表、スマホ（640px 未満）では試験ごとのカードの形で出す。
 * 表のままだとスマホで3つめの列が画面の外に出て、見出しも「合格の条／件」のように言葉の途中で折れたため（2026-11-29）。
 * 表とカードは同じ table.rows から作るので、内容がずれることはない。どちらか一方は display: none で、画面にも読み上げにも1つしか出ない。
 * <dl> ＝ 「項目名（dt）と中身（dd）」の組を並べる HTML の要素。読み上げソフトにも組として伝わります。
 *
 * PC の表の列の並べ方（折り返し・左右と上下のそろえ方）は、どのサイトの表とも同じ共通のルール
 * （packages/ui/src/table-layout.ts。2026-12-03）で決める。「100分」のような短い列は中央に、行の名前の列は折り返さない。
 *
 * @param props.table 比べる表
 */
export function CompareView({ table }: { table: CompareTable }) {
  // head の1つめは空（行の見出しの列）なので、2つめから後が試験の名前
  const cols = table.head.slice(1).map((name, i) => ({ name, col: i + 1 }));
  const layout = analyzeTable(table.head, table.rows);
  return (
    <>
      <div className="space-y-4 sm:hidden" data-testid="compare-cards">
        {cols.map((c) => (
          <section key={c.name} aria-label={c.name} className="rounded-md border border-line">
            <h4 className="rounded-t-md bg-bg px-3 py-2 font-bold text-navy">{c.name}</h4>
            <dl className="divide-y divide-line text-sm">
              {table.rows.map((row) => (
                <div key={row[0]} className="px-3 py-2">
                  <dt className="text-xs font-bold text-sub">{row[0]}</dt>
                  <dd className="mt-0.5">{row[c.col]}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      {/* PC：表。表が画面の幅より広いときは、表の中だけ横に動かせる（ページ全体ははみ出さない） */}
      <div className="overflow-x-auto max-sm:hidden" data-testid="compare-table">
        <table className="w-full min-w-[32rem] border-collapse text-sm">
          <thead>
            <tr>
              {table.head.map((h, i) => (
                <th key={i} scope="col" className={`border border-line bg-bg px-3 py-2 font-bold ${headCellClass(layout, i, h)}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map(([label, ...cells]) => (
              <tr key={label}>
                <th scope="row" className={`border border-line bg-bg px-3 py-2 font-bold ${bodyCellClass(layout, 0, label)}`}>
                  {label}
                </th>
                {cells.map((cell, i) => (
                  <td key={i} className={`border border-line px-3 py-2 ${bodyCellClass(layout, i + 1, cell)}`}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-sub">{table.note}</p>
    </>
  );
}
