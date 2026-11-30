"use client";
/*
  ================================================================
  GuestRecordList：この端末に残っている記録（受けた回と得点）の一覧
  ================================================================
  記録は、ブラウザの localStorage にだけあります（src/lib/use-guest-records.ts）。
  サーバーには送っていないので、別の端末・別のブラウザでは見られません。そのことを、一覧の上に必ず書きます。
  "use client" ＝ ブラウザで動く部品の印（localStorage はブラウザにしかないため）。
*/

import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { clearGuestRecords, useGuestRecords } from "@/lib/use-guest-records";

/** 記録が端末の中だけにあることの説明（記録の一覧と、結果の画面で同じ文を使う） */
export const LOCAL_NOTE =
  "記録は、この端末のブラウザの中だけに保存されます（サーバーには送りません）。別の端末やブラウザでは見られず、ブラウザのデータを消すと消えます。";

/**
 * 日時を「2026/11/29 19:05」の形にする（利用者の端末の時刻で）。
 *
 * @param iso ISO 8601 の日時
 */
function formatAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/**
 * 記録の一覧。
 *
 * @param props.setId この回の記録だけを出すとき、その回の ID（省略するとすべて）
 * @param props.allowClear 「記録をすべて消す」を出すか（記録のページだけ）
 * @param props.showNote 「端末の中だけ」の説明を出すか（記録のページは、見出しの下に1回だけ書くので false。2026-11-30）
 */
export function GuestRecordList({ setId, allowClear = false, showNote = true }: { setId?: string; allowClear?: boolean; showNote?: boolean }) {
  const { records, ready } = useGuestRecords();
  const [confirming, setConfirming] = useState(false);
  const list = setId ? records.filter((r) => r.setId === setId) : records;

  return (
    <div data-testid="guest-records">
      {showNote && (
        <p className="mb-3 text-sm text-sub" data-testid="local-note">
          {LOCAL_NOTE}
        </p>
      )}
      {!ready ? (
        <p className="text-sm text-sub">読み込んでいます…</p>
      ) : list.length === 0 ? (
        <p className="text-sm">まだ記録はありません。</p>
      ) : (
        <ol className="divide-y divide-line rounded-md border border-line bg-paper">
          {list.map((r, i) => (
            <li key={`${r.at}-${i}`} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-3 py-2 text-sm">
              <span className="min-w-0">
                <span className="font-bold">{r.title}</span>
                <span className="ml-2 text-sub">{formatAt(r.at)}</span>
              </span>
              <span className="tabular-nums">
                <span className="text-lg font-bold text-navy">{r.earned}</span> / {r.points} 点
              </span>
            </li>
          ))}
        </ol>
      )}
      {allowClear && ready && records.length > 0 && (
        <div className="mt-4">
          {confirming ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm">この端末の記録をすべて消します。よろしいですか？</span>
              <Button
                variant="danger"
                onClick={() => {
                  clearGuestRecords();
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
              記録をすべて消す
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
