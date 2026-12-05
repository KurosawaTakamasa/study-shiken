"use client";
/*
  ================================================================
  HomeWelcome：トップのヒーローのすぐ下の「あなたの欄」（基本情報。2026-12-06）
  ================================================================
  開発者の依頼「ホームがホームっぽくないので、ログインしていれば いま取り組んでいる試験、
  ログアウトであればログインや登録を促す」に合わせて、ログインの状態で3つの形を出し分けます
  （形そのものは共通の部品 packages/ui/src/HomeWelcome.tsx。docs/design/brand.md の 11章）。

    確かめている間 … HomeSkeleton（どちらの形ともつかない灰色の骨組み）
    ログインなし   … HomeGuestPanel（登録するとできること・「無料で登録」「ログイン」「登録せずに解く」）。
                     このブラウザに解答中の回（ゲストの途中保存。localStorage）があれば、その上に「続きから」も出す
    ログイン中     … HomeMemberPanel（あいさつ・連続学習・続きから・最近の結果・次にやること）

  ■ 人ごとのデータは、ブラウザで API から読む
    トップのページは、だれが見ても同じ HTML をサーバーで作っています（キャッシュされる）。
    ここで読む成績・連続日数・解答中の回は人ごとに違うので、サーバーでは読まず、
    この部品（"use client"）がページを開いたあとに API に聞きます。API は、ログインの印の本人の分だけを返します
    （画面から人の ID は送らない。CLAUDE.md のルール2）。そのため、ほかの人の記録がキャッシュに入ることはありません。

  ■ 使う API（どれも今あるもの。新しく作っていない）
    fetchMyStats         … 受験の履歴（新しい順）・分野別の正答率（苦手な順）・間違えた問題
    fetchMyStreak        … 連続学習日数
    findInProgressSession … 指定した回で解答中のセッション。
      「解答中の回の一覧」を返す API はないので、まだ解いていない最初の模擬試験の回（次に解く回）だけを聞く。
      ほかの回の途中は、その回の開始画面で「続きから再開する」が出る（今までどおり）。
*/

import { setHomeMember } from "@study-shiken/ui/display-prefs";
import { HomeGuestPanel, HomeMemberPanel, HomeSkeleton } from "@study-shiken/ui/HomeWelcome";
import { Icon } from "@study-shiken/ui/icons";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

import { fetchMyStats, fetchMyStreak, findInProgressSession } from "@/lib/api";
import { loadSession } from "@/lib/guest-storage";
import { useAuthStatus } from "@/lib/use-auth-status";
import { useMounted } from "@/lib/use-mounted";
import { SUB_CATEGORY_LABELS } from "@/types/question";
import { jstDate } from "../../../shared/date";
import { firstUntakenSet } from "../../../shared/next-set";
import { singleHref } from "../../../shared/single-query";
import { displayStreak, type StreakView } from "../../../shared/streak";
import type { MyStats } from "../../../shared/types/mypage";

/** 回の ID と名前（ページ側で sets.json から作って渡す。問題の ID などは送らない） */
type SetRef = { id: string; title: string };

/** ログイン中の人の欄に出す、API から読んだ値 */
type MemberData = {
  stats: MyStats;
  streak: StreakView;
  /** 次に解く模擬試験の回で、解答中のセッションがあればその回（なければ null） */
  resume: SetRef | null;
  /** 次に解く模擬試験の回（すべて解いていれば null） */
  nextMock: SetRef | null;
};

/** 行のリンクの見た目（文字と「＞」。押せる高さ 44px 以上） */
const ROW =
  "flex min-h-12 items-center gap-3 rounded-xl border border-line px-3 py-2 font-bold text-ink hover:bg-bg focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/**
 * 1行のリンク（アイコン・文字・補足・「＞」）。
 *
 * @param props.href 移動先
 * @param props.icon 左のアイコン
 * @param props.label 文字
 * @param props.meta 補足の小さな文字（省略できる）
 * @param props.testId テストの目印
 */
function RowLink({ href, icon, label, meta, testId }: { href: string; icon: Parameters<typeof Icon>[0]["name"]; label: ReactNode; meta?: ReactNode; testId?: string }) {
  return (
    <Link href={href} className={ROW} data-testid={testId}>
      <Icon name={icon} size={20} className="shrink-0 text-brand-accent-ink" />
      <span className="min-w-0 flex-1">
        <span className="block leading-snug">{label}</span>
        {meta && <span className="mt-0.5 block text-xs font-normal text-sub">{meta}</span>}
      </span>
      <Icon name="chevron" size={18} className="shrink-0 text-sub" />
    </Link>
  );
}

/**
 * 日時（ISO 形式）を「12月6日」の形にする（日本の日付で）。
 *
 * @param iso 日時
 * @returns 月と日
 */
function monthDay(iso: string): string {
  const [, m, d] = jstDate(new Date(iso)).split("-");
  return `${Number(m)}月${Number(d)}日`;
}

/**
 * トップの「あなたの欄」。
 *
 * @param props.mocks 模擬試験の回（第1回から）
 */
export function HomeWelcome({ mocks }: { mocks: SetRef[] }) {
  const mounted = useMounted();
  const authStatus = useAuthStatus();
  // ゲストの、このブラウザに残っている解答中の回（localStorage。ブラウザで表示が始まってから読む）
  const [guestResume, setGuestResume] = useState<SetRef | null>(null);
  const [member, setMember] = useState<MemberData | null>(null);
  const [failed, setFailed] = useState(false);

  // ゲストのとき：このブラウザの途中保存を読む
  /*
    ログインしているかが分かったら、<html> の印（home-member）を付け外しする。
    印があると、この欄がヒーローより上に出て、ヒーローは題名と短い一文だけになる（packages/ui/src/mobile.css の 7章）。
  */
  useEffect(() => {
    if (authStatus === "authenticated") setHomeMember(true);
    if (authStatus === "unauthenticated") setHomeMember(false);
  }, [authStatus]);

  useEffect(() => {
    if (authStatus !== "unauthenticated") return;
    const s = loadSession();
    const set = s ? mocks.find((m) => m.id === s.setId) : undefined;
    // 練習の回の途中保存もあり得るので、模擬試験に見つからなくても回の ID だけで案内する
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage はブラウザでしか読めないため、表示のあとに読む
    setGuestResume(s ? (set ?? { id: s.setId, title: "解答中の回" }) : null);
  }, [authStatus, mocks]);

  // ログイン中のとき：成績・連続日数・次の回の途中保存を API から読む
  useEffect(() => {
    if (authStatus !== "authenticated") return;
    let alive = true; // 画面を離れたあとに答えが届いても、値を入れない（古い答えで上書きしないため）
    (async () => {
      try {
        const [stats, streak] = await Promise.all([fetchMyStats(), fetchMyStreak()]);
        const nextId = firstUntakenSet(
          mocks.map((m) => m.id),
          stats.attempts.map((a) => a.setId),
        );
        const nextMock = mocks.find((m) => m.id === nextId) ?? null;
        const inProgress = nextMock ? await findInProgressSession(nextMock.id) : null;
        if (!alive) return;
        setMember({ stats, streak: displayStreak(streak, jstDate(new Date())), resume: inProgress && nextMock ? nextMock : null, nextMock });
      } catch {
        if (alive) setFailed(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [authStatus, mocks]);

  // ブラウザで表示が始まる前・ログインの状態を確かめている間は、骨組み（サーバーの HTML もこれ）
  if (!mounted || authStatus === "configuring") return <HomeSkeleton />;

  if (authStatus === "unauthenticated") {
    const first = mocks[0];
    return (
      <>
        {guestResume && (
          <div className="mb-4">
            <RowLink href={`/sets/${guestResume.id}`} icon="retry" label={`続きから：${guestResume.title}`} meta="このブラウザに、解答の途中が残っています" testId="home-guest-resume" />
          </div>
        )}
        <HomeGuestPanel registerHref="/login?tab=signup" loginHref="/login" startHref={first ? `/sets/${first.id}` : "/mock"} />
      </>
    );
  }

  // ログイン中：読み込みに失敗したときは、マイページへの案内だけを出す
  if (failed) {
    return (
      <HomeMemberPanel>
        <p className="text-sub">学習の記録を読み込めませんでした。</p>
        <div className="mt-3">
          <RowLink href="/mypage" icon="user" label="マイページで記録を見る" />
        </div>
      </HomeMemberPanel>
    );
  }
  if (!member) return <HomeSkeleton />;

  const { stats, streak, resume, nextMock } = member;
  const latest = stats.attempts[0];
  // 苦手な分野：解いた数がある分野のうち、いちばん正答率の低いもの（bySubCategory は苦手な順）
  const weak = stats.bySubCategory.find((c) => c.total > 0 && c.rate < 1);
  const wrongLeft = stats.wrong.filter((w) => !w.overcome).length;

  return (
    <HomeMemberPanel
      sub={
        <span data-testid="home-member-streak">
          連続学習 <strong className="text-base text-ink">{streak.current}日</strong>
          {streak.studiedToday ? "（今日は済み）" : "（今日はまだ）"}
        </span>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {resume && <RowLink href={`/sets/${resume.id}`} icon="retry" label={`続きから：${resume.title}`} meta="解答の途中が保存されています" testId="home-member-resume" />}
        {latest ? (
          <RowLink
            href={`/result/${latest.attemptId}`}
            icon="history"
            label={`最近の結果：${latest.title}`}
            meta={`${monthDay(latest.submittedAt)}・${latest.correctCount}/${latest.total}問正解${latest.score !== null ? `・${latest.score}点` : ""}`}
            testId="home-member-recent"
          />
        ) : (
          <p className="text-sm text-sub sm:col-span-2">まだ解いた記録がありません。模擬試験の第1回から始めてみましょう。</p>
        )}
      </div>
      <h3 className="mt-5 text-sm font-bold text-sub">次にやること</h3>
      <div className="mt-2 grid gap-3 sm:grid-cols-2" data-testid="home-member-next">
        {nextMock && !resume && <RowLink href={`/sets/${nextMock.id}`} icon="exam" label={`${nextMock.title}を解く`} meta="まだ解いていない回" />}
        {weak && (
          <RowLink
            href={singleHref({ sub: weak.key })}
            icon="practice"
            label={`苦手な分野：${SUB_CATEGORY_LABELS[weak.key]}`}
            meta={`正答率 ${Math.round(weak.rate * 100)}%・1問ずつで練習`}
          />
        )}
        {wrongLeft > 0 && <RowLink href={singleHref({ tab: "retry" })} icon="retry" label="間違えた問題を解き直す" meta={`${wrongLeft}問`} />}
        <RowLink href="/mypage" icon="user" label="マイページで記録を見る" />
      </div>
    </HomeMemberPanel>
  );
}
