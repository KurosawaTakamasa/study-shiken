/*
  ================================================================
  SetList：回（セット）の一覧（トップ・模擬試験・論点の練習の一覧ページで使う）
  ================================================================
  1回ごとに、名前・中身（大問の並び、または問題の数）・時間を出します。
  確認の済んでいない問題で組んだ「見本の回」には、そのことを文字で示します（公開の前だけ出る回。src/lib/brand.ts の SITE_PUBLIC）。
  だれが見ても同じ内容なので、サーバーで HTML を作る部品（サーバーコンポーネント）です。
*/

import { setQuestionIds, type Joho1Set } from "@study-shiken/joho1-core/sets";
import Link from "next/link";

/**
 * 回の中身の短い説明（「第1問・第3問・60分」「3問・時間の制限なし」など）。
 *
 * @param s 回
 */
export function setSummary(s: Joho1Set): string {
  const time = s.minutes === null ? "時間の制限なし" : `${s.minutes}分`;
  if (s.mode === "mock") return `${s.sections.map((x) => x.title).join("・")}／${time}`;
  return `${setQuestionIds(s).length}問／${time}`;
}

/**
 * 回の一覧。
 *
 * @param props.sets 並べる回（番号の順）
 * @param props.testId テストで一覧を見つけるための印
 */
export function SetList({ sets, testId }: { sets: Joho1Set[]; testId?: string }) {
  if (sets.length === 0) return <p className="text-sm text-sub">準備中です。</p>;
  return (
    <ul className="grid gap-3 sm:grid-cols-2" data-testid={testId}>
      {sets.map((s) => (
        <li key={s.id}>
          <Link
            href={`/sets/${s.id}`}
            className="flex h-full min-h-11 flex-col gap-1 rounded-lg border border-line bg-paper p-4 shadow-sm hover:border-navy focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
          >
            <span className="font-bold text-navy">{s.title}</span>
            <span className="text-sm text-sub">{setSummary(s)}</span>
            {s.draft && <span className="text-xs font-bold text-ink">⚠︎ 見本（確認の済んでいない問題です）</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
