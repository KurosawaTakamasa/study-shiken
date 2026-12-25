import type { FieldTrend } from "@/lib/sme-trend";

/*
  分野ごとの出題の割合を、横の棒で見せる部品（科目別のページと、出題傾向の記事で使う）。
  棒は飾りで、同じ数を文字でも出しているので、読み上げソフトでも内容が分かる（棒は aria-hidden）。
*/

/**
 * @param props.fields 出す分野（多い順）
 * @param props.max 棒の長さの基準になる割合（いちばん多い分野の割合）
 */
export function TrendBars({ fields, max }: { fields: FieldTrend[]; max: number }) {
  return (
    <ul className="grid gap-3">
      {fields.map((f) => (
        <li key={f.name}>
          <div className="flex items-baseline justify-between gap-3 text-[15px] leading-6">
            <span className="min-w-0 text-ink">{f.name}</span>
            <span className="shrink-0 text-sm text-sub tabular-nums">
              {f.total}問（{f.share.toFixed(1)}%）
            </span>
          </div>
          <div aria-hidden="true" className="mt-1 h-2 overflow-hidden rounded-full bg-line/60">
            <div className="h-full rounded-full bg-brand-accent" style={{ width: `${(f.share / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
