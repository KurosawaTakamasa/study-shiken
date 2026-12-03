/*
  ================================================================
  SetList：回（セット）の一覧（模擬試験・分野別の練習の一覧ページで使う）
  ================================================================
  1回ごとに、名前・問題数・時間と、「登録なしで解ける」か「ログインが必要」かの印を出します。
  印は packages/cert-core/src/guest-access.ts の canGuestTake で決めます（サーバーの判断と同じ関数）。
  印は色だけでなく文字でも示します（色の見分けにくい人にも分かるように）。
  だれが見ても同じ内容なので、サーバーで HTML を作る部品（サーバーコンポーネント）です。
*/

import { getExamSpec, type ExamId } from "@study-shiken/cert-core/exam-spec";
import { canGuestTake } from "@study-shiken/cert-core/guest-access";
import type { CertSet } from "@study-shiken/cert-core/sets";
import Link from "next/link";

/**
 * 回の一覧。
 *
 * @param props.exam 試験の ID（ゲストが解ける回の数に使う）
 * @param props.sets 並べる回（番号の順）
 * @param props.testId テストで一覧を見つけるための印
 */
export function SetList({ exam, sets, testId }: { exam: ExamId; sets: CertSet[]; testId?: string }) {
  const spec = getExamSpec(exam);
  return (
    <ul className="grid gap-3 sm:grid-cols-2" data-testid={testId}>
      {sets.map((s) => {
        const guest = canGuestTake(spec, s);
        return (
          <li key={s.id}>
            <Link
              href={`/sets/${s.id}`}
              className="flex h-full min-h-11 flex-col gap-1 rounded-lg border border-line bg-paper p-4 shadow-sm hover:border-navy focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel max-sm:flex-row max-sm:flex-wrap max-sm:items-baseline max-sm:gap-x-3 max-sm:px-4 max-sm:py-3"
            >
              {/*
                スマホ（640px 未満）では、1枚を低くする（2026-11-29）。分野別の練習は30回ほどあり、1枚が3行だと一覧がとても長くなるため。
                1行め：名前（w-full で1行を使う）、2行め：問題数と、登録なしで解けるかの印を横に並べる。
                練習の「時間の制限なし」は、スマホでは出さない（一覧の上の説明に書いてあり、入れると印が次の行に落ちるため）
              */}
              <span className="font-bold text-navy max-sm:w-full">{s.title}</span>
              <span className="text-sm text-sub">
                {s.questionIds.length}問
                {s.minutes === null ? <span className="max-sm:hidden">・時間の制限なし</span> : `・${s.minutes}分`}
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
