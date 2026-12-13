"use client";
/*
  ================================================================
  MyPageView：マイページの中身（連続学習日数・次にやること・分野別の正答率・受験の履歴）
  ================================================================
  "use client" にしているのは、ログイン状態を読み、本人の成績を API の操作（getCertMyStats）から読むためです。
  試験の ID（exam）を一緒に送り、API はその試験の記録だけを集計します（CLF のマイページに SAA の記録が混ざらない）。
  だれの成績を返すかは API がログインの印（cookie）から決めるので、画面から他人の成績を読むことはできません。

  ■ 並び（基本情報のマイページにならう）
    1. 概要（受けた回数・連続学習日数。連続学習日数は、ログインして解く全部の試験〈基本情報・支援士・AWS の4試験〉をあわせて1つ。
       API の UserStats は前から試験をまたいで1つだった。表示の文だけが「基本情報とあわせて」と誤っていたので 2026-12-06 に直した）
    2. 次にやること（いちばん苦手な分野の練習・まだ受けていない最初の模擬試験）
    2.5 1問ずつの記録（1問ずつのモードの解答だけの集計と、解き直しのボタン。2026-11-30。SingleRecordSection。
        4つのサイトで同じ形。docs/spec/10-multi-exam.md 9-17）
    3. 分野別の正答率（これまでのすべての受験の合計）
    4. 受験の履歴（新しい順。最初は5回だけ、「すべて表示」で残り）。回の名前を押すと見直し（/result/[attemptId]）
    4.5 学習日記（2026-12-14。全部のサイトで共通の部品 packages/ui/src/diary/StudyDiarySection。解いた数はこのサイトの試験の分だけ）
    5. アカウントの設定（入口のサイトの /mypage/account へのリンク。パスワードと登録メールアドレスの変更。2026-11-29）

  ■ スマホ・タブレットの見た目のとき（2026-12-06 開発者の依頼「note のマイページの雰囲気に」。docs/design/brand.md の 10章）
    上に、すりガラスの題の帯（右上に歯車＝アカウントの設定）、丸い印の行、丸い枠のボタン2つ（アカウントの設定・表示の設定）、
    連続学習日数の行を出し、いちばん下に、行き先の一覧（文字と「＞」の行）を出す（MobileTop・MobileLinks）。
    PC の見た目では、これらは出さず、今までどおりの形のまま（hidden mob:block ＝ スマホの見た目のときだけ出す）。
    PC の「概要」と「アカウントの設定」のまとまりは、スマホの見た目では上と下の形に置きかわるので隠す（mob:hidden）。
    どれも、今あるデータ（成績の API の値）とページへのリンクだけで組み、新しい情報は足していない。
*/

import { domainName, getExamSpec, type ExamId } from "@study-shiken/cert-core/exam-spec";
import type { SetRef } from "@study-shiken/cert-core/next-set";
import { DisplaySettingsSection } from "@study-shiken/ui/DisplaySettingsSection";
import { StudyDiarySection } from "@study-shiken/ui/diary/StudyDiarySection";
import { LINK_ROW, LinkList, PillLinks, ProfileHeader, RoundIconLink, StatRow, TitleBar } from "@study-shiken/ui/MobileParts";
import { Icon } from "@study-shiken/ui/icons";
import { InProgressList } from "@study-shiken/ui/InProgress";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import type { InProgressItem } from "../../../../../apps/fe/shared/in-progress";
import { fetchInProgress, fetchMyStats, type MyStatsWithStreak } from "../../lib/backend";
import { signOutUser, useAuthStatus } from "../../lib/use-auth-status";
import { Button, LinkButton } from "../ui/Button";
import { Card, Notice } from "../ui/Card";
import { SingleRecordSection } from "./SingleRecordSection";

/** 最初に出す履歴の数 */
const HISTORY_FIRST = 5;

/** 秒を「◯分◯秒」にする */
function minSec(sec: number): string {
  const m = Math.floor(sec / 60);
  return m > 0 ? `${m}分${sec % 60}秒` : `${sec}秒`;
}

/** ISO 形式の時刻を、日本の時刻の「11/29 9:05」の形にする */
function shortDate(iso: string): string {
  return new Date(iso).toLocaleString("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/**
 * アカウントの設定へのリンク（2026-11-29 docs/spec/10-multi-exam.md 9-11）。
 * パスワードと登録メールアドレスの変更は、3つのサイトで共通のアカウントなので、
 * 入口のサイトの1か所（/mypage/account）にだけ画面を置き、ここからリンクする。
 * 別のサイトなので、Next.js の Link ではなく、ふつうの <a> と絶対 URL（入口の URL はサイトの設定 site.ts の portalOrigin）にする。
 * ログインの印（cookie）は本番では .study-shiken.com の全部のサイトで共有しているので、移った先でもログインしたままになる。
 *
 * 成績の読み込みとは関係のないリンクなので、成績を読めなかったとき・読み込み中にも出す
 * （基本情報のマイページの退会のリンクや、入口のマイページと同じく、ログインしていればいつでも出る形。2026-11-29）。
 *
 * @param props.portalOrigin 入口のサイトの URL
 */
function AccountSettings({ portalOrigin }: { portalOrigin: string }) {
  return (
    // スマホの見た目では、下の行き先の一覧（MobileLinks）の「アカウントの設定」に置きかわるので隠す
    <section aria-labelledby="mypage-account" className="border-t border-line pt-6 text-sm mob:hidden">
      <h2 id="mypage-account" className="mb-1 font-bold text-sub">
        アカウントの設定
      </h2>
      <p className="mb-1 text-sub">パスワードと登録メールアドレスは、スタディしけんの入口のサイトで変えられます（基本情報 科目B と共通）。</p>
      <a
        href={`${portalOrigin}/mypage/account`}
        className="inline-flex min-h-11 items-center text-navy underline underline-offset-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
      >
        アカウントの設定へ
      </a>
    </section>
  );
}

/**
 * スマホの見た目のときの、マイページの上の部分（題の帯・丸い印の行・丸い枠のボタン・連続学習日数の行）。
 *
 * @param props.portalOrigin 入口のサイトの URL（アカウントの設定・表示の設定）
 * @param props.streak 連続学習日数（読み込み前は null。そのときは数字の行を出さない）
 */
function MobileTop({ portalOrigin, streak }: { portalOrigin: string; streak: MyStatsWithStreak["streak"] | null }) {
  return (
    <div className="hidden space-y-4 mob:block">
      <TitleBar title="マイページ" action={<RoundIconLink href={`${portalOrigin}/mypage/account`} icon="gear" label="アカウントの設定" />} />
      {/* 丸い印：このサイトではメールアドレスなどを読まないので、人のアイコンにする（今の画面に出していない情報は足さない） */}
      <ProfileHeader name="マイページ" sub="ログインしています" />
      <PillLinks
        items={[
          { href: `${portalOrigin}/mypage/account`, label: "アカウントの設定", icon: "gear" },
          { href: "#display", label: "表示の設定", icon: "display" },
        ]}
      />
      {streak && (
        <StatRow
          icon="flame"
          label="連続学習"
          value={`${streak.current}日`}
          badge={streak.studiedToday ? "今日は済み" : "今日はまだ"}
          badgeTone={streak.studiedToday ? "done" : "todo"}
        />
      )}
    </div>
  );
}

/**
 * スマホの見た目のときの、マイページのいちばん下の行き先の一覧（文字と「＞」の行）。
 * 1つめのまとまりはこのサイトの学習のページ、2つめはアカウントとサイトの案内（今メニューやフッターにあるもの）。
 *
 * @param props.portalOrigin 入口のサイトの URL
 */
function MobileLinks({ portalOrigin }: { portalOrigin: string }) {
  const router = useRouter();
  return (
    <div className="hidden mob:block">
      <LinkList
        label="マイページの行き先"
        groups={[
          [
            { href: "/single?order=wrong", label: "間違えた問題を解き直す", icon: "retry" },
            { href: "/mock", label: "模擬試験の一覧", icon: "exam" },
            { href: "/practice", label: "分野別の練習の一覧", icon: "practice" },
          ],
          [
            { href: `${portalOrigin}/mypage/account`, label: "アカウントの設定", icon: "gear" },
            { href: "#display", label: "表示の設定", icon: "display" },
            { href: `${portalOrigin}/mypage`, label: "スタディしけんのマイページ（ほかの試験）", icon: "grid" },
            { href: `${portalOrigin}/about`, label: "運営者について", icon: "info" },
            { href: `${portalOrigin}/legal/terms`, label: "利用規約", icon: "doc" },
            { href: `${portalOrigin}/legal/privacy`, label: "プライバシーポリシー", icon: "doc" },
            {
              label: "ログアウト",
              action: (
                <button
                  type="button"
                  className={`${LINK_ROW} focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel`}
                  onClick={async () => {
                    await signOutUser();
                    router.push("/");
                  }}
                >
                  <Icon name="logout" size={22} className="text-sub" />
                  <span className="flex-1">ログアウト</span>
                </button>
              ),
            },
          ],
        ]}
      />
    </div>
  );
}

/**
 * マイページの中身。
 *
 * @param props.exam 試験の ID
 * @param props.sets 回の一覧（ID・名前など。問題の ID は入れない）
 * @param props.portalOrigin 入口のサイトの URL（アカウントの設定へのリンク）
 */
export function MyPageView({ exam, sets, portalOrigin }: { exam: ExamId; sets: SetRef[]; portalOrigin: string }) {
  const status = useAuthStatus();
  const spec = getExamSpec(exam);
  const [stats, setStats] = useState<MyStatsWithStreak | null>(null);
  const [error, setError] = useState("");
  const [showAll, setShowAll] = useState(false);
  // 解いている途中の回（2026-12-06）。読めなかったときは空のまま（成績の表示は止めない）
  const [inProgress, setInProgress] = useState<InProgressItem[]>([]);

  // ログインしていると分かったら、成績を読む
  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false; // 読み終わる前に画面を離れたら、結果を使わない
    fetchMyStats(exam)
      .then((s) => !cancelled && setStats(s))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "成績を読み込めませんでした。"));
    fetchInProgress(exam)
      .then((items) => !cancelled && setInProgress(items))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [status, exam]);

  if (status === "configuring") return <p className="text-sub">読み込んでいます…</p>;
  if (status === "unauthenticated") {
    return (
      <Notice kind="info" title="ログインすると、マイページを使えます" data-testid="mypage-login">
        <p className="mb-3">解いた結果が記録に残り、分野別の正答率や受験の履歴を見られます。登録は無料です。</p>
        <LinkButton href="/login?next=%2Fmypage">ログイン・新規登録</LinkButton>
      </Notice>
    );
  }
  // 成績を読めなかったとき・読み込み中も、アカウントの設定へのリンクは出す（上の AccountSettings の説明）
  if (error) {
    return (
      <div className="space-y-6">
        <MobileTop portalOrigin={portalOrigin} streak={null} />
        <Notice kind="error" title="読み込めませんでした">
          <p>{error}</p>
        </Notice>
        {/* 日記は成績とは別に読むので、成績が読めなかったときも出す（基本情報のサイトと同じ） */}
        <StudyDiarySection exam={exam} />
        <AccountSettings portalOrigin={portalOrigin} />
        <MobileLinks portalOrigin={portalOrigin} />
      </div>
    );
  }
  if (!stats) {
    return (
      <div className="space-y-6">
        <MobileTop portalOrigin={portalOrigin} streak={null} />
        <p className="text-sub">成績を読み込んでいます…</p>
        <AccountSettings portalOrigin={portalOrigin} />
        <MobileLinks portalOrigin={portalOrigin} />
      </div>
    );
  }

  const byId = new Map(sets.map((s) => [s.id, s]));
  const nextMock = sets.find((s) => s.mode === "mock" && stats.bestRateBySet[s.id] === undefined);
  const weakPractice =
    stats.weakestDomain === null ? undefined : sets.find((s) => s.mode === "practice" && s.domain === stats.weakestDomain);
  const history = showAll ? stats.history : stats.history.slice(0, HISTORY_FIRST);

  return (
    <div className="space-y-6" data-testid="mypage">
      <MobileTop portalOrigin={portalOrigin} streak={stats.streak} />
      {/* 概要：スマホの見た目では、上の連続学習日数の行に置きかわるので隠す（受けた回数は、下の受験の履歴で分かる） */}
      <Card as="section" aria-labelledby="summary-title" className="mob:hidden">
        <h2 id="summary-title" className="section-title mb-3">
          概要
        </h2>
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-sm text-sub">受けた回数</dt>
            <dd className="text-2xl font-bold tabular-nums text-navy" data-testid="attempt-count">
              {stats.attemptCount}回
            </dd>
          </div>
          <div>
            <dt className="text-sm text-sub">連続学習日数</dt>
            <dd className="text-2xl font-bold tabular-nums text-navy">{stats.streak.current}日</dd>
            <dd className="text-xs text-sub">最長 {stats.streak.longest}日（ほかの試験とあわせて数えます）</dd>
          </div>
        </dl>
      </Card>

      {/* 解いている途中の回（答えた数だけ。押すと、その回の「続きから再開」の画面へ） */}
      {inProgress.length > 0 && (
        <Card as="section" aria-labelledby="in-progress-title">
          <h2 id="in-progress-title" className="section-title mb-1">
            解いている途中
          </h2>
          <InProgressList items={inProgress} />
        </Card>
      )}

      <Card as="section" aria-labelledby="next-title">
        <h2 id="next-title" className="section-title mb-3">
          次にやること
        </h2>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {weakPractice && stats.weakestDomain !== null && (
            <LinkButton href={`/sets/${weakPractice.id}`}>
              苦手な分野{stats.weakestDomain}を練習する
            </LinkButton>
          )}
          {nextMock ? (
            <LinkButton href={`/sets/${nextMock.id}`} variant={weakPractice ? "secondary" : "primary"}>
              {nextMock.title}を解く
            </LinkButton>
          ) : (
            <LinkButton href="/mock" variant="secondary">
              模擬試験をもう一度解く
            </LinkButton>
          )}
        </div>
      </Card>

      {/* 1問ずつの記録（2026-11-30）。下の「分野別の正答率」「受験の履歴」は受験だけ、こちらは1問ずつの解答だけを数える */}
      <SingleRecordSection exam={exam} single={stats.single} />

      <Card as="section" aria-labelledby="domain-title">
        <h2 id="domain-title" className="section-title mb-3">
          分野別の正答率
        </h2>
        {stats.byDomain.length === 0 ? (
          <p className="text-sub">まだ記録がありません。模擬試験か分野別の練習を解くと、ここに出ます。</p>
        ) : (
          <ul className="space-y-3">
            {stats.byDomain.map((d) => (
              <li key={d.domain} className="text-sm">
                {/* スマホでは「分野名（左）｜正答率（右）」を折り返さずに並べる（正答率だけが次の行に落ちないように） */}
                <div className="mb-1 flex flex-wrap justify-between gap-x-3 max-sm:flex-nowrap">
                  <span className="jp-phrase min-w-0">
                    分野{d.domain}：{domainName(spec, d.domain)}
                    {/* 苦手な分野は、色だけでなく文字でも示す */}
                    {d.domain === stats.weakestDomain && <span className="ml-2 font-bold text-ng">（いちばん苦手）</span>}
                  </span>
                  <span className="tabular-nums max-sm:shrink-0 max-sm:text-right">
                    <span className="font-bold">{d.rate}%</span>
                    {/* スマホでは、問題数を正答率の下の行に出す（右の列が広くなりすぎないように） */}
                    <span className="max-sm:block max-sm:text-xs max-sm:text-sub">（{d.correct}/{d.total}問）</span>
                  </span>
                </div>
                <div aria-hidden="true" className="h-2.5 w-full overflow-hidden rounded-full bg-bg">
                  <div className="h-full rounded-full bg-navy" style={{ width: `${d.rate}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card as="section" aria-labelledby="history-title">
        <h2 id="history-title" className="section-title mb-3">
          受験の履歴
        </h2>
        {stats.history.length === 0 ? (
          <p className="text-sub">まだ受けた回はありません。</p>
        ) : (
          <>
            <ul className="divide-y divide-line" data-testid="history">
              {history.map((h) => (
                <li key={h.id} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2 text-sm">
                  <span>
                    {/* 押すと、その受験の解答・正解・解説を見直せる（/result/[attemptId]） */}
                    <Link
                      href={`/result/${h.id}`}
                      className="font-bold text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
                    >
                      {byId.get(h.setId)?.title ?? h.setId}
                    </Link>
                    <span className="ml-2 text-sub">{shortDate(h.submittedAt)}</span>
                  </span>
                  <span className="tabular-nums">
                    <span className="font-bold text-navy">{h.rate}%</span>（{h.correctCount}/{h.total}問・{minSec(h.durationSec)}）
                  </span>
                </li>
              ))}
            </ul>
            {stats.history.length > HISTORY_FIRST && (
              <Button variant="secondary" className="mt-3" onClick={() => setShowAll(!showAll)}>
                {showAll ? "新しい5回だけ表示" : `すべて表示（あと${stats.history.length - HISTORY_FIRST}回）`}
              </Button>
            )}
          </>
        )}
      </Card>

      {/*
        学習日記（2026-12-14 開発者の依頼「基本情報のサイトの日記、他の試験にも作って。マイページの日記と全て連動するように」）。
        部品は全部のサイトで共通（packages/ui/src/diary/）。日記は1日1つで、入口やほかの試験のサイトで書いたものと同じ。
        「その日に解いた数」は、exam にこのサイトの試験の ID（clf・saa・aib・sc・gk）を渡して、その試験の分だけにする
        （API の CertAnswerHistory の exam の列と同じ文字なので、そのまま渡せる）。
      */}
      <StudyDiarySection exam={exam} />

      {/* 表示の設定（明るい／暗い・スマートフォン｜PC）。このサイトで選ぶ（packages/ui/src/DisplaySettingsSection.tsx） */}
      <DisplaySettingsSection />

      <AccountSettings portalOrigin={portalOrigin} />
      <MobileLinks portalOrigin={portalOrigin} />
    </div>
  );
}
