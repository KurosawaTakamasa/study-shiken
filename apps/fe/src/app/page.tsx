/*
  ================================================================
  トップページ（/）
  ================================================================
  はじめて来た人に「何ができるサイトか」「すべて無料で使えること」を伝え、
  すぐに問題を解き始められるようにするページです。上から順に、次のまとまりを並べます。

    1. 名前と一言の説明、主な操作（まだ解いていない最初の模擬試験の回・練習）。
       2026-12-01 から、説明の下に「無料・登録なしで解ける・全問解説つき・模擬試験 全◯回」の札を並べる
    2. 連続学習日数、今日のおすすめ問題（M11）、受験日のカウントダウン
    3. 3つの出題モード（模擬試験・練習・1問ずつ）と、使い方（ログインが要るか）。
       2026-12-01 から、タブ（共通の部品 Tabs）で1つの場所に切り替えて出す（下の「出題の入口のタブ」）。
       「1問ずつ」のタブでは、ゲストに、ログインなしで解ける今日のおすすめの1問（/daily）を先に案内する
    4. このサイトの特長
    5. 擬似言語を動かすページ（/playground）への案内
    6. 解説記事への案内
    6-2. 科目Bの試験の概要と、よくある質問（2026-11-29 の SEO の対策。src/lib/faq.ts）
    7. 開発中だけ：問題のプレビュー画面へのリンク
    （2026-11-16 に有料プランをやめたので、「料金の案内」のまとまりは外した）

  ■ サーバーで作る部分と、ブラウザで動く部分
    このページの文章は、だれが見ても同じなので、サーバーで HTML を作ります（サーバーコンポーネント）。
    連続学習日数（StudyStreak）・今日のおすすめ問題（DailyQuestionCard）・カウントダウン（ExamCountdown）だけは、
    ログイン状態・今日の日付などを読むため、
    ブラウザで動く部品（"use client"）です。サーバーコンポーネントの中に、そのまま置くことができます。

  ■ ログインが要るかどうかについて
    ここに書く「ログインしなくても解ける」などは案内のための文章です。
    実際に使えるかどうかは、サーバー側（API）がログインの印を確かめて決めます。
*/

import Link from "next/link";
import type { ReactNode } from "react";

import { getNode, isLive } from "@study-shiken/roadmap/nodes";
import { CoverageChip, CoverageNote } from "@study-shiken/ui/CoverageBadge";
import type { ArtKind } from "@study-shiken/ui/ExamArt";
import { HSCROLL, HSCROLL_ITEM, Thumb } from "@study-shiken/ui/MobileParts";
import { Tabs, type TabItem } from "@study-shiken/ui/Tabs";

import { DailyQuestionCard } from "@/components/daily/DailyQuestionCard";
import { GuestOnly } from "@/components/GuestOnly";
import { HomeWelcome } from "@/components/home/HomeWelcome";
import { JsonLd } from "@/components/JsonLd";
import { ExamCountdown } from "@/components/mypage/ExamCountdown";
import { StudyStreak } from "@/components/mypage/StudyStreak";
import { NextMockButton } from "@/components/sets/NextMockButton";
import { LinkButton } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { ARTICLES } from "@/lib/articles";
import { FAQ, KAMOKU_B_FACTS } from "@/lib/faq";
import { APP_NAME, FULL_NAME, OG_TITLE, SEO_HOME_DESCRIPTION, SITE_NAME, SITE_ORIGIN, TAGLINE } from "@/lib/brand";
import { OG_IMAGE_ALT, OG_IMAGE_SIZE, ORGANIZATION, SITE_OG_IMAGE_PATH, SITE_TWITTER_IMAGE_PATH, faqJsonLd } from "@/lib/seo";
import { getSetsByMode } from "@/lib/sets";
import { SUB_CATEGORY_LABELS, type SubCategory } from "@/types/question";
import { singleHref } from "../../shared/single-query";

/**
 * 基本情報の「対応」の札（2026-12-06。docs/spec/20-glossary-badge-gauge.md の H-2）。
 * 札の文・注・確認日・出典は、入口のカードと同じ1か所（packages/roadmap/src/nodes.ts の coverage）から読む。
 */
const FE_NODE = getNode("fe");
const FE_COVERAGE = FE_NODE && isLive(FE_NODE) ? FE_NODE.coverage : undefined;

// ---------------------------------------------------------------
// ページに出す内容（データ）
// ---------------------------------------------------------------
/*
  文章を配列にまとめておき、下の画面の部分では map で並べるだけにします。
  文章を直したいときに、HTML の形を気にせず、ここだけを見ればよいようにするためです。
*/

/** 出題モード1つ分の説明 */
type Mode = {
  /** タブの ID（英数字。テストの目印にも使う） */
  id: "mock" | "practice" | "single";
  /** 一覧の画面の URL */
  href: string;
  /** モードの名前 */
  title: string;
  /** どんなモードか */
  text: string;
  /** 使い方の説明（ログインが要るかどうか） */
  note: string;
};

/** 3つの出題モード（docs/spec/03-features.md 3章） */
const MODES: Mode[] = [
  {
    id: "mock",
    href: "/mock",
    title: "模擬試験",
    text: "本番と同じ20問・100分で、1000点満点の目安の得点を出します。",
    note: "全回無料。第1〜3回はログインしなくても解けます（第4回からは無料の会員登録で）。",
  },
  {
    id: "practice",
    href: "/practice",
    title: "練習",
    text: "5問だけの短いセットで、すきま時間に練習できます。",
    note: "全回無料。第1〜5回はログインしなくても解けます（第6回からは無料の会員登録で）。",
  },
  {
    id: "single",
    href: "/single",
    title: "1問ずつ",
    text: "分野と難易度を選んで、1問ずつ解いてすぐに解説を読めます。",
    note: "解いた記録を残すので、無料の会員登録をして使います。",
  },
];

/** 出題の入口のタブで、回の一覧から先に見せる数（全部並べると長くなるので、最初の数件だけ。残りは一覧のページで） */
const PREVIEW_COUNT = 4;

/**
 * 「1問ずつ」のタブで、先に見せる細かい分野（科目Bでよく出る分野から。押すと、その分野を選んだ状態で /single が開く）。
 * どれを並べても使い方は同じなので、アルゴリズムの代表的なものと、セキュリティを1つ入れている
 */
const SINGLE_PREVIEW_SUBS: readonly SubCategory[] = ["array", "recursion", "search", "auth"];

/*
  このサイトの特長（実装済みの機能だけを書く。問題数のような約束になる数字は書かない）。

  ■ 4つに絞った理由（2026-11-27 の使いやすさの改善 B）
    以前は10個並べていて、スマホ幅ではこのまとまりだけで画面4つ分ほどの長さがあり、
    下の「擬似言語を動かす」「解説記事」までたどり着きにくくなっていました。
    また、半分ほどは同じページのほかの場所と同じことを言っていました。
    そこで、ほかの場所に書いていない「解くときにうれしいこと」だけを残します。外したものと、その理由：
      ・毎日1問、今日のおすすめ問題 … すぐ上に「今日のおすすめ問題」のカードそのものがある
      ・すべて無料 … いちばん上の説明と、出題モードのカード（「全回無料。第1〜3回は…」）に書いてある
      ・擬似言語をブラウザで動かせる／Python から擬似言語に変換 … すぐ下の「擬似言語を動かしてみる」に書いてある
      ・結果を SNS でシェア … 結果の画面で目に入るので、解く前に知らなくても困らない
      ・問題は順次追加 … 約束のように読めるうえ、使い方の助けにならない
*/
const FEATURES: { title: string; text: string }[] = [
  {
    title: "本番の CBT に近い画面",
    text: "問題番号の一覧、見直しのチェック、残り時間、文字の大きさの変更など、本番に近い操作で練習できます。",
  },
  {
    title: "全問に詳しい解説",
    text: "正解だけでなく、出題のねらいと、選択肢ごとの解説も読めます。アルゴリズムの問題のほとんどには、変数の値の移り変わりを表にした「トレース表」も付いています。",
  },
  {
    title: "苦手分野が分かるマイページ",
    text: "分野別・難易度別の正答率で苦手が一目で分かり、間違えた問題だけを解き直せます（無料の会員登録をして使います）。",
  },
  {
    title: "途中で閉じても続きから",
    text: "解答の途中で画面を閉じても、続きから再開できます。",
  },
];

// ---------------------------------------------------------------
// 画面
// ---------------------------------------------------------------

/*
  トップページの正規の URL と SNS カード（src/lib/seo.ts）。題名と説明は、ルートのレイアウト（layout.tsx）の
  title.default・description（検索向けのもの）がそのまま使われます。
  openGraph に url: "/" を入れると layout.tsx の openGraph は浅い合成で置き換わるため、画像もここで指定します。
*/
export const metadata = {
  /*
    トップの正規の URL は、サイトの住所をそのまま使う（2026-12-21。docs/spec/23-path-migration.md）。
    "/" のままだと metadataBase とつないで「…/fe/」（最後に / あり）になり、Next.js がその住所を「/fe」へ転送するので、
    正規の URL が転送先を指す形になってしまう。
  */
  alternates: { canonical: SITE_ORIGIN },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "ja_JP",
    url: SITE_ORIGIN,
    title: OG_TITLE,
    description: TAGLINE,
    images: [{ url: SITE_OG_IMAGE_PATH, ...OG_IMAGE_SIZE, alt: OG_IMAGE_ALT }],
  },
  twitter: {
    card: "summary_large_image",
    title: OG_TITLE,
    description: TAGLINE,
    images: [{ url: SITE_TWITTER_IMAGE_PATH, ...OG_IMAGE_SIZE, alt: OG_IMAGE_ALT }],
  },
};

/**
 * 構造化データ（src/components/JsonLd.tsx）。
 * WebSite ＝ 「このサイトの名前と URL」。Google が検索結果に出すサイトの名前に使います。
 * alternateName は別の呼び方（アプリの名前を含めた長い名前）。
 *
 * ■ @id と publisher（2026-11-29 SEO の点検で足した）
 *   @id は「この WebSite の名札」（src/lib/seo.ts の ORGANIZATION の説明と同じ考え方）。
 *   publisher（発行者）には、運営者の @id だけを書きます。同じ @id の Organization（下の3つ目）が同じページにあるので、
 *   検索エンジンは「このサイトを出しているのは、スタディしけん全体の運営者」とつなげて読めます。
 */
const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_ORIGIN}/#website`,
  name: SITE_NAME,
  alternateName: FULL_NAME,
  url: SITE_ORIGIN, // 最後に / を付けない（/fe/ は /fe へ転送されるため。2026-12-21）
  inLanguage: "ja",
  description: SEO_HOME_DESCRIPTION,
  publisher: { "@id": ORGANIZATION["@id"] },
};

/**
 * 構造化データ（2つ目）。WebApplication ＝「ブラウザで使うアプリ」であることを伝える schema.org の型です。
 * 2026-11-16 にすべて無料にしたので、offers の price: "0" と isAccessibleForFree で「無料で使える」ことを伝えます。
 * 検索エンジンが、検索結果の説明に「無料」を出すときの手がかりになります（必ず出るわけではない）。
 * 擬似言語のページ（src/app/playground/page.tsx）と同じ書き方です。値は、このファイルに書いた決まった文字だけです。
 */
const WEBAPP_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: FULL_NAME,
  url: SITE_ORIGIN, // 最後に / を付けない（/fe/ は /fe へ転送されるため。2026-12-21）
  applicationCategory: "EducationalApplication",
  operatingSystem: "Web",
  inLanguage: "ja",
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: "0", priceCurrency: "JPY" },
  description: SEO_HOME_DESCRIPTION,
  // 運営者は、どのページでも同じものを使う（src/lib/seo.ts の ORGANIZATION）
  provider: ORGANIZATION,
};

/**
 * 構造化データ（3つ目）。Organization ＝「このサイトの運営者」。名前・URL・ロゴを、トップページで1回だけ伝えます。
 * 中身は src/lib/seo.ts の ORGANIZATION（ほかのページの provider・author・publisher と同じもの）です。
 * "@context" は「schema.org の言葉で書いています」という印で、ページに出す JSON-LD ごとに1つ要ります。
 */
const ORGANIZATION_JSON_LD = { "@context": "https://schema.org", ...ORGANIZATION };

/**
 * 出題の入口のタブ（2026-12-01 UI の見直し。参考：過去問道場の「試験回を指定／分野を指定／模擬試験形式」のタブ）。
 *
 * 以前は3つのモードのカードを横に並べ、それぞれのボタンから一覧のページへ進む形でした。
 * タブにすると、トップページの中で「どの回から解くか」まで選べ、ページを1つ減らして解き始められます。
 * タブの部品（Tabs）は、選んでいないパネルも HTML に入れておく（hidden で隠すだけ）ので、
 * 検索エンジンは3つのパネルの文章とリンクをすべて読めます（モードの名前の h3 も残している）。
 * 各パネル：短い説明 → 回の一覧の最初の数件（リンク）→ 一覧のページへの大きなボタン。
 * 一覧のページ（/mock・/practice・/single）の URL は今までどおりです。
 *
 * @returns Tabs に渡すタブの一覧
 */
function modeTabs(): TabItem[] {
  // 回の ID と名前だけを使う（問題の ID などは、このページでは使わない）
  const mocks = getSetsByMode("mock");
  const practices = getSetsByMode("practice");
  const linkClass = "text-navy underline underline-offset-4 hover:no-underline";

  /*
    ログインが要るリンクに添える印（2026-12-01 の UI の点検）。
    「1問ずつ」のリンクは、押してから「ログインすると使えます」と分かると、ゲストには行き止まりに感じられます。
    押す前に分かるよう、ゲストにだけ小さな印を出します（ログインしている人には要らない文なので GuestOnly で囲む）。
    使ってよいかの判定は、これまでどおりサーバー側で行います（この印は案内だけ）。
  */
  const loginMark = (
    <GuestOnly>
      <span className="ml-1 shrink-0 rounded border border-line px-1.5 py-0.5 text-xs text-sub">無料登録で使えます</span>
    </GuestOnly>
  );

  /**
   * 回・分野のリンクの並び（PC の見た目では、広い画面で2列の文字のリンク）。
   * needsLogin が true の項目には、上の「無料登録で使えます」の印を付ける。
   *
   * スマホ・タブレットの見た目のときは、サムネイル（mark）のある並び（模擬試験・練習の回）を、
   * サムネイルつきのカードが横に流れる形にする（HSCROLL・Thumb。2026-12-06 開発者の依頼「note のアプリのような雰囲気に」。
   * docs/design/brand.md の 10章）。カードを別に作らず、同じリンクの見た目だけを変えるので、
   * リンクの数・名前（読み上げソフトやテストが見るもの）は変わらない。サムネイルは飾り（aria-hidden）で、リンクの名前に入らない。
   */
  const linkList = (
    items: { href: string; label: string; needsLogin?: boolean; mark?: string; caption?: string; kind?: ArtKind; seed?: number }[],
    label: string,
  ) => {
    const thumbs = items.length > 0 && items.every((it) => it.mark);
    return (
      <ul aria-label={label} className={`mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2 ${thumbs ? HSCROLL : ""}`}>
        {items.map((it) => (
          <li key={it.href} className={`flex items-center gap-2 ${thumbs ? `${HSCROLL_ITEM} mob:flex-col mob:items-stretch` : ""}`}>
            {/* 飾りの記号なので、読み上げソフトには読ませない（aria-hidden） */}
            <span aria-hidden="true" className={`text-sub ${thumbs ? "mob:hidden" : ""}`}>
              ›
            </span>
            <Link href={it.href} className={`${linkClass} py-1 ${thumbs ? "mob:block mob:font-bold mob:text-ink mob:no-underline" : ""}`}>
              {/* 絵柄：基本情報のモチーフ（流れ図）と、種類ごとの模様（模擬試験は点、練習は斜めの線。packages/ui/src/ExamArt.tsx） */}
              {thumbs && (
                <Thumb mark={it.mark} caption={it.caption} art="fe" kind={it.kind} seed={it.seed} className="mb-2 hidden aspect-[16/10] w-full mob:flex" />
              )}
              {it.label}
            </Link>
            {it.needsLogin && loginMark}
          </li>
        ))}
      </ul>
    );
  };

  /**
   * パネル1つ分の中身（説明・リンクの並び・大きなボタン）。
   * lead はパネルの先頭に置く案内（省略できる）。buttonNote は大きなボタンの横に添える印（省略できる）
   */
  const panel = (m: Mode, links: ReactNode, button: string, lead?: ReactNode, buttonNote?: ReactNode) => (
    <Card>
      {lead}
      <h3 className="font-bold text-navy">{m.title}</h3>
      <p className="mt-1">{m.text}</p>
      <p className="mt-2 text-sm text-sub">{m.note}</p>
      {links}
      {/* 大きなボタン。スマホでは幅いっぱいにして押しやすくする */}
      <LinkButton href={m.href} size="lg" className="mt-5 w-full sm:w-auto sm:min-w-60" data-testid={`home-mode-${m.id}`}>
        {button}
      </LinkButton>
      {buttonNote}
    </Card>
  );

  const [mock, practice, single] = MODES;
  return [
    {
      id: mock.id,
      label: mock.title,
      content: panel(
        mock,
        linkList(
          mocks.slice(0, PREVIEW_COUNT).map((s, i) => ({
            href: `/sets/${s.id}`,
            label: s.title,
            mark: String(i + 1).padStart(2, "0"),
            caption: "模擬試験",
            kind: "mock" as const,
            seed: i + 1,
          })),
          "模擬試験の回",
        ),
        `模擬試験の一覧へ（全${mocks.length}回）`,
      ),
    },
    {
      id: practice.id,
      label: practice.title,
      content: panel(
        practice,
        linkList(
          practices.slice(0, PREVIEW_COUNT).map((s, i) => ({
            href: `/sets/${s.id}`,
            label: s.title,
            mark: String(i + 1).padStart(2, "0"),
            caption: "練習",
            kind: "practice" as const,
            seed: i + 1,
          })),
          "練習の回",
        ),
        `練習の一覧へ（全${practices.length}回）`,
      ),
    },
    {
      id: single.id,
      label: single.title,
      content: panel(
        single,
        linkList(
          [
            ...SINGLE_PREVIEW_SUBS.map((sub) => ({
              href: singleHref({ sub }),
              label: `${SUB_CATEGORY_LABELS[sub]}の問題`,
              needsLogin: true,
            })),
            { href: singleHref({ tab: "retry" }), label: "間違えた問題を解き直す", needsLogin: true },
          ],
          "分野を選んで解く",
        ),
        "1問ずつを始める",
        /*
          パネルの先頭：ゲストへの「今日のおすすめ問題」の案内（2026-12-01 の UI の点検）。
          1問ずつモードは記録を残すのでログインが要りますが、/daily の1問はログインしなくても解けます。
          ゲストが「1問ずつ」のタブを開いて行き止まりにならないよう、すぐ解ける1問を先に案内します。
          （ゲストにも1問ずつを開くかどうかは、開発者が決めること。ここでは開かない）
        */
        <GuestOnly>
          <p className="mb-4 rounded border border-line bg-bg px-3 py-2 text-sm">
            ログインしなくても、
            <Link href="/daily" className={linkClass} data-testid="home-single-daily">
              今日のおすすめの1問
            </Link>
            は解けます。
          </p>
        </GuestOnly>,
        <GuestOnly>
          <p className="mt-2 text-sm text-sub">1問ずつは、無料登録（ログイン）をして使えます。</p>
        </GuestOnly>,
      ),
    },
  ];
}

/**
 * トップページ。
 * Next.js では、app/page.tsx が default export する部品が「/」の画面になります。
 *
 * @returns トップページの画面
 */
export default function Home() {
  // 本番かどうか（/preview は本番では 404 なので、リンクも出さない）
  const isDev = process.env.NODE_ENV !== "production";

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 sm:py-14">
      <JsonLd data={WEBSITE_JSON_LD} />
      <JsonLd data={WEBAPP_JSON_LD} />
      <JsonLd data={ORGANIZATION_JSON_LD} />
      <JsonLd data={faqJsonLd(FAQ)} />
      {/* 1. 名前・一言の説明・主な操作 */}
      {/*
        見出しは「スタディしけん｜基本情報技術者試験科目B模試」。
        スマホ幅では1行に入らず、「基本情報技術／者試験…」のように言葉の途中で折り返してしまうので、
        サイト名（小さく）とアプリ名を2行に分ける。
      */}
      {/* トップのいちばん上の枠（ヒーロー）。白からごく薄い紺へ変わる枠に、大きめの見出し（packages/ui/src/Card.tsx の PageHeader。2026-12-05 docs/design/brand.md） */}
      {/*
        home-top ＝ ヒーローと「あなたの欄」を包む箱。ログインしている人には、欄をヒーローより上に出し、
        ヒーローは題名と memberLead の一文だけにする（札・ボタン・注記は出さない。packages/ui/src/mobile.css の 7章。2026-12-06）
      */}
      <div className="home-top">
        <PageHeader
          variant="hero"
          memberLead="今日も、続きから進めましょう。"
          // 右に、基本情報のモチーフ（流れ図と擬似言語の行）をうすく重ねる（2026-12-06 開発者の依頼「イラストや模様を」）
          art="fe"
          title={
            <>
              {/*
                2026-12-05（ヒーローの形にしたとき）：広い画面でも2行に分け、サイト名は小さく・薄い色にする。
                ヘッダーのロゴにサイト名があるので、ここではアプリ名を主役にするため。
                「｜」は画面には出さず（sr-only ＝ 見えないが、読み上げソフトと検索エンジンには読まれる）、見出しの文は今までと同じにしている。
              */}
              <span className="block text-base text-sub sm:text-lg">
                {SITE_NAME}
                <span className="sr-only">｜</span>
              </span>
              <span className="block sm:inline">{APP_NAME}</span>
            </>
          }
          description={TAGLINE}
        >
          {/*
            このサイトの約束ごとを、最初の画面で短く伝える（2026-12-01 の UI の点検）。
            「無料か」「登録が要るか」「解説はあるか」「どれだけ解けるか」は、はじめて来た人が最初に知りたいことなので、
            ボタンの上に小さな札で並べる。回の数は sets.json から数える（回を足すと自動で増える。約束にならない数だけを書く）
          */}
          <ul aria-label="このサイトの要点" className="mb-3 flex flex-wrap gap-2 text-sm" data-testid="home-facts">
            {["無料", "登録なしで解ける", "全問解説つき", `模擬試験 全${getSetsByMode("mock").length}回`].map((f) => (
              <li key={f} className="chip">
                {f}
              </li>
            ))}
            {/* 「対応」の札（2026-12-06 H-2。文は packages/roadmap/src/nodes.ts の coverage。注・出典は「科目Bの試験の概要」の節） */}
            {FE_COVERAGE && <CoverageChip coverage={FE_COVERAGE} />}
          </ul>
          {/* スマホ幅では2つのボタンを縦に並べ（flex-col）、640px 以上で横に並べる（sm:flex-row）。横にはみ出さないようにするため */}
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            {/*
              いちばん上のボタンは「まだ解いていない最初の模擬試験の回」（2026-11-27 の改善 C。NextMockButton の説明）。
              模擬試験の回の ID と名前だけを渡す（questionIds などの使わない項目をブラウザに送らないため）
            */}
            <NextMockButton sets={getSetsByMode("mock").map((s) => ({ id: s.id, title: s.title }))} />
            <LinkButton href="/practice" variant="secondary" size="lg">
              練習から始める
            </LinkButton>
          </div>
          {/*
            「会員登録をしなくても、すぐに解き始められます。」の文は 2026-12-06 に消した（開発者の決定）。
            「登録しなくても解ける」の案内が、上の札・この文・あなたの欄の3か所に出ていたため、
            いちばん目立ち、ボタンのすぐ上にある札（「登録なしで解ける」）の1か所だけにした。
          */}
        </PageHeader>

        {/*
          1-2. あなたの欄（2026-12-06 開発者の依頼「ホームらしく」。src/components/home/HomeWelcome.tsx）。
          ログインしていれば「続きから・最近の結果・次にやること」、していなければ登録とログインの案内。
          人ごとの中身はブラウザで API から読むので、このページの HTML（キャッシュされる）には骨組みしか入らない。
          模擬試験の回は、ID と名前だけを渡す（使わない項目をブラウザに送らないため）
        */}
        <HomeWelcome mocks={getSetsByMode("mock").map((s) => ({ id: s.id, title: s.title }))} />
      </div>

      {/*
        2. 連続学習日数（03-features.md 6章）・今日のおすすめ問題（6章。M11）・受験日のカウントダウン（4-3）。
        連続日数とカウントダウンは、トップページでは1行の形（compact）で出す。
        連続日数を先に置き、すぐ下に今日のおすすめ問題を置くのは、「今日1問解くと○日連続」の案内から、
        そのまま今日の1問を解きに行けるようにして、毎日の学習のきっかけにするため
      */}
      <div className="mb-10 space-y-3">
        <StudyStreak variant="compact" />
        <DailyQuestionCard />
        <ExamCountdown variant="compact" />
      </div>

      {/* 3. 3つの出題モード（03-features.md 3章）。2026-12-01 からタブで切り替える */}
      <section aria-labelledby="home-modes" className="mb-10">
        <h2 id="home-modes" className="section-title mb-3">
          3つの出題モード
        </h2>
        {/* タブ（packages/ui/src/Tabs.tsx）。中身は上の modeTabs で作る */}
        <Tabs items={modeTabs()} label="出題の入口" />
      </section>

      {/* 4. このサイトの特長 */}
      <section aria-labelledby="home-features" className="mb-10">
        <h2 id="home-features" className="section-title mb-3">
          このサイトの特長
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <li key={f.title}>
              <Card className="h-full">
                <h3 className="font-bold">
                  {/* 飾りの記号なので、読み上げソフトには読ませない（aria-hidden） */}
                  <span aria-hidden="true" className="mr-1 text-ok">
                    ✓
                  </span>
                  {f.title}
                </h3>
                <p className="mt-1 text-sm text-sub">{f.text}</p>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      {/*
        5. 擬似言語を動かすページへの案内。
        フッターのリンクだけでは見つけにくく、検索エンジンにも「大事なページ」と伝わりにくいので、トップページからもリンクする。
      */}
      <section aria-labelledby="home-playground" className="mb-10">
        <h2 id="home-playground" className="section-title mb-3">
          擬似言語を動かしてみる
        </h2>
        <Card>
          <p>
            科目B の擬似言語で書いたプログラムを、ブラウザの中で実行できます。出力と、1行ごとの変数の値（トレース表）が見られるので、
            問題のプログラムの動きを確かめながら練習できます。Python のプログラムを、擬似言語に変換することもできます。
          </p>
          <p className="mt-2 text-sm text-sub">無料・ログインなしで、何回でも使えます。</p>
          <LinkButton href="/playground" variant="secondary" className="mt-4 w-full sm:w-auto">
            擬似言語を動かす
          </LinkButton>
        </Card>
      </section>

      {/* 6. 解説記事への案内（題名は src/lib/articles.ts から。記事を足すと、ここにも並ぶ） */}
      <section aria-labelledby="home-articles" className="mb-10">
        <h2 id="home-articles" className="section-title mb-3">
          科目Bの解説記事
        </h2>
        <Card>
          {/*
            スマホ・タブレットの見た目のときは、左に題名（2行まで）、右に小さなサムネイルの行にする
            （note のアプリの「今日のあなたに」の行の形。2026-12-06）。同じリンクの見た目だけを変える（リンクを2つ作らない）。
          */}
          <ul className="list-disc space-y-2 pl-6 mob:list-none mob:space-y-0 mob:divide-y mob:divide-line/70 mob:pl-0">
            {ARTICLES.map((a, i) => (
              <li key={a.slug}>
                <Link
                  href={`/articles/${a.slug}`}
                  className="text-navy underline underline-offset-4 hover:no-underline mob:flex mob:items-center mob:gap-4 mob:py-3 mob:font-bold mob:text-ink mob:no-underline"
                >
                  <span className="mob:line-clamp-2 mob:min-w-0 mob:flex-1 mob:leading-snug">{a.title}</span>
                  <Thumb mark={String(i + 1).padStart(2, "0")} caption="記事" art="fe" kind="article" seed={i} small className="hidden size-16 shrink-0 !p-2 mob:flex" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      {/*
        6-2. 科目Bの試験の概要と、よくある質問（2026-11-29 の SEO の対策）。
        検索する人が知りたい試験の基本を、トップページにも短く載せる（詳しくは記事 kamoku-b-overview）。
        質問は構造化データ（FAQPage）と同じ配列から出す（src/lib/faq.ts の説明）
      */}
      <section aria-labelledby="home-exam" className="mb-10">
        <h2 id="home-exam" className="section-title mb-3">
          科目Bの試験の概要
        </h2>
        <Card>
          <table className="w-full border-collapse text-left text-sm">
            <tbody>
              {KAMOKU_B_FACTS.map(([label, value]) => (
                <tr key={label}>
                  {/*
                    行の名前（「試験時間」「プログラムの書き方」など）は、折り返さず、幅は中身ぴったり（w-px）にする。
                    以前は幅を決めていた（w-32）ため、スマホで「プログラムの書き／方」のように言葉の途中で折れた。
                    右の文と上の端をそろえる（align-top）のは、文が2行になったときに名前が真ん中に浮かないように
                    （どのサイトの表とも同じ考え。packages/ui/src/table-layout.ts。2026-12-03）
                  */}
                  <th scope="row" className="w-px border border-line bg-bg px-3 py-2 align-top font-bold whitespace-nowrap">
                    {label}
                  </th>
                  <td className="border border-line px-3 py-2 align-top">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-sm text-sub">
            IPA の試験要綱などの公式資料で確かめた内容です。くわしくは
            <Link href="/articles/kamoku-b-overview" className="text-navy underline underline-offset-4 hover:no-underline">
              科目Bとは？の記事
            </Link>
            で説明しています。
          </p>
        </Card>
        {/* 「対応」の札の注・確認日・出典（ログインしていても見える場所。ヒーローの札は、ログイン中は隠れるため） */}
        {FE_COVERAGE && <CoverageNote coverage={FE_COVERAGE} className="mt-3" />}
      </section>

      <section aria-labelledby="home-faq" className="mb-10">
        <h2 id="home-faq" className="section-title mb-3">
          よくある質問
        </h2>
        <div className="space-y-3">
          {FAQ.map((item) => (
            <Card key={item.q}>
              <h3 className="font-bold text-navy">{item.q}</h3>
              <p className="mt-2">{item.a}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* 7. 開発中だけ出すリンク */}
      {isDev && (
        // Link ＝ Next.js のリンク部品。画面全体を読み込み直さずに移動できる
        <Link href="/preview" className="text-navy underline">
          問題プレビュー（開発用）
        </Link>
      )}
    </main>
  );
}
