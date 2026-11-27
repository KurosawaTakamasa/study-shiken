/*
  ================================================================
  NextActions：マイページの「次にやること」
  ================================================================
  2026-11-27 の使いやすさの改善 C で作りました。
  以前のマイページは、数字や一覧を見せるだけで、「では次に何を解けばよいか」は、
  ページの下のほうの正答率や間違えた問題を読んで、自分で考える必要がありました。
  そこで、概要のすぐ下に、成績から決めた「次にやること」をボタンで並べます（多くて3つ）。

    1. 間違えた問題を解き直す … まだ克服していない問題があるとき。1問ずつモードの「解き直し」のタブへ
    2. 苦手な分野を解く       … 正答率の表で「▲ 苦手」の印が付く分野のうち、いちばん苦手なもの。
                                 1問ずつモードで、その分野を選んだ状態にして開く
    3. 次の模擬試験を解く     … まだ受けていない最初の模擬試験の回（shared/next-set.ts の firstUntakenSet）

  いちばん上のボタンだけを primary（目立つ色）にします。目立つボタンが並ぶと、どれを押せばよいか迷うためです。
  どれにも当てはまらない（まだ1回も解いていない）ときは、何も出しません（概要の欄に「模擬試験を受ける」がある）。

  状態もクリックの処理も持たないので "use client" は付けていません（マイページの MyPageScreen の一部としてブラウザで動く）。
*/

import { isWeak } from "@/components/mypage/WeaknessTable";
import { LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SUB_CATEGORY_LABELS } from "@/types/question";

import { firstUntakenSet } from "../../../shared/next-set";
import { singleHref } from "../../../shared/single-query";
import type { MyStats } from "../../../shared/types/mypage";

/** ボタン1つ分 */
type Action = { href: string; label: string; testId: string };

/**
 * 成績から「次にやること」を決める。
 *
 * @param stats 成績（Lambda getMyStats の返り値）
 * @param mockSets 模擬試験の回（第1回から。ID と名前だけ）
 * @returns 並べるボタン（大事な順）
 */
export function nextActions(stats: MyStats, mockSets: { id: string; title: string }[]): Action[] {
  const actions: Action[] = [];

  const notOvercome = stats.wrong.filter((w) => !w.overcome).length;
  if (notOvercome > 0) {
    actions.push({
      href: singleHref({ tab: "retry" }),
      label: `間違えた${notOvercome}問を解き直す`,
      testId: "next-action-retry",
    });
  }

  // bySubCategory は苦手な順（正答率の低い順）に並んでいるので、「苦手」の条件に合う最初のものを選ぶ
  const weakest = stats.bySubCategory.find((s) => isWeak(s));
  if (weakest) {
    actions.push({
      href: singleHref({ sub: weakest.key }),
      label: `苦手な「${SUB_CATEGORY_LABELS[weakest.key]}」を1問ずつ解く`,
      testId: "next-action-weak",
    });
  }

  const ids = mockSets.map((s) => s.id);
  const nextId = firstUntakenSet(
    ids,
    stats.attempts.map((a) => a.setId),
  );
  const next = mockSets.find((s) => s.id === nextId);
  // まだ1回も受けていない人には、概要の欄の「模擬試験を受ける」があるので、ここでは出さない
  if (next && stats.attempts.length > 0) {
    actions.push({ href: `/sets/${next.id}`, label: `${next.title}を解く`, testId: "next-action-mock" });
  }

  return actions;
}

/**
 * 「次にやること」の欄。
 *
 * @param props.stats 成績
 * @param props.mockSets 模擬試験の回（第1回から）
 * @returns ボタンが1つもなければ何も出さない
 */
export function NextActions({ stats, mockSets }: { stats: MyStats; mockSets: { id: string; title: string }[] }) {
  const actions = nextActions(stats, mockSets);
  if (actions.length === 0) return null;

  return (
    <Card as="section" aria-labelledby="mypage-next" data-testid="mypage-next">
      <h2 id="mypage-next" className="mb-3 text-lg font-bold text-navy">
        次にやること
      </h2>
      {/* スマホ幅では縦に並べて幅いっぱいに（押しやすいように）、広い画面では横に並べる */}
      <ul className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {actions.map((a, i) => (
          <li key={a.testId}>
            <LinkButton
              href={a.href}
              variant={i === 0 ? "primary" : "secondary"}
              className="w-full sm:w-auto"
              data-testid={a.testId}
            >
              {a.label}
            </LinkButton>
          </li>
        ))}
      </ul>
    </Card>
  );
}
