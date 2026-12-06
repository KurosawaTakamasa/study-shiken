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

  2026-12-01 の SEO・UX の点検で、次を直しました。
    ・h1 のすぐ下に「無料・登録なしで解ける・全問解説つき・模擬試験 全◯回」を並べる（回の数は sets.json から数える）。
      はじめて来た人が、最初の画面だけで「お金も登録も要らない」と分かるようにするため
    ・主なボタンを「模擬試験 第1回を解く（登録なし）」にして、第1回の回のページへ直接つなぐ（一覧は2番めのボタン）。
      一覧を1つはさむより、すぐに解き始められるほうが、はじめての人が離れにくいため（基本情報のトップと同じ形）
    ・「1問ずつ」のタブ：ゲストには、ログインなしで解ける回への案内をパネルの先頭に出し、
      ログインが要るリンクには「無料登録で使えます」の印を付ける（押してから断られることがないように）
    ・「5つの分野と配点」の各行を、その分野の練習の第1回と、その分野の解説記事へのリンクにする
    ・「解説記事」の節（主な記事と、記事の一覧へのリンク）を足す。トップから記事へリンクでつなぐと、
      検索エンジンが記事を見つけやすくなり、来た人も試験のことを調べやすくなるため
*/

import Link from "next/link";
import type { ReactNode } from "react";

import { getNode, isLive } from "@study-shiken/roadmap/nodes";
import { CoverageChip, CoverageNote } from "@study-shiken/ui/CoverageBadge";
import { HSCROLL, HSCROLL_ITEM, Thumb } from "@study-shiken/ui/MobileParts";
import { Tabs, type TabItem } from "@study-shiken/ui/Tabs";

import { LinkButton } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { APP_DESCRIPTION, APP_NAME } from "@/lib/brand";
import { DOMAINS } from "@study-shiken/aif-core/domains";
import { MOCK_MINUTES, MOCK_TOTAL, PRACTICE_COUNT } from "@study-shiken/aif-core/exam-plan";

import { GuestOnly } from "@/components/GuestOnly";
import { HomePanel } from "@/components/HomePanel";
import { JsonLd } from "@/components/JsonLd";
import { ARTICLES, articlesForSet, getArticle } from "@/lib/articles";
import { FAQ } from "@/lib/faq";
import { loadSets } from "@/lib/questions.server";
import { faqJsonLd, pageMetadata, WEBSITE } from "@/lib/seo";

/**
 * AWS AI の「対応」の札（2026-12-06。docs/spec/20-glossary-badge-gauge.md の H-2）。
 * 札の文・注・確認日・出典は、入口のカードと同じ1か所（packages/roadmap/src/nodes.ts の coverage）から読む。
 */
const AIF_NODE = getNode("aif");
const AIF_COVERAGE = AIF_NODE && isLive(AIF_NODE) ? AIF_NODE.coverage : undefined;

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

/**
 * トップの「解説記事」の節に先に並べる記事（2026-12-01）。試験の全体が分かる記事を、読む順に4本。
 * 残りは記事の一覧（/articles）へのリンクから読める
 */
const HOME_ARTICLE_SLUGS = ["aif-overview", "aif-domains", "aif-passing-score", "aif-study-method"] as const;

/** ログインが要るリンクに付ける印（ゲストにだけ出す。GuestOnly の説明） */
function LoginBadge() {
  return (
    <GuestOnly>
      <span className="ml-2 inline-block rounded-sm border border-line px-1.5 text-xs text-sub">無料登録で使えます</span>
    </GuestOnly>
  );
}

/** 出題モードのタブで、回の一覧から先に見せる数（全部並べると長くなるので、最初の数件だけ。残りは一覧のページで） */
const PREVIEW_COUNT = 4;

/**
 * 出題モードのタブの中身を作る（2026-12-01）。
 * 回の一覧（src/lib/questions.server.ts の loadSets。中身は content/sets/sets.json と同じ）から、回の ID と名前だけを使います（問題の ID などは使わない）。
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

  /**
   * 回のリンクの並び（PC の見た目では2列の文字のリンク）。
   * スマホ・タブレットの見た目では、サムネイル（mark）のある回は、サムネイルつきのカードが横に流れる形にする
   * （HSCROLL。2026-12-06 開発者の依頼「note のアプリのような雰囲気に」。docs/design/brand.md の 10章）。
   * カードを別に作らず、同じリンクの見た目だけを変えるので、リンクの数・名前（読み上げ・テスト）は変わらない。
   * サムネイルは飾り（aria-hidden）なので、リンクの名前には入らない。
   */
  const linkList = (
    items: { href: string; label: string; badge?: ReactNode; mark?: string; caption?: string; kind?: "mock" | "practice"; seed?: number }[],
    label: string,
  ) => {
    const thumbs = items.every((it) => it.mark);
    return (
      <ul aria-label={label} className={`mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2 ${thumbs ? HSCROLL : ""}`}>
        {items.map((it) => (
          <li key={it.href} className={`flex items-start gap-2 ${thumbs ? `${HSCROLL_ITEM} mob:flex-col` : ""}`}>
            {/* 飾りの記号なので、読み上げソフトには読ませない（aria-hidden） */}
            <span aria-hidden="true" className={`py-1 text-sub ${thumbs ? "mob:hidden" : ""}`}>
              ›
            </span>
            <span className="min-w-0 py-1 mob:w-full">
              <Link href={it.href} className={`${linkClass} jp-phrase ${thumbs ? "mob:block mob:font-bold mob:text-ink mob:no-underline" : ""}`}>
                {/* 絵柄（ExamArt.tsx）：AWS AI のモチーフ（ニューラルネットの点と線）に、模擬試験は点・練習は斜めの線の模様を重ねる */}
                {thumbs && (
                  <Thumb
                    mark={it.mark}
                    caption={it.caption}
                    art="aif"
                    kind={it.kind}
                    seed={it.seed}
                    className="mb-2 hidden aspect-[16/10] w-full mob:flex"
                  />
                )}
                {it.label}
              </Link>
              {it.badge}
            </span>
          </li>
        ))}
      </ul>
    );
  };

  /** パネル1つ分の中身（名前・説明・リンクの並び・大きなボタン） */
  const panel = (
    id: string,
    title: string,
    text: ReactNode,
    links: ReactNode,
    href: string,
    button: string,
    extra?: { top?: ReactNode; buttonNote?: ReactNode },
  ) => (
    <Card>
      {/* パネルの先頭に出す案内（「1問ずつ」のタブの、ゲスト向けの案内） */}
      {extra?.top}
      <h3 className="font-bold text-navy">{title}</h3>
      <p className="mt-1">{text}</p>
      {links}
      {/* 大きなボタン。スマホでは幅いっぱいにして押しやすくする */}
      <LinkButton href={href} size="lg" className="mt-5 w-full sm:w-auto sm:min-w-60" data-testid={`home-mode-${id}`}>
        {button}
      </LinkButton>
      {extra?.buttonNote}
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
        linkList(
          mocks.slice(0, PREVIEW_COUNT).map((s) => ({
            href: `/sets/${s.id}`,
            label: s.title,
            mark: String(s.number).padStart(2, "0"),
            caption: "模擬試験",
            kind: "mock" as const,
            seed: s.number,
          })),
          "模擬試験の回",
        ),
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
          practiceFirsts.map((s) => ({
            href: `/sets/${s.id}`,
            label: `${s.title}（${DOMAINS.find((d) => d.id === s.domain)?.name ?? ""}）`,
            mark: `分野${s.domain}`,
            caption: "分野別の練習",
            kind: "practice" as const,
            seed: s.domain ?? 0,
          })),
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
            { href: "/single?order=unanswered", label: "まだ解いていない問題を解く", badge: <LoginBadge /> },
            { href: "/single?order=wrong", label: "間違えた問題を解き直す", badge: <LoginBadge /> },
          ],
          "出し方を選んで解く",
        ),
        "/single",
        "1問ずつを始める",
        {
          /*
            ゲスト向けの案内（2026-12-01）。1問ずつは記録を残すのでログインが要る（開放するかは開発者が決めること）。
            ログインしていない人が「まず試したい」ときに行き止まりにならないよう、ログインなしで解ける回へ案内する
          */
          top: (
            <GuestOnly>
              <div className="mb-4 rounded-md border border-line bg-bg p-3 text-sm" data-testid="single-guest-guide">
                <p className="font-bold">ログインしなくても、すぐに解ける回があります</p>
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  {mocks[0] && (
                    <li>
                      <Link href={`/sets/${mocks[0].id}`} className={linkClass}>
                        {mocks[0].title}（{MOCK_TOTAL}問・{MOCK_MINUTES}分）
                      </Link>
                    </li>
                  )}
                  {practiceFirsts[0] && (
                    <li>
                      <Link href={`/sets/${practiceFirsts[0].id}`} className={linkClass}>
                        分野別の練習の第1回（{PRACTICE_COUNT}問・時間の制限なし）
                      </Link>
                    </li>
                  )}
                </ul>
              </div>
            </GuestOnly>
          ),
          buttonNote: (
            <GuestOnly>
              <p className="mt-2 text-sm text-sub">1問ずつは、無料登録をしてログインすると使えます。</p>
            </GuestOnly>
          ),
        },
      ),
    },
  ];
}

/** トップページ */
export default function Home() {
  const sets = loadSets();
  const mocks = sets.filter((s) => s.mode === "mock");
  // 分野ごとの練習の第1回（「5つの分野と配点」の各行のリンク先。第1回はゲストも解ける）
  const practiceFirstOf = (domain: number) => sets.find((s) => s.mode === "practice" && s.domain === domain && s.number === 1);
  /*
    最初の画面に並べる「このサイトで解ける条件」。回の数はデータ（sets.json）から数えるので、回を足すと自動で変わる。
    「登録なしで解ける」は札に入れない（2026-12-06 開発者の決定「登録しなくても解ける の案内は1か所に」）。
    このサイトで登録なしで解けるのは第1回だけなので、案内は、その第1回を開く主なボタンの「（登録なし）」の1か所にした
    （札だと「全部の回が登録なしで解ける」と読めてしまい、ボタンの文字なら「このボタンの先は登録なしで解ける」と正しく伝わるため）。
  */
  const highlights = ["無料", "全問解説つき", `模擬試験 全${mocks.length}回`];
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      {/* トップのいちばん上の枠（ヒーロー）。白からごく薄い紺へ変わる枠に、大きめの見出し（packages/ui/src/Card.tsx の PageHeader。2026-12-05 docs/design/brand.md） */}
      {/*
        home-top ＝ ヒーローと「あなたの欄」を包む箱。ログインしている人には、欄をヒーローより上に出し、
        ヒーローは題名と memberLead の一文だけにする（札・ボタン・注記は出さない。packages/ui/src/mobile.css の 7章。2026-12-06）
      */}
      <div className="home-top">
        <PageHeader
          variant="hero"
          memberLead="AWS 認定 AI プラクティショナー（AIF-C01）の対策を、続けていきましょう。"
          // 右に、AWS AI のモチーフ（ニューラルネットの点と線）をうすく敷く（packages/ui/src/ExamArt.tsx の HeroArt）
          art="aif"
          title={APP_NAME}
          description="AWS 認定 AI プラクティショナー（AIF-C01）の対策を、本番と同じ問題数・時間の模擬試験と、分野別の練習でできます。"
        >
          <ul aria-label="このサイトの特長" className="mb-4 flex flex-wrap gap-2" data-testid="home-highlights">
            {highlights.map((h) => (
              <li key={h} className="chip">
                {h}
              </li>
            ))}
            {/* 「対応」の札（注・出典は「試験のかたち」の節） */}
            {AIF_COVERAGE && <CoverageChip coverage={AIF_COVERAGE} />}
          </ul>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            {/* 主なボタンは、第1回の回のページへ直接つなぐ（一覧をはさまずに解き始められるように） */}
            <LinkButton href={mocks[0] ? `/sets/${mocks[0].id}` : "/mock"} size="lg" data-testid="home-start-mock">
              {mocks[0] ? `${mocks[0].title}を解く（登録なし）` : "模擬試験を解く"}
            </LinkButton>
            <LinkButton href="/mock" variant="secondary" size="lg">
              模擬試験の一覧へ
            </LinkButton>
          </div>
          {/*
            ここにあった「第1回は、ログインしなくても解けます…」の文は 2026-12-06 に消した（上の highlights の説明と同じ理由）。
            登録するとできること（記録が残る・1つのアカウントで全部の試験）は、すぐ下のあなたの欄（ゲストの形）が伝える。
          */}
        </PageHeader>

        {/*
          あなたの欄（2026-12-06）：ログインしていれば、続きから・最近の結果・次にやること。していなければ、登録とログインの案内。
          人ごとのデータはブラウザで読む（src/components/HomePanel.tsx の説明）。このページの HTML は、だれが見ても同じまま。
          回の一覧は、ID・種類・分野・番号・名前だけを渡す（問題の ID の並びは要らない）
        */}
        <HomePanel sets={sets.map(({ id, mode, domain, number, title }) => ({ id, mode, domain, number, title }))} />
      </div>

      {/* 出題モード（2026-12-01 からタブで切り替える。上の modeTabs） */}
      <section aria-labelledby="home-modes" className="mb-10">
        <h2 id="home-modes" className="section-title mb-3">
          出題モード
        </h2>
        <Tabs items={modeTabs()} label="出題の入口" />
      </section>

      <section aria-labelledby="home-exam" className="mb-10">
        <h2 id="home-exam" className="section-title mb-3">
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
        {/* 「対応」の札の注・確認日・出典（ログインしていても見える場所。ヒーローの札は、ログイン中は隠れるため） */}
        {AIF_COVERAGE && <CoverageNote coverage={AIF_COVERAGE} className="mt-3" />}
      </section>

      <section aria-labelledby="home-domains" className="mb-10">
        <h2 id="home-domains" className="section-title mb-3">
          5つの分野と配点
        </h2>
        <Card>
          {/*
            各行を、その分野の練習の第1回（分野名のリンク）と、その分野の解説記事へのリンクにする（2026-12-01）。
            配点を見て「この分野を練習したい」と思った人が、そのまま解き始められるようにするため
          */}
          <ul className="space-y-3" data-testid="home-domains">
            {DOMAINS.map((d) => {
              const first = practiceFirstOf(d.id);
              /*
                その分野の記事のうち、扱う分野がいちばん少ない（その分野に絞った）記事を1本。
                全分野をまとめた記事（aif-domains）より、その分野の中身を説明した記事のほうが役に立つため。
                toSorted ＝ 元の配列を変えずに並べ替えた新しい配列を返す（同じ数なら元の順のまま）
              */
              const article = articlesForSet(d.id).toSorted(
                (a, b) => (a.relatedDomains ?? []).length - (b.relatedDomains ?? []).length,
              )[0];
              return (
                <li key={d.id}>
                  {/* スマホでは折り返さずに「分野名（左。長いと文節で折り返す）｜配点（右）」に並べる（配点だけが次の行に落ちないように） */}
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 max-sm:flex-nowrap">
                    {first ? (
                      <Link href={`/sets/${first.id}`} className="jp-phrase min-w-0 text-navy underline underline-offset-4 hover:no-underline">
                        分野{d.id}：{d.name}
                      </Link>
                    ) : (
                      <span className="jp-phrase min-w-0">
                        分野{d.id}：{d.name}
                      </span>
                    )}
                    <span className="font-bold tabular-nums text-navy max-sm:shrink-0">{d.weight}%</span>
                  </div>
                  {article && (
                    <p className="mt-0.5 text-sm text-sub">
                      解説：
                      <Link href={`/articles/${article.slug}`} className="text-navy underline underline-offset-4 hover:no-underline">
                        {article.title}
                      </Link>
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-sm text-sub">
            分野の名前を押すと、その分野の練習の第1回（登録なしで解ける）が開きます。分野別の練習では、1つの分野から{PRACTICE_COUNT}問を、時間の制限なしで解けます。
          </p>
        </Card>
      </section>
      {/* 解説記事（2026-12-01。題名は src/lib/articles.ts から読む） */}
      <section aria-labelledby="home-articles" className="mb-10">
        <h2 id="home-articles" className="section-title mb-3">
          解説記事
        </h2>
        <Card>
          {/*
            スマホの見た目では、点の付いた並びをやめ、右に小さなサムネイル（AWS AI のモチーフと波の模様）のある行にする（2026-12-06）。
            リンクは同じものの見た目を変えるだけなので、数・名前・testid は変わらない。サムネイルは飾り（aria-hidden）
          */}
          <ul className="list-disc space-y-2 pl-6 mob:list-none mob:space-y-0 mob:divide-y mob:divide-line mob:pl-0" data-testid="home-articles">
            {HOME_ARTICLE_SLUGS.map((slug, i) => {
              const a = getArticle(slug);
              return (
                <li key={a.slug} className="mob:flex mob:items-center mob:gap-4 mob:py-3">
                  <Link
                    href={`/articles/${a.slug}`}
                    className="text-navy underline underline-offset-4 hover:no-underline mob:line-clamp-2 mob:flex-1 mob:font-bold mob:text-ink mob:no-underline"
                  >
                    {a.title}
                  </Link>
                  <Thumb mark={String(i + 1).padStart(2, "0")} art="aif" kind="article" seed={i} small className="hidden size-16 shrink-0 !p-2 mob:flex" />
                </li>
              );
            })}
          </ul>
          <LinkButton href="/articles" variant="secondary" className="mt-4 w-full sm:w-auto">
            解説記事の一覧へ（全{ARTICLES.length}本）
          </LinkButton>
        </Card>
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

      {/* 検索エンジン向けの構造化データ（画面には出ない） */}
      <JsonLd data={WEBSITE} />
      <JsonLd data={faqJsonLd(FAQ)} />
    </main>
  );
}
