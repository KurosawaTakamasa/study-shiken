/*
  ================================================================
  /sets/[setId]：回の開始画面と解答画面（模擬試験・分野別の練習で共通）
  ================================================================
  [setId] は URL の一部（/sets/dva-mock-01 の「dva-mock-01」）を受け取る「動的ルート」です。
  Next.js 16 では params は Promise（あとで中身が届く値）です。中身は共有の部品（packages/cert-ui/src/pages/SetPage.tsx）。

  ■ params を <Suspense> の中で読む理由
    Cache Components が有効なので、URL の値に頼らない部分（外枠）を先に作っておき、URL の値で変わる部分は
    <Suspense> の中で読みます（AWS AI の /sets/[setId] と同じ書き方。node_modules/next/dist/docs の dynamic-routes.md）。

  ■ ensureStatic = "navigation"
    「このページは、中身まで丸ごと静的に作る」という Next.js の指定（AWS AI と同じ）。知らない ID は本当の 404 になります。
    ただし Cloudflare Workers の上では、知らない ID でこのページを作ろうとすると止まってしまうので、
    知らない ID は src/proxy.ts が、ページを作る前に 404 へ回しています（AWS AI と同じ）。

  ■ ゲストの出題・採点
    サーバーアクション（src/app/actions.ts）を、ブラウザの部品（ExamRunner）に props で渡します。
    Next.js では、"use server" の関数は、サーバーの部品からブラウザの部品へ渡せます（ブラウザからはサーバーの呼び出しになる）。
*/

import { SetBody, setMetadata } from "@study-shiken/cert-ui/pages/SetPage";
import { Suspense } from "react";

import { startGuestExam, submitGuestExam } from "@/app/actions";
import { POOL } from "@/lib/pool.server";
import { SHORT_EXAM_NAME, SITE } from "@/lib/site";

/**
 * 回ごとの題名と正規の URL。generateMetadata ＝ URL の値によって変わる題名などを作る、Next.js の決まった名前の関数。
 *
 * @param props.params URL の [setId] の値（Promise）
 */
export async function generateMetadata({ params }: PageProps<"/sets/[setId]">) {
  const { setId } = await params;
  return setMetadata(SITE, POOL, setId, SHORT_EXAM_NAME);
}

/** 上の説明の ensureStatic */
export const ensureStatic = "navigation";

/**
 * 回がまだないときに、代わりに1つだけ返す ID（どの回にも当たらない名前）。
 *
 * Cache Components が有効なとき、generateStaticParams は1つ以上の値を返す決まりです（0件だとビルドが止まる。
 * node_modules/next/dist/docs の generate-static-params.md）。DVA のサイトを作った 2026-12-21 は、問題がまだなく、回が0なので、
 * この ID を1つだけ返します（G検定・Python 3 実践試験と同じ形）。
 * このページは SetBody の notFound() で 404 になり、さらに src/proxy.ts が知らない回の URL を先に 404 へ回すので、
 * 利用者がこの ID のページを見ることはありません。回ができると、この値は使われなくなります（CLF・SAA と同じ動き）。
 */
const NO_SETS_YET = "__no-sets-yet";

/** ビルドのときに作るページ（すべての回。回が0のときは上の代わりの ID を1つ） */
export function generateStaticParams() {
  const params = POOL.sets.map((s) => ({ setId: s.id }));
  return params.length > 0 ? params : [{ setId: NO_SETS_YET }];
}

/*
  記事の一覧（結果の画面の「この分野を記事で復習する」に使う。docs/spec/19-mini-quiz-backlinks.md の M-1）。
  DVA の記事はまだないので、空（空なら、結果の画面に記事のリンクは出ない）。記事を書いたら、SAA と同じく src/lib/articles.ts の ARTICLES を渡す
*/
const NO_ARTICLES = [] as const;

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
        {params.then(({ setId }) => (
          <SetBody site={SITE} pool={POOL} setId={setId} guest={GUEST} articles={NO_ARTICLES} />
        ))}
      </Suspense>
    </main>
  );
}
