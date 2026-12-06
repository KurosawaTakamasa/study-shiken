"use client";
/*
  ================================================================
  HistoryView：この端末の記録の一覧（/history）
  ================================================================
  localStorage（ブラウザの中の保存場所。src/lib/history.ts）に残した結果を、新しい順に並べます。
  "use client" ＝ ブラウザで動く部品。localStorage はブラウザにしかないので、サーバーでは読めません。

  ■ 最初の表示で読まない理由
    サーバーで作った HTML とブラウザでの最初の表示は、同じでないといけない決まりがあります（ハイドレーション）。
    サーバーには localStorage がないので、最初は「読み込んでいます」を出し、
    画面を出したあと（useEffect）でブラウザの中の記録を読んで、表示を入れ替えます。
*/

import { fieldName } from "@study-shiken/bio-core/fields";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { clearHistory, HISTORY_CHANGED, readHistory, type HistoryEntry } from "@/lib/history";

/** 日時を「2026/11/29 18:05」の形にする（日本の時刻） */
function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}

/** この端末の記録の一覧（受け取る値はない） */
export function HistoryView() {
  // null ＝ まだ読んでいない
  const [list, setList] = useState<HistoryEntry[] | null>(null);

  useEffect(() => {
    // 画面を出したあとに、ブラウザの中の記録を読む（上の「最初の表示で読まない理由」）。
    // localStorage は React の外の保存場所なので、読んだ結果を状態に入れて表示を入れ替える
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setList(readHistory());
    /*
      記録の読み込み（「記録の引っ越し・バックアップ」の欄。G-1）で記録が入ったら、読み直す。
      storage ＝ ほかのタブで localStorage が変わったときに、ブラウザが起こす出来事。返す関数で、待つのをやめる（部品が消えるとき）。
    */
    const reload = () => setList(readHistory());
    window.addEventListener(HISTORY_CHANGED, reload);
    window.addEventListener("storage", reload);
    return () => {
      window.removeEventListener(HISTORY_CHANGED, reload);
      window.removeEventListener("storage", reload);
    };
  }, []);

  if (list === null) return <p className="text-sub">読み込んでいます…</p>;
  if (list.length === 0) {
    return (
      <p className="text-sub" data-testid="history-empty">
        まだ記録がありません。模擬試験か章別の練習を解くと、ここに結果が並びます。
      </p>
    );
  }
  return (
    <div className="space-y-3" data-testid="history">
      <ol className="space-y-3">
        {list.map((e, i) => (
          <li key={`${e.at}-${i}`}>
            <Card>
              <p className="font-bold text-navy">{e.title}</p>
              <p className="text-sm text-sub">{formatDate(e.at)}</p>
              <p className="mt-1">
                <span className="text-xl font-bold tabular-nums">
                  {e.earned} / {e.max}点
                </span>
              </p>
              <ul className="mt-1 flex flex-wrap gap-x-4 text-sm text-sub">
                {e.byField.map((f) => (
                  <li key={f.field}>
                    {fieldName(f.field)} {f.earned}/{f.max}
                  </li>
                ))}
              </ul>
            </Card>
          </li>
        ))}
      </ol>
      <Button
        variant="secondary"
        onClick={() => {
          if (clearHistory()) setList([]);
        }}
      >
        この端末の記録をすべて消す
      </Button>
    </div>
  );
}
