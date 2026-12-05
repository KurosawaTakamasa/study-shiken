/*
  ================================================================
  SetList：回（セット）の一覧（模擬試験・章別の練習の一覧ページで使う）
  ================================================================
  1回ごとに、名前・解答番号の数・満点・時間を出します。下書きを含む見本の回には「見本」の印を付けます
  （色だけでなく文字でも示す）。このアプリはすべての回を登録なしで解けるので、ログインの印はありません。
  だれが見ても同じ内容なので、サーバーで HTML を作る部品（サーバーコンポーネント）です。
*/

import type { BioSet } from "@study-shiken/bio-core/sets";
import { HSCROLL, HSCROLL_ITEM, Thumb } from "@study-shiken/ui/MobileParts";
import Link from "next/link";

/**
 * 回の一覧。
 *
 * @param props.sets 並べる回（番号の順）
 * @param props.scroll true にすると、スマホ・タブレットの見た目のときだけ、サムネイルつきのカードが横に流れる形にする
 *                     （トップのタブのパネル用。2026-12-06。packages/ui/src/MobileParts.tsx の HSCROLL。一覧のページは縦のまま）
 * @param props.testId テストで一覧を見つけるための印
 */
export function SetList({ sets, testId, scroll = false }: { sets: BioSet[]; testId?: string; scroll?: boolean }) {
  if (sets.length === 0) {
    return <p className="text-sub">準備中です。問題の確認が済みしだい、ここに回が並びます。</p>;
  }
  return (
    <ul className={`grid gap-3 sm:grid-cols-2 ${scroll ? HSCROLL : ""}`} data-testid={testId}>
      {sets.map((s) => (
        <li key={s.id} className={scroll ? HSCROLL_ITEM : ""}>
          <Link
            href={`/sets/${s.id}`}
            className="flex h-full min-h-11 flex-col gap-1 rounded-lg border border-line bg-paper p-4 shadow-sm hover:border-navy focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
          >
            {/* スマホの見た目のときだけ出すサムネイル（飾り。読み上げでは読まないので、リンクの名前は変わらない） */}
            {scroll && <Thumb mark={(s.mode === "mock" ? (s.number === 0 ? "見本" : String(s.number).padStart(2, "0")) : `第${s.chapter ?? s.number}章`)} caption={(s.mode === "mock" ? "模擬試験" : "章別の練習")} art="bio" kind={s.mode === "mock" ? "mock" : "practice"} seed={s.number} className="mb-2 hidden aspect-[16/10] w-full mob:flex" />}
            <span className="font-bold text-navy">{s.title}</span>
            <span className="text-sm text-sub">
              解答番号 {s.markCount}個・{s.maxPoints}点満点・{s.minutes === null ? "時間の制限なし" : `${s.minutes}分が目安`}
            </span>
            {s.preview && <span className="w-fit rounded bg-accent/15 px-1 text-xs font-bold text-ink">見本（確認前の問題）</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
