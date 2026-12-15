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
    「解いている途中」は、いちばん上に「続きから」の箱で出します（packages/ui の InProgressResume。2026-12-14 から）。
    返るのは答えた数と全部の数だけで、選んだ答えの中身・正解・解説は入りません。
*/

import Link from "next/link";
import { useEffect, useState } from "react";

import { setHomeMember } from "@study-shiken/ui/display-prefs";
import { HomeGuestPanel, HomeMemberPanel, HomeSkeleton } from "@study-shiken/ui/HomeWelcome";
import { InProgressResume } from "@study-shiken/ui/InProgress";

import { jstDate } from "../../../../fe/shared/date";
import { countdownText, formatExamDate, upcomingExamDates } from "../../../../fe/shared/exam-dates";
import { arrangeByLayout, type PortalHomeLayout } from "../../../../fe/shared/portal-home";
import type { PortalExamOverview, PortalOverview } from "../../../../fe/shared/portal-overview";

import { type EditorItem, HomeExamEditor } from "@/components/home/HomeExamEditor";
import { UserAvatar, useMyAvatar } from "@/components/mypage/AvatarSection";
import { buttonClass } from "@/components/ui/Button";
import { examEntry, examMyPageUrl, examShortLabel, formatRecentDay, passView, sortByRecent } from "@/lib/mypage-format";
import { fetchPortalOverview, savePortalHomeLayout } from "@/lib/portal-backend";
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

  /*
    本人が選んだ並べ方（2026-12-14。アカウントに覚えたもの。API の homeLayout）。
      選んでいない（null） … 最近解いた順に、上から3つ
      選んでいる           … 選んだ順に、出すと決めた試験を全部（数はしぼらない。本人が選んだものなので）
    保存したら、読み直さずに、返ってきた並べ方をそのまま使う。
  */
  const [layout, setLayout] = useState<PortalHomeLayout | null>(overview.homeLayout ?? null);
  // 自分のアイコン（API の getMyAvatar。読めなくても人の形の絵を出すだけで、ほかは止めない）
  const [avatar] = useMyAvatar();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shown = layout ? arrangeByLayout(sorted, layout) : sorted.slice(0, HOME_EXAMS_MAX);
  // 選ぶ欄に並べる試験（出していない試験も含めた全部。並びは今の並べ方の順。出すかどうかは今の見え方と同じ）
  const editorItems: EditorItem[] = arrangeByLayout(sorted, layout ? { ...layout, hidden: [] } : null).map((item) => ({
    exam: item.exam,
    name: examEntry(item.exam)?.name ?? item.exam,
    shown: shown.some((s) => s.exam === item.exam),
  }));

  /**
   * 並べ方をアカウントに保存する。うまくいけば欄を閉じ、だめなら欄を開いたまま文を出す（選んだ内容は消さない）。
   *
   * @param next 保存する並べ方（null なら、覚えた並べ方を消す）
   */
  const save = async (next: PortalHomeLayout | null) => {
    setSaving(true);
    setError(null);
    try {
      setLayout(await savePortalHomeLayout(next));
      setEditing(false);
    } catch {
      setError("保存できませんでした。時間をおいて、もう一度お試しください。");
    } finally {
      setSaving(false);
    }
  };
  /*
    あいさつの下の行（2026-12-13）：
      1行め … 「いま取り組んでいる試験の続きから、どうぞ。」（前はページの上のヒーローに出していた一文。欄が先に出て、
              案内の文が中身のあとに来ていたので、欄の見出しのすぐ下へ移した）
      2行め … 連続学習日数（記録があるときだけ）。色だけでなく文字で「今日は済み／まだ」を伝える
  */
  const today = jstDate(now);
  const nearest = upcomingExamDates(overview.examDates ?? [], today)[0];
  const sub = (
    <>
      <span className="block">いま取り組んでいる試験の続きから、どうぞ。</span>
      {streak && (
        <span className="mt-1 block" data-testid="home-streak">
          連続学習 <strong className="text-ink">{streak.current}日</strong>・{streak.studiedToday ? "今日は済み" : "今日はまだ"}
        </span>
      )}
      {/* いちばん近い受験日（2026-12-14。マイページの「受験日」で入れたもの。入れていなければ出さない） */}
      {nearest && (
        <span className="mt-1 block" data-testid="home-exam-date">
          {examShortLabel(nearest.exam)}の受験日まで <strong className="text-ink">{countdownText(nearest.date, today)}</strong>（
          {formatExamDate(nearest.date, today)}）
        </span>
      )}
    </>
  );
  const inProgress = overview.inProgress ?? [];
  /*
    試験の行の「続きを解く」は、どの行も同じ白い面にする。
    前は、途中の回がないとき、いちばん上（いちばん最近）の行だけを紺にしていた（紺の面は1画面に1つ。docs/design/brand.md の 7章）。
    しかし、行の見た目がそろわず「G検定だけボタンの色が違う」ように見えた（2026-12-16 開発者の指摘）。
    いちばん最近の試験は、いちばん上に並ぶことで分かるので、色では分けない。
  */
  const primaryRow = false;
  /*
    見出しの横に、自分のアイコン（2026-12-14 開発者の依頼「ホームにも」）。マイページで選んだ画像。なければ人の形の絵。
    見出しの文（おかえりなさい）が読み上げで変わらないよう、ここでは飾り（decorative）として出す。
  */
  const greeting = (
    <span className="inline-flex items-center gap-3">
      <UserAvatar avatar={avatar} size={40} decorative />
      おかえりなさい
    </span>
  );
  return (
    <HomeMemberPanel sub={sub} greeting={greeting}>
      {/*
        解いている途中の回（全部の試験をまとめて、最後に触った順）。押すと、その試験のサイトの「続きから再開」へ。
        2026-12-14 開発者の依頼「ここも見にくい」：前は大きな絵のカードを並べていたが、絵が場所を取り、0% の大きな数字だけが目立っていた。
        各サイトのホームと同じ InProgressResume（1つめを大きく、2つめからは小さな行）にして、押す場所を1つにした。
      */}
      {inProgress.length > 0 && (
        <div className="mb-6" data-testid="home-in-progress">
          <h3 className="mb-3 text-sm font-bold text-sub">解いている途中</h3>
          <InProgressResume items={inProgress} more={2} labelOf={(i) => examShortLabel(i.exam)} />
        </div>
      )}
      {sorted.length === 0 && inProgress.length > 0 ? null : sorted.length === 0 ? (
        // まだどの試験も解いていない：試験を選ぶ場所へ案内する
        <div data-testid="home-member-empty">
          <p className="leading-relaxed">まだ解いた試験がありません。まずは、受ける試験を選んでみましょう。</p>
          <Link href="#home-goal" className={buttonClass("primary", "md", "mt-4")}>
            まずは試験を選ぶ
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-sub">いま取り組んでいる試験</h3>
            {/* 選ぶ・並べかえる欄を開くボタン（2026-12-14）。開いている間は出さない */}
            {!editing && (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setEditing(true);
                }}
                className="inline-flex min-h-11 items-center text-sm font-bold text-navy underline-offset-4 hover:underline"
                data-testid="home-layout-edit"
              >
                選ぶ・並べかえる
              </button>
            )}
          </div>
          {editing ? (
            <HomeExamEditor
              initial={editorItems}
              saving={saving}
              error={error}
              onSave={(order, hidden) => save({ order, hidden })}
              onReset={() => save(null)}
              onCancel={() => setEditing(false)}
            />
          ) : shown.length === 0 ? (
            <p className="text-sm text-sub" data-testid="home-layout-none">
              ホームに出す試験を選んでいません。「選ぶ・並べかえる」から選べます。
            </p>
          ) : (
            /*
              1つの試験を1行にした一覧（2026-12-14）。前は絵の大きなカードを3列に並べていて、
              絵が場所を取り、「まだありません」などの短い値が2行に折れて読みにくかった。
              行なら、試験名・様子・ボタンが横一列に並び、目で上から下へ比べられる。
            */
            <ul className="divide-y divide-line rounded-xl border border-line">
              {shown.map((item, i) => (
                <li key={item.exam}>
                  <ExamNowRow item={item} now={now} primary={primaryRow && i === 0} />
                </li>
              ))}
            </ul>
          )}
          {!editing && sorted.length > shown.length && (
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
 * いま取り組んでいる試験の1行（色の札・試験名・様子の3つの値・「続きを解く」）。
 *   PC の幅 … 札｜試験名と様子｜ボタン を横一列
 *   スマホ … 札｜試験名と様子 の下に、ボタンを横いっぱいに
 *
 * @param props.item 試験1つ分の状況
 * @param props.now 読んだときの日時
 * @param props.primary 「続きを解く」を紺の面（primary）にするか（紺の面は「1画面に1つ」。docs/design/brand.md の 7章）
 */
function ExamNowRow({ item, now, primary }: { item: PortalExamOverview; now: Date; primary: boolean }) {
  const entry = examEntry(item.exam);
  // 一覧にない試験は、呼ぶ前（MemberBody）でしぼってあるので、ここには来ない。型の上で entry を確かめるためだけに残す
  if (!entry) return null;
  const pass = passView(item.exam, item.pass);
  // 「続きを解く」：その試験のおすすめの1つめ。なければ、その試験のサイトのトップ
  const resume = item.next[0] ?? { label: `${entry.name}を開く`, href: entry.url };
  /*
    様子の3つの値。値がまだないときは「—」ではなく短いことばにする（記号だけだと、読み上げで意味が伝わらないため）。
    合格の目安は「あと50点」「目安に届いています」だけを出す（平均の点数などのくわしい文は、マイページにある）。
  */
  const facts = [
    { label: "最後に解いた日", value: formatRecentDay(item.lastStudiedAt, now) },
    { label: "正答率", value: item.recentRate === null ? "まだ" : `${item.recentRate}%` },
    { label: "合格の目安", value: pass ? pass.distanceText : "模擬試験のあとで" },
  ];
  return (
    <article className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-3 p-3 sm:grid-cols-[auto_1fr_auto]" data-testid={`home-exam-${item.exam}`}>
      {/* 試験の色の札（飾り。試験名は右に文字であるので、読み上げない） */}
      <span
        aria-hidden="true"
        className="grid size-11 place-items-center rounded-lg text-sm font-bold text-white"
        style={{ backgroundColor: `var(--color-exam-${item.exam})` }}
      >
        {item.exam.toUpperCase()}
      </span>
      <div className="min-w-0">
        <h4 className="leading-snug font-bold">
          {/* 試験名を押すと、その試験のマイページ（くわしい記録）へ */}
          <a href={examMyPageUrl(entry)} className="text-navy underline-offset-4 hover:underline">
            {entry.name}
          </a>
        </h4>
        {/* 3つの値は、それぞれひとまとまり（whitespace-nowrap）にして、値の途中で折れないようにする */}
        <dl className="mt-0.5 flex flex-wrap gap-x-4 text-sm">
          {facts.map((f) => (
            <div key={f.label} className="whitespace-nowrap">
              <dt className="inline text-sub">{f.label} </dt>
              <dd className="inline font-bold text-ink">{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <a
        href={resume.href}
        aria-label={`続きを解く：${resume.label}`}
        className={buttonClass(primary ? "primary" : "secondary", "md", "col-span-2 w-full text-sm sm:col-span-1 sm:w-auto")}
        data-testid={`home-resume-${item.exam}`}
      >
        続きを解く
      </a>
    </article>
  );
}
