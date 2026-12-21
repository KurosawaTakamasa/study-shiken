/*
  ================================================================
  SNS 用の画像（OGP 画像）に使う日本語のフォントを読む
  ================================================================
  画像を作る2つのファイル（src/lib/og-image.tsx〈サイト全体の画像〉・src/lib/word-og-image.tsx〈用語・章の画像〉）から使います。
  フォントは Noto Sans JP の小さな版（よく使う漢字〈JIS 第1水準〉とかなだけ。SIL Open Font License）で、
  public/og-fonts/ に置いてあります（基本情報・AWS AI のアプリと同じファイル）。

  ■ なぜこの読み方にしたのか（Cloudflare 移行。2026-12-02）
    以前は、画像のファイルが読み込まれたときに、fs（ファイルを読む Node.js の機能）の readFile で src/assets/fonts/ から読んでいました。
    ところが Cloudflare Workers（この画面のサーバーが動く所）には、ディスク（ファイルを置いておく場所）がありません。
    ビルドのときに作り置いた画像を返す間は動きますが、作り置きが消えて Worker の中で画像を作り直すことになると、
    フォントが読めずに 500 のエラーになります（基本情報のアプリで実際に起きた。apps/fe/src/lib/og-fonts.ts）。
    そこでフォントを public/og-fonts/ に移し、読む所を次の2つに分けました（AWS AI のアプリ apps/aif/src/lib/og-image.tsx と同じ形）。
      - Workers の上 … 静的なファイルの置き場所（Workers Static Assets）から、ASSETS という口（binding）で取り出す。
                        OpenNext（Next.js を Workers で動かす道具）が public/ の中身をこの置き場所に入れてくれます（wrangler.jsonc の assets）。
      - ディスクがある所（next build のときの作り置き・next dev・Vitest）… これまでどおり readFile で読む。
    フォントをプログラムに取り込む（import でバイト列にする）方法もありますが、2つで約 2.7MB あり、
    このアプリは問題もプログラムに取り込んでいる（src/lib/questions.server.ts）ので、
    Worker のプログラムの大きさの上限に近づかないよう、置き場所から取り出す形にしました。
    public/ に置いたので、フォントは /og-fonts/… でだれでも取れますが、無料で配ってよいフォント（OFL。同じフォルダの OFL.txt）なので問題ありません。

  binding ＝ Worker に「この口から、このしくみを使ってよい」と結び付けたもの。env.ASSETS のように env から取り出します。
*/

import { readFile } from "node:fs/promises";
import { join } from "node:path";
// withBasePath ＝ 住所の頭（/bio）を付ける関数（2026-12-21。docs/spec/23-path-migration.md）
import { withBasePath } from "@study-shiken/ui/base-path";

import { cacheLife } from "next/cache";

/** フォントのファイルを置いたフォルダ（public の中。URL では /og-fonts/…） */
const FONT_PATH = "og-fonts";

/** 静的なファイルの置き場所を呼ぶ口（Workers Static Assets の binding）の形 */
type AssetsFetcher = { fetch: (request: Request) => Promise<Response> };

/** 画像に使う2つのフォント（ふつう・太字）のバイト列 */
export type OgFonts = { regular: ArrayBuffer; bold: ArrayBuffer };

/**
 * いま Cloudflare Workers の上で動いているかを調べる。
 * Workers の中では navigator.userAgent が "Cloudflare-Workers" になる（Node.js では "Node.js/…"）。
 *
 * @returns Workers の上なら true
 */
function isOnWorkers(): boolean {
  return typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";
}

/**
 * フォントのファイル1つを、バイト列（ArrayBuffer）で読む。
 *
 * "use cache" ＝ この関数の結果を取っておき、次からは読み直さずに使い回す、という Next.js の指定（Cache Components）。
 * フォントはだれが見ても同じなので、取っておいてよいものです。付けている理由は2つあります。
 *   1. Workers の上で画像を作り直すとき、Next.js は「作り置きのページ」として作ります。その中で、取っておかない
 *      読み込み（ASSETS からの取り出し）をすると「作り置きにできない読み込みをした」というエラーで止まります
 *      （入口のアプリで確かめた。apps/aif/src/lib/og-image.tsx の説明）。"use cache" の中の読み込みなら、作り置きの中でもできます。
 *   2. 同じ Worker の中で、2回目からは読み直さずに済みます。
 * cacheLife("max") ＝ 取っておく長さを最長にする指定。フォントはビルドしない限り変わらないので。
 *
 * @param fileName ファイルの名前（例："NotoSansJP-Bold-og.ttf"）
 * @returns フォントのバイト列
 */
async function loadFont(fileName: string): Promise<ArrayBuffer> {
  "use cache";
  cacheLife("max");
  if (isOnWorkers()) {
    /*
      getCloudflareContext ＝ OpenNext が用意する、env（binding の一覧）を取り出す関数。
      env.ASSETS.fetch に渡す URL の「場所」（https://assets.local）は使われず、道（/og-fonts/…）だけが意味を持つ。
      import を関数の中に書くのは、Workers の外（next build・Vitest）でこの部品を読み込まずに済ませるため。
    */
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = await getCloudflareContext({ async: true });
    const assets = (env as { ASSETS?: AssetsFetcher }).ASSETS;
    if (!assets) throw new Error("静的なファイルの置き場所（ASSETS）につなぐ口がありません");
    // 静的なファイルは、住所の頭（/bio）の下に置かれる（2026-12-21。docs/spec/23-path-migration.md）
    const res = await assets.fetch(new Request(`https://assets.local${withBasePath(`/${FONT_PATH}/${fileName}`)}`));
    if (!res.ok) throw new Error(`OGP 画像のフォントが読めません（${fileName}：${res.status}）`);
    return res.arrayBuffer();
  }
  // ディスクがある所。process.cwd() は apps/bio（next build・next dev・Vitest はこのフォルダで動かす）
  const buf = await readFile(join(process.cwd(), "public", FONT_PATH, fileName));
  // Buffer は大きな入れ物の一部を指すことがあるので、このファイルの分だけを切り出した ArrayBuffer にする
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

/**
 * 画像に使う2つのフォント（ふつう・太字）を読む。
 * async（非同期の関数）＝ 読み終わるのを待つ（await）ことができる関数。結果は Promise（あとで届く約束）で返る。
 *
 * @returns ふつう（regular）と太字（bold）のフォントのバイト列
 */
export async function loadOgFonts(): Promise<OgFonts> {
  const [regular, bold] = await Promise.all([loadFont("NotoSansJP-Regular-og.ttf"), loadFont("NotoSansJP-Bold-og.ttf")]);
  return { regular, bold };
}
