"use client";
import { useEffect, useState } from "react";
import { Card } from "@study-shiken/ui/Card";
import { subjects } from "@/lib/sme-catalog.json";
type RecordRow = { questionId: string; last: number };
export function RecordPanel() {
  const [stats, setStats] = useState<{ member: boolean; rows: RecordRow[] }>();
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const { signal } = controller;
      const res = await fetch("/api/auth/get-session", {
        cache: "no-store",
        signal,
      });
      if (!res.ok) return;
      const user = (await res.json())?.user;
      if (user) {
        const r = await fetch("/api/v1/getSmeHistory", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
          signal,
        });
        if (!r.ok) return;
        const data = await r.json();
        if (data.account === user.id)
          setStats({ member: true, rows: data.results });
      } else {
        const guest = JSON.parse(
          localStorage.getItem("shindanshi-log-v1") || "{}",
        );
        delete guest["k2021-chusho-24-1"];
        setStats({
          member: false,
          rows: Object.keys(guest).map((questionId) => ({
            questionId,
            last: guest[questionId].last,
          })),
        });
      }
    }
    void load().catch(() => {});
    return () => controller.abort();
  }, []);
  if (!stats) return null;
  const total = stats.rows.length;
  return (
    <section className="mb-10" aria-label="学習記録">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-navy">あなたの学習記録</h2>
            <p id="stats" className="mt-1 text-sm text-sub">
              収録 <b>8,238</b>問　解いた問題{" "}
              <b>{total.toLocaleString("ja-JP")}</b>問　直近の正答率{" "}
              <b>
                {total
                  ? Math.round(
                      (stats.rows.filter((x) => x.last === 1).length * 100) /
                        total,
                    )
                  : 0}
                %
              </b>
            </p>
          </div>
          <a
            className="font-bold text-navy underline"
            href={stats.member ? "/mypage" : "/login?next=/sme"}
          >
            {stats.member ? "マイページへ" : "無料登録・ログインで履歴を保存"}
          </a>
        </div>
        {total > 0 && (
          <details className="mt-3">
            <summary className="cursor-pointer font-bold text-navy">
              科目別の進み具合
            </summary>
            {[...subjects, { id: "past", name: "過去問" }].map((s) => {
              const rows = stats.rows.filter((r) =>
                s.id === "past"
                  ? /^k[0-9]/.test(r.questionId)
                  : r.questionId.startsWith(s.id + "-"),
              );
              return (
                <div key={s.id} className="mt-3 text-sm">
                  <p>
                    {s.name}　{rows.length} /{" "}
                    {s.id === "past" ? "4,738" : "500"}問　
                    {rows.length
                      ? Math.round(
                          (rows.filter((r) => r.last === 1).length * 100) /
                            rows.length,
                        ) + "%正解"
                      : "未解答"}
                  </p>
                  <progress
                    aria-label={s.name}
                    className="h-2 w-full accent-navy"
                    value={rows.length}
                    max={s.id === "past" ? 4738 : 500}
                  />
                </div>
              );
            })}
          </details>
        )}
      </Card>
    </section>
  );
}
