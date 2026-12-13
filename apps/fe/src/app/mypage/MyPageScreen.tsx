"use client";
/*
  ================================================================
  MyPageScreen：マイページの中身（ログイン状態と成績によって表示が変わる部分）
  ================================================================
  上から次の順に並べます（docs/spec/03-features.md 4-2）。
    0) あいさつと、主な数字の概要（Overview）… M5 で追加。ひと目で今の様子が分かるように
    0.2) 解いている途中（InProgressList）     … 2026-12-06 で追加。API の listInProgressSessions（答えた数だけ。答えの中身は返らない）
    0.3) 次にやること（NextActions）         … 2026-11-27 で追加。成績から決めた、次に解くもののボタン
    0.5) 連続学習日数（StudyStreak）         … M11 で追加。ログインした人だけ（記録はサーバーの UserStats）
    1) 受験日（ExamCountdown）              … ゲストも使える（ゲストはブラウザの localStorage に保存）
    1.5) 1問ずつの記録（SingleRecordSection）… 2026-11-30 追加。1問ずつモードの解答だけの集計と、解き直しのボタン
                                               （docs/spec/10-multi-exam.md 9-17。4つのサイトで同じ形）
    2) 分野別・難易度別の正答率（WeaknessTable）
    3) 間違えた問題（WrongList）
    4) 受験の履歴（AttemptHistory）          … 最初は新しい5回だけ
    5) 模擬試験の得点の推移（ScoreTrendChart）

  ■ 並び順の見直し（2026-11-27 の使いやすさの改善 C。開発者の了承）
    以前は「受験の履歴 → 得点の推移 → 正答率 → 間違えた問題」の順でした。履歴は回を重ねるほど長くなり、
    次の勉強に直接役立つ正答率と間違えた問題が、ページのずっと下に押し出されていました。
    そこで、苦手と間違いを先に、記録（履歴・推移）をあとに並べ、いちばん上に「次にやること」を置きます。
    5.5) 学習日記（StudyDiarySection）       … M15 で追加。今日（または選んだ日）の日記とカレンダー。
                                               部品は packages/ui/src/diary/（全部の試験のサイトで共通。exam="fe" で基本情報の数だけ出す）。
                                               ログインした人だけが書ける（記録はサーバーの StudyDiary）。
                                               2026-11-21 の開発者の決定で、成績の項目のいちばん下に置く
    5.8) アカウントの設定                   … 2026-11-29 追加。入口のサイトの /mypage/account へのリンク
    6) 退会                                 … M6 で追加。一番下に小さな文字のリンクで置く（/mypage/delete へ）

  ゲスト（ログインしていない人）には、受験日と「ログインすると…」の案内（成績と、学習日記の2つ）だけを出します。

  2026-11-16 に有料プランをやめたので、ログインしている人には全部の項目を出します。
  それまであった「プランの状態」の欄と、有料会員向けの🔒の案内は外しました（その版はブランチ paid-version にあります）。

  "use client" にしているのは、ログイン状態をブラウザ側で読み、本人のログイン情報で成績を読むためです。
*/

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { DisplaySettingsSection } from "@study-shiken/ui/DisplaySettingsSection";
import { StudyDiarySection } from "@study-shiken/ui/diary/StudyDiarySection";
import { Icon } from "@study-shiken/ui/icons";
import { InProgressList } from "@study-shiken/ui/InProgress";
import { LINK_ROW, LinkList, PillLinks, ProfileHeader } from "@study-shiken/ui/MobileParts";

import { SCORING_RULES } from "../../../shared/grading";
import type { InProgressItem } from "../../../shared/in-progress";
import { singleHref } from "../../../shared/single-query";
import type { MyStats } from "../../../shared/types/mypage";
import { AttemptHistory } from "@/components/mypage/AttemptHistory";
import { NextActions } from "@/components/mypage/NextActions";
import { ExamCountdown } from "@/components/mypage/ExamCountdown";
import { StudyStreak } from "@/components/mypage/StudyStreak";
import { ScoreTrendChart } from "@/components/mypage/ScoreTrendChart";
import { SingleRecordSection } from "@/components/mypage/SingleRecordSection";
import { WeaknessTable } from "@/components/mypage/WeaknessTable";
import { WrongList } from "@/components/mypage/WrongList";
import { LinkButton } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";
import { fetchMyStats, listInProgressSessions } from "@/lib/api";
import { PORTAL_ORIGIN, PRIVACY_URL, TERMS_URL } from "@/lib/brand";
import { signOutUser, useAuthStatus } from "@/lib/use-auth-status";
import { useMounted } from "@/lib/use-mounted";

/**
 * 見出しつきのまとまり（セクション）。白いカード（Card）の中に、見出し（h2）と中身を入れます。
 * aria-labelledby ＝ 「このまとまりの名前は、この id の要素（見出し）です」と読み上げソフトに伝える属性。
 * これで、読み上げソフトの利用者も、セクションごとに移動しやすくなります。
 *
 * @param id 見出しの id（ページの中で重ならない名前）
 * @param title 見出しの文字
 * @param children 中身
 */
function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <Card as="section" aria-labelledby={id}>
      <h2 id={id} className="section-title mb-3">
        {title}
      </h2>
      {children}
    </Card>
  );
}

/**
 * 概要の数字1つ分（「受験の回数　3回」など）。
 * <dt>・<dd> は「用語と、その説明」の組を表す HTML の要素で、読み上げソフトにも組として伝わります。
 * スマホ幅では「名前 …… 数字」の1行に、広い画面では「名前の下に大きな数字」にします。
 *
 * @param label 何の数字か
 * @param value 数字（単位つき）
 * @param note 数字の下に添える補足（なければ出さない）
 */
function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 rounded-md bg-bg px-4 py-3 sm:block">
      <dt className="shrink-0 text-sm text-sub">{label}</dt>
      <dd className="min-w-0 text-right sm:mt-1 sm:text-left">
        <span className="text-2xl font-bold break-words text-navy tabular-nums">{value}</span>
        {note && <span className="block text-xs break-words text-sub">{note}</span>}
      </dd>
    </div>
  );
}

/*
  模擬試験の合格ライン（600点）。数字を直接書かず、採点のルール（shared/grading.ts）から読みます。
  配点を変えたときに、ここだけ古い値のまま、ということが起きないようにするためです。
*/
const MOCK_RULE = SCORING_RULES.mock;
const PASS_LINE = MOCK_RULE.kind === "points" ? MOCK_RULE.passLine : 600;

/**
 * 画面の一番上の、あいさつと主な数字の概要。
 *
 * 受験の回数・模擬試験の最高点・解いた問題の数（のべ）を出します。
 *
 * @param stats サーバー（API の getMyStats）から受け取った成績
 */
function Overview({ stats }: { stats: MyStats }) {
  const latest = stats.attempts[0];
  // 模擬試験の最高点。記録がなければ null（Math.max に空の配列を渡すと -Infinity になるため、先に確かめる）
  const best = stats.mockTrend.length > 0 ? Math.max(...stats.mockTrend.map((p) => p.score)) : null;

  /** 最高点の下に添える文。合格ラインに届いたかを、色ではなく「◯」と文字で伝える */
  function bestNote(): string {
    if (best === null) return "まだ記録がありません";
    return best >= PASS_LINE ? `◯ 合格ライン（${PASS_LINE}点）以上` : `合格ラインは${PASS_LINE}点`;
  }

  return (
    <Card as="section" aria-labelledby="mypage-summary">
      <h2 id="mypage-summary" className="section-title">
        こんにちは
      </h2>
      <p className="mt-1 mb-4 text-sm text-sub">
        {latest
          ? "これまでの成績の、主な数字です。今日も少しずつ進めよう。"
          : "まずは1回、問題を解いてみよう。結果がここに表示されます。"}
      </p>

      <dl className="grid gap-2 sm:grid-cols-3 sm:gap-3">
        <Stat label="受験の回数" value={`${stats.attempts.length}回`} />
        <Stat label="模擬試験の最高点" value={best === null ? "—" : `${best}点`} note={bestNote()} />
        <Stat label="解いた問題の数" value={`${stats.answeredCount}問`} note="のべの数" />
      </dl>

      {!latest && (
        <div className="mt-4 flex flex-wrap gap-2">
          <LinkButton href="/mock">模擬試験を受ける</LinkButton>
          <LinkButton href="/practice" variant="secondary">
            練習する
          </LinkButton>
        </div>
      )}
    </Card>
  );
}

/**
 * マイページの中身。
 *
 * @param props.mockSets 模擬試験の回（第1回から。ID と名前だけ）。「次にやること」で、まだ受けていない回を選ぶのに使う。
 *                       ページ（サーバー側）が sets.json から作って渡す（sets.json はサーバーでしか読めないため）
 */
export function MyPageScreen({ mockSets }: { mockSets: { id: string; title: string }[] }) {
  const mounted = useMounted();
  /*
    ログイン状態は useAuthStatus（src/lib/use-auth-status.ts）で読みます。
    サーバーで HTML を作るときはログイン状態が分からないので、ブラウザで表示が始まるまでは
    "configuring"（確認中）として扱います（Header と同じ書き方）。
  */
  const rawStatus = useAuthStatus();
  const authStatus = mounted ? rawStatus : "configuring";
  const signedIn = authStatus === "authenticated";
  const router = useRouter();

  /** ログアウト（スマホの見た目の行き先の一覧の行。ヘッダー・メニューのログアウトと同じ動き：終わるのを待たずにトップへ） */
  const onSignOut = () => {
    void signOutUser();
    router.push("/");
  };

  /*
    useState ＝ 部品の中で「変わる値」を覚えておくしくみ。値を変えると、画面が描き直されます。
    undefined は「読み込み中」、null は「読めなかった（エラー）」を表します。
  */
  const [stats, setStats] = useState<MyStats | null | undefined>(undefined);
  const [error, setError] = useState("");
  // 解いている途中の回（2026-12-06）。読めなかったときは空のまま（成績の表示は止めない）
  const [inProgress, setInProgress] = useState<InProgressItem[]>([]);

  /*
    ログインしていれば、成績を読む。
    useEffect ＝ 画面を表示したあとに動かす処理。[signedIn] が変わったときにも、もう一度動きます。
    cancelled は、読み込みの途中で画面を離れた（またはログアウトした）ときに、
    古い結果で画面を書き換えないための目印です。
  */
  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    fetchMyStats()
      .then((s) => {
        if (!cancelled) setStats(s);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setStats(null);
        setError((e as Error).message);
      });
    listInProgressSessions()
      .then((items) => {
        if (!cancelled) setInProgress(items);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  /*
    1) 受験日は、ログイン状態にかかわらず出す（部品の中で、ゲストは localStorage、ログイン中はサーバーを読む）。
    variant="card" の ExamCountdown は、自分で section と見出し（h2「受験日」）を持っているので、
    ここでは Section で囲まない（囲むと「受験日」の見出しが二重になるため）。
  */
  const countdown = <ExamCountdown variant="card" />;

  if (authStatus === "configuring") return <p className="text-sub">読み込んでいます…</p>;

  if (authStatus === "unauthenticated") {
    return (
      // space-y-6 ＝ 中のまとまりどうしの間を、そろえて空ける（まとまりごとに mb を書かずに済む）
      <div className="space-y-6">
        {countdown}
        <Notice kind="info" title="ログインすると、成績を振り返れます" data-testid="mypage-login">
          <p className="mb-3 text-sm">
            受験の履歴や、得点の推移・間違えた問題などを、このマイページで確かめられます。登録は無料です。
          </p>
          <LinkButton href="/login?next=/mypage">ログイン・新規登録</LinkButton>
        </Notice>
        {/* 学習日記（M15）。ゲストには「ログインすると書けます」の案内だけが出る */}
        <StudyDiarySection exam="fe" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/*
        スマホ・タブレットの見た目のときだけの、いちばん上のまとまり（2026-12-06 開発者の依頼「note のマイページの雰囲気に」。
        docs/design/brand.md の 10章）。丸い印の行・丸い枠のボタン2つ・連続学習日数の数字の行。
        hidden mob:block ＝ PC の見た目では出さない（PC は今の形のまま）。
        丸い印には、人のアイコンを出す（このページは、メールアドレスや表示名を読んでいないので、新しく読みには行かない）。
      */}
      <div className="hidden space-y-4 mob:block" data-testid="mypage-mobile-top">
        <ProfileHeader name="マイページ" sub="ログインしています" />
        <PillLinks
          items={[
            { href: `${PORTAL_ORIGIN}/mypage/account`, label: "アカウントの設定", icon: "gear" },
            { href: "#display", label: "表示の設定", icon: "display" },
          ]}
        />
        <StudyStreak variant="row" />
      </div>

      {/* 0) あいさつと概要。成績が届くまでは、読み込み中の文を出す */}
      {stats ? <Overview stats={stats} /> : stats === undefined && <p className="text-sub">成績を読み込んでいます…</p>}

      {/* 0.2) 解いている途中の回（2026-12-06）。押すと、その回の「続きから再開」の画面へ */}
      {inProgress.length > 0 && (
        <Section id="mypage-in-progress-title" title="解いている途中">
          <InProgressList items={inProgress} />
        </Section>
      )}

      {/* 0.3) 次にやること（2026-11-27）。成績から決めるので、成績が読めたときだけ */}
      {stats && <NextActions stats={stats} mockSets={mockSets} />}

      {stats === null && (
        <Notice kind="error" title="成績を読み込めませんでした">
          <p className="text-sm">
            時間をおいて、もう一度開いてください。{error && `（${error}）`}
          </p>
        </Notice>
      )}

      {/*
        連続学習日数（M11）。成績とは別に読むので、成績が読めなかったときも出す。
        スマホ・タブレットの見た目では、上の数字の行（variant="row"）で出すので、カードは隠す（mob:hidden）。
      */}
      <div className="mob:hidden">
        <StudyStreak variant="card" />
      </div>

      {countdown}

      {stats && (
        <>
          {/*
            1.5) 1問ずつの記録（2026-11-30）。下の「分野別・難易度別の正答率」「間違えた問題」は、模擬試験・練習・1問ずつの
            すべての解答を合わせたもの。こちらは1問ずつの解答だけで、解き直しのボタンもここに置く
          */}
          <Section id="mypage-single" title="1問ずつの記録">
            <SingleRecordSection single={stats.single} />
          </Section>

          {/* 苦手と間違い（次の勉強に役立つもの）を先に、記録（履歴・推移）をあとに（ファイルの先頭の説明） */}
          <Section id="mypage-weakness" title="分野別・難易度別の正答率">
            <WeaknessTable bySubCategory={stats.bySubCategory} byDifficulty={stats.byDifficulty} />
          </Section>

          <Section id="mypage-wrong" title="間違えた問題">
            <WrongList wrong={stats.wrong} />
          </Section>

          <Section id="mypage-history" title="受験の履歴">
            <AttemptHistory attempts={stats.attempts} />
          </Section>

          <Section id="mypage-trend" title="模擬試験の得点の推移">
            <ScoreTrendChart points={stats.mockTrend} />
          </Section>
        </>
      )}

      {/*
        5.5) 学習日記（M15）。開発者の決定（2026-11-21）で、これまでの並び（受験日・履歴など）を崩さないよう、
        成績の項目のいちばん下に置く。結果画面の「日記に書く」からは #study-diary で、ここまで直接動く。
        連続学習日数と同じく成績とは別に読むので、成績が読めなかったときも出す（stats の中には入れない）。
      */}
      <StudyDiarySection exam="fe" />

      {/* 表示の設定（明るい／暗い・スマートフォン｜PC）。このサイトで選ぶ（packages/ui/src/DisplaySettingsSection.tsx） */}
      <DisplaySettingsSection />

      {/*
        5.8) アカウントの設定（2026-11-29 docs/spec/10-multi-exam.md 9-11）。パスワードと登録メールアドレスの変更は、
        3つのサイトで共通のアカウント（同じ Cognito）なので、入口のサイトの1か所（/mypage/account）にだけ画面を置き、ここからリンクする。
        別のサイトなので、Next.js の Link ではなく、ふつうの <a> と絶対 URL（PORTAL_ORIGIN は src/lib/brand.ts）にする。
        ログインの記録（cookie）は *.study-shiken.com で共有しているので、移った先でもログインしたままになる。
        成績が読めなかったときも変えられるように、退会と同じく stats の中には入れない。
      */}
      {/*
        スマホ・タブレットの見た目のときだけの、行き先の一覧（note のマイページの下の「＞」の行の形。2026-12-06）。
        今あるページ・場所へのリンクだけを並べる（新しい機能は作らない）。1つめは学習、2つめはアカウントとサイトの案内。
        ページのいちばん下がタブバーに隠れないよう、body の下の余白は packages/ui/src/mobile.css で取っている。
      */}
      <div className="hidden mob:block" data-testid="mypage-mobile-links">
        <LinkList
          label="マイページの行き先"
          groups={[
            [
              { href: singleHref({ tab: "retry" }), label: "間違えた問題を解き直す", icon: "retry" },
              { href: "#mypage-history", label: "受験の履歴", icon: "history" },
              { href: "#study-diary-title", label: "学習日記", icon: "doc" }, // 日記の欄の見出しの id（StudyDiarySection.tsx の HEADING_ID）
            ],
            [
              { href: `${PORTAL_ORIGIN}/mypage/account`, label: "アカウントの設定", icon: "gear" },
              { href: "#display", label: "表示の設定", icon: "display" },
              { href: "/about", label: "運営者について", icon: "info" },
              { href: TERMS_URL, label: "利用規約", icon: "doc" },
              { href: PRIVACY_URL, label: "プライバシーポリシー", icon: "lock" },
              {
                label: "ログアウト",
                action: (
                  <button type="button" onClick={onSignOut} className={`${LINK_ROW} focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel`}>
                    <Icon name="logout" size={22} className="text-sub" />
                    <span className="min-w-0 flex-1">ログアウト</span>
                  </button>
                ),
              },
            ],
          ]}
        />
      </div>

      {/* mob:hidden ＝ スマホ・タブレットの見た目では、上の行き先の一覧に「アカウントの設定」があるので隠す（見出しは PC のまま） */}
      <section aria-labelledby="mypage-account" className="border-t border-line pt-6 text-sm mob:hidden">
        <h2 id="mypage-account" className="mb-1 font-bold text-sub">
          アカウントの設定
        </h2>
        <p className="mb-1 text-sub">パスワードと登録メールアドレスは、スタディしけんの入口のサイトで変えられます（AWS AI プラクティショナーと共通）。</p>
        <a
          href={`${PORTAL_ORIGIN}/mypage/account`}
          className="inline-flex min-h-11 items-center text-navy underline underline-offset-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
        >
          アカウントの設定へ
        </a>
      </section>

      {/*
        6) 退会（M6）。間違えて押されないよう、カードにもボタンにもせず、一番下に小さな文字のリンクで置く。
        リンク先（/mypage/delete）で注意を読んでから、もう一度確かめて退会する流れにしている。
        成績が読めなかったときも退会はできるように、stats の中には入れない。
      */}
      <section aria-labelledby="mypage-delete" className="border-t border-line pt-6 text-sm">
        <h2 id="mypage-delete" className="mb-1 font-bold text-sub">
          退会
        </h2>
        <p className="mb-1 text-sub">アカウントと学習の記録を消して、退会できます。</p>
        <Link
          href="/mypage/delete"
          className="inline-flex min-h-11 items-center text-navy underline underline-offset-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
        >
          退会の手続きへ
        </Link>
      </section>
    </div>
  );
}
