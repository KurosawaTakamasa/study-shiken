/*
  ================================================================
  proxy.ts：知らない回・用語・章の URL を、ページを作る前に 404 へ回す（Cloudflare 移行のあとの SEO の直し。2026-12-02）
  ================================================================
  Proxy（Next.js 15 までは「middleware」と呼ばれていたもの）は、ページを作る処理より前に動き、
  リダイレクトしたり、別の URL の中身を返したり（rewrite）できるしくみです。src/ の中の proxy.ts という名前のファイルが、それになります
  （node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md）。
  AWS AI・情報Ⅰのアプリの src/proxy.ts と同じ考え方で、このアプリでは次の動的ルートを受け持ちます。
    /sets/<回の ID>              … 回のページ（src/app/sets/[setId]/page.tsx）
    /words/<用語の slug>         … 用語のページと、その SNS 用の画像（src/app/words/[slug]/）
    /words/chapter/<章の番号>    … 章の用語の一覧のページと、その SNS 用の画像（src/app/words/chapter/[chapter]/）

  ■ なぜ要るのか
    これらのページは、generateStaticParams（ビルドのときに作るページの一覧）で知っている値のページを全部作ってあり、
    params を <Suspense> で囲まずに読んでいます（表示のずれをなくすため。各ページの説明）。
    Cloudflare Workers の上（OpenNext）で知らない値の URL を開くと、Next.js の Partial Prerender（ページの外枠を先に送るしくみ）が
    先に「200 OK」の番号と外枠を送ってしまい、そのあとで notFound() になっても、番号を 404 に変えられませんでした
    （2026-12-02 の SEO の確認で、/sets/nope・/words/nope・/words/chapter/nope が 200、/words/nope/opengraph-image が 500）。
    中身は「見つかりません」で noindex も付いていますが、検索エンジンは番号を見て「ある（200）のに中身が薄いページ」と数えてしまいます
    （ソフト 404）。そこで、一覧にない値は、ページを作らせる前にここで止め、どのページにも当たらない URL の中身（404 の画面）を返します。
    一覧にある値は、ビルドのときに作ったページがそのまま返るので、何もしません。

  ■ 一覧の作り方（ページの generateStaticParams と同じ決まりにする）
    - 回 … 回の一覧（content/sets/sets.json）。公開したあと（INDEXABLE が true）は、見本の回（preview）を外す
           （src/lib/questions.server.ts の loadSets ＝ packages/bio-core の visibleSets と同じ）。
    - 用語 … packages/bio-core の用語のデータ（TERMS）。/words/cards・/words/quiz は用語ではない決まったページなので通す。
    - 章 … packages/bio-core の章（FIELDS）の番号。
    questions.server.ts をここで使わないのは、正解・解説の入ったまとめのファイル（content/sets/pool.json）を取り込んでいて、
    Proxy のプログラムに要らない正解を入れないためです（CLAUDE.md の「絶対に守るルール」1）。
    sets.json には回の ID・名前・問題の ID などしか入っていません（正解・解説は入っていない）。
    決まりがずれていないことは、単体テスト（proxy.test.ts）で確かめます。

  ■ 速さと動く場所
    - matcher で、この道の下だけに絞っています。ほかのページ・画像・JavaScript のファイルでは、Proxy は動きません。
    - やることは、取り込み済みの一覧に値があるかを見るだけです（ファイルや DB を読みに行かない）。
    - サーバーアクション（ゲストの採点。src/app/actions.ts）も /sets/<ID> への POST で届くので、ここを通ります。
      回の一覧にある ID なら、そのまま通します（回の確かめは、サーバーアクションの中でも必ず行っている）。
*/

import { NextResponse, type NextRequest } from "next/server";

import { FIELDS } from "@study-shiken/bio-core/fields";
import { visibleSets, type BioSet } from "@study-shiken/bio-core/sets";
import { TERMS } from "@study-shiken/bio-core/terms";

import { INDEXABLE } from "@/lib/brand";

/*
  回の一覧。fs で読まずに import で取り込むのは、Workers にはディスクがなく、動いている最中にファイルを読めないため
  （src/lib/questions.server.ts の説明）。
*/
import setsJson from "../content/sets/sets.json";

/** 回の ID の集まり（Set ＝ 「中にあるか」をすばやく調べられる入れ物）。loadSets と同じ決まり */
export const SET_IDS = new Set(visibleSets((setsJson as unknown as { sets: BioSet[] }).sets, INDEXABLE).map((s) => s.id));

/** /words/ の下の、用語ではない決まったページ（src/app/words/cards・quiz） */
const WORD_FIXED_PAGES = ["cards", "quiz"];
/** /words/<ここ> に来てよい名前の集まり（用語の slug と、決まったページ） */
export const WORD_SLUGS = new Set([...TERMS.map((t) => t.slug), ...WORD_FIXED_PAGES]);

/** /words/chapter/<ここ> に来てよい章の番号（URL の中では文字なので、文字にしておく） */
export const CHAPTER_IDS = new Set(FIELDS.map((f) => String(f.id)));

/*
  知らない値のときに中身を返す URL。どのページにも当たらない URL なので、Next.js は 404 の画面（src/app/not-found.tsx）を、
  HTTP の番号 404 で返します（/no-such-page を開いたときと同じ）。
*/
const NOT_FOUND_PATH = "/__unknown-page";

/**
 * 道（pathname）が、ページのある値かどうかを決める。
 *
 * @param pathname URL の道（例："/words/chapter/3/opengraph-image"）
 * @returns ページのある値なら true
 */
export function isKnownPath(pathname: string): boolean {
  /*
    "/words/chapter/3" を "/" で分けると ["", "words", "chapter", "3"]。2つ目が道の種類、3つ目が ID（章のときは4つ目が番号）。
    ID は英数字とハイフンだけなので、%XX の形（URL の中の特別な字の書き方）を元に戻さずに、そのまま比べます
    （戻すと、壊れた %XX でエラーになるため）。
  */
  const [, kind = "", id = "", sub = ""] = pathname.split("/");
  if (kind === "sets") return SET_IDS.has(id);
  if (kind === "words") return id === "chapter" ? CHAPTER_IDS.has(sub) : WORD_SLUGS.has(id);
  return false;
}

/**
 * /sets・/words の下への要求ごとに動く関数。
 *
 * NextResponse.next() ＝ 「このまま、ふつうにページを作って返してください」という意味の応答。
 * NextResponse.rewrite(url) ＝ ブラウザの URL はそのままで、別の URL の中身を返す応答。
 *
 * @param request 届いた要求
 * @returns 知っている値ならそのまま、知らない値なら 404 の画面
 */
export function proxy(request: NextRequest): NextResponse {
  if (isKnownPath(request.nextUrl.pathname)) return NextResponse.next();
  /*
    request.nextUrl.clone() で今の URL を写し、道だけを 404 の画面に替える。
    こうすると、住所の頭（basePath の "/bio"）が自動で付いたままになる（new URL(道, request.url) だと頭が落ち、
    study-shiken.com/__unknown-page という、入口のサイトの道になってしまう。docs/spec/23-path-migration.md）
  */
  const notFound = request.nextUrl.clone();
  notFound.pathname = NOT_FOUND_PATH;
  return NextResponse.rewrite(notFound);
}

/*
  Proxy を動かす URL（値は、ビルドのときに読めるよう、決まった文字で書く）。
  :rest* は「その下に0個以上の区切りが続いてもよい」という書き方で、ページ（/words/xxx）と画像（/words/xxx/opengraph-image）の両方に当たる。
  /words（一覧のページ）そのものには当たらない。/words/chapter/3 は「/words/:slug/:rest*」に当たる（slug が chapter、rest が 3）。
*/
export const config = {
  matcher: ["/sets/:setId/:rest*", "/words/:slug/:rest*"],
};
