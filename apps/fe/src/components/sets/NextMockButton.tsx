"use client";
/*
  ================================================================
  NextMockButton：トップページのいちばん上の「模擬試験 第◯回を解く」ボタン
  ================================================================
  2026-11-27 の使いやすさの改善 C で作りました。
  以前は、だれが見ても「模擬試験 第1回を解く」でした。何回も来ている人（特にログインしている人）には、
  もう解いた第1回を勧めることになり、次の回は一覧から探す必要がありました。
  そこで、セット一覧の「次に解く回」（shared/next-set.ts の firstUntakenSet。2026-11-27 の改善 B）と
  同じ決め方で、まだ解いていない最初の回を勧めます。

    前回の結果を読み終わる前 … 「模擬試験 第1回を解く」（サーバーで作る HTML と同じ。検索エンジンもこれを読む）
    まだ解いていない回がある … 「模擬試験 第◯回を解く」（その回の開始画面へ）
    全部の回を解いた         … 「模擬試験を選ぶ」（一覧へ）

  前回の結果は、ゲストはこのブラウザ、ログインしている人はサーバーの記録から読みます（useLastResults）。
  ゲストがログインの必要な回（第4回から）を勧められたときは、開始画面でログインの案内が出ます
  （開ける回かどうかはサーバーでも確かめる）。

  "use client" にしているのは、前回の結果をブラウザで読むためです。
*/

import { LinkButton } from "@/components/ui/Button";
import { useLastResults } from "@/lib/use-last-results";

import { firstUntakenSet } from "../../../shared/next-set";

/**
 * 次に解く模擬試験の回へのボタン。
 *
 * @param props.sets 模擬試験の回（第1回から）。ID と名前だけ（ページ側で sets.json から作って渡す）
 */
export function NextMockButton({ sets }: { sets: { id: string; title: string }[] }) {
  const ids = sets.map((s) => s.id);
  const last = useLastResults(ids);
  const first = sets[0];

  // 読み終わる前は、第1回（サーバーの HTML と同じ表示にして、あとから大きく変わらないようにする）
  if (!last.ready || !first) {
    return (
      <LinkButton href={first ? `/sets/${first.id}` : "/mock"} variant="primary" size="lg">
        {first ? `${first.title}を解く` : "模擬試験を選ぶ"}
      </LinkButton>
    );
  }

  const nextId = firstUntakenSet(
    ids,
    ids.filter((id) => last.bySetId[id]),
  );
  const next = sets.find((s) => s.id === nextId);
  return (
    <LinkButton href={next ? `/sets/${next.id}` : "/mock"} variant="primary" size="lg" data-testid="next-mock-button">
      {next ? `${next.title}を解く` : "模擬試験を選ぶ"}
    </LinkButton>
  );
}
