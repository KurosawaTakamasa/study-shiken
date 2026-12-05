/*
  ================================================================
  SetList：回（セット）の一覧（トップ・模擬試験・論点の練習の一覧ページで使う）
  ================================================================
  1回ごとに、名前・中身（大問の並び、または問題の数）・時間を出します。
  確認の済んでいない問題で組んだ「見本の回」には、そのことを文字で示します（公開の前だけ出る回。src/lib/brand.ts の SITE_PUBLIC）。
  だれが見ても同じ内容なので、サーバーで HTML を作る部品（サーバーコンポーネント）です。
*/

import { setQuestionIds, type Joho1Set } from "@study-shiken/joho1-core/sets";
import { HSCROLL, HSCROLL_ITEM, Thumb } from "@study-shiken/ui/MobileParts";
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
 * @param props.scroll true にすると、スマホ・タブレットの見た目のときだけ、サムネイルつきのカードが横に流れる形にする
 *                     （トップのタブのパネル用。2026-12-06。packages/ui/src/MobileParts.tsx の HSCROLL。一覧のページは縦のまま）
 * @param props.testId テストで一覧を見つけるための印
 */
export function SetList({ sets, testId, scroll = false }: { sets: Joho1Set[]; testId?: string; scroll?: boolean }) {
  if (sets.length === 0) return <p className="text-sm text-sub">準備中です。</p>;
  return (
    <ul className={`grid gap-3 sm:grid-cols-2 ${scroll ? HSCROLL : ""}`} data-testid={testId}>
      {sets.map((s) => (
        <li key={s.id} className={scroll ? HSCROLL_ITEM : ""}>
          <Link
            href={`/sets/${s.id}`}
            className="flex h-full min-h-11 flex-col gap-1 rounded-lg border border-line bg-paper p-4 shadow-sm hover:border-navy focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
          >
            {/* スマホの見た目のときだけ出すサムネイル（飾り。読み上げでは読まないので、リンクの名前は変わらない） */}
            {scroll && <Thumb mark={(s.mode === "mock" ? String(s.number).padStart(2, "0") : (s.topic ?? String(s.number)))} caption={(s.mode === "mock" ? "模擬試験" : "論点の練習")} art="joho1" kind={s.mode === "mock" ? "mock" : "practice"} seed={s.number} className="mb-2 hidden aspect-[16/10] w-full mob:flex" />}
            <span className="font-bold text-navy">{s.title}</span>
            <span className="text-sm text-sub">{setSummary(s)}</span>
            {s.draft && <span className="text-xs font-bold text-ink">⚠︎ 見本（確認の済んでいない問題です）</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
