/*
  ================================================================
  /sets/[setId]：回の開始画面と解答画面（模擬試験・分野別の練習で共通）
  ================================================================
  [setId] は URL の一部（/sets/aif-mock-01 の「aif-mock-01」）を受け取る「動的ルート」です。
  Next.js 16 では params は Promise（あとで中身が届く値）です。知らない回の ID は 404（notFound）にします。
  URL はだれでも書き換えられるので、回の一覧（sets.json）にあるかで確かめます。

  ■ params を <Suspense> の中で読む理由
    Cache Components が有効なので、URL の値に頼らない部分（外枠）を先に作っておき、URL の値で変わる部分は
    <Suspense> の中で読みます（基本情報のアプリの /sets/[setId] と同じ書き方。node_modules/next/dist/docs の dynamic-routes.md）。
    知らない ID を本当の 404 にするしくみは、下の ensureStatic の説明（2026-11-29 の SEO の点検で足した）。

  generateStaticParams ＝ ビルドのときに作っておくページ（すべての回）の一覧。
  ログインしているかどうかで変わる部分（開始ボタンの案内・どこで採点するか）は、ブラウザ側の部品 ExamRunner が決めます。
*/

import { DOMAINS, domainName } from "@study-shiken/aif-core/domains";
import { canGuestTake } from "@study-shiken/aif-core/guest-access";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import type { AifSet } from "@study-shiken/aif-core/sets";
import { articlesForDomain } from "@study-shiken/roadmap/review";

import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ExamRunner } from "@/components/ExamRunner";
import type { DomainLinks } from "@/components/ResultView";
import { PageHeader } from "@/components/ui/Card";
import { ARTICLES, articlesForSet } from "@/lib/articles";
import { findSet, loadBody, loadSets } from "@/lib/questions.server";
import { pageMetadata } from "@/lib/seo";

/**
 * 回の説明の文（画面の見出しの下と、検索結果の説明に使う）。回ごとに違う文にする（2026-11-29 の SEO の対策。
 * どの回も同じ説明だと、検索エンジンが「中身の同じページ」とみなしやすいため）。
 *
 * @param set 回
 * @returns 説明の文
 */
function describe(set: AifSet): string {
  return set.mode === "mock"
    ? `AWS 認定 AI プラクティショナー（AIF-C01）の${set.title}。本番と同じ${set.questionIds.length}問・${set.minutes}分で、5つの分野から配点どおりに出題します。全問に解説つき。`
    : `AWS 認定 AI プラクティショナー（AIF-C01）の分野${set.domain}「${domainName(set.domain ?? 0)}」の練習 第${set.number}回。${set.questionIds.length}問を時間の制限なしで解けます。全問に解説つき。`;
}

/**
 * 結果の画面の「苦手な分野を復習する」「この分野を記事で復習する」に出すリンク（分野ごとの練習の第1回と、解説記事）を作る（2026-12-01）。
 * 記事は packages/roadmap の articlesForDomain で選ぶ（M-1。2026-12-06）。その分野だけを説明する記事を先にし、
 * 「出題範囲」のように全部の分野を持つ記事を後ろに回すため（記事の一覧の順のままだと、どの分野でも「出題範囲」が先頭に来ていた）。
 * 回と記事の一覧はサーバー側にあるので、ここで名前と URL だけにまとめて、ブラウザ側の部品（ExamRunner）に渡す。
 * 練習の第1回は、ゲストも解ける回（packages/aif-core/src/guest-access.ts）。
 *
 * @param sets すべての回
 * @returns 分野の番号ごとのリンク
 */
function domainLinks(sets: AifSet[]): DomainLinks {
  const links: DomainLinks = {};
  for (const d of DOMAINS) {
    const first = sets.find((s) => s.mode === "practice" && s.domain === d.id && s.number === 1);
    links[d.id] = {
      practice: first ? { id: first.id, title: first.title } : null,
      articles: articlesForDomain(ARTICLES, d.id),
    };
  }
  return links;
}

/**
 * この回で出るテーマ（問題のテーマの名前）を、分野ごとにまとめる。正解・解説は含まない（問題文のファイルの topic だけを読む）。
 *
 * @param set 回
 * @returns 分野の番号と、その分野のテーマの並び（分野の番号の順）
 */
function topicsByDomain(set: AifSet): { domain: number; topics: string[] }[] {
  const map = new Map<number, string[]>();
  for (const id of set.questionIds) {
    const b = loadBody(id);
    map.set(b.domain, [...(map.get(b.domain) ?? []), b.topic]);
  }
  return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([domain, topics]) => ({ domain, topics }));
}

/**
 * 回ごとの題名と正規の URL。
 * generateMetadata ＝ URL の値によって変わる題名などを作る、Next.js の決まった名前の関数。
 *
 * @param props.params URL の [setId] の値（Promise）
 */
export async function generateMetadata({ params }: PageProps<"/sets/[setId]">) {
  const { setId } = await params;
  const set = findSet(setId);
  // 知らない ID は 404 の画面になる。念のため、検索に載せない印も付ける
  if (!set) return { title: "見つかりません", robots: { index: false, follow: false } };
  /*
    検索結果の題名は「AWS AI プラクティショナー 模擬試験 第1回｜スタディしけん」の形。
    回の名前（set.title）だけだと、何の試験の回か検索結果で分からないので、試験の名前を前に付ける。
  */
  return {
    ...pageMetadata({ title: `AWS AI プラクティショナー ${set.title}`, description: describe(set), path: `/sets/${set.id}` }),
    /*
      回の開始画面は検索に出さない（noindex）が、ページの中のリンクはたどってよい（follow）。2026-12-13 の SEO の直し。
      回どうしのページがよく似ていて、sitemap の7割以上がこのページだったため、サイト全体が「中身のうすいページが多い」と
      見られたと考えられます（docs/research/seo-gsc-2026-12-13.md）。基本情報の /sets/[setId]（2026-11-21）と同じ扱いです。
      検索の受け皿は /mock・/practice の一覧です。sitemap.xml（src/app/sitemap.ts）からも外しています。
    */
    robots: { index: false, follow: true },
  };
}

/*
  ensureStatic = "navigation" ＝ 「このページは、中身まで丸ごと静的に（ビルドのときと同じく、前もって作れる形で）作る」という Next.js の指定。
  知らない ID（generateStaticParams にない ID）で開かれたとき、Next.js は、途中までの外枠を先に送って（HTTP 200）
  残りをあとから流す動きをします（partialPrefetching の「外枠を先に出す」しくみ）。それだと notFound() の時点で 200 が送られたあとなので、
  404 にできません。この指定があると、ページを最後まで作ってから返すので、知らない ID は本当の 404 になります
  （node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/02-route-segment-config/ensureStatic.md）。
  Cloudflare Workers の上では、知らない ID でこのページを作ろうとすると止まってしまうので、知らない ID は
  src/proxy.ts が、ページを作る前に 404 へ回しています（Cloudflare 移行の CF-8。2026-12-02）。
*/
export const ensureStatic = "navigation";

/** ビルドのときに作るページ（すべての回） */
export function generateStaticParams() {
  return loadSets().map((s) => ({ setId: s.id }));
}

/**
 * 回のページ（外枠）。中身は <Suspense> の中の SetBody が URL の値を読んで作る。
 *
 * @param props.params URL の [setId] の値（Promise）
 */
export default function SetPage({ params }: PageProps<"/sets/[setId]">) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <Suspense fallback={<p className="text-sub">読み込んでいます…</p>}>
        {params.then(({ setId }) => (
          <SetBody setId={setId} />
        ))}
      </Suspense>
    </main>
  );
}

/**
 * 回の中身（見出しと、解答の流れ）。
 *
 * @param props.setId URL の [setId] の文字（知らない ID なら 404）
 */
function SetBody({ setId }: { setId: string }) {
  const set = findSet(setId);
  if (!set) notFound();
  const list = set.mode === "mock" ? { name: "模擬試験", href: "/mock" } : { name: "分野別の練習", href: "/practice" };
  const groups = topicsByDomain(set);
  const related = articlesForSet(set.mode === "practice" && set.domain !== null ? set.domain : undefined);
  return (
    <>
      {/* パンくず（画面の案内と、検索エンジン向けの BreadcrumbList を一緒に出す） */}
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, list, { name: set.title, href: `/sets/${set.id}` }]} />
      {/*
        見出し（h1）に試験の名前とテーマを入れる（2026-12-01 の SEO の点検。回の名前だけだと、何の試験の回か分からないため）。
        見た目を短く保つため、試験の名前は h1 の中の小さい行にする（生物基礎のアプリの回のページと同じ形）。
        練習の回は、分野の名前も入れる
      */}
      <PageHeader
        title={
          <>
            <span className="block text-sm font-normal text-sub">AWS 認定 AI プラクティショナー（AIF-C01）</span>
            {set.title}
            {set.mode === "practice" && set.domain !== null && (
              <span className="block text-base sm:text-lg">分野{set.domain}：{domainName(set.domain)}</span>
            )}
          </>
        }
        description={
          set.mode === "mock"
            ? `${describe(set)}時間になると、それまでの解答で自動的に提出されます。`
            : describe(set)
        }
      />
      <ExamRunner
        setId={set.id}
        guestAllowed={canGuestTake(set)}
        startLabel={set.mode === "mock" ? "模擬試験を始める" : "練習を始める"}
        // 結果の画面の「次の回を解く」に使う（ID・種類・分野・番号・名前だけ。問題の ID は送らない）
        sets={loadSets().map((s) => ({ id: s.id, mode: s.mode, domain: s.domain, number: s.number, title: s.title }))}
        domainLinks={domainLinks(loadSets())}
      />
      {/*
        この回で出るテーマ。解く前に範囲を知りたい人のためと、ページごとに違う中身を検索エンジンに伝えるため（2026-11-29）。
        <details> ＝ 押すと開く欄（解いている間に目に入らないよう、最初は閉じておく。閉じていても検索エンジンは読める）
      */}
      <details className="mt-8 rounded-md border border-line bg-paper p-4" data-testid="set-topics">
        <summary className="min-h-11 cursor-pointer font-bold text-navy">
          この回で出るテーマ（{set.questionIds.length}問）
        </summary>
        <div className="mt-3 space-y-4 text-sm">
          {groups.map((g) => (
            <section key={g.domain}>
              <h2 className="mb-1 font-bold">
                分野{g.domain}：{domainName(g.domain)}（{g.topics.length}問）
              </h2>
              <ul className="list-disc space-y-0.5 pl-5">
                {g.topics.map((t, i) => (
                  <li key={`${t}-${i}`}>{t}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </details>
      {/*
        関連する解説記事（2026-11-29 の SEO の点検で足した。src/lib/articles.ts の articlesForSet）。
        解いたあとに分野の要点を読みに行けるようにするためと、回のページと記事をリンクでつなぐためです。
      */}
      {related.length > 0 && (
        <section aria-labelledby="set-articles" className="mt-8" data-testid="set-articles">
          <h2 id="set-articles" className="mb-2 font-bold text-navy">
            関連する解説記事
          </h2>
          <ul className="list-disc space-y-1 pl-6 text-sm">
            {related.map((a) => (
              <li key={a.slug}>
                <Link href={`/articles/${a.slug}`} className="text-navy underline underline-offset-4 hover:no-underline">
                  {a.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
