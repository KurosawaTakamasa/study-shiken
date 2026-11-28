/*
  ================================================================
  /practice：分野別の練習（分野を選ぶ）
  ================================================================
  5つの分野を並べ、押すとその分野の練習（/practice/1 など）へ進みます。
  使える問題が10問に足りない分野は「準備中」と出し、リンクにしません。
*/

import Link from "next/link";

import { PageHeader } from "@/components/ui/Card";
import { DOMAINS } from "@/lib/domains";
import { PRACTICE_COUNT } from "@/lib/exam-plan";
import { loadUsableBodies } from "@/lib/questions.server";

export const metadata = { title: "分野別の練習" };

/** 分野を選ぶページ */
export default function PracticeIndexPage() {
  const bodies = loadUsableBodies();

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <PageHeader
        title="分野別の練習"
        description={`分野を1つ選んで、${PRACTICE_COUNT}問を時間の制限なしで解きます。苦手な分野をくり返し練習できます。`}
      />
      <ul className="grid gap-3 sm:grid-cols-2" data-testid="domain-list">
        {DOMAINS.map((d) => {
          const count = bodies.filter((b) => b.domain === d.id).length;
          const ready = count >= PRACTICE_COUNT;
          const inner = (
            <>
              <span className="text-sm text-sub">分野{d.id}（配点 {d.weight}%）</span>
              <span className="font-bold text-navy">{d.name}</span>
              <span className="text-sm text-sub">{ready ? `${count}問から出題` : "準備中"}</span>
            </>
          );
          return (
            <li key={d.id}>
              {ready ? (
                <Link
                  href={`/practice/${d.id}`}
                  className="flex h-full min-h-11 flex-col gap-1 rounded-lg border border-line bg-paper p-4 shadow-sm hover:border-navy focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
                >
                  {inner}
                </Link>
              ) : (
                <div className="flex h-full flex-col gap-1 rounded-lg border border-line bg-bg p-4">{inner}</div>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
