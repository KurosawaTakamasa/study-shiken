/*
  ================================================================
  OverviewView：入口のマイページの中身（連続学習日数と、試験ごとのカード）（2026-11-29 docs/spec/10-multi-exam.md 9-11）
  ================================================================
  Lambda getPortalOverview が返したデータ（PortalOverview）を受け取って、表示するだけの部品です。
  データを読む部分（PortalMyPage.tsx）と分けているのは、表示の確かめをしやすくするため（サンプルのデータを渡せば、
  バックエンドがなくても見た目を確かめられる）と、それぞれの役割を読みやすくするためです。
  "use client" を付けていないので、ブラウザ側の部品（PortalMyPage）の中でも、サーバー側でも使えます。

  ■ 並び
    1. 連続学習日数（試験をまたいで1つ。ページの上に1つ）
    2. 勉強している試験ごとのカード（勉強していない試験は出さない。並びは exams.ts と同じ）
       どの試験もまだ勉強していなければ、カードの代わりに「試験を選ぶ」案内を出す
*/

import type { PortalExamOverview, PortalOverview } from "../../../../fe/shared/portal-overview";

import { LinkButton } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";
import { EXAMS, examHref } from "@/lib/exams";
import { examEntry, examMyPageUrl, formatStudyDate, passView } from "@/lib/mypage-format";

/** 文中のリンクの見た目（下線つき。キーボードで選んだときに太い枠を出す。docs/design/guidelines.md） */
const LINK =
  "inline-flex min-h-11 items-center font-bold text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/** 次にやることのリンクの数の上限（開発者の決定：最大3つ） */
const NEXT_MAX = 3;

/**
 * マイページの中身。
 *
 * @param props.overview Lambda getPortalOverview の返り値
 */
export function OverviewView({ overview }: { overview: PortalOverview }) {
  return (
    <div className="space-y-6" data-testid="portal-mypage">
      <StreakCard streak={overview.streak} />
      {overview.exams.length === 0 ? (
        <NoExams />
      ) : (
        overview.exams.map((e) => <ExamOverviewCard key={e.exam} item={e} />)
      )}
    </div>
  );
}

/**
 * 連続学習日数のカード（試験をまたいで1つ）。
 *
 * @param props.streak 連続学習日数（記録がなければ null）
 */
function StreakCard({ streak }: { streak: PortalOverview["streak"] }) {
  return (
    <Card as="section" aria-labelledby="streak-title" data-testid="streak">
      <h2 id="streak-title" className="text-lg font-bold text-navy">
        連続学習日数
      </h2>
      {streak ? (
        <>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-3">
            <span className="text-3xl font-bold tabular-nums text-navy">{streak.current}日</span>
            <span className="text-sm text-sub">最長 {streak.longest}日</span>
          </p>
          {/* 今日の分がまだなら、続けるきっかけになるように知らせる（記号と文字で。色だけに頼らない） */}
          <p className="mt-1 text-sm">
            {streak.studiedToday ? "◯ 今日も勉強しました。" : "今日はまだ解いていません。1問解くと、連続の日数が続きます。"}
          </p>
        </>
      ) : (
        <p className="mt-1 text-sub">まだ記録がありません。</p>
      )}
      <p className="mt-2 text-xs text-sub">基本情報と AWS AI のどちらを解いても、1日として数えます。</p>
    </Card>
  );
}

/** どの試験もまだ勉強していないときの、試験を選ぶ案内 */
function NoExams() {
  const open = EXAMS.filter((e) => examHref(e) !== null);
  return (
    <Notice kind="info" title="まだ、どの試験も解いていません" data-testid="no-exams">
      <p className="mb-3">試験を選んで解き始めると、ここに試験ごとの状況（正答率・苦手な分野・合格の目安まで）が出ます。</p>
      <ul className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {open.map((e) => (
          <li key={e.id}>
            <LinkButton href={examHref(e)!} className="w-full sm:w-auto max-sm:text-balance">
              {e.name}
            </LinkButton>
          </li>
        ))}
      </ul>
    </Notice>
  );
}

/**
 * 試験1つ分のカード。
 *
 * @param props.item その試験の状況
 */
function ExamOverviewCard({ item }: { item: PortalExamOverview }) {
  const entry = examEntry(item.exam);
  // 入口の一覧にない試験（Lambda だけ先に足したときなど）は、名前もリンク先も分からないので出さない
  if (!entry) return null;
  const titleId = `exam-${item.exam}-title`;
  const pass = passView(item.exam, item.pass);
  const next = item.next.slice(0, NEXT_MAX);

  return (
    <Card as="section" aria-labelledby={titleId} data-testid={`exam-card-${item.exam}`}>
      <h2 id={titleId} className="text-lg font-bold text-navy">
        {entry.name}
      </h2>
      <p className="text-sm text-sub">最後に解いた日：{formatStudyDate(item.lastStudiedAt)}</p>

      {/* 数の並び。dl（説明つきの一覧）で「名前」と「値」を組にして、読み上げソフトでも対応が分かるようにする */}
      <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div>
          <dt className="text-sm text-sub">受験の数</dt>
          <dd className="text-xl font-bold tabular-nums text-navy">{item.attemptCount}回</dd>
        </div>
        <div>
          <dt className="text-sm text-sub">解いた問題の数</dt>
          <dd className="text-xl font-bold tabular-nums text-navy">{item.answeredCount}問</dd>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <dt className="text-sm text-sub">最近の正答率</dt>
          <dd className="text-xl font-bold tabular-nums text-navy">{item.recentRate === null ? "まだありません" : `${item.recentRate}%`}</dd>
          <dd className="text-xs text-sub">新しいほうから5回の平均</dd>
        </div>
      </dl>

      <div className="mt-4 rounded-md bg-bg p-3" data-testid="pass">
        <h3 className="text-sm font-bold">合格の目安まで</h3>
        {pass ? (
          <>
            <p className="mt-1 text-sm">
              {pass.valueLabel} <span className="font-bold tabular-nums">{pass.valueText}</span>／{pass.targetText}
            </p>
            {/* 届いたかどうかは、色だけでなく記号（◯）と文字でも示す */}
            <p className={`mt-1 text-lg font-bold ${pass.reached ? "text-ok" : "text-navy"}`}>
              {pass.reached && <span aria-hidden="true">◯ </span>}
              {pass.distanceText}
            </p>
            {pass.note && <p className="mt-1 text-xs text-sub">{pass.note}</p>}
          </>
        ) : (
          <p className="mt-1 text-sm text-sub">模擬試験を受けると、ここに合格の目安までの距離が出ます。</p>
        )}
      </div>

      <div className="mt-4">
        <h3 className="text-sm font-bold">苦手な分野</h3>
        {item.weak ? (
          <p className="mt-1 text-sm" data-testid="weak">
            {item.weak.label}（正答率 <span className="font-bold tabular-nums">{item.weak.rate}%</span>）
          </p>
        ) : (
          <p className="mt-1 text-sm text-sub">記録がまだ少ないので、決められません。</p>
        )}
      </div>

      {next.length > 0 && (
        <div className="mt-4">
          <h3 className="text-sm font-bold">次にやること</h3>
          <ul className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {next.map((n, i) => (
              <li key={n.href + n.label}>
                {/*
                  1つめをいちばんのおすすめとして濃い色に、残りは薄い色にする。
                  max-sm:text-balance ＝ スマホで文字が2行になるとき、2行の長さをそろえる（「…1問ず／つ解く」のような折り返しを避ける。globals.css）
                */}
                <LinkButton href={n.href} variant={i === 0 ? "primary" : "secondary"} className="w-full sm:w-auto max-sm:text-balance">
                  {n.label}
                </LinkButton>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-3">
        <a href={examMyPageUrl(entry)} className={LINK}>
          {entry.name}のマイページを見る
        </a>
      </p>
    </Card>
  );
}
