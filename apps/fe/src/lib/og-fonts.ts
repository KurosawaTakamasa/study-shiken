/*
  ================================================================
  画像（OGP・シェアのカード・「今日の1問」）に使う日本語のフォントを読む
  ================================================================
  画像を作る3つのファイル（src/lib/og-image.tsx・share-image.tsx・sns-image.tsx）から使います。
  フォントは Noto Sans JP の小さな版（SIL Open Font License。作り方は scripts/og-font.sh）で、
  public/og-fonts/ に置いてあります。

  ■ なぜこの読み方にしたのか（Cloudflare 移行の CF-8。2026-12-02）
    以前は、fs（ファイルを読む Node.js の機能）の readFile で src/assets/fonts/ から読んでいました。
    ところが Cloudflare Workers（画面のサーバーが動く所）には、ディスク（ファイルを置いておく場所）がありません。
    ビルドのときに作り置いた画像を返す間は動きますが、Worker の中で画像を作ることになると
    （「今日の1問」の画像・シェアのカードは、開かれたときに作る）、フォントが読めずに 500 のエラーになりました
    （/q/sns-0001/x-image。X への毎朝の投稿がこの画像を使う）。
    そこでフォントを public/og-fonts/ に移し、読む所を次の2つに分けました。
      - Workers の上 … 静的なファイルの置き場所（Workers Static Assets）から、ASSETS という口（binding）で取り出す。
                        OpenNext（Next.js を Workers で動かす道具）が public/ の中身をこの置き場所に入れてくれます
                        （wrangler.jsonc の assets）。
      - ディスクがある所（next build のときの作り置き・next dev・Vitest）… これまでどおり readFile で読む。
    フォントをプログラムに取り込む（import でバイト列にする）方法もありますが、2つで約 2.7MB あり、
    Worker のプログラムの大きさの上限に近づくので、置き場所から取り出す形にしました（入口のアプリと同じやり方）。
    public/ に置いたので、フォントは /og-fonts/… でだれでも取れますが、
    無料で配ってよいフォント（OFL。同じフォルダの OFL.txt）なので問題ありません。

  binding ＝ Worker に「この口から、このしくみを使ってよい」と結び付けたもの。env.ASSETS のように env から取り出します。
*/

import { readFile } from "node:fs/promises";
import { join } from "node:path";
// withBasePath ＝ 住所の頭（/fe）を付ける関数（2026-12-21。docs/spec/23-path-migration.md）
import { withBasePath } from "@study-shiken/ui/base-path";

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
 * @param fileName ファイルの名前（例："NotoSansJP-Bold-og.ttf"）
 * @returns フォントのバイト列
 */
async function loadFont(fileName: string): Promise<ArrayBuffer> {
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
    // 静的なファイルは、住所の頭（/fe）の下に置かれる（2026-12-21。docs/spec/23-path-migration.md）
    const res = await assets.fetch(new Request(`https://assets.local${withBasePath(`/${FONT_PATH}/${fileName}`)}`));
    if (!res.ok) throw new Error(`画像のフォントが読めません（${fileName}：${res.status}）`);
    return res.arrayBuffer();
  }
  // ディスクがある所。process.cwd() は apps/fe（next build・next dev・Vitest はこのフォルダで動かす）
  const buf = await readFile(join(process.cwd(), "public", FONT_PATH, fileName));
  // Buffer は大きな入れ物の一部を指すことがあるので、このファイルの分だけを切り出した ArrayBuffer にする
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

/*
  2つのフォントを読む処理（Promise ＝ 「あとで結果が届く約束」）を、1回目に画像を作るときに始めて、取っておく。
  同じ Worker の中で2回目からは、読み終えたものを使い回す（毎回読み直さない）。3つの画像で同じものを共有する。
  読むのに失敗したときは取っておかず、次の回にもう一度読む（一度の失敗で、ずっと画像が作れなくならないように）。
  ファイルの一番外側で読まないのは、ページの題名などのためにこのファイルが読み込まれただけで読みに行かないようにするため。
*/
let fontsPromise: Promise<OgFonts> | null = null;

/**
 * 画像に使う2つのフォント（ふつう・太字）を読む。
 *
 * @returns ふつう（regular）と太字（bold）のフォントのバイト列
 */
export function loadOgFonts(): Promise<OgFonts> {
  fontsPromise ??= Promise.all([loadFont("NotoSansJP-Regular-og.ttf"), loadFont("NotoSansJP-Bold-og.ttf")])
    .then(([regular, bold]) => ({ regular, bold }))
    .catch((error: unknown) => {
      fontsPromise = null;
      throw error;
    });
  return fontsPromise;
}
