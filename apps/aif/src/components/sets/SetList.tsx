/*
  ================================================================
  SetList：回（セット）の一覧（模擬試験・分野別の練習の一覧ページで使う）
  ================================================================
  1回ごとに、名前・問題数・時間と、「登録なしで解ける」か「ログインが必要」かの印を出します。
  印は packages/aif-core/src/guest-access.ts の canGuestTake で決めます（サーバーの判断と同じ関数）。
  印は色だけでなく文字でも示します（色の見分けにくい人にも分かるように）。
  だれが見ても同じ内容なので、サーバーで HTML を作る部品（サーバーコンポーネント）です。
*/

import { canGuestTake } from "@study-shiken/aif-core/guest-access";
import type { AifSet } from "@study-shiken/aif-core/sets";
import Link from "next/link";

/**
 * 回の一覧。
 *
 * @param props.sets 並べる回（番号の順）
 * @param props.testId テストで一覧を見つけるための印
 */
export function SetList({ sets, testId }: { sets: AifSet[]; testId?: string }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2" data-testid={testId}>
      {sets.map((s) => {
        const guest = canGuestTake(s);
        return (
          <li key={s.id}>
            <Link
              href={`/sets/${s.id}`}
              className="flex h-full min-h-11 flex-col gap-1 rounded-lg border border-line bg-paper p-4 shadow-sm hover:border-navy focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
            >
              <span className="font-bold text-navy">{s.title}</span>
              <span className="text-sm text-sub">
                {s.questionIds.length}問・{s.minutes === null ? "時間の制限なし" : `${s.minutes}分`}
              </span>
              <span className={`text-xs font-bold ${guest ? "text-ok" : "text-sub"}`}>
                {guest ? "✓ 登録なしで解けます" : "🔒 ログインすると解けます（無料）"}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
