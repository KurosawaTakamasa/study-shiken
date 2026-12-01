/*
  ================================================================
  /sets/[setId]：回の開始画面と解答画面（模擬試験・論点の練習で共通）
  ================================================================
  [setId] は URL の一部（/sets/j1-mock-01 の「j1-mock-01」）を受け取る「動的ルート」です。
  Next.js 16 では params は Promise（あとで中身が届く値）です。知らない回の ID は 404（notFound）にします。
  URL はだれでも書き換えられるので、回の一覧（sets.json）にあるかで確かめます。

  ■ params を <Suspense> で囲まずに読む理由（2026-11-29 の SEO・表示の速さの点検で変えた）
    generateStaticParams ＝ ビルドのときに作っておくページ（すべての回）の一覧。
    Cache Components が有効でも、generateStaticParams があれば、ページの中で params をそのまま await してよく、
    ビルドのときに回ごとの「中身まで入った HTML」が作られます（node_modules/next/dist/docs の dynamic-routes.md
    「With generateStaticParams」）。
    以前は <Suspense> で囲んでいたため、HTML の最初には「読み込んでいます…」だけが入り、中身は後から差し替わっていました。
    そのとき下のフッターが押し下げられて画面がずれ（CLS）、中身が出るのも遅れていました。
    また、知らない回の ID のときに notFound() が「200 のまま中身だけ 404」になっていたのが、ちゃんと 404 を返すようになります。

  解く・採点するのは、ブラウザ側の部品 ExamRunner（サーバーアクションを呼ぶ）です。
*/

import Link from "next/link";
import { notFound } from "next/navigation";

import { MOCK_MINUTES, MOCK_POINTS, setQuestionIds, type Joho1Set } from "@study-shiken/joho1-core/sets";
import { findTopic, topicName } from "@study-shiken/joho1-core/topics";
import { wordsForTopics } from "@study-shiken/joho1-core/words";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ExamRunner } from "@/components/ExamRunner";
import { GuestRecordList } from "@/components/GuestRecordList";
import { setSummary } from "@/components/sets/SetList";
import { Notice, PageHeader } from "@/components/ui/Card";
import { articlesForArea } from "@/lib/articles";
import { findSet, loadBody, loadSets } from "@/lib/questions.server";
import { fitTitle, pageMetadata } from "@/lib/seo";
import { hasTopicPage, shortTopicName } from "@/lib/topic-pages";

/**
 * 回の説明の文（画面の見出しの下と、検索結果の説明に使う）。回ごとに違う文にする
 * （どの回も同じ説明だと、検索エンジンが「中身の同じページ」とみなしやすいため）。
 *
 * @param set 回
 * @returns 説明の文
 */
function describe(set: Joho1Set): string {
  return set.mode === "mock"
    ? `共通テスト「情報Ⅰ」の${set.title.replace("【見本】", "")}。${setSummary(set)}。空欄ごとに解説つき。`
    : `共通テスト「情報Ⅰ」の論点 ${set.topic}「${topicName(set.topic ?? "")}」の練習 第${set.number}回。${setSummary(set)}。空欄ごとに解説つき。`;
}

/**
 * 検索結果の題名（回ごとに違う文）。画面の見出し（set.title。例「P01 の練習 第1回」）は変えず、
 * 検索結果では、検索されそうな言葉（情報Ⅰ・論点の名前・「練習問題」「60分・100点」）を前に置きます。
 * 論点の ID（P01 など）は検索されないので、題名には入れません（見出しとパンくずには残る）。
 * 長い論点の名前は、検索結果の幅に収まるよう後ろを削ります（src/lib/seo.ts の fitTitle）。
 *
 * @param set 回
 * @returns 題名（後ろに pageMetadata が「｜スタディしけん」を付ける）
 */
function seoTitle(set: Joho1Set): string {
  return set.mode === "mock"
    ? `情報Ⅰ ${set.title.replace("【見本】", "")}（${MOCK_MINUTES}分・${MOCK_POINTS}点）`
    : fitTitle("情報Ⅰ ", shortTopicName(topicName(set.topic ?? "")), `の練習問題 第${set.number}回`);
}

/**
 * 回ごとの題名・説明・正規の URL・SNS のカード（og:url も入れるため pageMetadata で作る。src/lib/seo.ts）。
 * generateMetadata ＝ URL の値によって変わる題名などを作る、Next.js の決まった名前の関数。
 *
 * @param props.params URL の [setId] の値（Promise）
 */
export async function generateMetadata({ params }: PageProps<"/sets/[setId]">) {
  const { setId } = await params;
  const set = findSet(setId);
  // 知らない ID は 404 の画面になる。念のため、検索に載せない印も付ける
  if (!set) return { title: "見つかりません", robots: { index: false, follow: false } };
  return pageMetadata({ title: seoTitle(set), description: describe(set), path: `/sets/${set.id}`, withImage: true });
}

/*
  ensureStatic = "navigation" ＝ 「このページは、中身まで丸ごと静的に（ビルドのときと同じく、前もって作れる形で）作る」という Next.js の指定
  （AWS AI のアプリの /sets/[setId] と同じ。node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/02-route-segment-config/ensureStatic.md）。
  知らない ID（generateStaticParams にない ID）で開かれたとき、Next.js は、ヘッダーなどの外枠を先に送って（HTTP 200）
  残りをあとから流す動きをします（next.config.ts の partialPrefetching の「外枠を先に出す」しくみ）。
  それだと notFound() の時点で 200 が送られたあとなので、404 にできません（検索エンジンが「中身の薄いページ」とみなす「ソフト 404」）。
  この指定があると、ページを最後まで作ってから返すので、知らない ID は本当の 404 になります。
*/
export const ensureStatic = "navigation";

/*
  instant = false ＝ 「このページへの移動は、<Suspense> の仮の表示なしで、中身ができるまで待ってよい」という Next.js の指定
  （node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/02-route-segment-config/instant.md）。
  開発サーバー（npm run dev）は、params を <Suspense> の外で読むと「移動が遅くなるかもしれない」というエラーを画面に出します。
  このページは、すべての回をビルドのときに丸ごと作る（上の ensureStatic）ので、実際の移動は待たずに済みます。
  そのため、この確かめを止めます（本番のビルド・動きは変わらない。開発の画面に赤いエラーが出なくなるだけ）。
*/
export const instant = false;

/** ビルドのときに作るページ（すべての回） */
export function generateStaticParams() {
  return loadSets().map((s) => ({ setId: s.id }));
}

/**
 * 画面の見出し（h1）に出す回の名前（2026-12-01 の UI の点検で足した）。
 * 回の名前（set.title）は、論点の練習では「P01 の練習 第1回」のように記号だけで、読む人にも検索エンジンにも
 * 何の練習か分かりません。そこで、論点の名前を前に出し、記号はかっこに入れます。
 * 模擬試験は回の名前のままです（「模擬試験 第1回」で中身が分かるため）。
 *
 * @param set 回
 * @returns 見出しの文字（例「アルゴリズムとプログラミング（P01）の練習 第1回」）
 */
function headingTitle(set: Joho1Set): string {
  if (set.mode === "mock" || !set.topic) return set.title;
  return `${shortTopicName(topicName(set.topic))}（${set.topic}）の練習 第${set.number}回`;
}

/**
 * 次に解く回（結果の画面の「次の回を解く」に使う。2026-12-01）。
 * 模擬試験は次の番号の模擬試験、論点の練習は同じ論点の次の回です。最後の回なら null（ボタンを出さない）。
 * このアプリは、すべての回を登録なしで解けるので、ゲストでも、どの回を勧めてもかまいません。
 *
 * @param set 今の回
 * @returns 次の回の ID と見出し。なければ null
 */
function nextSetOf(set: Joho1Set): { id: string; title: string } | null {
  const next = loadSets().find((s) => s.mode === set.mode && s.topic === set.topic && s.number === set.number + 1);
  return next ? { id: next.id, title: headingTitle(next) } : null;
}

/**
 * 結果の画面で、苦手な分野・論点から先に進めるための材料（2026-12-01）。
 * 結果の画面はブラウザで動く部品なので、記事の一覧や「論点のページがあるか」は読めません。
 * そこで、この回に出る分野の記事と、論点のページ（ある論点だけ）の名前を、サーバーで作って渡します。
 * 記事の題名と論点の名前だけで、正解・解説は入っていません（解く前に渡してよいもの）。
 *
 * @param ids 回の問題の ID
 * @returns areaArticles ＝ 分野 → 記事（slug と題名）、topicPages ＝ 論点の ID → 論点の名前（ページのある論点だけ）
 */
function studyLinksFor(ids: string[]) {
  const topicIds = [...new Set(ids.flatMap((id) => loadBody(id).topics))];
  const areas = [...new Set(topicIds.map((t) => findTopic(t)?.area).filter((a): a is NonNullable<typeof a> => a !== undefined))];
  return {
    areaArticles: Object.fromEntries(areas.map((a) => [a, articlesForArea(a).map((x) => ({ slug: x.slug, title: x.title }))])),
    topicPages: Object.fromEntries(topicIds.filter((t) => hasTopicPage(t)).map((t) => [t, shortTopicName(topicName(t))])),
  };
}

/**
 * 問題ごとの「関係する用語」（結果の画面で、解説の下に出す。問題の論点の用語を5つまで。slug と名前だけ）。
 * 用語は答えではない学習用のデータなので、解く前に渡してかまいません（問題の正解・解説とは別）。
 *
 * @param ids 回の問題の ID
 * @returns 問題の ID → 用語の並び
 */
function relatedWordMap(ids: string[]): Record<string, { slug: string; term: string }[]> {
  return Object.fromEntries(ids.map((id) => [id, wordsForTopics(loadBody(id).topics, 5).map((w) => ({ slug: w.slug, term: w.term }))]));
}

/**
 * 回のページ（外枠）。URL の値を読んで、中身は SetBody が作る（<Suspense> で囲まない理由は、ファイルの先頭）。
 * async ＝ 中で await（Promise の中身が届くまで待つ）を使う関数の印。
 *
 * @param props.params URL の [setId] の値（Promise）
 */
export default async function SetPage({ params }: PageProps<"/sets/[setId]">) {
  const { setId } = await params;
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <SetBody setId={setId} />
    </main>
  );
}

/**
 * 回の中身（見出し・解答の流れ・この回の中身・この回の記録）。
 *
 * @param props.setId URL の [setId] の文字（知らない ID なら 404）
 */
function SetBody({ setId }: { setId: string }) {
  const set = findSet(setId);
  if (!set) notFound();
  const list = set.mode === "mock" ? { name: "模擬試験", href: "/mock" } : { name: "論点の練習", href: "/practice" };
  const ids = setQuestionIds(set);
  // 関連する解説記事：論点の練習はその論点の分野の記事、模擬試験は試験の全体の話の記事（src/lib/articles.ts の articlesForArea）
  const articles = articlesForArea(set.topic ? findTopic(set.topic)?.area : undefined);
  const linkClass = "text-navy underline underline-offset-4 hover:no-underline";
  return (
    <>
      {/* パンくず（画面の案内と、検索エンジン向けの BreadcrumbList を一緒に出す） */}
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, list, { name: set.title, href: `/sets/${set.id}` }]} />
      {/*
        見出し（h1）には、試験の名前と回の名前を入れる（検索エンジンが「何のページか」を読み取るため）。
        見た目は短く保ちたいので、試験の名前だけを小さい1行にする（生物基礎のアプリの回のページと同じ形）
      */}
      <PageHeader
        title={
          <>
            <span className="block text-sm font-normal text-sub">共通テスト 情報Ⅰ</span>
            {headingTitle(set)}
          </>
        }
        description={set.mode === "mock" ? `${describe(set)}時間になると、それまでの解答で自動的に提出されます。` : describe(set)}
      />
      {set.draft && (
        <Notice kind="warning" title="見本の回です" className="mb-4" data-testid="draft-notice">
          <p className="text-sm">
            まだ確認の済んでいない問題で組んだ、画面の形を確かめるための回です。公開のときには、確認の済んだ問題の回に入れ替わります。
          </p>
        </Notice>
      )}
      <ExamRunner
        setId={set.id}
        title={set.title}
        startLabel={set.mode === "mock" ? "模擬試験を始める" : "練習を始める"}
        relatedWords={relatedWordMap(ids)}
        nextSet={nextSetOf(set)}
        studyLinks={studyLinksFor(ids)}
      />

      {/*
        この回の中身（大問の型と題材）。解く前に範囲を知りたい人のためと、ページごとに違う中身を検索エンジンに伝えるため。
        <details> ＝ 押すと開く欄（解いている間に目に入らないよう、最初は閉じておく）。正解は入っていない（body の title だけ）。
      */}
      <details className="mt-8 rounded-md border border-line bg-paper p-4" data-testid="set-contents">
        <summary className="min-h-11 cursor-pointer font-bold text-navy">この回の中身（{ids.length}問）</summary>
        <div className="mt-3 space-y-3 text-sm">
          {set.sections.map((s) => (
            <section key={s.title}>
              <h2 className="mb-1 font-bold">{s.title}</h2>
              <ul className="list-disc space-y-0.5 pl-5">
                {s.questionIds.map((id) => {
                  const b = loadBody(id);
                  return (
                    <li key={id}>
                      {b.title}（
                      {/*
                        論点は「記号 名前」で出し、論点のページ（/topics/<記号>）があればリンクにする（2026-12-01）。
                        記号だけでは何の論点か分からないうえ、回のページから論点のページへ進む道がなかったため。
                        ページのない論点（用語も練習の回もない論点）はリンクにしない（リンク切れにならないように）
                      */}
                      {b.topics.map((t, i) => (
                        <span key={t}>
                          {i > 0 && "・"}
                          {hasTopicPage(t) ? (
                            <Link href={`/topics/${t}`} className={linkClass}>
                              {t} {shortTopicName(topicName(t))}
                            </Link>
                          ) : (
                            `${t} ${shortTopicName(topicName(t))}`
                          )}
                        </span>
                      ))}
                      ）
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </details>

      {/*
        関連する解説記事（2026-12-01。AWS AI のアプリの回のページと同じ考え方）。
        解いた人がその分野の解説を読みに行けるようにするためと、記事と回のページをたがいにリンクでつなぐため
      */}
      {articles.length > 0 && (
        <section aria-labelledby="set-articles" className="mt-8" data-testid="set-articles">
          <h2 id="set-articles" className="mb-2 text-lg font-bold text-navy">
            関連する解説記事
          </h2>
          <ul className="list-disc space-y-1 pl-6">
            {articles.map((a) => (
              <li key={a.slug}>
                <Link href={`/articles/${a.slug}`} className={linkClass}>
                  {a.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="set-records" className="mt-8">
        <h2 id="set-records" className="mb-2 text-lg font-bold text-navy">
          この回の記録
        </h2>
        <GuestRecordList setId={set.id} />
      </section>
    </>
  );
}
