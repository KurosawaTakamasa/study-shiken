/*
  ================================================================
  トップページ（/）：試験の説明と、出題モードへの入口
  ================================================================
  試験の数字（問題数・時間・合格点・分野の配点）は、AWS の公式の試験ガイドで確かめたもの
  （2026-11-28。docs/spec/10-multi-exam.md 3-1）。配点は packages/aif-core/src/domains.ts から読みます。
  だれが見ても同じ内容なので、サーバーで HTML を作る部品（サーバーコンポーネント）です。

  2026-11-29 の SEO の対策：いちばん下に「よくある質問」（src/lib/faq.ts）を足し、
  検索エンジン向けの構造化データ（このサイト〈WebSite〉と、よくある質問〈FAQPage〉）を出すようにしました。

  2026-12-01 UI の見直し（参考：過去問道場の「試験回を指定／分野を指定／模擬試験形式」のタブ）：
  いちばん上の説明のすぐ下に「出題モード」の欄を置き、タブ（共通の部品 Tabs）で「模擬試験」「分野別の練習」「1問ずつ」を
  切り替えられるようにしました。各タブに、短い説明・回の一覧の最初の数件（リンク）・一覧のページへの大きなボタンを並べます。
  トップページの中で「どの回から解くか」まで選べ、ページを1つ減らして解き始められるようにするためです。
  タブの部品は、選んでいないパネルも HTML に入れておく（hidden で隠すだけ）ので、検索エンジンはすべてのパネルを読めます。
  各ページ（/mock・/practice・/single）の URL は今までどおりです。
*/

import Link from "next/link";
import type { ReactNode } from "react";

import { Tabs, type TabItem } from "@study-shiken/ui/Tabs";

import { LinkButton } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { APP_DESCRIPTION, APP_NAME } from "@/lib/brand";
import { DOMAINS } from "@study-shiken/aif-core/domains";
import { MOCK_MINUTES, MOCK_TOTAL, PRACTICE_COUNT } from "@study-shiken/aif-core/exam-plan";

import { JsonLd } from "@/components/JsonLd";
import { FAQ } from "@/lib/faq";
import { loadSets } from "@/lib/questions.server";
import { faqJsonLd, pageMetadata, WEBSITE } from "@/lib/seo";

/*
  題名・説明・正規の URL（canonical）・SNS のカード（src/lib/seo.ts の pageMetadata）。
  題名は、検索されそうな言葉（試験の名前・AIF-C01・無料・模試）を前に置いた（2026-11-29 の SEO の点検）。
*/
export const metadata = pageMetadata({
  title: "AWS AI プラクティショナー（AIF-C01）無料模試",
  // 共通の説明（manifest にも使う APP_DESCRIPTION）に、トップだけの案内を足す（120字以内。E2E の seo.spec.ts で確かめる）
  description: `${APP_DESCRIPTION}第1回は登録なしで解けます。試験の解説記事もあります。`,
  path: "/",
});

/** 出題モードのタブで、回の一覧から先に見せる数（全部並べると長くなるので、最初の数件だけ。残りは一覧のページで） */
const PREVIEW_COUNT = 4;

/**
 * 出題モードのタブの中身を作る（2026-12-01）。
 * 回の一覧は content/sets/sets.json（loadSets）から、回の ID と名前だけを使います（問題の ID などは使わない）。
 *
 * @returns Tabs に渡すタブの一覧
 */
function modeTabs(): TabItem[] {
  const sets = loadSets();
  const mocks = sets.filter((s) => s.mode === "mock");
  // 分野別の練習は、各分野の第1回を先に見せる（どの分野からでも始められるように。第1回は登録なしで解ける）
  const practiceFirsts = sets.filter((s) => s.mode === "practice" && s.number === 1);
  const practiceCount = sets.filter((s) => s.mode === "practice").length;
  const linkClass = "text-navy underline underline-offset-4 hover:no-underline";

  /** 回のリンクの並び（スマホでは1列、広い画面では2列） */
  const linkList = (items: { href: string; label: string }[], label: string) => (
    <ul aria-label={label} className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
      {items.map((it) => (
        <li key={it.href} className="flex items-start gap-2">
          {/* 飾りの記号なので、読み上げソフトには読ませない（aria-hidden） */}
          <span aria-hidden="true" className="py-1 text-sub">
            ›
          </span>
          <Link href={it.href} className={`${linkClass} jp-phrase min-w-0 py-1`}>
            {it.label}
          </Link>
        </li>
      ))}
    </ul>
  );

  /** パネル1つ分の中身（名前・説明・リンクの並び・大きなボタン） */
  const panel = (id: string, title: string, text: ReactNode, links: ReactNode, href: string, button: string) => (
    <Card>
      <h3 className="font-bold text-navy">{title}</h3>
      <p className="mt-1">{text}</p>
      {links}
      {/* 大きなボタン。スマホでは幅いっぱいにして押しやすくする */}
      <LinkButton href={href} size="lg" className="mt-5 w-full sm:w-auto sm:min-w-60" data-testid={`home-mode-${id}`}>
        {button}
      </LinkButton>
    </Card>
  );

  return [
    {
      id: "mock",
      label: "模擬試験",
      content: panel(
        "mock",
        "模擬試験",
        `本番と同じ${MOCK_TOTAL}問・${MOCK_MINUTES}分で、5つの分野から本番の配点どおりに出題します。第1回はログインしなくても解けます。`,
        linkList(mocks.slice(0, PREVIEW_COUNT).map((s) => ({ href: `/sets/${s.id}`, label: s.title })), "模擬試験の回"),
        "/mock",
        `模擬試験の一覧へ（全${mocks.length}回）`,
      ),
    },
    {
      id: "practice",
      label: "分野別の練習",
      content: panel(
        "practice",
        "分野別の練習",
        `1つの分野から${PRACTICE_COUNT}問を、時間の制限なしで解きます。各分野の第1回はログインしなくても解けます。`,
        linkList(
          practiceFirsts.map((s) => ({ href: `/sets/${s.id}`, label: `${s.title}（${DOMAINS.find((d) => d.id === s.domain)?.name ?? ""}）` })),
          "各分野の第1回",
        ),
        "/practice",
        `分野別の練習の一覧へ（全${practiceCount}回）`,
      ),
    },
    {
      id: "single",
      label: "1問ずつ",
      content: panel(
        "single",
        "1問ずつ",
        "分野と出し方を選んで、1問ずつ解き、すぐに正解と解説を読めます。解いた記録を残すので、ログインして使います（登録は無料）。",
        linkList(
          [
            { href: "/single?order=unanswered", label: "まだ解いていない問題を解く" },
            { href: "/single?order=wrong", label: "間違えた問題を解き直す" },
          ],
          "出し方を選んで解く",
        ),
        "/single",
        "1問ずつを始める",
      ),
    },
  ];
}

/** トップページ */
export default function Home() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <PageHeader
        title={APP_NAME}
        description="AWS 認定 AI プラクティショナー（AIF-C01）の対策を、本番と同じ問題数・時間の模擬試験と、分野別の練習でできます。"
      >
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <LinkButton href="/mock" size="lg">
            模擬試験を解く
          </LinkButton>
          <LinkButton href="/practice" variant="secondary" size="lg">
            分野別に練習する
          </LinkButton>
        </div>
        <p className="mt-3 text-sm text-sub">
          模擬試験の第1回と、各分野の練習の第1回は、ログインしなくても解けます（結果は保存されません）。ログインすると、すべての回を解けて、結果が記録に残ります（登録は無料。基本情報 科目B と同じアカウントです）。
        </p>
      </PageHeader>

      {/* 出題モード（2026-12-01 からタブで切り替える。上の modeTabs） */}
      <section aria-labelledby="home-modes" className="mb-10">
        <h2 id="home-modes" className="mb-3 text-lg font-bold text-navy">
          出題モード
        </h2>
        <Tabs items={modeTabs()} label="出題の入口" />
      </section>

      <section aria-labelledby="home-exam" className="mb-10">
        <h2 id="home-exam" className="mb-3 text-lg font-bold text-navy">
          試験のかたち（AWS の試験ガイドより）
        </h2>
        <Card>
          <ul className="list-disc space-y-1 pl-6">
            <li>問題数は65問（うち15問は採点されない問題。どれかは分からない）、時間は90分。</li>
            <li>
              択一選択（4つから1つ）と、複数選択（5つ以上から2つ以上）が中心です（日本語の試験ガイドには、並べ替え・内容一致の形式も書かれています）。
            </li>
            <li>100〜1,000 のスコアで、700 以上が合格。分野ごとの合格点はありません。</li>
          </ul>
          <p className="mt-3 text-sm text-sub">
            このサイトの模擬試験は{MOCK_TOTAL}問・{MOCK_MINUTES}分で、すべての問題を採点し、正答率で示します
            （本番のスコアの計算方法は公開されていないため、スコアへの換算はしません）。
          </p>
        </Card>
      </section>

      <section aria-labelledby="home-domains" className="mb-10">
        <h2 id="home-domains" className="mb-3 text-lg font-bold text-navy">
          5つの分野と配点
        </h2>
        <Card>
          <ul className="space-y-2">
            {DOMAINS.map((d) => (
              // スマホでは折り返さずに「分野名（左。長いと文節で折り返す）｜配点（右）」に並べる（配点だけが次の行に落ちないように）
              <li key={d.id} className="flex flex-wrap items-baseline justify-between gap-x-3 max-sm:flex-nowrap">
                <span className="jp-phrase min-w-0">
                  分野{d.id}：{d.name}
                </span>
                <span className="font-bold tabular-nums text-navy max-sm:shrink-0">{d.weight}%</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-sub">分野別の練習では、1つの分野から{PRACTICE_COUNT}問を、時間の制限なしで解けます。</p>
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

      {/* 検索エンジン向けの構造化データ（画面には出ない） */}
      <JsonLd data={WEBSITE} />
      <JsonLd data={faqJsonLd(FAQ)} />
    </main>
  );
}
