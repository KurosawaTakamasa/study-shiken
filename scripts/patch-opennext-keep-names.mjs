/*
  ================================================================
  OpenNext（@opennextjs/cloudflare）がサーバーのプログラムを1つにまとめるとき、関数の名前を変えないようにする書きかえ
  ================================================================
  npm install・npm ci のあとに自動で動きます（package.json の postinstall）。2026-12-13 に足しました。

  ■ 何が起きていたか
    基本情報（apps/fe）の今日の1問のページ（/q/…）では、「今日の日付」で中身が変わる部分（正解と解説・ほかの問題へのリンク）を、
    前もって作った HTML の続きとして、見に来たときに作ります（Next.js の「部分的な事前レンダリング」＝ PPR）。
    ところが Cloudflare の上では、この部分がサーバーで作れず、ブラウザが代わりに描いていました。
    検索エンジンが最初に受け取る HTML に、解説が入っていなかったということです（docs/research/seo-gsc-2026-12-13.md の 9章）。
    Worker のログには、次のエラーが出ていました。
      Expected the resume to render <io> in this slot but instead it rendered <io2>.

  ■ なぜ起きるのか
    OpenNext は esbuild（プログラムを1つのファイルにまとめる道具）で、Next.js のサーバーを1つのファイルにします。
    SNS の画像を作る道具（next/og。apps/fe の opengraph-image.tsx・x-image など）の中に io という名前の変数があり、
    Next.js の部品にも io という名前の関数があります。1つのファイルに同じ名前は2つ置けないので、esbuild が片方を io2 に変えます。
    React は、続きを作るときに「前と同じ部品か」を名前で確かめるので、io と io2 が食い違い、サーバーで作るのをあきらめます。
    OpenNext の課題 #1349 と、直す PR #1465・#1541 に同じ説明があります（2026-12-13 の時点で、どちらもまだ取り込まれていない）。

  ■ 何をするか
    esbuild の設定に keepNames: true（名前を変えても、関数が覚えている名前は元のまま残す）を足します。
    PR #1465・#1541 と同じ直し方です。まとめたファイルは 6% ほど大きくなります（PR #1541 の数字）。

  ■ 新しいライブラリ（patch-package など）を使わない理由
    書きかえるのは1行だけなので、文字の置きかえで足ります。依存を増やさずに済みます。

  ■ やめどき
    OpenNext に直しが入った版にしたら、このファイルと package.json の postinstall を消します。
    直しが入ると、下の MARKER がすでにあるか、置きかえる元の文字が見つからなくなるので、そのときは何もせずに知らせます。
*/

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

/** リポジトリのいちばん上のフォルダ（このファイルは scripts/ にある） */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** 書きかえるファイル（npm workspaces なので、依存はいちばん上の node_modules に入る） */
const TARGET = path.join(ROOT, "node_modules/@opennextjs/cloudflare/dist/cli/build/bundle-server.js");

/** 書きかえる元の文字（サーバーをまとめる esbuild の設定の1行） */
const ORIGINAL = "        minifyIdentifiers: false,\n        minifySyntax: projectOpts.minify && !debug,";

/** 書きかえたことが分かる印（2回動いても、二重に足さないため） */
const MARKER = "keepNames: true, // study-shiken: scripts/patch-opennext-keep-names.mjs";

/**
 * bundle-server.js の esbuild の設定に keepNames: true を足す。
 * ファイルがない（OpenNext を入れていない）・もう足してある・元の文字がない（OpenNext の版が変わった）ときは、何もしない。
 */
function main() {
  if (!existsSync(TARGET)) {
    console.log("[patch-opennext-keep-names] OpenNext が入っていないので、何もしません。");
    return;
  }
  const source = readFileSync(TARGET, "utf8");
  if (source.includes("keepNames")) {
    console.log("[patch-opennext-keep-names] keepNames はもう入っています。");
    return;
  }
  if (!source.includes(ORIGINAL)) {
    // 版が変わって形が違うときは、黙って進まずに知らせる（直しが入ったのか、書き方が変わったのかを人が確かめる）
    console.warn("[patch-opennext-keep-names] 書きかえる場所が見つかりません。OpenNext の版が変わったかもしれません。このスクリプトを見直してください。");
    return;
  }
  writeFileSync(TARGET, source.replace(ORIGINAL, `${ORIGINAL}\n        ${MARKER}`));
  console.log("[patch-opennext-keep-names] サーバーをまとめる設定に keepNames: true を足しました。");
}

main();
