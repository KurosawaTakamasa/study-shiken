/*
  ================================================================
  /mock：セットの一覧
  ================================================================
  M1 では、学校用アプリの12セット（お試し・5問ミニテスト・本番形式）を、まとまりごとに並べます。
  M3 で、模擬試験のセット（/mock）と練習のセット（/practice）に分け、有料セットに鍵マークを付けます。

  この画面のデータ（セットの一覧）は、だれが見ても同じで、利用者ごとに変わりません。
  そのため、ビルドのときに HTML を作っておく「静的なページ」になります（毎回サーバーで作らないので速い）。
*/

import Link from "next/link";

import { getAllSets, SET_GROUPS } from "@/lib/sets";

export const metadata = { title: "セットを選ぶ" };

export default function SetListPage() {
  const sets = getAllSets();

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold text-navy">セットを選ぶ</h1>

      {SET_GROUPS.map((group) => (
        <section key={group.id} className="mb-8" aria-labelledby={`group-${group.id}`}>
          <h2 id={`group-${group.id}`} className="mb-1 text-lg font-bold">
            {group.title}
          </h2>
          <p className="mb-3 text-sm text-sub">{group.description}</p>

          <ul className="grid gap-2 sm:grid-cols-2">
            {sets
              .filter((s) => s.group === group.id)
              .map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/sets/${s.id}`}
                    className="flex items-center justify-between rounded-md border border-line bg-paper px-4 py-3 hover:border-navy"
                  >
                    <span className="font-bold">{s.title}</span>
                    <span className="text-sm text-sub">
                      {s.questionIds.length}問・{s.minutes}分
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
