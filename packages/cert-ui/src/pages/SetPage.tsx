/*
  ================================================================
  /sets/[setId]：回の開始画面と解答画面の中身（模擬試験・分野別の練習で共通。AWS 認定 CLF・SAA で共通）
  ================================================================
  AWS AI のページ（apps/aif/src/app/sets/[setId]/page.tsx）と同じ形です。各アプリの src/app/sets/[setId]/page.tsx が、
  URL の値（[setId]）を <Suspense> の中で読み、ここの SetBody に渡します（Cache Components の決まり。アプリ側のファイルの説明）。

  ■ サーバー専用（"server-only"）
    この回で出るテーマ（topic）を出すために、問題のファイル（正解・解説を含む）を受け取ります。
    受け取ったファイルから、ブラウザの部品（ExamRunner）へ渡すのは、回の ID・名前などと、テーマの名前だけです
    （正解・解説は渡さない。CLAUDE.md のルール1）。うっかりブラウザ側から読み込むとビルドが止まるよう、"server-only" を付けています。

  ■ ログインしているかどうかで変わる部分
    開始ボタンの案内・どこで採点するか（API か、ゲストのサーバーアクションか）は、ブラウザ側の部品 ExamRunner が決めます。
    ゲストが解けない回を開いても、ゲストのサーバーアクションが断るので、問題文は届きません（CLAUDE.md のルール2）。
*/

import "server-only";

import type { PoolFile } from "@study-shiken/cert-core/build-files";
import { domainName, type ExamSpec } from "@study-shiken/cert-core/exam-spec";
import { canGuestTake } from "@study-shiken/cert-core/guest-access";
import type { CertSet } from "@study-shiken/cert-core/sets";
import { articlesForDomain } from "@study-shiken/roadmap/review";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Breadcrumbs } from "../components/Breadcrumbs";
import { ExamRunner, type GuestActions } from "../components/ExamRunner";
import type { DomainLinks } from "../components/ResultView";
import { PageHeader } from "../components/ui/Card";
import { findPoolSet } from "../lib/guest.server";
import { pageMetadata } from "../lib/seo";
import { mockBasisWord, specOf, weightWord, type CertSite } from "../site";
import { APPLIED_SECTION_ID } from "./SetLists";

/**
 * 回の説明の文（画面の見出しの下と、検索結果の説明に使う）。回ごとに違う文にする
 * （どの回も同じ説明だと、検索エンジンが「中身の同じページ」とみなしやすいため。AWS AI と同じ）。
 *
 * @param site サイトの設定
 * @param set 回
 * @returns 説明の文
 */
export function describeSet(site: CertSite, set: CertSet): string {
  const spec = specOf(site);
  const exam = `${site.examLabel}（${spec.code}）`;
  // 応用問題の回（2026-12-09。本番に近い長文の事例問題。docs/spec/16-aws-aib.md 6章）
  if (set.mode === "applied") {
    return `${exam}の分野${set.domain}「${domainName(spec, set.domain ?? 0)}」の応用問題 第${set.number}回。本番に近い長文の事例問題 ${set.questionIds.length}問を、時間の制限なしで解けます。全問に解説つき。`;
  }
  return set.mode === "mock"
    ? `${exam}の${set.title}。${mockBasisWord(site)}と同じ${set.questionIds.length}問・${set.minutes}分で、${spec.domains.length}つの分野から${weightWord(site)}どおりに出題します。全問に解説つき。`
    : `${exam}の分野${set.domain}「${domainName(spec, set.domain ?? 0)}」の練習 第${set.number}回。${set.questionIds.length}問を時間の制限なしで解けます。全問に解説つき。`;
}

/**
 * 回のページの metadata（各アプリの generateMetadata から使う）。
 *
 * @param site サイトの設定
 * @param pool 問題のファイル（回の一覧を使う）
 * @param setId URL の [setId] の値
 * @param shortName 題名の頭に付ける短い試験の名前
 */
export function setMetadata(site: CertSite, pool: PoolFile, setId: string, shortName: string): Metadata {
  const set = findPoolSet(pool, setId);
  // 知らない ID は 404 の画面になる。念のため、検索に載せない印も付ける
  if (!set) return { title: "見つかりません", robots: { index: false, follow: false } };
  return {
    ...pageMetadata(site, { title: `${shortName} ${set.title}`, description: describeSet(site, set), path: `/sets/${set.id}` }),
    /*
      ■ 回の開始画面は検索に出さない（noindex）が、ページの中のリンクはたどってよい（follow）。2026-12-13 の SEO の直し。
      回ごとに違うのは「何回めか」と分野だけで、ページどうしがよく似ています。Search Console でも、
      AWS の各サイトのトップまで「クロール済み - インデックス未登録」になっていました。sitemap の7〜8割がこのページだったため、
      サイト全体が「中身のうすいページが多い」と見られたと考えられます（docs/research/seo-gsc-2026-12-13.md）。
      基本情報（apps/fe の /sets/[setId]）で 2026-11-21 に決めたのと同じ扱いです。検索の受け皿は /mock・/practice の一覧です。
      canonical（正規の URL）は自分自身のままにします（別のページに向けると noindex と食い違う合図になるため）。
      各アプリの sitemap.xml からも外しています。
    */
    robots: { index: false, follow: true },
  };
}

/**
 * 結果の画面の「苦手な分野を復習する」「この分野を記事で復習する」に出すリンク（分野ごとの練習の第1回と、解説記事）を作る。
 * 回の一覧と記事の一覧はサーバー側にあるので、ここで名前と URL だけにまとめて、ブラウザ側の部品（ExamRunner）に渡す。
 *
 * 記事は、各アプリの記事の一覧（src/lib/articles.ts の ARTICLES）を受け取り、relatedDomains にその分野を含む記事を選ぶ
 * （M-1。docs/spec/19-mini-quiz-backlinks.md。2026-12-06 までは記事の一覧を受け取らず、いつも空だった）。
 * 記事の題名と URL は記事の一覧から引くので、ここに書き写さない（同じことを2か所に書くと、片方だけ直し忘れるため）。
 *
 * @param spec 試験の設定
 * @param sets すべての回
 * @param articles 記事の一覧（slug・題名・relatedDomains だけを使う）
 * @returns 分野の番号ごとのリンク
 */
function domainLinks(spec: ExamSpec, sets: readonly CertSet[], articles: readonly ArticleRef[]): DomainLinks {
  const links: DomainLinks = {};
  for (const d of spec.domains) {
    const first = sets.find((s) => s.mode === "practice" && s.domain === d.id && s.number === 1);
    links[d.id] = { practice: first ? { id: first.id, title: first.title } : null, articles: articlesForDomain(articles, d.id) };
  }
  return links;
}

/** 記事の一覧の1件のうち、ここで使うところ（各アプリの ArticleMeta は、この形を含んでいる） */
export type ArticleRef = { slug: string; title: string; relatedDomains?: readonly number[] };

/**
 * この回で出るテーマ（問題のテーマの名前）を、分野ごとにまとめる。問題のファイルの topic と domain だけを読む。
 *
 * @param pool 問題のファイル
 * @param set 回
 * @returns 分野の番号と、その分野のテーマの並び（分野の番号の順）
 */
function topicsByDomain(pool: PoolFile, set: CertSet): { domain: number; topics: string[] }[] {
  const map = new Map<number, string[]>();
  for (const id of set.questionIds) {
    // Object.hasOwn ＝ このファイルに書いてある問題か（"__proto__" のような名前で、もとからある値を読まないため）
    if (!Object.hasOwn(pool.questions, id)) continue;
    const q = pool.questions[id];
    map.set(q.domain, [...(map.get(q.domain) ?? []), q.topic]);
  }
  return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([domain, topics]) => ({ domain, topics }));
}

/**
 * 回の中身（見出しと、解答の流れ）。
 *
 * @param props.site サイトの設定
 * @param props.pool 問題のファイル（サーバーの中でだけ使う）
 * @param props.setId URL の [setId] の文字（知らない ID なら 404）
 * @param props.guest ゲストの出題・採点のサーバーアクション（各アプリの src/app/actions.ts）
 * @param props.articles 記事の一覧（各アプリの src/lib/articles.ts の ARTICLES。結果の画面の「この分野を記事で復習する」に使う）
 */
export function SetBody({
  site,
  pool,
  setId,
  guest,
  articles,
}: {
  site: CertSite;
  pool: PoolFile;
  setId: string;
  guest: GuestActions;
  articles: readonly ArticleRef[];
}) {
  const spec = specOf(site);
  const set = findPoolSet(pool, setId);
  if (!set) notFound();
  // パンくずの「1つ上」。応用問題の回は、分野別の練習の一覧のページの中の「応用問題」の欄（#applied）に並んでいる
  const list =
    set.mode === "mock"
      ? { name: "模擬試験", href: "/mock" }
      : set.mode === "applied"
        ? { name: "応用問題", href: `/practice#${APPLIED_SECTION_ID}` }
        : { name: "分野別の練習", href: "/practice" };
  const groups = topicsByDomain(pool, set);
  return (
    <>
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, list, { name: set.title, href: `/sets/${set.id}` }]} />
      {/* 見出し（h1）に試験の名前を入れる（回の名前だけだと、何の試験の回か分からないため）。練習の回は分野の名前も入れる */}
      <PageHeader
        title={
          <>
            <span className="block text-sm font-normal text-sub">
              {site.examLabel}（{spec.code}）
            </span>
            {set.title}
            {set.mode !== "mock" && set.domain !== null && (
              <span className="block text-base sm:text-lg">
                分野{set.domain}：{domainName(spec, set.domain)}
              </span>
            )}
          </>
        }
        description={set.mode === "mock" ? `${describeSet(site, set)}時間になると、それまでの解答で自動的に提出されます。` : describeSet(site, set)}
      />
      <ExamRunner
        exam={site.exam}
        guest={guest}
        setId={set.id}
        guestAllowed={canGuestTake(spec, set)}
        startLabel={set.mode === "mock" ? "模擬試験を始める" : set.mode === "applied" ? "応用問題を始める" : "練習を始める"}
        // 結果の画面の「次の回を解く」に使う（ID・種類・分野・番号・名前だけ。問題の ID は送らない）
        sets={pool.sets.map((s) => ({ id: s.id, mode: s.mode, domain: s.domain, number: s.number, title: s.title }))}
        domainLinks={domainLinks(spec, pool.sets, articles)}
      />
      {/*
        この回で出るテーマ。解く前に範囲を知りたい人のためと、ページごとに違う中身を検索エンジンに伝えるため（AWS AI と同じ）。
        <details> ＝ 押すと開く欄（解いている間に目に入らないよう、最初は閉じておく）
      */}
      <details className="mt-8 rounded-md border border-line bg-paper p-4" data-testid="set-topics">
        <summary className="min-h-11 cursor-pointer font-bold text-navy">この回で出るテーマ（{set.questionIds.length}問）</summary>
        <div className="mt-3 space-y-4 text-sm">
          {groups.map((g) => (
            <section key={g.domain}>
              <h2 className="mb-1 font-bold">
                分野{g.domain}：{domainName(spec, g.domain)}（{g.topics.length}問）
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
    </>
  );
}
