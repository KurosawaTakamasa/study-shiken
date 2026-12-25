"use client";
import { useEffect, useLayoutEffect, useState } from "react";
import { Card } from "@study-shiken/ui/Card";
import { subjects } from "@/lib/sme-catalog.json";
import { HomeMemberPanel } from "@study-shiken/ui/HomeWelcome";
import { setHomeMember } from "@study-shiken/ui/display-prefs";
import { Icon, type IconName } from "@study-shiken/ui/icons";
import { displayStreak, type StreakView } from "../../../../fe/shared/streak";
import { jstDate } from "../../../../fe/shared/date";
type RecordRow = { answeredAt?: string; questionId: string; last: number };
/*
  過去問の掲載は 2026-12-26 に終わった。前に過去問（id が k2025-… の形）を解いた記録はアカウントに残してあるが、
  もう開けない問題なので、この画面の数と「解き直す」からは外す。
*/
const isPractice = (row: RecordRow) => !/^k[0-9]/.test(row.questionId);
export function RecordPanel() {
  const [streak, setStreak] = useState<StreakView>();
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
        void fetch("/api/v1/getMyStreak", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
          signal,
        })
          .then(async (r) => {
            if (r.ok)
              setStreak(displayStreak(await r.json(), jstDate(new Date())));
          })
          .catch(() => {});
        const r = await fetch("/api/v1/getSmeHistory", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}",
          signal,
        });
        if (!r.ok) return;
        const data = await r.json();
        if (data.account === user.id)
          setStats({ member: true, rows: data.results.filter(isPractice) });
      } else {
        const guest = JSON.parse(
          localStorage.getItem("shindanshi-log-v1") || "{}",
        );
        setStats({
          member: false,
          rows: Object.keys(guest)
            .map((questionId) => ({ questionId, last: guest[questionId].last }))
            .filter(isPractice),
        });
      }
    }
    void load().catch(() => {});
    return () => controller.abort();
  }, []);
  useLayoutEffect(() => {
    /*
      クラスを付けるだけでなく、setHomeMember でこの端末にも印を覚える。
      共通の表示スクリプト（display-prefs.ts）が、読み込みの完了時や画面の幅が変わったときに、
      覚えた印を見てクラスを付け直すため。覚えていないと、スマホを回転させただけでログイン前の案内に戻ってしまう。
      まだ分からない間（stats がない間）は、前に覚えた印のままにして、画面のちらつきを防ぐ。
    */
    if (stats) setHomeMember(stats.member);
    return () => document.documentElement.classList.remove("home-member");
  }, [stats]);
  if (!stats) return null;
  const total = stats.rows.length;
  const latest = stats.rows.reduce<RecordRow | undefined>(
    (a, b) => (!a || (b.answeredAt || "") > (a.answeredAt || "") ? b : a),
    undefined,
  );
  const rates = subjects.map((s) => {
    const rows = stats.rows.filter((r) => r.questionId.startsWith(s.id + "-"));
    return {
      ...s,
      count: rows.length,
      wrong: rows.filter((r) => !r.last).length,
    };
  });
  const weak = rates
    .filter((s) => s.count)
    .sort((a, b) => b.wrong / b.count - a.wrong / a.count)[0];
  const choice = weak || rates[0];
  const wrong = stats.rows.find((r) => !r.last);
  const practice = "/sme/study?subject=" + choice.id;
  const date = jstDate(new Date());
  const daily =
    choice.id +
    "-" +
    String((Number(date.replaceAll("-", "")) % 500) + 1).padStart(3, "0");
  const panel = (
    <section className="mb-10" aria-label="学習記録">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-navy">あなたの学習記録</h2>
            <p id="stats" className="mt-1 text-sm text-sub">
              収録 <b>3,500</b>問　解いた問題{" "}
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
            {subjects.map((s) => {
              const rows = stats.rows.filter((r) =>
                r.questionId.startsWith(s.id + "-"),
              );
              return (
                <div key={s.id} className="mt-3 text-sm">
                  <p>
                    {s.name}　{rows.length} /{" "}
                    500問　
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
                    max={500}
                  />
                </div>
              );
            })}
          </details>
        )}
      </Card>
    </section>
  );

  if (!stats.member) return panel;
  return (
    <>
      <HomeMemberPanel
        sub={
          streak && (
            <>
              連続学習{" "}
              <strong className="text-base text-ink">{streak.current}日</strong>
              {streak.studiedToday ? "（今日は済み）" : "（今日はまだ）"}
            </>
          )
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {latest ? (
            <Row
              icon="history"
              href={study(latest)}
              label={"最近の結果：" + subjectName(latest)}
              meta={
                (latest.answeredAt
                  ? new Date(latest.answeredAt).toLocaleDateString("ja-JP", {
                      timeZone: "Asia/Tokyo",
                      month: "long",
                      day: "numeric",
                    }) + "・"
                  : "") + (latest.last ? "正解" : "不正解")
              }
            />
          ) : (
            <p className="text-sm text-sub sm:col-span-2">
              まだ解いた記録がありません。まずは1問解いてみましょう。
            </p>
          )}
        </div>
        <h3 className="mt-5 text-sm font-bold text-sub">次にやること</h3>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <Row
            icon="exam"
            href={practice + "&mock=1"}
            label={"模擬試験：" + choice.name}
            meta="本試験に近い問題数でまとめて採点"
          />
          <Row
            icon="practice"
            href={practice + "&single=1"}
            label={
              (weak?.wrong ? "苦手な科目：" : "1問ずつ練習：") + choice.name
            }
            meta={
              weak
                ? "正答率 " +
                  Math.round(100 - (weak.wrong * 100) / weak.count) +
                  "%・1問ずつで練習"
                : "解説付き"
            }
          />
          {wrong ? (
            <Row
              icon="retry"
              href={study(wrong) + "&pool=wrong"}
              label="間違えた問題を解き直す"
              meta={subjectName(wrong)}
            />
          ) : (
            <Row icon="retry" href="#practice" label="科目を選んで練習する" />
          )}
          <Row icon="user" href="/mypage" label="マイページで記録を見る" />
        </div>
      </HomeMemberPanel>
      <div className="mb-10 space-y-3">
        {streak && (
          <div className="ui-card flex flex-wrap items-center justify-between gap-2 rounded border border-line bg-white p-4 text-sm">
            <div>
              🔥 <b className="text-2xl text-navy">{streak.current}</b>{" "}
              日連続で学習中！
              <p className="text-sub">
                {streak.studiedToday
                  ? "今日の学習は完了しました。"
                  : "今日1問解くと、" +
                    streak.ifStudyToday +
                    "日連続になります。"}
              </p>
            </div>
            <a className="text-navy underline" href="#daily">
              今日のおすすめ問題を解く
            </a>
          </div>
        )}
        <div id="daily">
          <Card>
            <h2 className="section-title mb-2">今日のおすすめ問題</h2>
            <p className="font-bold">{choice.name}・練習問題</p>
            <p className="my-2 text-sm text-sub">
              {weak?.wrong
                ? "正答率の低い科目から選びました。"
                : "今日の1問で知識を確認しましょう。"}
            </p>
            <a
              className="font-bold text-navy underline"
              href={practice + "&single=" + daily}
            >
              今日の1問を解く
            </a>
          </Card>
        </div>
        <details>
          <summary className="cursor-pointer font-bold text-navy">
            学習記録の詳細
          </summary>
          {panel}
        </details>
      </div>
    </>
  );
}
/** 問題の id（keizai-001 の形）から、科目の名前を返す */
function subjectName(row: RecordRow) {
  return subjects.find((s) => s.id === row.questionId.split("-")[0])?.name ?? "";
}
/** 問題の id から、その科目の練習の URL を返す */
function study(row: RecordRow) {
  return "/sme/study?subject=" + row.questionId.split("-")[0];
}
function Row({
  icon,
  label,
  meta,
  href,
}: {
  icon: IconName;
  label: string;
  meta?: string;
  href: string;
}) {
  return (
    <a
      href={href}
      className="flex min-h-12 items-center gap-3 rounded-xl border border-line px-3 py-2 font-bold text-ink hover:bg-bg focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
    >
      <Icon name={icon} size={20} className="shrink-0 text-brand-accent-ink" />
      <span className="min-w-0 flex-1">
        <span className="block leading-snug">{label}</span>
        {meta && (
          <span className="mt-0.5 block text-xs font-normal text-sub">
            {meta}
          </span>
        )}
      </span>
      <Icon name="chevron" size={18} className="shrink-0 text-sub" />
    </a>
  );
}
