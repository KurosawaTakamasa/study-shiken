"use client";
/*
  ================================================================
  PortalHomePanel：入口のトップの「あなたの欄」（2026-12-06 開発者の依頼「ホームがホームっぽくないので、
  ログインしていれば いま取り組んでいる試験、ログアウトであればログインや登録を促す」）
  ================================================================
  トップの見出しのすぐ下に置きます（2026-12-13 から、ログインしていない人には「試験を選ぶ」の一覧の下に見せる。
  並べかえは src/app/globals.css の portal-top）。ログインの状態（src/lib/use-auth-status.ts）で、3つの形を出し分けます。
    確かめている途中   … 骨組み（HomeSkeleton。packages/ui/src/HomeWelcome.tsx）
    ログインしていない … 登録とログインをすすめる欄（HomeGuestPanel）
    ログインしている   … 「おかえりなさい」と、いま取り組んでいる試験のカード（HomeMemberPanel の中身をここで作る）

  ■ なぜブラウザで読むのか（CLAUDE.md の Next.js 16 の注意）
    トップのページは、だれが見ても同じ HTML を作って配っています（プリレンダリング）。
    ここで本人の記録をサーバーで読むと、ある人の記録が入った HTML が、ほかの人にも配られてしまうおそれがあります。
    そこで "use client" にして、ページを開いたあと、ブラウザから API の操作 getPortalOverview に聞きます。
    だれの記録を返すかは、API がログインの印（cookie）で決めるので、この画面から他人の記録を読むことはできません
    （マイページの PortalMyPage.tsx と同じしくみ。API・認可は変えていない）。

  ■ 出す値
    getPortalOverview が返す値だけを使います（試験名・最後に解いた日・最近の正答率・合格の目安・次にやること・連続学習日数、
    2026-12-06 からは解いている途中の回 inProgress も）。新しい値は作りません。
    「解いている途中」は、いちばん上に横に流れるカードで出します（packages/ui の InProgressCards）。
    返るのは答えた数と全部の数だけで、選んだ答えの中身・正解・解説は入りません。
*/

import Link from "next/link";
import { useEffect, useState } from "react";

import { setHomeMember } from "@study-shiken/ui/display-prefs";
import { HomeGuestPanel, HomeMemberPanel, HomeSkeleton } from "@study-shiken/ui/HomeWelcome";
import { InProgressCards } from "@study-shiken/ui/InProgress";
import { HSCROLL, HSCROLL_ITEM, Thumb } from "@study-shiken/ui/MobileParts";

import type { PortalExamOverview, PortalOverview } from "../../../../fe/shared/portal-overview";

import { buttonClass } from "@/components/ui/Button";
import { artMotifOfExam, examEntry, examMyPageUrl, examShortLabel, formatRecentDay, passView, sortByRecent } from "@/lib/mypage-format";
import { fetchPortalOverview } from "@/lib/portal-backend";
import { useAuthStatus } from "@/lib/use-auth-status";

/** トップに出す試験の数（多いときは、マイページで全部見られる） */
const HOME_EXAMS_MAX = 3;

/**
 * トップの「あなたの欄」。
 *
 * @returns ログインの状態に合わせた欄
 */
export function PortalHomePanel() {
  const status = useAuthStatus();
  /*
    読んだデータと、読んだときの日時（now）を組にして持つ（「今日」「3日前」を数えるため。PortalMyPage.tsx と同じ理由で、
    描くたびに Date.now() を呼ばず、受け取った時点の日時を覚えておく）。
  */
  const [loaded, setLoaded] = useState<{ overview: PortalOverview; now: Date } | null>(null);
  const [error, setError] = useState(false);

  // ログインしていると分かったら、本人の状況を読む
  /*
    ログインしているかが分かったら、<html> の印（home-member）を付け外しする。
    印があると、この欄がヒーローより上に出て、ヒーローは題名と短い一文だけになる（packages/ui/src/mobile.css の 7章）。
  */
  useEffect(() => {
    if (status === "authenticated") setHomeMember(true);
    if (status === "unauthenticated") setHomeMember(false);
  }, [status]);

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false; // 読み終わる前に画面を離れたら、結果を使わない
    fetchPortalOverview()
      .then((o) => !cancelled && setLoaded({ overview: o, now: new Date() }))
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, [status]);

  if (status === "unauthenticated") {
    // 「先に問題を解いてみる」は、このページの試験を選ぶ場所（#home-goal）へ。入口には問題がないので、まず試験を選んでもらう
    return <HomeGuestPanel registerHref="/login?tab=signup" loginHref="/login" startHref="#home-goal" />;
  }
  if (status === "configuring") return <HomeSkeleton />;
  if (error) {
    return (
      <HomeMemberPanel>
        <p className="text-sub">学習の状況を読み込めませんでした。時間をおいて、もう一度開いてください。</p>
        <Link href="/mypage" className={buttonClass("secondary", "md", "mt-4")}>
          マイページを開く
        </Link>
      </HomeMemberPanel>
    );
  }
  if (!loaded) return <HomeSkeleton />;
  return <MemberBody overview={loaded.overview} now={loaded.now} />;
}

/**
 * ログインしているときの中身（あいさつ・連続学習日数・いま取り組んでいる試験）。
 *
 * @param props.overview API が返した本人の状況
 * @param props.now 読んだときの日時
 */
function MemberBody({ overview, now }: { overview: PortalOverview; now: Date }) {
  const streak = overview.streak;
  /*
    入口の一覧（exams.ts）にある試験だけを、先にしぼってから数える（2026-12-13）。
    前はカードの部品の中で「一覧にない試験なら何も出さない（return null）」としていたため、ます目の枠（<li>）だけが残り、
    G検定の ID の読みかえが抜けていたときに、3列のます目の1つめが空いていました。しぼってから3つ選べば、空きは出ません。
  */
  const sorted = sortByRecent(overview.exams).filter((item) => examEntry(item.exam) !== undefined);
  const shown = sorted.slice(0, HOME_EXAMS_MAX);
  /*
    あいさつの下の行（2026-12-13）：
      1行め … 「いま取り組んでいる試験の続きから、どうぞ。」（前はページの上のヒーローに出していた一文。欄が先に出て、
              案内の文が中身のあとに来ていたので、欄の見出しのすぐ下へ移した）
      2行め … 連続学習日数（記録があるときだけ）。色だけでなく文字で「今日は済み／まだ」を伝える
  */
  const sub = (
    <>
      <span className="block">いま取り組んでいる試験の続きから、どうぞ。</span>
      {streak && (
        <span className="mt-1 block" data-testid="home-streak">
          連続学習 <strong className="text-ink">{streak.current}日</strong>・{streak.studiedToday ? "今日は済み" : "今日はまだ"}
        </span>
      )}
    </>
  );
  const inProgress = overview.inProgress ?? [];
  return (
    <HomeMemberPanel sub={sub}>
      {/* 解いている途中の回（全部の試験をまとめて、最後に触った順）。押すと、その試験のサイトの「続きから再開」へ */}
      {inProgress.length > 0 && (
        <div className="mb-6" data-testid="home-in-progress">
          <h3 className="mb-3 text-sm font-bold text-sub">解いている途中</h3>
          <InProgressCards
            items={inProgress}
            labelOf={(i) => examShortLabel(i.exam)}
            artOf={(i) => artMotifOfExam(i.exam)}
            colorOf={(i) => `var(--color-exam-${i.exam})`}
          />
        </div>
      )}
      {shown.length === 0 && inProgress.length > 0 ? null : shown.length === 0 ? (
        // まだどの試験も解いていない：試験を選ぶ場所へ案内する
        <div data-testid="home-member-empty">
          <p className="leading-relaxed">まだ解いた試験がありません。まずは、受ける試験を選んでみましょう。</p>
          <Link href="#home-goal" className={buttonClass("primary", "md", "mt-4")}>
            まずは試験を選ぶ
          </Link>
        </div>
      ) : (
        <>
          <h3 className="mb-3 text-sm font-bold text-sub">いま取り組んでいる試験</h3>
          {/*
            PC は3列のます目、スマホ・タブレットの見た目では横に流れる1列（HSCROLL）。
            列の数は、すぐ上の「解いている途中」（packages/ui の InProgressCards）と同じ sm:2列・lg:3列にそろえる（2026-12-13。
            前は上が2〜3列、下が3列で、カードの幅がそろっていなかった）
          */}
          <ul className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 ${HSCROLL}`}>
            {shown.map((item, i) => (
              <li key={item.exam} className={HSCROLL_ITEM}>
                <ExamNowCard item={item} now={now} seed={i} primary={i === 0} />
              </li>
            ))}
          </ul>
          {sorted.length > HOME_EXAMS_MAX && (
            <Link href="/mypage" className="mt-3 inline-flex min-h-11 items-center text-sm font-bold text-navy underline-offset-4 hover:underline">
              ほかの試験もマイページで見る
            </Link>
          )}
        </>
      )}
    </HomeMemberPanel>
  );
}

/**
 * いま取り組んでいる試験のカード1枚（絵柄・試験名・最後に解いた日・最近の正答率・合格の目安・「続きを解く」）。
 *
 * @param props.item 試験1つ分の状況
 * @param props.now 読んだときの日時
 * @param props.seed 並びの番号（絵柄の模様の位置を少しずらす）
 * @param props.primary 「続きを解く」を紺の面（primary）にするか。いちばん最近の試験（1枚め）だけ true
 *   （紺の面は「1画面に1つ」の決まり。docs/design/brand.md の 7章。2026-12-13。ほかのカードは白い面の secondary）
 */
function ExamNowCard({ item, now, seed, primary }: { item: PortalExamOverview; now: Date; seed: number; primary: boolean }) {
  const entry = examEntry(item.exam);
  // 一覧にない試験は、呼ぶ前（MemberBody）でしぼってあるので、ここには来ない。型の上で entry を確かめるためだけに残す
  if (!entry) return null;
  const pass = passView(item.exam, item.pass);
  // 「続きを解く」：その試験のおすすめの1つめ。なければ、その試験のサイトのトップ
  const resume = item.next[0] ?? { label: `${entry.name}を開く`, href: entry.url };
  return (
    <article className="flex h-full flex-col rounded-xl border border-line p-3" data-testid={`home-exam-${item.exam}`}>
      {/* 絵柄（飾り。読み上げない）。その試験のモチーフと、記録の模様（輪） */}
      <Thumb mark={item.exam.toUpperCase()} caption="の記録" color={`var(--color-exam-${item.exam})`} art={artMotifOfExam(item.exam)} kind="record" seed={seed} className="aspect-[3/1] w-full" />
      <h4 className="mt-3 leading-snug font-bold">
        {/* 試験名を押すと、その試験のマイページ（くわしい記録）へ */}
        <a href={examMyPageUrl(entry)} className="text-navy underline-offset-4 hover:underline">
          {entry.name}
        </a>
      </h4>
      <dl className="mt-2 mb-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-sub">最後に解いた日</dt>
        <dd>{formatRecentDay(item.lastStudiedAt, now)}</dd>
        <dt className="text-sub">最近の正答率</dt>
        <dd>{item.recentRate === null ? "まだありません" : `${item.recentRate}%`}</dd>
        <dt className="text-sub">合格の目安</dt>
        {/* 最近の模擬試験（最大3回）の平均。1回だけなら「参考・1回分」と添える（2026-12-06 H-4。くわしい文と注記はマイページ） */}
        <dd>{pass ? pass.summaryText : "模擬試験を受けると出ます"}</dd>
      </dl>
      <a
        href={resume.href}
        aria-label={`続きを解く：${resume.label}`}
        className={buttonClass(primary ? "primary" : "secondary", "md", "mt-auto w-full text-sm")}
        data-testid={`home-resume-${item.exam}`}
      >
        続きを解く
      </a>
    </article>
  );
}
