/*
  ================================================================
  ホームのいちばん上の「あなたの欄」（2026-12-06 開発者の依頼「ホームがホームっぽくないので、
  ログインしていれば いま取り組んでいる試験、ログアウトであればログインや登録を促す」）
  ================================================================
  各サイトのトップのヒーローのすぐ下に置く、3つの形の部品です（docs/design/brand.md の 11章）。
    HomeSkeleton    … ログインの状態を確かめている間の、控えめな骨組み（どちらの形ともつかない灰色の帯）
    HomeGuestPanel  … ログインしていないとき：登録すると何ができるかと、「無料で登録」「ログイン」「先に問題を解いてみる」
    HomeMemberPanel … ログインしているとき：あいさつと、中身（いま取り組んでいる試験・続きから・次にやること。中身は各サイトが作る）

  ■ 人ごとの中身は、ブラウザで読む（キャッシュに入れない）
    トップのページは、だれが見ても同じ HTML を作ってキャッシュしています（"use cache" やプリレンダリング）。
    ここに人ごとのデータを入れると、ある人の記録が、別の人に見えてしまうおそれがあります。
    そこで、ログインの状態と記録は、各サイトの "use client" の部品が、ページを開いたあとにブラウザから API に聞き、
    その答えに合わせて、この3つの部品のどれかを出します（サーバーで作る HTML には、いつも HomeSkeleton が入る）。

  ■ 骨組みの高さ
    骨組みと本物の欄の高さが大きく違うと、読み込みのあとで下の中身がずれて見えます。
    そこで骨組みは、ログインしていないときの欄とだいたい同じ高さ（約 13rem）にしています。

  このファイルの部品は状態を持たないので、サーバーでもブラウザでも使えます。
*/

import Link from "next/link";
import type { ReactNode } from "react";

import { buttonClass } from "./Button";
import { Icon, type IconName } from "./icons";

/** 欄の外枠の見た目（白い面・角の丸み・影。暗い表示では mobile.css で紙の色になる） */
const PANEL = "home-panel-slot ui-card mb-10 rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6";

/**
 * ログインの状態を確かめている間の骨組み。
 * 読み上げでは「読み込んでいます」とだけ伝え、灰色の帯は読ませない。
 */
export function HomeSkeleton() {
  return (
    <section aria-busy="true" aria-label="あなたの学習の状況を読み込んでいます" data-testid="home-skeleton" className={`${PANEL} min-h-52`}>
      <div aria-hidden="true" className="animate-pulse space-y-4 motion-reduce:animate-none">
        <div className="h-5 w-2/5 rounded-full bg-line/70" />
        <div className="h-4 w-4/5 rounded-full bg-line/50" />
        <div className="h-4 w-3/5 rounded-full bg-line/50" />
        <div className="flex gap-3 pt-2">
          <div className="h-11 w-32 rounded-xl bg-line/60" />
          <div className="h-11 w-28 rounded-xl bg-line/40" />
        </div>
      </div>
    </section>
  );
}

/** 登録するとできることの1行 */
type Benefit = { icon: IconName; text: ReactNode };

/** 登録するとできること（全サイトで同じ。アカウントのない共通テストのサイトでは使わない） */
const BENEFITS: Benefit[] = [
  { icon: "history", text: "解いた記録と正答率が残る" },
  { icon: "practice", text: "苦手な分野が分かり、間違えた問題を解き直せる" },
  { icon: "grid", text: "1つのアカウントで、全部の試験を使える" },
];

/**
 * ログインしていないときの欄（登録とログインをすすめる）。
 *
 * @param props.registerHref 「無料で登録」の移動先（このサイトの /signup など）
 * @param props.loginHref 「ログイン」の移動先
 * @param props.startHref 「先に問題を解いてみる」の移動先（ログインなしで解ける回など）
 * @param props.startLabel そのリンクの文字（省略すると「先に問題を解いてみる」）
 *
 * ■ 「登録しなくても解ける」の案内は、この欄では言わない（2026-12-06 開発者の決定）
 *   前は、この欄にも「登録しなくても、すぐに解き始められます」の文と「登録せずに解く」のリンクがあり、
 *   ヒーローの札・ボタンの下の文とあわせて、同じ案内が3か所に出ていました。案内は、いちばん目立つヒーローの
 *   札かボタン（各サイトのトップ）の1か所だけにし、ここでは「登録」の言葉を使わずに、すぐ解ける所へのリンクだけを置きます。
 */
export function HomeGuestPanel({
  registerHref,
  loginHref,
  startHref,
  startLabel = "先に問題を解いてみる",
}: {
  registerHref: string;
  loginHref: string;
  startHref: string;
  startLabel?: string;
}) {
  return (
    <section aria-labelledby="home-guest-title" data-testid="home-guest" className={PANEL}>
      <h2 id="home-guest-title" className="section-title">
        無料で登録すると、もっと続けやすく
      </h2>
      <ul className="mt-4 space-y-2.5">
        {BENEFITS.map((b) => (
          <li key={b.icon} className="flex items-start gap-2.5 leading-relaxed">
            <Icon name={b.icon} size={20} className="mt-0.5 shrink-0 text-brand-accent-ink" />
            <span>{b.text}</span>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        {/* next/link の Link は、https:// で始まるほかのサイトの URL（入口の登録の画面など）も、ふつうのリンクとして開ける */}
        <Link href={registerHref} className={buttonClass("primary", "md")} data-testid="home-guest-register">
          無料で登録
        </Link>
        <Link href={loginHref} className={buttonClass("secondary", "md")} data-testid="home-guest-login">
          ログイン
        </Link>
        <Link
          href={startHref}
          className="inline-flex min-h-11 items-center gap-0.5 font-bold text-navy underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
          data-testid="home-guest-start"
        >
          {startLabel}
          <Icon name="chevron" size={18} />
        </Link>
      </div>
    </section>
  );
}

/**
 * ログインしているときの欄の外枠（あいさつと、中身）。
 *
 * @param props.greeting あいさつ（省略すると「おかえりなさい」）
 * @param props.sub あいさつの下の小さな行（例：連続学習 4日・今日はまだ）
 * @param props.children 中身（いま取り組んでいる試験・続きから・次にやること。各サイトが作る）
 * @param props.testId テストの目印（省略すると home-member）
 */
export function HomeMemberPanel({
  greeting = "おかえりなさい",
  sub,
  children,
  testId = "home-member",
}: {
  greeting?: ReactNode;
  sub?: ReactNode;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <section aria-labelledby="home-member-title" data-testid={testId} className={PANEL}>
      <h2 id="home-member-title" className="section-title">
        {greeting}
      </h2>
      {sub && <div className="mt-2 text-sm text-sub">{sub}</div>}
      <div className="mt-4">{children}</div>
    </section>
  );
}
