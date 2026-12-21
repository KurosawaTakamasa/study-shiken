/*
  ================================================================
  proxy.ts：知らない回・用語・論点の URL を、ページを作る前に 404 へ回す（Cloudflare 移行の CF-8。2026-12-02）
  ================================================================
  Proxy（Next.js 15 までは「middleware」と呼ばれていたもの）は、ページを作る処理より前に動き、
  リダイレクトしたり、別の URL の中身を返したり（rewrite）できるしくみです。src/ の中の proxy.ts という名前のファイルが、それになります
  （node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md）。
  AWS AI のアプリの src/proxy.ts と同じ考え方で、このアプリでは3つの動的ルートを受け持ちます。
    /sets/<回の ID>      … 回のページ（src/app/sets/[setId]/page.tsx）
    /words/<用語の slug> … 用語のページと、その SNS 用の画像（src/app/words/[slug]/）
    /topics/<論点の ID>  … 論点のページと、その SNS 用の画像（src/app/topics/[id]/）

  ■ なぜ要るのか
    3つのページは ensureStatic = "navigation"（ページを丸ごと前もって作る指定）にしてあり、
    知らない ID で開かれると、Next.js はその場で「前もって作る形」のページを作ろうとし、notFound() で本当の 404 を返します。
    ところが Cloudflare Workers の上（OpenNext）では、この「その場で前もって作る」処理が止まったまま返ってこず、
    Workers が要求を打ち切って 500 になりました（2026-12-02 に dev で確かめた。/sets/nope・/words/nope・/topics/ZZZ と、
    /words/nope/opengraph-image）。OpenNext も「Cache Components にはまだ全部は対応していない」と言っています。
    そこで、一覧にない ID は、ページを作らせる前にここで止め、どのページにも当たらない URL の中身（404 の画面）を返します。
    一覧にある ID は、ビルドのときに作ったページがそのまま返るので、何もしません。

  ■ 一覧の作り方（ページの generateStaticParams と同じ決まりにする）
    - 回 … 回の一覧（content/sets/sets.json）。公開したあと（SITE_PUBLIC が true）は、見本の回（draft）を外す
           （src/lib/questions.server.ts の loadSets と同じ）。
    - 用語 … packages/joho1-core の用語のデータ（WORDS）。/words/cards・/words/quiz は用語ではない決まったページなので通す。
    - 論点 … 「用語が1つ以上ある」か「論点の練習の回がある」論点（src/lib/topic-pages.ts の topicsWithPage と同じ決まり）。
    topic-pages.ts・questions.server.ts をここで使わないのは、それらが正解・解説の入ったまとめのファイル（content/pool.json）を
    取り込んでいて、Proxy のプログラムに要らない正解を入れないためです。決まりがずれていないことは、単体テスト（proxy.test.ts）で確かめます。

  ■ 速さと動く場所
    - matcher で、この3つの道の下だけに絞っています。ほかのページ・画像・JavaScript のファイルでは、Proxy は動きません。
    - サーバーアクション（ゲストの採点。src/app/actions.ts）も /sets/<ID> への POST で届くので、ここを通ります。
      回の一覧にある ID なら、そのまま通します（回の確かめは、サーバーアクションの中でも必ず行っている）。
*/

import { NextResponse, type NextRequest } from "next/server";

import type { Joho1Set } from "@study-shiken/joho1-core/sets";
import { TOPICS } from "@study-shiken/joho1-core/topics";
import { WORDS, wordsForTopic } from "@study-shiken/joho1-core/words";

import { SITE_PUBLIC } from "@/lib/brand";

/*
  回の一覧。fs で読まずに import で取り込むのは、Workers にはディスクがなく、動いている最中にファイルを読めないため
  （src/lib/questions.server.ts の説明）。sets.json には回の ID・名前・問題の ID しか入っていません（正解・解説は入っていない）。
*/
import setsJson from "../content/sets/sets.json";

/** 画面に出す回（公開したあとは見本の回を外す。loadSets と同じ） */
const SETS = (setsJson as unknown as { sets: Joho1Set[] }).sets.filter((s) => !SITE_PUBLIC || !s.draft);

/** 回の ID の集まり（Set ＝ 「中にあるか」をすばやく調べられる入れ物） */
export const SET_IDS = new Set(SETS.map((s) => s.id));

/** /words/ の下の、用語ではない決まったページ（src/app/words/cards・quiz） */
const WORD_FIXED_PAGES = ["cards", "quiz"];
/** /words/<ここ> に来てよい名前の集まり（用語の slug と、決まったページ） */
export const WORD_SLUGS = new Set([...WORDS.map((w) => w.slug), ...WORD_FIXED_PAGES]);

/** ページのある論点の ID の集まり（topicsWithPage と同じ決まり） */
export const TOPIC_IDS = new Set(
  TOPICS.filter((t) => wordsForTopic(t.id).length > 0 || SETS.some((s) => s.mode === "topic" && s.topic === t.id)).map((t) => t.id),
);

/** 道の1つ目（sets・words・topics）ごとの、2つ目に来てよい名前の集まり */
const KNOWN: Record<string, Set<string>> = { sets: SET_IDS, words: WORD_SLUGS, topics: TOPIC_IDS };

/*
  知らない ID のときに中身を返す URL。どのページにも当たらない URL なので、Next.js は 404 の画面（src/app/not-found.tsx）を、
  HTTP の番号 404 で返します（/no-such-page を開いたときと同じ）。
*/
const NOT_FOUND_PATH = "/__unknown-page";

/**
 * /sets・/words・/topics の下への要求ごとに動く関数。
 *
 * NextResponse.next() ＝ 「このまま、ふつうにページを作って返してください」という意味の応答。
 * NextResponse.rewrite(url) ＝ ブラウザの URL はそのままで、別の URL の中身を返す応答。
 *
 * @param request 届いた要求
 * @returns 知っている ID ならそのまま、知らない ID なら 404 の画面
 */
export function proxy(request: NextRequest): NextResponse {
  /*
    "/words/array/opengraph-image" を "/" で分けると ["", "words", "array", "opengraph-image"]。2つ目が道の種類、3つ目が ID。
    ID は英数字とハイフンだけなので、%XX の形（URL の中の特別な字の書き方）を元に戻さずに、そのまま比べます
    （戻すと、壊れた %XX でエラーになるため）。
  */
  const [, kind = "", id = ""] = request.nextUrl.pathname.split("/");
  const known = KNOWN[kind];
  // Object.hasOwn で、決まった3つの名前だけを見る（"constructor" などの、オブジェクトがもともと持つ名前に当たらないように）
  if (Object.hasOwn(KNOWN, kind) && known.has(id)) return NextResponse.next();
  /*
    request.nextUrl.clone() で今の URL を写し、道だけを 404 の画面に替える。
    こうすると、住所の頭（basePath の "/joho1"）が自動で付いたままになる（new URL(道, request.url) だと頭が落ち、
    study-shiken.com/__unknown-page という、入口のサイトの道になってしまう。docs/spec/23-path-migration.md）
  */
  const notFound = request.nextUrl.clone();
  notFound.pathname = NOT_FOUND_PATH;
  return NextResponse.rewrite(notFound);
}

/*
  Proxy を動かす URL（値は、ビルドのときに読めるよう、決まった文字で書く）。
  :rest* は「その下に0個以上の区切りが続いてもよい」という書き方で、ページ（/words/array）と画像（/words/array/opengraph-image）の両方に当たる。
  /words・/topics（一覧のページ）そのものには当たらない。
*/
export const config = {
  matcher: ["/sets/:setId/:rest*", "/words/:slug/:rest*", "/topics/:id/:rest*"],
};
