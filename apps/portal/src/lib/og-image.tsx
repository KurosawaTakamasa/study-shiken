/*
  ================================================================
  SNS でシェアされたときの画像（OGP 画像）を作る（入口のサイト。2026-11-29 の SEO の対策）
  ================================================================
  それまでは基本情報（科目B）の画像を借りていましたが、入口は「試験を選ぶ」ページなので、専用の画像にしました。
  形は基本情報・AWS AI のアプリ（各 src/lib/og-image.tsx）とそろえています。
  ImageResponse（next/og）は JSX の図を PNG にする道具で、使える CSS が限られます（並べ方は flex だけ）。
  日本語のフォント（Noto Sans JP。SIL Open Font License）は public/og-fonts/ にあり、JIS 第1水準の漢字とかなが入っています。

  ■ フォントの読み方（Cloudflare 移行の CF-8。2026-12-02）
    以前は、このファイルが読み込まれたときに fs の readFile で src/assets/fonts/ から読んでいました。
    ところが Cloudflare Workers（入口の画面のサーバーが動く所）には、ディスク（ファイルを置いておく場所）がありません。
    ビルドのときに作り置いた画像を返す間は動きますが、作り置きが消えて Worker の中で画像を作り直すことになると、
    フォントが読めずに 500 のエラーになります。
    そこでフォントを public/og-fonts/ に移し、読む所を次の2つに分けました。
      - Workers の上 … 静的なファイルの置き場所（Workers Static Assets）から、ASSETS という口（binding）で取り出す。
                        OpenNext が public/ の中身をこの置き場所に入れてくれます（wrangler.jsonc の assets）。
      - ディスクがある所（next build のときの作り置き・next dev・Vitest）… これまでどおり readFile で読む。
    フォントをプログラムに取り込む（import でバイト列にする）方法もありますが、2つで約 2.7MB あり、
    Worker のプログラムの大きさの上限（無料で圧縮後 3MB）に近づくので、置き場所から取り出す形にしました。
    public/ に置いたので、フォントは https://study-shiken.com/og-fonts/… でだれでも取れますが、
    無料で配ってよいフォント（OFL。同じフォルダの OFL.txt）なので問題ありません。

  ■ ビルドのときに1回だけ作る形を保つ（2026-12-02 に手元の Workers〈wrangler dev〉と dev で確かめた）
    - フォントを読む処理（loadFont）には "use cache" を付けています。付けないと、Next.js（Cache Components）は
      「画像を作る途中で、取っておけない読み込みをした」と見て、この画像を見られるたびに作る形（動的）に変えます。
      dev で試すと、1回に 0.8 秒ほどかかりました。だれが見ても同じ画像なので、ビルドのときに1回だけ作り、
      デプロイのときに OpenNext が R2（Cloudflare のファイルの保存場所）に入れた作り置きを返す形にしています。
    - Workers の上で ASSETS からフォントを読んで、日本語の入った PNG が作れることは、見られるたびに作る形で確かめました。
    - 作り置きの作り直し（cacheLife("max") により30日ごと）は、Workers の上ではフォントを使わない画像でも
      Next.js の「作り置きにできない読み込みをした」というエラーで失敗します（画像を作る道具 ImageResponse の読み込みが、
      作り置きの決められた時間に間に合わないため。フォントの読み方とは別の問題）。OpenNext は作り直しを裏で行い、その間は前の作り置きを返すので、
      失敗しても前の画像が返り続ける見込みです（30日たたないと起きないので、まだ確かめていません）。
      新しくデプロイすれば、作り置きも新しくなります。
*/

import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";

import { LogoMark } from "@study-shiken/ui/Logo";

import { SITE_NAME } from "./brand";
import { EXAMS } from "./exams";

/** 画像の大きさ（1.91:1） */
export const OG_SIZE = { width: 1200, height: 630 };
/** 画像の代わりの文（og:image:alt） */
export const OG_ALT = `${SITE_NAME}。資格試験の模擬試験と練習問題を無料で解ける学習サイト。`;

/** 色（src/app/globals.css と同じ値） */
const COLOR = { navy: "#1f3a68", bg: "#eef1f5", paper: "#ffffff", ink: "#1a1a1a", line: "#c9d1dc", accent: "#e8833a" };

/** フォントのファイルを置いたフォルダ（public の中。URL では /og-fonts/…） */
const FONT_PATH = "og-fonts";

/** 静的なファイルの置き場所を呼ぶ口（Workers Static Assets の binding）の形 */
type AssetsFetcher = { fetch: (request: Request) => Promise<Response> };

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
 * フォントはだれが見ても同じなので、取っておいてよいものです（付ける理由はファイルの先頭の「ビルドのときに1回だけ作る形を保つ」）。
 * cacheLife("max") ＝ 取っておく長さを、決められた中で最も長く（30日ごとに作り直す）する指定。フォントはビルドしない限り変わらないので。
 *
 * @param fileName ファイルの名前（例："NotoSansJP-Bold-og.ttf"）
 * @returns フォントのバイト列
 */
async function loadFont(fileName: string): Promise<ArrayBuffer> {
  "use cache";
  cacheLife("max");
  if (isOnWorkers()) {
    /*
      getCloudflareContext ＝ OpenNext（Next.js を Workers で動かす道具）が用意する、env（binding の一覧）を取り出す関数。
      env.ASSETS.fetch に渡す URL の「場所」（https://assets.local）は使われず、道（/og-fonts/…）だけが意味を持つ。
      import を関数の中に書くのは、Workers の外（next build・Vitest）でこの部品を読み込まずに済ませるため。
    */
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = await getCloudflareContext({ async: true });
    const assets = (env as { ASSETS?: AssetsFetcher }).ASSETS;
    if (!assets) throw new Error("静的なファイルの置き場所（ASSETS）につなぐ口がありません");
    const res = await assets.fetch(new Request(`https://assets.local/${FONT_PATH}/${fileName}`));
    if (!res.ok) throw new Error(`OGP 画像のフォントが読めません（${fileName}：${res.status}）`);
    return res.arrayBuffer();
  }
  // ディスクがある所。process.cwd() は apps/portal（next build・next dev・Vitest はこのフォルダで動かす）
  const buf = await readFile(join(process.cwd(), "public", FONT_PATH, fileName));
  // Buffer は大きな入れ物の一部を指すことがあるので、このファイルの分だけを切り出した ArrayBuffer にする
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

/**
 * OGP 画像（PNG）を作って返す。公開中の試験の名前を、src/lib/exams.ts から並べる（試験を足すと画像にも出る）。
 *
 * async（非同期の関数）にしたのは、フォントを読み終えるのを待ってから画像を作るため。
 *
 * @returns ImageResponse（opengraph-image.tsx・twitter-image.tsx の default export がそのまま返す）
 */
export async function renderOgImage(): Promise<ImageResponse> {
  const open = EXAMS.filter((e) => e.status === "open");
  // 2つのフォント（ふつう・太字）を同時に読む（Promise.all ＝ 複数の「あとで結果が届く約束」を、すべて届くまで待つ）
  const [regular, bold] = await Promise.all([loadFont("NotoSansJP-Regular-og.ttf"), loadFont("NotoSansJP-Bold-og.ttf")]);
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          height: "100%",
          background: COLOR.bg,
          fontFamily: "Noto Sans JP",
          color: COLOR.ink,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            height: 96,
            padding: "0 64px",
            background: COLOR.navy,
            color: COLOR.paper,
            fontSize: 40,
            fontWeight: 700,
            letterSpacing: 2,
          }}
        >
          {/* ロゴのシンボル（packages/ui/src/Logo.tsx。紺の帯の上なので白い四角の形。2026-12-05 docs/design/brand.md） */}
          <LogoMark size={56} tone="onDark" style={{ marginRight: 20 }} />
          {SITE_NAME}
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", padding: "0 64px" }}>
          <div style={{ display: "flex", fontSize: 70, fontWeight: 700, color: COLOR.navy }}>資格試験の無料模擬試験</div>
          <div style={{ display: "flex", marginTop: 16, fontSize: 34 }}>本番に近い形で解いて、全問の解説で復習</div>
          {/* 公開中の試験を札にして並べる */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 20, marginTop: 40 }}>
            {open.map((e) => (
              <div
                key={e.id}
                style={{
                  display: "flex",
                  padding: "14px 28px",
                  borderRadius: 16,
                  background: COLOR.paper,
                  border: `3px solid ${COLOR.line}`,
                  fontSize: 32,
                  fontWeight: 700,
                  color: COLOR.navy,
                }}
              >
                {e.name}
              </div>
            ))}
            <div
              style={{
                display: "flex",
                padding: "14px 28px",
                borderRadius: 999,
                background: COLOR.accent,
                color: COLOR.paper,
                fontSize: 32,
                fontWeight: 700,
              }}
            >
              すべて無料
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: "Noto Sans JP", data: regular, weight: 400, style: "normal" },
        { name: "Noto Sans JP", data: bold, weight: 700, style: "normal" },
      ],
    },
  );
}
