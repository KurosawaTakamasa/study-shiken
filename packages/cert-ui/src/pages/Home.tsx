/*
  ================================================================
  トップページ（/）の中身：試験の説明と、出題モードへの入口（AWS 認定 CLF・SAA・AIB と情報処理安全確保支援士 SC で共通）
  ================================================================
  AWS AI のトップ（apps/aif/src/app/page.tsx）と同じ並びです（docs/spec/13-aws-clf-saa.md 3-2）。
    1. 見出しと特長（無料・全問解説つき・模擬試験 全◯回）、第1回へのボタン（「（登録なし）」の案内はこのボタンの1か所だけ）
    2. 出題モード（タブで「模擬試験」「分野別の練習」「1問ずつ」を切り替える。共通の部品 Tabs）
    3. 試験のかたち（問題数・時間・合格点。試験の設定 ExamSpec から出す）
    4. 4つの分野と配点（各行は、その分野の練習の第1回へのリンク）
    5. よくある質問（各アプリの src/lib/faq.ts）
  「対応」の札（2026-12-06。docs/spec/20-glossary-badge-gauge.md の H-2）：
    札の文・注・確認日・出典は packages/roadmap/src/nodes.ts の coverage から読む（入口のカードと同じ文にするため）。
    ヒーローの札の並びに札を1つ足し、「試験のかたち」の節に、注・確認日・出典のリンクを出す。
  AWS AI との違い：
    - 試験の数字は、すべて試験の設定（packages/cert-core/src/exam-spec.ts）から読む（CLF と SAA で同じ部品を使うため）
    - 解説記事の節はまだない（記事は AWS-9 で書く）
    - 構造化データ（JSON-LD）は出さない（../lib/seo.ts の説明。公開の前で検索に載せないため）
  だれが見ても同じ内容なので、サーバーで HTML を作る部品（サーバーコンポーネント）です。
  ただし、ヒーローのすぐ下の「あなたの欄」（../components/HomeWelcome.tsx。2026-12-06）だけは、
  ログインの状態と本人の成績をブラウザで読む部品です（サーバーの HTML には、骨組みだけが入る）。

  ■ 絵柄（2026-12-06 開発者の依頼「カードが単色で単調なので、イラストや模様を」）
    ヒーローとサムネイルに、この試験のモチーフ（packages/ui/src/ExamArt.tsx。CLF は雲、SAA はつながった箱、
    AIB はグラフと電球、SC は盾と鍵）を重ねる。模擬試験のカードは点、練習のカードは斜めの線の模様。
*/

import { PASS_RATE_NOTE } from "@study-shiken/cert-core/exam-spec";
import type { CertSet } from "@study-shiken/cert-core/sets";
import { getNode, isLive } from "@study-shiken/roadmap/nodes";
import { CoverageChip, CoverageNote } from "@study-shiken/ui/CoverageBadge";
import { HSCROLL, HSCROLL_ITEM, Thumb } from "@study-shiken/ui/MobileParts";
import { Tabs, type TabItem } from "@study-shiken/ui/Tabs";
import Link from "next/link";
import type { ReactNode } from "react";

import { GuestOnly } from "../components/GuestOnly";
import { HomeWelcome } from "../components/HomeWelcome";
import { LinkButton } from "../components/ui/Button";
import { Card, PageHeader } from "../components/ui/Card";
import { artMotifOf } from "../lib/exam-ids";
import { pageMetadata } from "../lib/seo";
import { mockBasisWord, specOf, type CertSite } from "../site";
import { APPLIED_SECTION_ID } from "./SetLists";

/** よくある質問の1つ（答えは文字だけ） */
export type FaqItem = { q: string; a: string };

/**
 * トップページの metadata（題名・説明・正規の URL・SNS のカード）。
 *
 * @param site サイトの設定
 * @param title 検索結果の題名（試験の名前・試験コード・無料・模試を前に置く）
 */
export function homeMetadata(site: CertSite, title: string) {
  return pageMetadata(site, { title, description: `${site.description}第1回は登録なしで解けます。`, path: "/" });
}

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

/** リンクの見た目 */
const LINK_CLASS = "text-navy underline underline-offset-4 hover:no-underline";

/**
 * 出題モードのタブの中身を作る。回の ID と名前だけを使う（問題の ID などは使わない）。
 *
 * @param site サイトの設定
 * @param sets すべての回
 * @returns Tabs に渡すタブの一覧
 */
function modeTabs(site: CertSite, sets: readonly CertSet[]): TabItem[] {
  const spec = specOf(site);
  const mocks = sets.filter((s) => s.mode === "mock");
  // 分野別の練習は、各分野の第1回を先に見せる（どの分野からでも始められるように。第1回は登録なしで解ける）
  const practiceFirsts = sets.filter((s) => s.mode === "practice" && s.number === 1);
  const practiceCount = sets.filter((s) => s.mode === "practice").length;
  // 応用問題の回（ある試験だけ。今は AIB。docs/spec/16-aws-aib.md 6章）。なければ、タブを出さない
  const applieds = sets.filter((s) => s.mode === "applied");
  const appliedFirsts = applieds.filter((s) => s.number === 1);

  /**
   * 回のリンクの並び（PC の見た目では2列の文字のリンク）。
   * スマホ・タブレットの見た目では、サムネイル（mark）のある回は、サムネイルつきのカードが横に流れる形にする
   * （HSCROLL。2026-12-06 開発者の依頼「note のアプリのような雰囲気に」）。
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
              <Link href={it.href} className={`${LINK_CLASS} jp-phrase ${thumbs ? "mob:block mob:font-bold mob:text-ink mob:no-underline" : ""}`}>
                {thumbs && (
                  <Thumb
                    mark={it.mark}
                    caption={it.caption}
                    art={artMotifOf(site.exam)}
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
  const panel = (id: string, title: string, text: ReactNode, links: ReactNode, href: string, button: string, extra?: { top?: ReactNode; buttonNote?: ReactNode }) => (
    <Card>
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
        // 分野の割合が公式の配点でない試験（SC）は、サイトの設定の言い方にする（site.ts の domainWeights）
        site.domainWeights?.mockText ??
          `本番と同じ${spec.mock.total}問・${spec.mock.minutes}分で、${spec.domains.length}つの分野から本番の配点どおりに出題します。第1回はログインしなくても解けます。`,
        linkList(
          mocks.slice(0, PREVIEW_COUNT).map((s) => ({ href: `/sets/${s.id}`, label: s.title, mark: String(s.number).padStart(2, "0"), caption: "模擬試験", kind: "mock" as const, seed: s.number })),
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
        `1つの分野から${spec.practice.total}問を、時間の制限なしで解きます。各分野の第1回はログインしなくても解けます。`,
        linkList(
          practiceFirsts.map((s) => ({
            href: `/sets/${s.id}`,
            label: `${s.title}（${spec.domains.find((d) => d.id === s.domain)?.name ?? ""}）`,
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
    // 応用問題のタブは、応用問題の回がある試験にだけ足す（ない試験の画面は今までと同じ）
    ...(applieds.length > 0
      ? [
          {
            id: "applied",
            label: "応用問題",
            content: panel(
              "applied",
              "応用問題（本番レベルの長文）",
              `本番の試験に近い、長い文章の事例問題です。1つの分野から${spec.applied?.total ?? applieds[0].questionIds.length}問を、時間の制限なしで解きます。各分野の第1回はログインしなくても解けます。`,
              linkList(
                appliedFirsts.map((s) => ({
                  href: `/sets/${s.id}`,
                  label: `${s.title}（${spec.domains.find((d) => d.id === s.domain)?.name ?? ""}）`,
                  mark: `分野${s.domain}`,
                  caption: "応用問題",
                  // サムネイルの絵柄は、分野別の練習と同じものを使う（絵柄の種類は mock と practice の2つ）
                  kind: "practice" as const,
                  seed: (s.domain ?? 0) + 10,
                })),
                "応用問題の各分野の第1回",
              ),
              `/practice#${APPLIED_SECTION_ID}`,
              `応用問題の一覧へ（全${applieds.length}回）`,
            ),
          },
        ]
      : []),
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
          // ゲスト向けの案内。ログインしていない人が「まず試したい」ときに行き止まりにならないよう、ログインなしで解ける回へ案内する
          top: (
            <GuestOnly>
              <div className="mb-4 rounded-md border border-line bg-bg p-3 text-sm" data-testid="single-guest-guide">
                <p className="font-bold">ログインしなくても、すぐに解ける回があります</p>
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  {mocks[0] && (
                    <li>
                      <Link href={`/sets/${mocks[0].id}`} className={LINK_CLASS}>
                        {mocks[0].title}（{spec.mock.total}問・{spec.mock.minutes}分）
                      </Link>
                    </li>
                  )}
                  {practiceFirsts[0] && (
                    <li>
                      <Link href={`/sets/${practiceFirsts[0].id}`} className={LINK_CLASS}>
                        分野別の練習の第1回（{spec.practice.total}問・時間の制限なし）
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

/**
 * トップページの中身。
 *
 * @param props.site サイトの設定
 * @param props.sets すべての回（content/sets/sets.json。正解は入っていない）
 * @param props.faq よくある質問
 */
export function HomePage({ site, sets, faq }: { site: CertSite; sets: readonly CertSet[]; faq: readonly FaqItem[] }) {
  const spec = specOf(site);
  const mocks = sets.filter((s) => s.mode === "mock");
  // 分野ごとの練習の第1回（「4つの分野と配点」の各行のリンク先。第1回はゲストも解ける）
  const practiceFirstOf = (domain: number) => sets.find((s) => s.mode === "practice" && s.domain === domain && s.number === 1);
  /*
    最初の画面に並べる「このサイトで解ける条件」。回の数はデータ（sets.json）から数えるので、回を足すと自動で変わる。
    「登録なしで解ける」は札に入れない（2026-12-06 開発者の決定「登録しなくても解ける の案内は1か所に」）。
    このサイトで登録なしで解けるのは第1回だけなので、案内は、その第1回を開く主なボタンの「（登録なし）」の1か所にした
    （札だと「全部の回が登録なしで解ける」と読めてしまい、ボタンの文字なら「このボタンの先は登録なしで解ける」と正しく伝わるため）。
  */
  const highlights = ["無料", "全問解説つき", `模擬試験 全${mocks.length}回`];
  // この試験の「対応」の札（roadmap にない・公開中でない・札がない試験は undefined で、何も出さない）
  const node = getNode(site.exam);
  const coverage = node && isLive(node) ? node.coverage : undefined;

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      {/* トップのいちばん上の枠（ヒーロー）。白からごく薄い紺へ変わる枠に、大きめの見出し（packages/ui/src/Card.tsx の PageHeader。2026-12-05 docs/design/brand.md） */}
      {/*
        home-top ＝ ヒーローと「あなたの欄」を包む箱。ログインしている人には、欄をヒーローより上に出す（packages/ui/src/mobile.css の 7章）。
        memberLead ＝ そのときの小さなヒーローに出す一文（説明・札・ボタン・注記は、ログインしている人には出さない）
      */}
      <div className="home-top">
        <PageHeader
          variant="hero"
          art={artMotifOf(site.exam)}
          memberLead={`${site.examLabel}（${spec.code}）の対策を、続けていきましょう。`}
          title={site.appName}
          description={`${site.examLabel}（${spec.code}）の対策を、${mockBasisWord(site)}と同じ問題数・時間の模擬試験と、分野別の練習でできます。`}
        >
          <ul aria-label="このサイトの特長" className="mb-4 flex flex-wrap gap-2" data-testid="home-highlights">
            {highlights.map((h) => (
              <li key={h} className="chip">
                {h}
              </li>
            ))}
            {coverage && <CoverageChip coverage={coverage} />}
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

        {/* あなたの欄（ログインしていれば続きから・最近の結果、していなければ登録のおすすめ。ブラウザで読む） */}
        <HomeWelcome site={site} sets={sets.map(({ id, mode, domain, number, title }) => ({ id, mode, domain, number, title }))} />
      </div>

      <section aria-labelledby="home-modes" className="mb-10">
        <h2 id="home-modes" className="section-title mb-3">
          出題モード
        </h2>
        <Tabs items={modeTabs(site, sets)} label="出題の入口" />
      </section>

      <section aria-labelledby="home-exam" className="mb-10">
        <h2 id="home-exam" className="section-title mb-3">
          {site.examFormat?.heading ?? "試験のかたち（AWS の試験ガイドより）"}
        </h2>
        {/* サイトの設定に差しかえの中身があればそれを出す（SC は IPA の試験の説明。site.ts の examFormat）。なければ AWS の説明 */}
        {site.examFormat ? (
          <Card>
            <ul className="list-disc space-y-1 pl-6">
              {site.examFormat.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-sub">{site.examFormat.note}</p>
            <p className="mt-2 text-sm">
              <a href={site.officialUrl} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
                {site.examFormat.officialLinkLabel}
              </a>
            </p>
          </Card>
        ) : (
          <Card>
            <ul className="list-disc space-y-1 pl-6">
              {/* 1行目は、サイトの設定に差しかえの文があればそれを出す（AIB はベータ試験の値。site.ts の examFormatNote） */}
              <li>{site.examFormatNote ?? `問題数は65問（うち15問は採点されない問題。どれかは分からない）、時間は${spec.mock.minutes}分。`}</li>
              <li>択一選択（4つから1つ）と、複数選択（5つ以上から2つ以上）の2つの形です。</li>
              {/*
                合格スコアは試験の設定の scaledPassScore（試験ガイドの値。SAA は 720）。
                2026-12-06 までは「目安の正答率 × 10」で出していた（数字は合っていたが、別のものなので値を分けた。H-1）
              */}
              <li>100〜1,000 のスコアで、{spec.scaledPassScore} 以上が合格。分野ごとの合格点はありません。</li>
            </ul>
            <p className="mt-3 text-sm text-sub">
              このサイトの模擬試験は{spec.mock.total}問・{spec.mock.minutes}分で、すべての問題を採点し、正答率で示します
              （本番のスコアの計算方法は公開されていないため、スコアへの換算はしません。{PASS_RATE_NOTE}は正答率 {spec.passRate}%）。
            </p>
            <p className="mt-2 text-sm">
              <a href={site.officialUrl} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
                AWS の公式サイトの試験のページ（新しいタブで開きます）
              </a>
            </p>
          </Card>
        )}
        {/* 「対応」の札の注・確認日・出典（ログインしていてもいなくても見える場所に置く。ヒーローの札は、ログイン中は隠れるため） */}
        {coverage && <CoverageNote coverage={coverage} className="mt-3" />}
      </section>

      <section aria-labelledby="home-domains" className="mb-10">
        <h2 id="home-domains" className="section-title mb-3">
          {site.domainWeights?.heading ?? `${spec.domains.length}つの分野と配点`}
        </h2>
        <Card>
          <ul className="space-y-3" data-testid="home-domains">
            {spec.domains.map((d) => {
              const first = practiceFirstOf(d.id);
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
                </li>
              );
            })}
          </ul>
          {site.domainWeights && <p className="mt-3 text-sm text-sub">{site.domainWeights.note}</p>}
          <p className="mt-3 text-sm text-sub">
            分野の名前を押すと、その分野の練習の第1回（登録なしで解ける）が開きます。分野別の練習では、1つの分野から{spec.practice.total}問を、時間の制限なしで解けます。
          </p>
        </Card>
      </section>

      <section aria-labelledby="home-faq" className="mb-10">
        <h2 id="home-faq" className="section-title mb-3">
          よくある質問
        </h2>
        <div className="space-y-3">
          {faq.map((item) => (
            <Card key={item.q}>
              <h3 className="font-bold text-navy">{item.q}</h3>
              <p className="mt-2">{item.a}</p>
            </Card>
          ))}
        </div>
      </section>
    </main>
  );
}
