/*
  ================================================================
  トップページ（/）
  ================================================================
  はじめて来た人に「何ができるサイトか」「すべて無料で使えること」を伝え、
  すぐに問題を解き始められるようにするページです。上から順に、次のまとまりを並べます。

    1. 名前と一言の説明、主な操作（まだ解いていない最初の模擬試験の回・練習）
    2. 連続学習日数、今日のおすすめ問題（M11）、受験日のカウントダウン
    3. 3つの出題モード（模擬試験・練習・1問ずつ）と、使い方（ログインが要るか）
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
    実際に使えるかどうかは、サーバー側（Lambda）がログイン情報を確かめて決めます。
*/

import Link from "next/link";

import { DailyQuestionCard } from "@/components/daily/DailyQuestionCard";
import { GuestOnly } from "@/components/GuestOnly";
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

// ---------------------------------------------------------------
// ページに出す内容（データ）
// ---------------------------------------------------------------
/*
  文章を配列にまとめておき、下の画面の部分では map で並べるだけにします。
  文章を直したいときに、HTML の形を気にせず、ここだけを見ればよいようにするためです。
*/

/** 出題モード1つ分の説明 */
type Mode = {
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
    href: "/mock",
    title: "模擬試験",
    text: "本番と同じ20問・100分で、1000点満点の目安の得点を出します。",
    note: "全回無料。第1〜3回はログインしなくても解けます（第4回からは無料の会員登録で）。",
  },
  {
    href: "/practice",
    title: "練習",
    text: "5問だけの短いセットで、すきま時間に練習できます。",
    note: "全回無料。第1〜5回はログインしなくても解けます（第6回からは無料の会員登録で）。",
  },
  {
    href: "/single",
    title: "1問ずつ",
    text: "分野と難易度を選んで、1問ずつ解いてすぐに解説を読めます。",
    note: "解いた記録を残すので、無料の会員登録をして使います。",
  },
];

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
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "ja_JP",
    url: "/",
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
  url: `${SITE_ORIGIN}/`,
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
  url: `${SITE_ORIGIN}/`,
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
        サイト名（小さく）とアプリ名を2行に分ける。広い画面では「｜」でつないで1行にする。
      */}
      <PageHeader
        title={
          <>
            <span className="block text-base sm:inline sm:text-3xl">
              {SITE_NAME}
              <span className="hidden sm:inline">｜</span>
            </span>
            <span className="block sm:inline">{APP_NAME}</span>
          </>
        }
        description={TAGLINE}
      >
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
        {/* ゲスト向けの文なので、ログインしている人には出さない（2026-11-27。GuestOnly の説明） */}
        <GuestOnly>
          <p className="mt-3 text-sm text-sub">会員登録をしなくても、すぐに解き始められます。</p>
        </GuestOnly>
      </PageHeader>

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

      {/* 3. 3つの出題モード（03-features.md 3章） */}
      <section aria-labelledby="home-modes" className="mb-10">
        <h2 id="home-modes" className="mb-3 text-lg font-bold text-navy">
          3つの出題モード
        </h2>
        <ul className="grid gap-4 sm:grid-cols-3">
          {MODES.map((m) => (
            <li key={m.href}>
              <Card className="flex h-full flex-col">
                <h3 className="font-bold text-navy">{m.title}</h3>
                <p className="mt-1 flex-1 text-sm">{m.text}</p>
                <p className="mt-3 text-sm text-sub">{m.note}</p>
                <LinkButton href={m.href} variant="secondary" className="mt-4 w-full">
                  {m.title}を見る
                </LinkButton>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      {/* 4. このサイトの特長 */}
      <section aria-labelledby="home-features" className="mb-10">
        <h2 id="home-features" className="mb-3 text-lg font-bold text-navy">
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
        <h2 id="home-playground" className="mb-3 text-lg font-bold text-navy">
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
        <h2 id="home-articles" className="mb-3 text-lg font-bold text-navy">
          科目Bの解説記事
        </h2>
        <Card>
          <ul className="list-disc space-y-2 pl-6">
            {ARTICLES.map((a) => (
              <li key={a.slug}>
                <Link href={`/articles/${a.slug}`} className="text-navy underline underline-offset-4 hover:no-underline">
                  {a.title}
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
        <h2 id="home-exam" className="mb-3 text-lg font-bold text-navy">
          科目Bの試験の概要
        </h2>
        <Card>
          <table className="w-full border-collapse text-left text-sm">
            <tbody>
              {KAMOKU_B_FACTS.map(([label, value]) => (
                <tr key={label}>
                  <th scope="row" className="w-32 border border-line bg-bg px-3 py-2 align-top font-bold sm:w-40">
                    {label}
                  </th>
                  <td className="border border-line px-3 py-2">{value}</td>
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
      </section>

      <section aria-labelledby="home-faq" className="mb-10">
        <h2 id="home-faq" className="mb-3 text-lg font-bold text-navy">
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
