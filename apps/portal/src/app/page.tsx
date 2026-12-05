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

  だれが見ても同じ内容なので、ビルドのときに HTML を作る静的なページです。
*/

import type { ReactNode } from "react";

import type { ArtMotif } from "@study-shiken/ui/ExamArt";
import { HSCROLL, HSCROLL_ITEM, Thumb } from "@study-shiken/ui/MobileParts";
import { analyzeTable, bodyCellClass, headCellClass } from "@study-shiken/ui/table-layout";

import { PortalHomePanel } from "@/components/home/PortalHomePanel";
import { JsonLd } from "@/components/JsonLd";
import { buttonClass } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { SITE_NAME, SITE_ORIGIN, TAGLINE } from "@/lib/brand";
import { examHref, groupExamsByCategory, statusLabel, type ExamCategory, type ExamEntry } from "@/lib/exams";
import { formatNewsDate, NEWS } from "@/lib/news";
import { ARTICLE_LINKS, COMPARES, FAQ, FEATURES, type CompareTable } from "@/lib/home-content";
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

/** 記事のリンクの見た目（下線つき。マウスを乗せると下線を消す） */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** 分野の見出しの、ページの中の移動先（#cat-ipa など） */
const catAnchor = (c: ExamCategory) => `cat-${c.id}`;

/**
 * 押すと開く欄（<details> と <summary>。HTML だけで開け閉めでき、JavaScript が要らない）。
 * 長い表・記事の一覧・質問の答えを、見たい人だけが開けるようにして、ページを短く保つために使う。
 *
 * @param props.summary 閉じているときにも見える見出し
 * @param props.children 開くと見える中身
 * @param props.testId テスト用の印（省略できる）
 */
function Fold({ summary, children, testId }: { summary: ReactNode; children: ReactNode; testId?: string }) {
  return (
    <details className="group rounded-lg border border-line bg-paper shadow-sm" data-testid={testId}>
      {/*
        list-none と [&::-webkit-details-marker]:hidden で、ブラウザが付ける三角の印を消し、
        右はしに自前の「＋／−」を出す（開いているかどうかを、group-open: で切り替える）。
      */}
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-bold text-navy [&::-webkit-details-marker]:hidden">
        {/* 見出し（<h3> など）は <summary> の直下に置く決まりなので、文字のときだけ <span> で包む */}
        {typeof summary === "string" ? <span>{summary}</span> : summary}
        <span aria-hidden="true" className="shrink-0 text-lg leading-none text-sub">
          <span className="group-open:hidden">＋</span>
          <span className="hidden group-open:inline">−</span>
        </span>
      </summary>
      <div className="border-t border-line px-4 py-3">{children}</div>
    </details>
  );
}

/**
 * 試験のカードの上の線の色（2026-12-06 開発者の決定「試験ごとにアクセントの色を変え、入口のカードの色の印もそれに合わせる」）。
 * 各試験のサイトのアクセントの色（packages/ui/src/brand.css の --color-exam-…。docs/design/brand.md の 8章）と同じにして、
 * 入口でカードを選んでサイトへ移ったときに、同じ色で「つながっている」と分かるようにする。
 * Tailwind はファイルの中の文字からクラスを見つけるので、"border-t-exam-" + id のように組み立てず、そのまま書く。
 */
const EXAM_CARD_TOP: Record<string, string> = {
  fe: "border-t-exam-fe",
  sc: "border-t-exam-sc",
  clf: "border-t-exam-clf",
  aif: "border-t-exam-aif",
  saa: "border-t-exam-saa",
  aib: "border-t-exam-aib",
  joho1: "border-t-exam-joho1",
  bio: "border-t-exam-bio",
};

/**
 * 試験のカード1枚。
 * 試験名・補足・使い方の目安の印・できること（3つ）・ボタンを、どの試験でも同じ形で並べる（見比べやすくするため）。
 * 公開中ならアプリへのボタンを出し、準備中なら「準備中」の印だけ出す（リンクは出さない）。
 * 「公開中」の印は出さない（ほとんどが公開中で、印が並ぶとかえって読みにくいため）。
 *
 * @param props.exam 試験の情報
 * @param props.category 試験の分野（カードの上の線の色）
 */
function ExamCard({ exam, category }: { exam: ExamEntry; category: ExamCategory }) {
  const href = examHref(exam);
  return (
    <Card
      as="article"
      // カードの上の線は、その試験のサイトのアクセントの色（EXAM_CARD_TOP）。一覧にない試験は、分野の色のまま
      className={`flex h-full flex-col border-t-4 ${EXAM_CARD_TOP[exam.id] ?? category.accent.cardTop}`}
      data-testid={`exam-${exam.id}`}
    >
      {/*
        サムネイル（スマホ・タブレットの見た目のときだけ。2026-12-06 開発者の依頼「note のアプリのような雰囲気に」）。
        画像は作らず、その試験のサイトのアクセントの色（--color-exam-<id>）に、試験の略号を大きく出す。
        飾りなので読み上げない（Thumb の中で aria-hidden）。カードの名前・リンクは変わらない。
      */}
      {EXAM_CARD_TOP[exam.id] && (
        <Thumb
          mark={exam.id.toUpperCase()}
          caption={category.title}
          color={`var(--color-exam-${exam.id})`}
          // 絵柄：その試験のモチーフと、試験のカードの模様（輪）。ExamArt.tsx（2026-12-06「カードが単調なので絵柄を」）。
          // EXAM_CARD_TOP にある試験だけがここに来るので、id はかならずモチーフのある試験の ID
          art={exam.id as ArtMotif}
          kind="exam"
          className="mb-3 hidden aspect-[16/9] w-full mob:flex"
        />
      )}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="text-lg font-bold text-navy">{exam.name}</h3>
        {href === null && (
          // 状態の印。色だけでなく、記号と文字でも伝える
          <span className="shrink-0 rounded-full border border-sub px-2 py-0.5 text-xs font-bold text-sub" data-testid="exam-status">
            <span aria-hidden="true">○ </span>
            {statusLabel(exam.status)}
          </span>
        )}
      </div>
      <p className="mt-0.5 text-sm text-sub">{exam.sub}</p>
      <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="使い方の目安">
        {exam.tags.map((t) => (
          <li key={t} className={`rounded border px-1.5 py-0.5 text-xs font-bold ${category.accent.chip}`}>
            {t}
          </li>
        ))}
      </ul>
      <ul className="mt-3 flex-1 list-disc space-y-1 pl-5 text-sm">
        {exam.features.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      {href !== null ? (
        // 別のサイト（サブドメイン）へ移るので、Next.js の Link ではなく、ふつうの <a> を使う。
        // 文字の折り返し：日本語は、ブラウザがどの文字の間でも折り返してよいと考えるため、スマホの細い画面では
        // 「AWS 認定 AI プラク／ティショナーの演習へ」のように語の途中で折れてしまいます。そこで、
        //   break-keep（word-break: keep-all）＝ 空白の位置でだけ折り返す
        //   [overflow-wrap:anywhere] ＝ それでも1行に入りきらない語だけは、どこで折ってもよい（カードが横にはみ出さないように）
        // の2つを付けます。「語を折り返さない箱」にすると、いちばん長い語に合わせてカードの列ごと広がり、画面からはみ出しました。
        <a href={href} className={buttonClass("primary", "md", "mt-4 w-full text-center break-keep [overflow-wrap:anywhere]")}>
          {exam.name}の演習へ
        </a>
      ) : (
        <p className="mt-4 text-sm text-sub">公開まで、もうしばらくお待ちください。</p>
      )}
    </Card>
  );
}

/**
 * 「目的から選ぶ」の入口（分野ごとに1つ）。押すと、下のその分野の見出しへ移る。
 * 分野の中の試験の名前も小さく並べ、どこを押せばよいか、押す前に分かるようにする。
 *
 * @param props.groups 分野と、その分野の試験の組
 */
function GoalNav({ groups }: { groups: { category: ExamCategory; exams: ExamEntry[] }[] }) {
  return (
    <nav aria-labelledby="home-goal" className="mb-10">
      <h2 id="home-goal" className="section-title mb-3">
        目的から選ぶ
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {groups.map(({ category, exams }) => (
          <li key={category.id}>
            <a
              href={`#${catAnchor(category)}`}
              className={`flex h-full flex-col rounded-lg border border-l-4 border-line bg-paper px-4 py-3 shadow-sm hover:bg-bg ${category.accent.headLeft}`}
              data-testid={`goal-${category.id}`}
            >
              <span className="flex items-center justify-between gap-2 font-bold text-navy">
                {category.goal}
                <span aria-hidden="true" className="text-sub">
                  ↓
                </span>
              </span>
              <span className="mt-1 text-sm text-sub">{exams.map((e) => e.name).join("・")}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * おすすめの順番（「A → B → C」）。各段は、下にあるその試験のカードへのページの中のリンク。
 * <ol>（番号つきの並び）にするのは、順番に意味があることを、読み上げソフトにも伝えるため。
 *
 * @param props.path 分野のおすすめの順番
 * @param props.category 分野（印の色）
 */
function PathGuide({ path, category }: { path: NonNullable<ExamCategory["path"]>; category: ExamCategory }) {
  return (
    <div className="mb-4 rounded-lg border border-line bg-paper px-4 py-3" data-testid={`path-${category.id}`}>
      <p className="text-sm font-bold text-navy">おすすめの順番</p>
      <ol className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-2 text-sm">
        {path.steps.map((step, i) => (
          <li key={step.examId} className="flex items-center gap-2">
            {i > 0 && (
              <span aria-hidden="true" className="text-sub">
                →
              </span>
            )}
            <a href={`#exam-card-${step.examId}`} className={`rounded border px-2 py-1 font-bold hover:bg-bg ${category.accent.chip}`}>
              <span className="sr-only">{i + 1}番め：</span>
              {step.label}
            </a>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-sm text-sub">{path.note}</p>
    </div>
  );
}

/**
 * 分野1つ分のまとまり：見出し・だれ向けか・試験のカード・その分野の解説記事（たたむ）。
 *
 * @param props.category 分野
 * @param props.exams その分野の試験
 */
function CategorySection({ category, exams }: { category: ExamCategory; exams: ExamEntry[] }) {
  // その分野の試験の記事（試験の並びの順）。記事のない試験は出さない
  const articleGroups = exams
    .map((exam) => ({ exam, links: ARTICLE_LINKS.find((a) => a.examId === exam.id)?.items ?? [] }))
    .filter((g) => g.links.length > 0 && examHref(g.exam) !== null);
  const articleCount = articleGroups.reduce((n, g) => n + g.links.length, 0);
  const headId = catAnchor(category);
  return (
    // scroll-mt-20 ＝ 「目的から選ぶ」から移ってきたとき、上に固定したヘッダーに見出しが隠れないよう、少し上をあける
    <section aria-labelledby={headId} className="mb-12" data-testid={`category-${category.id}`}>
      <div className={`mb-4 border-l-4 pl-3 ${category.accent.headLeft}`}>
        <h2 id={headId} className="scroll-mt-20 text-xl font-bold text-navy">
          {category.title}
        </h2>
        <p className="mt-1 text-sm text-sub">{category.lead}</p>
      </div>
      {category.path && <PathGuide path={category.path} category={category} />}
      {/*
        PC の見た目では2列のます目。スマホ・タブレットの見た目では、カードが横に流れる1列（HSCROLL。2026-12-06）。
        カードは同じものの見た目を変えるだけなので、リンクの数・名前・data-testid は変わらない。
      */}
      <ul className={`grid gap-4 sm:grid-cols-2 ${HSCROLL}`}>
        {exams.map((e) => (
          // id ＝ おすすめの順番からのページの中の移動先。scroll-mt-20 で、固定したヘッダーにカードの上が隠れないようにする
          <li key={e.id} id={`exam-card-${e.id}`} className={`scroll-mt-20 ${HSCROLL_ITEM}`}>
            <ExamCard exam={e} category={category} />
          </li>
        ))}
      </ul>
      {articleCount > 0 && (
        <div className="mt-4">
          <Fold summary={`${category.title}の解説記事（${articleCount}本）`} testId={`articles-${category.id}`}>
            <div className="grid gap-5 sm:grid-cols-2">
              {articleGroups.map(({ exam, links }) => (
                <div key={exam.id}>
                  <h3 className="mb-2 text-sm font-bold text-navy">{exam.name}</h3>
                  {/* 別のサイト（サブドメイン）の記事なので、ふつうの <a> を使う */}
                  <ul className="list-disc space-y-2 pl-5 text-sm">
                    {links.map((a) => (
                      <li key={a.slug}>
                        <a href={`${exam.url}/articles/${a.slug}`} className={LINK}>
                          {a.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-sm">
                    <a href={`${exam.url}/articles`} className={LINK}>
                      {exam.name}の記事の一覧
                    </a>
                  </p>
                </div>
              ))}
            </div>
          </Fold>
        </div>
      )}
    </section>
  );
}

/**
 * 比べる表1つ。PC では表、スマホ（640px 未満）では試験ごとのカードの形で出す。
 * 表のままだとスマホで3つめの列が画面の外に出て、見出しも「合格の条／件」のように言葉の途中で折れたため（2026-11-29）。
 * 表とカードは同じ table.rows から作るので、内容がずれることはない。どちらか一方は display: none で、画面にも読み上げにも1つしか出ない。
 * <dl> ＝ 「項目名（dt）と中身（dd）」の組を並べる HTML の要素。読み上げソフトにも組として伝わります。
 *
 * PC の表の列の並べ方（折り返し・左右と上下のそろえ方）は、どのサイトの表とも同じ共通のルール
 * （packages/ui/src/table-layout.ts。2026-12-03）で決める。「100分」のような短い列は中央に、行の名前の列は折り返さない。
 *
 * @param props.table 比べる表
 */
function CompareView({ table }: { table: CompareTable }) {
  // head の1つめは空（行の見出しの列）なので、2つめから後が試験の名前
  const cols = table.head.slice(1).map((name, i) => ({ name, col: i + 1 }));
  const layout = analyzeTable(table.head, table.rows);
  return (
    <>
      <div className="space-y-4 sm:hidden" data-testid="compare-cards">
        {cols.map((c) => (
          <section key={c.name} aria-label={c.name} className="rounded-md border border-line">
            <h4 className="rounded-t-md bg-bg px-3 py-2 font-bold text-navy">{c.name}</h4>
            <dl className="divide-y divide-line text-sm">
              {table.rows.map((row) => (
                <div key={row[0]} className="px-3 py-2">
                  <dt className="text-xs font-bold text-sub">{row[0]}</dt>
                  <dd className="mt-0.5">{row[c.col]}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      {/* PC：表。表が画面の幅より広いときは、表の中だけ横に動かせる（ページ全体ははみ出さない） */}
      <div className="overflow-x-auto max-sm:hidden" data-testid="compare-table">
        <table className="w-full min-w-[32rem] border-collapse text-sm">
          <thead>
            <tr>
              {table.head.map((h, i) => (
                <th key={i} scope="col" className={`border border-line bg-bg px-3 py-2 font-bold ${headCellClass(layout, i, h)}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map(([label, ...cells]) => (
              <tr key={label}>
                <th scope="row" className={`border border-line bg-bg px-3 py-2 font-bold ${bodyCellClass(layout, 0, label)}`}>
                  {label}
                </th>
                {cells.map((cell, i) => (
                  <td key={i} className={`border border-line px-3 py-2 ${bodyCellClass(layout, i + 1, cell)}`}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-sub">{table.note}</p>
    </>
  );
}

/** トップページ */
export default function Home() {
  const groups = groupExamsByCategory();
  const recentNews = NEWS.slice(0, NEWS_SHOWN);
  const olderNews = NEWS.slice(NEWS_SHOWN);
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <JsonLd data={WEBSITE_JSON_LD} />
      <JsonLd data={ORGANIZATION_JSON_LD} />
      <JsonLd data={EXAM_LIST_JSON_LD} />
      <JsonLd data={faqJsonLd(FAQ)} />
      {/* トップのいちばん上の枠（ヒーロー）。白からごく薄い紺へ変わる枠に、大きめの見出し（packages/ui/src/Card.tsx の PageHeader。2026-12-05 docs/design/brand.md） */}
      {/*
        home-top ＝ ヒーローと「あなたの欄」を包む箱。ログインしている人には、欄をヒーローより上に出し、
        ヒーローは題名と memberLead の一文だけにする（packages/ui/src/mobile.css の 7章。2026-12-06）
      */}
      <div className="home-top">
        <PageHeader variant="hero" title={SITE_NAME} description={TAGLINE} art="portal" memberLead="いま取り組んでいる試験の続きから、どうぞ。" />

        {/*
          ホームの「あなたの欄」（2026-12-06 開発者の依頼「ログインしていれば いま取り組んでいる試験、
          ログアウトであればログインや登録を促す」）。人ごとの中身なので、ブラウザで読む部品（HomeWelcome.tsx の説明）。
          このページの HTML はだれが見ても同じで、ここにはいつも骨組みだけが入る。
        */}
        <PortalHomePanel />
      </div>

      <GoalNav groups={groups} />

      {groups.map((g) => (
        <CategorySection key={g.category.id} category={g.category} exams={g.exams} />
      ))}

      {COMPARES.length > 0 && (
        <section aria-labelledby="home-compare" className="mb-10">
          <h2 id="home-compare" className="section-title mb-3">
            試験を比べる
          </h2>
          <div className="space-y-3">
            {COMPARES.map((t) => (
              <Fold key={t.title} summary={t.title}>
                <CompareView table={t} />
              </Fold>
            ))}
          </div>
        </section>
      )}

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
