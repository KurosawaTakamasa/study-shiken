"use client";
/*
  ================================================================
  SingleRecordSection：記録のページの「1問ずつの記録」の欄（2026-11-30 開発者の依頼）
  ================================================================
  4つのサイト（基本情報・AWS AI・情報Ⅰ・生物）で同じ形にそろえた欄です（情報Ⅰのアプリの同じ名前の部品とほぼ同じ中身）。
    1. 1問ずつで解いた数（のべ）・正解の数・正答率と、「◯問中 ◯問を解いた」
    2. 分野別の正答率（1問ずつの解答だけ）
    3. 間違えた問題の一覧（最後に解いたときに不正解だった問題。後で正解すると消える）
    4. 「間違えた問題を解き直す」（/single?order=wrong）・「まだ解いていない問題を解く」（/single?order=unanswered）
    5. 記録が1件もなければ、短い案内と /single へのリンク
  集計は共通のパッケージ（packages/single-core/src/stats.ts の recordStats）で行います。

  "use client" ＝ ブラウザで動く部品の印。記録は、この端末のブラウザの localStorage にだけあるためです
  （サーバーには送っていないので、サーバーで作る HTML には記録が入りません。src/lib/single-record.ts）。
*/

import { useState } from "react";

import type { FieldId } from "@study-shiken/bio-core/fields";
import { recordStats, type CatalogItem } from "@study-shiken/single-core/stats";

import { Button, LinkButton } from "@/components/ui/Button";
import { groupLabel, SINGLE_GROUPS, singleStore } from "@/lib/single-record";

/** 記録が端末の中だけにあることの説明（記録のページの見出しの下の文と同じ考え方） */
const LOCAL_NOTE =
  "この記録は、この端末（ブラウザ）の中にだけ保存しています。サーバーには送っていないので、ほかの端末やブラウザからは見えません。ブラウザのサイトのデータを消すと、記録も消えます。";

/**
 * 日時を「2026/11/30」の形にする（利用者の端末の日付で）。
 *
 * @param iso ISO 8601 の日時
 */
function formatDay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())}`;
}

/**
 * 1問ずつの記録の欄。
 *
 * @param props.catalog 出してよい問題の一覧（ID・分野・題。記録のページ〈サーバー〉が作って渡す）
 */
export function SingleRecordSection({ catalog }: { catalog: CatalogItem<FieldId>[] }) {
  const { attempts, ready } = singleStore.useAttempts();
  const [confirming, setConfirming] = useState(false);
  const s = recordStats(attempts, catalog, SINGLE_GROUPS);

  return (
    <div data-testid="single-record">
      <p className="mb-3 text-sm text-sub">{LOCAL_NOTE}</p>
      {!ready ? (
        <p className="text-sm text-sub">読み込んでいます…</p>
      ) : s.answered === 0 ? (
        // 5. 記録がないときの案内
        <div className="rounded-md border border-line bg-paper p-4" data-testid="single-record-empty">
          <p className="mb-3 text-sm">
            まだ1問ずつの記録はありません。1問ずつのモードでは、1問解くごとに正解と解説を確かめられます。解いた結果は、ここにまとまります。
          </p>
          <LinkButton href="/single">1問ずつ解く</LinkButton>
        </div>
      ) : (
        <div className="space-y-5">
          {/* 1. 全体の数。dl ＝ 「項目名と値」の組の一覧 */}
          <dl className="grid grid-cols-3 gap-2 text-center" data-testid="single-record-stats">
            <div className="rounded-md bg-paper p-3">
              <dt className="text-xs text-sub">解いた数（のべ）</dt>
              <dd className="text-2xl font-bold tabular-nums">{s.answered}問</dd>
            </div>
            <div className="rounded-md bg-paper p-3">
              <dt className="text-xs text-sub">正解の数</dt>
              <dd className="text-2xl font-bold tabular-nums">{s.correct}問</dd>
            </div>
            <div className="rounded-md bg-paper p-3">
              <dt className="text-xs text-sub">正答率</dt>
              <dd className="text-2xl font-bold tabular-nums text-navy">{s.rate}%</dd>
            </div>
          </dl>
          <p className="text-sm" data-testid="single-record-coverage">
            出してよい問題 {s.total}問中 <span className="font-bold">{s.solved}問</span>を解きました。
          </p>

          {/* 2. 分野別の正答率（1問ずつの解答だけ） */}
          <div>
            <h3 className="mb-2 font-bold text-navy">分野別の正答率</h3>
            <ul className="space-y-3" data-testid="single-record-groups">
              {s.byGroup.map((g) => (
                <li key={g.group} className="text-sm">
                  <div className="mb-1 flex flex-wrap justify-between gap-x-3">
                    <span>{groupLabel(g.group)}</span>
                    <span className="tabular-nums">
                      {g.rate === null ? (
                        <span className="text-sub">まだ解いていません</span>
                      ) : (
                        <>
                          <span className="font-bold">{g.rate}%</span>（{g.correct}/{g.answered}問）
                        </>
                      )}
                    </span>
                  </div>
                  {/* 正答率のバー（数字は上の文字で読み上げられるので、バーは読み上げない） */}
                  <div aria-hidden="true" className="h-2.5 w-full overflow-hidden rounded-full bg-paper">
                    <div className="h-full rounded-full bg-navy" style={{ width: `${g.rate ?? 0}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* 3. 間違えた問題の一覧 */}
          <div>
            <h3 className="mb-1 font-bold text-navy">間違えた問題（{s.wrong.length}問）</h3>
            <p className="mb-2 text-xs text-sub">最後に解いたときに不正解だった問題です。あとで正解すると、一覧から消えます。</p>
            {s.wrong.length === 0 ? (
              <p className="text-sm">今は、間違えたままの問題はありません。</p>
            ) : (
              <ol className="divide-y divide-line rounded-md border border-line bg-paper" data-testid="single-record-wrong">
                {s.wrong.map((w) => (
                  <li key={w.id} className="grid grid-cols-[1fr_auto] items-baseline gap-3 px-3 py-2 text-sm">
                    <span className="min-w-0 break-words">
                      <span className="font-bold">{w.title}</span>
                      <span className="ml-2 text-xs text-sub">{groupLabel(w.group)}</span>
                    </span>
                    <span className="whitespace-nowrap text-xs text-sub">{formatDay(w.at)}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>

          {/* 4. 解き直すボタン。開いた先の「はじめ」の画面で、その出し方が選ばれた状態になる */}
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {s.wrong.length > 0 && <LinkButton href="/single?order=wrong">間違えた問題を解き直す</LinkButton>}
            <LinkButton href="/single?order=unanswered" variant={s.wrong.length > 0 ? "secondary" : "primary"}>
              まだ解いていない問題を解く
            </LinkButton>
          </div>

          {/* 1問ずつの記録だけを消す（回の記録は、下の欄の「この端末の記録をすべて消す」で別に消す） */}
          <div>
            {confirming ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm">この端末の1問ずつの記録をすべて消します。よろしいですか？</span>
                <Button
                  variant="danger"
                  onClick={() => {
                    singleStore.clear();
                    setConfirming(false);
                  }}
                >
                  消す
                </Button>
                <Button variant="secondary" onClick={() => setConfirming(false)}>
                  やめる
                </Button>
              </div>
            ) : (
              <Button variant="secondary" onClick={() => setConfirming(true)}>
                1問ずつの記録を消す
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
