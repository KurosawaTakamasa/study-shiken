/*
  ================================================================
  /sets/[setId]：回の開始画面と解答画面（模擬試験・分野別の練習で共通）
  ================================================================
  [setId] は URL の一部（/sets/sc-mock-01 の「sc-mock-01」）を受け取る「動的ルート」です。
  Next.js 16 では params は Promise（あとで中身が届く値）です。中身は共有の部品（packages/cert-ui/src/pages/SetPage.tsx）。

  ■ params を <Suspense> の中で読む理由
    Cache Components が有効なので、URL の値に頼らない部分（外枠）を先に作っておき、URL の値で変わる部分は
    <Suspense> の中で読みます（AWS AI の /sets/[setId] と同じ書き方。node_modules/next/dist/docs の dynamic-routes.md）。

  ■ ensureStatic = "navigation"
    「このページは、中身まで丸ごと静的に作る」という Next.js の指定（AWS AI と同じ）。知らない ID は本当の 404 になります。
    ただし Cloudflare Workers の上では、知らない ID でこのページを作ろうとすると止まってしまうので、
    知らない ID は src/proxy.ts が、ページを作る前に 404 へ回しています（AWS AI と同じ）。

  ■ パンくずの構造化データ（2026-12-06 の SEO の確かめで足した）
    画面のパンくず（トップ ＞ 模擬試験 ＞ 第1回）は共有の部品 SetBody が出しますが、構造化データ（BreadcrumbList）は出しません。
    共有の部品は別の担当も使うので変えず、同じ並びの構造化データをここで出します（setCrumbs）。
    回の名前は、正解の入っていない回の一覧（src/lib/sets.ts）から読みます。

  ■ 解説の中の用語のリンク（2026-12-06）
    SetBody を GlossaryLinksProvider で囲み、結果の画面の解説の中の用語を、用語集（/glossary/<slug>）へのリンクにします。
    渡すのは slug・term・aliases だけの小さな一覧です（src/lib/glossary-links.ts）。解説そのもの（正解・解説）は、
    今までどおり採点の後に届くものだけを使います。

  ■ ゲストの出題・採点
    サーバーアクション（src/app/actions.ts）を、ブラウザの部品（ExamRunner）に props で渡します。
    Next.js では、"use server" の関数は、サーバーの部品からブラウザの部品へ渡せます（ブラウザからはサーバーの呼び出しになる）。
*/

import { GlossaryLinksProvider } from "@study-shiken/cert-ui/components/GlossaryLinks";
import { SetBody, setMetadata } from "@study-shiken/cert-ui/pages/SetPage";
import { Suspense } from "react";

import { startGuestExam, submitGuestExam } from "@/app/actions";
// 記事の一覧（結果の画面の「この分野を記事で復習する」で、分野に合う記事を選ぶ。M-1。docs/spec/19-mini-quiz-backlinks.md）
import { ARTICLES } from "@/lib/articles";
import { breadcrumbJsonLd, type BreadcrumbItem } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { GLOSSARY_LINKS } from "@/lib/glossary-links";
import { POOL } from "@/lib/pool.server";
import { SETS } from "@/lib/sets";
import { SHORT_EXAM_NAME, SITE } from "@/lib/site";

/**
 * 回ごとの題名と正規の URL。generateMetadata ＝ URL の値によって変わる題名などを作る、Next.js の決まった名前の関数。
 *
 * @param props.params URL の [setId] の値（Promise）
 */
export async function generateMetadata({ params }: PageProps<"/sets/[setId]">) {
  const { setId } = await params;
  /*
    共有の部品の setMetadata は「短い名前＋半角の空白＋回の名前」の形で題名を作る。
    このサイトの SHORT_EXAM_NAME は、一覧の題名（「支援士 模擬試験」）のために後ろに空白を持っているので、
    そのまま渡すと「支援士  模擬試験 第1回」と空白が2つになる。後ろの空白を取ってから渡す（2026-12-06 の SEO の確かめで直した）。
  */
  return setMetadata(SITE, POOL, setId, SHORT_EXAM_NAME.trimEnd());
}

/** 上の説明の ensureStatic */
export const ensureStatic = "navigation";

/**
 * 回がまだないときに、代わりに1つだけ返す ID（どの回にも当たらない名前）。
 *
 * Cache Components が有効なとき、generateStaticParams は1つ以上の値を返す決まりです（0件だとビルドが止まる）。
 * SC は問題がそろって回を組むまで回が0なので（2026-12-05）、その間だけこの ID を返します（AIB と同じ）。
 * このページは SetBody の notFound() で 404 になり、さらに src/proxy.ts が知らない回の URL を先に 404 へ回すので、
 * 利用者がこの ID のページを見ることはありません。回ができると、この値は使われなくなります（CLF・SAA と同じ動き）。
 */
const NO_SETS_YET = "__no-sets-yet";

/** ビルドのときに作るページ（すべての回。回が0のときは上の代わりの ID を1つ） */
export function generateStaticParams() {
  const params = POOL.sets.map((s) => ({ setId: s.id }));
  return params.length > 0 ? params : [{ setId: NO_SETS_YET }];
}

/**
 * 回のページのパンくずの並び（共有の部品 SetBody の画面のパンくずと同じ並び）。
 *
 * @param setId URL の [setId] の値
 * @returns パンくずの並び。知らない ID なら null（そのページは 404 になるので、構造化データも出さない）
 */
function setCrumbs(setId: string): BreadcrumbItem[] | null {
  const set = SETS.find((s) => s.id === setId);
  if (!set) return null;
  const list = set.mode === "mock" ? { name: "模擬試験", href: "/mock" } : { name: "分野別の練習", href: "/practice" };
  return [{ name: "トップ", href: "/" }, list, { name: set.title, href: `/sets/${set.id}` }];
}

/** ゲストの出題・採点のサーバーアクションの組 */
const GUEST = { start: startGuestExam, submit: submitGuestExam };

/**
 * 回のページ（外枠）。中身は <Suspense> の中の SetBody が URL の値を読んで作る。
 *
 * @param props.params URL の [setId] の値（Promise）
 */
export default function SetPage({ params }: PageProps<"/sets/[setId]">) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8">
      <Suspense fallback={<p className="text-sub">読み込んでいます…</p>}>
        {params.then(({ setId }) => {
          const crumbs = setCrumbs(setId);
          return (
            <>
              {/*
                解説の中の用語を、用語集のページへのリンクにする（2026-12-06。packages/cert-ui の GlossaryLinks.tsx）。
                newTab：結果はこの画面の中にだけあり、同じタブで移ると、戻ったときに結果が消えるので、新しいタブで開く
              */}
              <GlossaryLinksProvider links={GLOSSARY_LINKS} newTab>
                <SetBody site={SITE} pool={POOL} setId={setId} guest={GUEST} articles={ARTICLES} />
              </GlossaryLinksProvider>
              {crumbs && <JsonLd data={breadcrumbJsonLd(crumbs)} />}
            </>
          );
        })}
      </Suspense>
    </main>
  );
}
