/*
  ================================================================
  入口のトップページ（study-shiken.com/）
  ================================================================
  いろいろな試験の演習サイトへの入口です（docs/spec/10-multi-exam.md の MX-5）。

  ■ 並び（2026-11-29 に作り直し。開発者の依頼「見にくい（色々な試験、分野が混在している）ので見やすく整理して」
    「これから様々な試験に対応して行く前提で入口ページを構成して」）
    1. サイトの名前と一言
    2. 目的から選ぶ … 分野ごとの入口（押すと、下のその分野へ移る）。分野の中の試験の名前も小さく出す
    3. 分野ごとのまとまり … 見出し・だれ向けか（登録の要る・要らない）・試験のカード・その分野の解説記事（たたむ）
    4. 試験を比べる（たたむ）・このサイトの特長・よくある質問（たたむ）・お知らせ（新しい3件）

  ■ 2026-12-03 の組み直し（開発者の依頼「アプリの入口を今の試験対策のラインナップで再構成」）
    AWS 認定が3つになったので、分野に「おすすめの順番」（src/lib/exams.ts の path）を持たせ、
    見出しの下に「クラウドプラクティショナー → AI プラクティショナー → ソリューションアーキテクト アソシエイト」の形で出します。
    順番の各段は、その試験のカードへのリンク（ページの中の移動）です。比べる表にも AWS 認定の3つを足しました。

    それまでは、高校生向けと社会人向けの試験、登録の要るものと要らないものが1つの並びに混ざり、
    比べる表や記事も試験をまたいで並んでいて、自分に関係のあるところを探しにくかったため、「分野」で分けました。
    試験が増えても、src/lib/exams.ts の EXAMS（と、新しい分野なら EXAM_CATEGORIES）に足すだけで、
    この並びのまま増えます。長い表・記事・質問は <details>（押すと開く）にたたみ、ページが長くなりすぎないようにします。
    たたんだ中身も HTML には入っているので、検索エンジンは今までどおり読めます。

  ■ 2026-12-06 の組み直し（G-3。開発者が承認した計画 docs/spec/17-growth.md 1章の決定1・3章）
    分野4つと、そのあとの比べる表・特長・質問が縦に続き、スマホでとても長くなっていたので、次のようにしました。
    ・「目的から選ぶ」の4枚のカードを、上に貼りつく分野の札の列（CategoryChips.tsx）にする。押すとその分野へ移り、
      見えている分野の札が選ばれた形になる。ほかの分野を隠すタブにはしない（全部の試験・記事が、いつも HTML にも画面にもある）。
      見出し「目的から選ぶ」と、分野ごとの短い説明（だれ向けか）は、札の上に1回だけ残す（初めての人に札の意味が分かるように）。
    ・記事は、試験ごとに「まず読む3本」を絵柄つきのサムネイルで開いて出し、残りは「すべて見る」とたたんだ「ほかの記事」に（ArticleShelf.tsx）。
    ・比べる表は、下の「試験を比べる」から、関係する分野の中へ移した（CategorySection.tsx）。
    530行あったこのファイルは、部品（src/components/home/ の CategoryChips・CategorySection・ArticleShelf・ExamCard・CompareView・Fold）に分けました。

  ■ 2026-12-13 の組み直し（開発者の依頼「入口のページが非常に見にくい」→ UI の見直しの「案B」に決定）
    前は、最初の画面がヒーロー（試験の名前を7つ並べた長い文）・登録の案内・「目的から選ぶ」の説明でうまり、
    試験のカードは PC でも最初の画面の外（上から 1010px）でした。記事の色の大きなサムネイル（約24枚）が試験のカードより目立ち、
    ページも PC で約8画面分ありました。そこで上の方を、次の順に組み直しました。
    1. 小さな見出し（サイトの名前と短い一文 HOME_LEAD。前の大きなヒーローの枠はやめた）
    2. 試験を選ぶ … 全部の試験の小さなカード（ExamPicker.tsx）。PC は分野ごとに1段、スマホは横長の行
    3. 登録の案内（ログインしていない人）… 一覧の下。ログインしている人の「おかえりなさい」の欄は、一覧の上
       （同じ部品 PortalHomePanel を、CSS の order で並べかえる。src/app/globals.css の portal-top）
    4. 分野ごとのまとまり（くわしいカード・比べる表・記事）… 記事はサムネイルをやめて文字のリストに（ArticleShelf.tsx）
    5. 特長・よくある質問・お知らせ（変えていない）
    「目的から選ぶ」の見出しと、分野ごとの試験の名前の一覧（GoalIntro）は、2. の一覧と同じことのくり返しになるのでやめました。
    分野の札の列（CategoryChips）は、4. の分野のまとまりへ移るために残しています。
    ページの幅は、ヘッダー・フッターと同じ max-w-5xl にしました（前は本文だけ 4xl で、左の端がずれていた）。

  ■ ページの中の移動先（下のタブバーの行き先。src/app/layout.tsx の TAB_ITEMS）
    #home-goal ＝「試験を選ぶ」の見出し（タブの「試験」。2026-12-13 までは「目的から選ぶ」の見出し）、
    #home-news ＝「お知らせ」の見出し（タブの「お知らせ」）。

  だれが見ても同じ内容なので、ビルドのときに HTML を作る静的なページです。人ごとの部分は「あなたの欄」（PortalHomePanel）だけで、
  それもブラウザで読みます（このページの HTML には、骨組みだけが入る）。
*/

import { CategoryChips } from "@/components/home/CategoryChips";
import { catAnchor, CategorySection } from "@/components/home/CategorySection";
import { ExamPicker } from "@/components/home/ExamPicker";
import { Fold } from "@/components/home/Fold";
import { PortalHomePanel } from "@/components/home/PortalHomePanel";
import { JsonLd } from "@/components/JsonLd";
import { Card } from "@/components/ui/Card";
import { HOME_LEAD, SITE_NAME, SITE_ORIGIN, TAGLINE } from "@/lib/brand";
import { examHref, groupExamsByCategory } from "@/lib/exams";
import { formatNewsDate, NEWS } from "@/lib/news";
import { FAQ, FEATURES } from "@/lib/home-content";
import { faqJsonLd, ORGANIZATION, publicPage } from "@/lib/seo";

// 題名は layout.tsx の既定の題名、説明・正規の URL・SNS のカードはここで（src/lib/seo.ts）
export const metadata = publicPage("/", null, TAGLINE);

/**
 * 構造化データ。WebSite ＝「このサイトの名前と URL」、Organization ＝「このサイトの運営者」。
 * "@context" は「schema.org の言葉で書いています」という印。
 */
const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  // @id ＝ このデータを、ほかの構造化データから指すための名前（運営者の Organization の "#organization" と同じ書き方）
  "@id": `${SITE_ORIGIN}/#website`,
  name: SITE_NAME,
  url: `${SITE_ORIGIN}/`,
  inLanguage: "ja",
  description: TAGLINE,
  publisher: { "@id": ORGANIZATION["@id"] },
};
const ORGANIZATION_JSON_LD = { "@context": "https://schema.org", ...ORGANIZATION };

/**
 * 構造化データ「試験の一覧」（ItemList）。公開中の試験のサイトを、画面と同じ順（分野の順）に並べる。
 * 検索エンジンに「このページは、これらのサイトへの入口です」と伝えるため。
 */
const EXAM_LIST_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "スタディしけんで解ける試験",
  itemListElement: groupExamsByCategory()
    .flatMap((g) => g.exams)
    .filter((e) => examHref(e) !== null)
    .map((e, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: `${e.name}の模擬試験・練習問題`,
      url: e.url,
    })),
};

/** トップに出すお知らせの数（それより前のものは「以前のお知らせ」にたたむ） */
const NEWS_SHOWN = 3;

/** トップページ */
export default function Home() {
  const groups = groupExamsByCategory();
  const recentNews = NEWS.slice(0, NEWS_SHOWN);
  const olderNews = NEWS.slice(NEWS_SHOWN);
  return (
    // max-w-5xl ＝ ヘッダー・フッターと同じ幅（左の端をそろえる。docs/design/brand.md の 6章）
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <JsonLd data={WEBSITE_JSON_LD} />
      <JsonLd data={ORGANIZATION_JSON_LD} />
      <JsonLd data={EXAM_LIST_JSON_LD} />
      <JsonLd data={faqJsonLd(FAQ)} />
      {/*
        portal-top ＝ 見出し・「あなたの欄」・「試験を選ぶ」を包む箱（縦に並べる flex。src/app/globals.css）。
        HTML の順は「見出し → あなたの欄 → 試験を選ぶ」。ログインしていない人には、CSS の order で
        「見出し → 試験を選ぶ → 登録の案内」の見た目の順にする（来た人がまずしたいのは、試験を選ぶことなので）。
        ログインしている人（<html> の home-member）には HTML の順のまま、「おかえりなさい」の欄を一覧の上に出す。
      */}
      <div className="portal-top">
        {/*
          小さな見出し（2026-12-13）。前の大きなヒーローの枠（PageHeader の hero）はやめて、サイトの名前と短い一文だけにした。
          検索結果の説明（TAGLINE。試験の名前を全部入れた長い文）は、metadata と構造化データに残している。
        */}
        <header className="portal-intro mb-6">
          <h1 className="text-2xl leading-snug font-bold text-navy sm:text-3xl">{SITE_NAME}</h1>
          <p className="mt-1 leading-relaxed text-sub">{HOME_LEAD}</p>
        </header>

        {/*
          ホームの「あなたの欄」（2026-12-06 開発者の依頼「ログインしていれば いま取り組んでいる試験、
          ログアウトであればログインや登録を促す」）。人ごとの中身なので、ブラウザで読む部品（HomeWelcome.tsx の説明）。
          このページの HTML はだれが見ても同じで、ここにはいつも骨組みだけが入る。
        */}
        <PortalHomePanel />

        {/* 試験を選ぶ（全部の試験の小さなカード）。portal-picker は、上の並びの順番の印 */}
        <ExamPicker groups={groups} className="portal-picker" />
      </div>

      {/*
        home-categories ＝ 分野のまとまり全部を包む箱。上に貼りつく札の列（position: sticky）は、
        包む箱の中でだけ貼りつくので、この箱の終わり（特長の手前）で、札の列も一緒に上へ流れていく。
        home-smooth-scroll ＝ このページがあるときだけ、ページの中の移動をなめらかにする印（src/app/globals.css）。
      */}
      <div className="home-categories home-smooth-scroll" data-testid="home-categories">
        {/* ここから下が「くわしく見る」場所だと分かるように、1行だけ説明を置く（見出しにはしない。分野の見出し h2 と並べるため） */}
        <p className="mb-2 text-sm text-sub">分野ごとに、試験のくわしい説明・比べ方・記事をまとめています。</p>
        <CategoryChips
          chips={groups.map((g) => ({ id: g.category.id, label: g.category.short, anchor: catAnchor(g.category) }))}
          endId="home-features"
        />
        {groups.map((g) => (
          <CategorySection key={g.category.id} category={g.category} exams={g.exams} />
        ))}
      </div>

      <section aria-labelledby="home-features" className="mb-10">
        <h2 id="home-features" className="section-title mb-3">
          {SITE_NAME}の特長
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <li key={f.title} className="rounded-lg border border-line bg-paper px-4 py-3 shadow-sm">
              <h3 className="font-bold text-navy">
                <span aria-hidden="true">✓ </span>
                {f.title}
              </h3>
              <p className="mt-1 text-sm">{f.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="home-faq" className="mb-10">
        <h2 id="home-faq" className="section-title mb-3">
          よくある質問
        </h2>
        {/* 質問だけを並べ、押すと答えが開く。答えも HTML に入っているので、構造化データ（FAQPage）と中身はそろっている */}
        <div className="space-y-2">
          {FAQ.map((item) => (
            <Fold key={item.q} summary={<h3 className="text-base">{item.q}</h3>}>
              <p className="text-sm">{item.a}</p>
            </Fold>
          ))}
        </div>
      </section>

      <section aria-labelledby="home-news">
        <h2 id="home-news" className="section-title mb-3">
          お知らせ
        </h2>
        <Card>
          <ul className="space-y-2 text-sm" data-testid="news">
            {recentNews.map((n) => (
              <NewsRow key={n.date + n.text} date={n.date} text={n.text} />
            ))}
          </ul>
          {olderNews.length > 0 && (
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer text-navy underline underline-offset-4">以前のお知らせ（{olderNews.length}件）</summary>
              <ul className="mt-2 space-y-2">
                {olderNews.map((n) => (
                  <NewsRow key={n.date + n.text} date={n.date} text={n.text} />
                ))}
              </ul>
            </details>
          )}
        </Card>
      </section>
    </main>
  );
}

/**
 * お知らせ1行（日付と本文）。
 *
 * @param props.date "YYYY-MM-DD"
 * @param props.text 本文
 */
function NewsRow({ date, text }: { date: string; text: string }) {
  return (
    <li className="flex flex-col gap-0.5 sm:flex-row sm:gap-4">
      <time dateTime={date} className="shrink-0 text-sub">
        {formatNewsDate(date)}
      </time>
      <span>{text}</span>
    </li>
  );
}
