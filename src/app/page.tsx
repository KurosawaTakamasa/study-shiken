/*
  ================================================================
  トップページ（/）
  ================================================================
  はじめて来た人に「何ができるサイトか」「無料でどこまで使えるか」を伝え、
  すぐに問題を解き始められるようにするページです。上から順に、次のまとまりを並べます。

    1. 名前と一言の説明、主な操作（無料の模擬試験 第1回・練習）
    2. 受験日のカウントダウン
    3. 3つの出題モード（模擬試験・練習・1問ずつ）と、無料で使える範囲
    4. このサイトの特長
    5. 料金の案内
    6. 擬似言語を動かすページ（/playground）への案内
    7. 解説記事への案内
    8. 開発中だけ：問題のプレビュー画面へのリンク

  ■ サーバーで作る部分と、ブラウザで動く部分
    このページの文章は、だれが見ても同じなので、サーバーで HTML を作ります（サーバーコンポーネント）。
    カウントダウン（ExamCountdown）だけは、ログイン状態・今日の日付・localStorage を読むため、
    ブラウザで動く部品（"use client"）です。サーバーコンポーネントの中に、そのまま置くことができます。

  ■ 無料で使える範囲について
    ここに書く「無料で使える範囲」は案内のための文章です。
    実際に解けるかどうかは、サーバー側（Lambda）が権利を確かめて決めます（CLAUDE.md のセキュリティのルール2）。
    画面の文章だけで有料の問題を守っているわけではありません。
*/

import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { ExamCountdown } from "@/components/mypage/ExamCountdown";
import { LinkButton } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { ARTICLES } from "@/lib/articles";
import { APP_NAME, FULL_NAME, SEO_HOME_DESCRIPTION, SITE_NAME, SITE_ORIGIN, TAGLINE } from "@/lib/brand";

import { PLAN_PRICES } from "../../shared/billing";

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
  /** 無料かどうか（色だけで伝えないよう、記号と文字で表示する） */
  free: "一部無料" | "有料";
  /** 無料で使える範囲の説明 */
  freeText: string;
};

/** 3つの出題モード（docs/spec/03-features.md 3章、無料の範囲は 04-billing.md） */
const MODES: Mode[] = [
  {
    href: "/mock",
    title: "模擬試験",
    text: "本番と同じ20問・100分で、1000点満点の目安の得点を出します。",
    free: "一部無料",
    freeText: "第1回は無料。第2回からは有料会員向けです。",
  },
  {
    href: "/practice",
    title: "練習",
    text: "5問だけの短いセットで、すきま時間に練習できます。",
    free: "一部無料",
    freeText: "第1〜3回は無料。第4回からは有料会員向けです。",
  },
  {
    href: "/single",
    title: "1問ずつ",
    text: "分野と難易度を選んで、1問ずつ解いてすぐに解説を読めます。",
    free: "有料",
    freeText: "有料会員向けです。",
  },
];

/** このサイトの特長（実装済みの機能だけを書く。問題数のような約束になる数字は書かない） */
const FEATURES: { title: string; text: string }[] = [
  {
    title: "本番の CBT に近い画面",
    text: "問題番号の一覧、見直しのチェック、残り時間、文字の大きさの変更など、本番に近い操作で練習できます。",
  },
  {
    title: "全問に詳しい解説",
    text: "正解だけでなく、出題のねらいと、選択肢ごとの解説も読めます。間違えた問題だけに絞って見直せます。",
  },
  {
    title: "苦手分野が分かるマイページ",
    text: "分野別・難易度別の正答率で苦手が一目で分かり、間違えた問題だけを解き直せます（有料会員。無料会員は直近1回の結果を見られます）。",
  },
  {
    title: "途中で閉じても続きから",
    text: "解答の途中で画面を閉じても、続きから再開できます。",
  },
  {
    title: "ログインしなくても始められる",
    text: "無料の問題は、会員登録をしなくても解けます。無料の会員登録をすると、直近の結果をマイページに残せます。",
  },
  {
    title: "擬似言語をブラウザで動かせる",
    text: "擬似言語のプログラムを実行して、出力と、1行ごとの変数の値（トレース表）を確かめられます。無料で1日5回まで、有料会員は何回でも使えます。",
  },
  {
    title: "Python から擬似言語に変換",
    text: "Python で書いたプログラムを、科目B の擬似言語に変換できます。知っている言語と見比べながら、擬似言語の読み方に慣れられます（何回でも無料）。",
  },
  {
    title: "問題は順次追加",
    text: "模擬試験・練習・1問ずつで使う問題を、順次追加していきます。",
  },
];

// ---------------------------------------------------------------
// 画面
// ---------------------------------------------------------------

/*
  トップページの正規の URL（src/lib/seo.ts）。題名と説明は、ルートのレイアウト（layout.tsx）の
  title.default・description（検索向けのもの）がそのまま使われます。
*/
export const metadata = { alternates: { canonical: "/" } };

/**
 * 構造化データ（src/components/JsonLd.tsx）。
 * WebSite ＝ 「このサイトの名前と URL」。Google が検索結果に出すサイトの名前に使います。
 * alternateName は別の呼び方（アプリの名前を含めた長い名前）。
 */
const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  alternateName: FULL_NAME,
  url: `${SITE_ORIGIN}/`,
  inLanguage: "ja",
  description: SEO_HOME_DESCRIPTION,
};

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
          <LinkButton href="/sets/mock-01" variant="primary" size="lg">
            無料の模擬試験 第1回を解く
          </LinkButton>
          <LinkButton href="/practice" variant="secondary" size="lg">
            練習から始める
          </LinkButton>
        </div>
        <p className="mt-3 text-sm text-sub">会員登録をしなくても、すぐに解き始められます。</p>
      </PageHeader>

      {/* 2. 受験日のカウントダウン（03-features.md 4-3）。トップページでは1行の形（compact）で出す */}
      <div className="mb-10">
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
                {/* 無料／有料は、色だけでなく記号と文字でも示す（デザインの決まり） */}
                <p className="mt-3 text-sm">
                  <span
                    className={
                      m.free === "有料"
                        ? "mr-1 rounded border border-accent px-1.5 py-0.5 font-bold text-ink"
                        : "mr-1 rounded border border-ok px-1.5 py-0.5 font-bold text-ok"
                    }
                  >
                    {m.free === "有料" ? "🔒 有料" : "無料あり"}
                  </span>
                  <span className="text-sub">{m.freeText}</span>
                </p>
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

      {/* 5. 料金の案内（金額は 04-billing.md 1章。くわしくは料金ページで） */}
      <section aria-labelledby="home-pricing" className="mb-10">
        <h2 id="home-pricing" className="mb-3 text-lg font-bold text-navy">
          料金
        </h2>
        <Card>
          <p>無料の問題だけなら、ずっと無料で使えます。すべての問題を解きたいときは、有料会員になれます。</p>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-md border border-line p-3">
              <dt className="font-bold">月額プラン</dt>
              <dd className="mt-1">
                <span className="text-xl font-bold text-navy">{PLAN_PRICES.monthly.toLocaleString("ja-JP")}円</span>
                <span className="text-sm text-sub">／月（税込）・いつでも解約できます</span>
              </dd>
            </div>
            <div className="rounded-md border border-line p-3">
              <dt className="font-bold">3か月パック</dt>
              <dd className="mt-1">
                <span className="text-xl font-bold text-navy">{PLAN_PRICES.pass.toLocaleString("ja-JP")}円</span>
                <span className="text-sm text-sub">（税込）・90日間、自動更新なし</span>
              </dd>
            </div>
          </dl>
          <LinkButton href="/pricing" variant="secondary" className="mt-4 w-full sm:w-auto">
            料金とプランをくわしく見る
          </LinkButton>
        </Card>
      </section>

      {/*
        6. 擬似言語を動かすページへの案内。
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
          <p className="mt-2 text-sm text-sub">無料で1日5回まで実行できます（Python からの変換は何回でも無料）。</p>
          <LinkButton href="/playground" variant="secondary" className="mt-4 w-full sm:w-auto">
            擬似言語を動かす
          </LinkButton>
        </Card>
      </section>

      {/* 7. 解説記事への案内（題名は src/lib/articles.ts から。記事を足すと、ここにも並ぶ） */}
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

      {/* 8. 開発中だけ出すリンク */}
      {isDev && (
        // Link ＝ Next.js のリンク部品。画面全体を読み込み直さずに移動できる
        <Link href="/preview" className="text-navy underline">
          問題プレビュー（開発用）
        </Link>
      )}
    </main>
  );
}
