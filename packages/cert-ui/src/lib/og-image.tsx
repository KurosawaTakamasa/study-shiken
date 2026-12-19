/*
  ================================================================
  SNS でシェアされたときの画像（OGP 画像）を作る（AWS 認定 CLF・SAA・AIB で共通。AWS AI のアプリ apps/aif/src/lib/og-image.tsx の写し）
  ================================================================
  OGP（Open Graph Protocol）＝ X・LINE・Facebook などで URL を貼ったときに出る「題名・説明・画像のカード」の決まり。
  ここでは、そのカードに出る画像（1200×630 ピクセル）を作ります。
  各アプリの src/app/opengraph-image.tsx（OGP 用）と src/app/twitter-image.tsx（X 用）の両方から使います。
  AWS AI との違いは、試験の名前・問題数・時間を、引数（サイトの設定と試験の設定）から入れることだけです（AWS-8）。
  形は基本情報のアプリ（apps/fe/src/lib/og-image.tsx）とそろえています（同じ「スタディしけん」のサイトのため）。

  ■ ImageResponse（next/og）のしくみ
    JSX で図を書くと、ビルドのときに PNG の画像にしてくれます（だれが見ても同じなので、1回だけ作られる）。
    中で動く Satori という道具は、使える CSS が限られます（並べ方は flex だけ。Tailwind の className は使えない）。

  ■ 日本語のフォント
    画像を作るサーバーには日本語のフォントがないことがあるので、Noto Sans JP（SIL Open Font License。同梱・再配布してよい）を
    public/og-fonts/ に置いて読み込みます。基本情報のアプリと同じファイルで、よく使う漢字（JIS 第1水準）とかなが入っています。
    第2水準の漢字など、入っていない字を使うと「□」になるので、文言を変えたら画像を見て確かめてください。

  ■ フォントの読み方（Cloudflare 移行の CF-8。2026-12-02。入口のアプリ apps/portal/src/lib/og-image.tsx と同じ形）
    以前は、このファイルが読み込まれたときに fs の readFile で src/assets/fonts/ から読んでいました。
    ところが Cloudflare Workers（この画面のサーバーが動く所）には、ディスク（ファイルを置いておく場所）がありません。
    ビルドのときに作り置いた画像を返す間は動きますが、作り置きが消えて Worker の中で画像を作り直すことになると、
    フォントが読めずに 500 のエラーになります。
    そこでフォントを public/og-fonts/ に移し、読む所を次の2つに分けました。
      - Workers の上 … 静的なファイルの置き場所（Workers Static Assets）から、ASSETS という口（binding）で取り出す。
                        OpenNext が public/ の中身をこの置き場所に入れてくれます（wrangler.jsonc の assets）。
      - ディスクがある所（next build のときの作り置き・next dev・Vitest）… これまでどおり readFile で読む。
    フォントをプログラムに取り込む（import でバイト列にする）方法もありますが、2つで約 2.7MB あり、
    このアプリは問題（約 1〜1.5MB）もプログラムに取り込んでいる（各アプリの src/lib/pool.server.ts）ので、
    Worker のプログラムの大きさの上限に近づかないよう、置き場所から取り出す形にしました。
    public/ に置いたので、フォントは /og-fonts/… でだれでも取れますが、無料で配ってよいフォント（OFL。同じフォルダの OFL.txt）なので問題ありません。
*/

import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";

import { withBasePath } from "@study-shiken/ui/base-path";
import { LogoMark } from "@study-shiken/ui/Logo";

import { getExamSpec } from "@study-shiken/cert-core/exam-spec";

import { SITE_NAME, type CertSite } from "../site";

/** 画像の大きさ。X の summary_large_image・Facebook が勧める 1.91:1 */
export const OG_SIZE = { width: 1200, height: 630 };

/** 色（src/app/globals.css と同じ値。基本情報のアプリとそろえている） */
const COLOR = {
  navy: "#1f3a68",
  bg: "#eef1f5",
  paper: "#ffffff",
  ink: "#1a1a1a",
  line: "#c9d1dc",
  accent: "#e8833a",
  sel: "#2c6bd6",
};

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
 * フォントはだれが見ても同じなので、取っておいてよいものです。付けている理由は2つあります。
 *   1. Workers の上で画像を作り直すとき、Next.js は「作り置きのページ」として作ります。その中で、取っておかない
 *      読み込み（ASSETS からの取り出し）をすると「作り置きにできない読み込みをした」というエラーで止まります
 *      （入口のアプリで、手元の Workers〈wrangler dev〉で確かめた。2026-12-02）。"use cache" の中の読み込みなら、作り置きの中でもできます。
 *   2. 同じ Worker の中で、2回目からは読み直さずに済みます。
 * cacheLife("max") ＝ 取っておく長さを最長にする指定。フォントはビルドしない限り変わらないので。
 *
 * X の「今日の1問」の画像（sns-image.tsx。2026-12-06 の S-2）からも使うので、export しています。
 *
 * @param fileName ファイルの名前（例："NotoSansJP-Bold-og.ttf"）
 * @returns フォントのバイト列
 */
export async function loadFont(fileName: string): Promise<ArrayBuffer> {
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
    /*
      住所の頭（basePath。例："/clf"）があるサイトでは、OpenNext が public のファイルを置き場所の /clf/ の下に入れるので、
      道にも頭を付ける（docs/spec/23-path-migration.md）。頭のないサイトでは、今までどおり /og-fonts/…
    */
    const res = await assets.fetch(new Request(`https://assets.local${withBasePath(`/${FONT_PATH}/${fileName}`)}`));
    if (!res.ok) throw new Error(`OGP 画像のフォントが読めません（${fileName}：${res.status}）`);
    return res.arrayBuffer();
  }
  // ディスクがある所。process.cwd() は apps/clf・apps/saa・apps/aib（next build・next dev・Vitest はこのフォルダで動かす）
  const buf = await readFile(join(process.cwd(), "public", FONT_PATH, fileName));
  // Buffer は大きな入れ物の一部を指すことがあるので、このファイルの分だけを切り出した ArrayBuffer にする
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

/**
 * 右側に置く「試験の画面の見本」。A〜D の選択肢と、複数選択の印を図形だけで小さく描きます
 * （細かい文字は、SNS の小さなカードではつぶれて読めないため）。
 *
 * @param props.total 模擬試験の問題数
 * @param props.minutes 模擬試験の時間（分）
 */
function ExamMock({ total, minutes }: { total: number; minutes: number }) {
  const bar = (width: number) => (
    <div style={{ height: 12, width, borderRadius: 6, background: COLOR.line, marginBottom: 14 }} />
  );
  const choice = (label: string, selected: boolean) => (
    <div
      key={label}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 14,
        height: 44,
        padding: "0 14px",
        marginTop: 10,
        borderRadius: 10,
        border: `3px solid ${selected ? COLOR.sel : COLOR.line}`,
        background: selected ? "#e8f0fd" : COLOR.paper,
        fontSize: 24,
        fontWeight: 700,
        color: COLOR.ink,
      }}
    >
      {/* 選んだ印は、フォントにない「✓」ではなく、青い丸の図形で描く */}
      <div
        style={{
          display: "flex",
          width: 18,
          height: 18,
          borderRadius: 9,
          background: selected ? COLOR.sel : COLOR.paper,
          border: `3px solid ${selected ? COLOR.sel : COLOR.line}`,
        }}
      />
      <span style={{ display: "flex", color: selected ? COLOR.sel : COLOR.ink }}>{label}</span>
      <div style={{ height: 10, width: 200, borderRadius: 5, background: COLOR.line }} />
    </div>
  );
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: 420,
        height: 350,
        borderRadius: 18,
        background: COLOR.paper,
        border: `3px solid ${COLOR.line}`,
        boxShadow: "0 18px 40px rgba(31,58,104,0.18)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          padding: "12px 20px",
          background: COLOR.navy,
          color: COLOR.paper,
          fontSize: 22,
          fontWeight: 700,
        }}
      >
        <span>問1 / {total}</span>
        <span>残り {minutes}:00</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", padding: "18px 22px" }}>
        {bar(340)}
        {bar(260)}
        {choice("A", false)}
        {choice("B", true)}
        {choice("C", false)}
        {choice("D", true)}
      </div>
    </div>
  );
}

/**
 * OGP 画像（PNG）を作って返す。
 *
 * async（非同期の関数）にしたのは、フォントを読み終えるのを待ってから画像を作るため。
 *
 * @param site サイトの設定（試験の ID）
 * @param titleLines 試験の名前を2行に分けたもの（例：["クラウド", "プラクティショナー"]）。左の文字の欄（約650ピクセル）に
 *                   収まるよう、行ごとに字の大きさを決める（長い行ほど小さく）
 * @returns ImageResponse（opengraph-image.tsx・twitter-image.tsx の default export がそのまま返す）
 */
export async function renderOgImage(site: Pick<CertSite, "exam" | "ogBrand" | "mockBasis">, titleLines: readonly string[]): Promise<ImageResponse> {
  const spec = getExamSpec(site.exam);
  /*
    1行の字の大きさ：欄の幅（640 ピクセル）÷ 字の数。ただし 64 ピクセルより大きくしない。
    全角の字は、ほぼ字の大きさと同じ幅になるので、この割り算で1行に収まる（大きくすると2行に折れる）。
  */
  const lineSize = (text: string) => Math.min(64, Math.floor(640 / [...text].length));
  // 2つのフォント（ふつう・太字）を同時に読む（Promise.all ＝ 複数の「あとで結果が届く約束」を、すべて届くまで待つ）
  const [fontRegular, fontBold] = await Promise.all([
    loadFont("NotoSansJP-Regular-og.ttf"),
    loadFont("NotoSansJP-Bold-og.ttf"),
  ]);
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
        {/* 上の紺の帯：サイトの名前 */}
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
        <div style={{ display: "flex", flex: 1, alignItems: "center", padding: "0 64px" }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ display: "flex", fontSize: 46, fontWeight: 700, color: COLOR.navy }}>{site.ogBrand ?? "AWS 認定"}</div>
            {/* 試験の名前（行ごとに、1行に収まる大きさ。lineSize の説明） */}
            {titleLines.map((line) => (
              <div key={line} style={{ display: "flex", fontSize: lineSize(line), fontWeight: 700, color: COLOR.navy, lineHeight: 1.2 }}>
                {line}
              </div>
            ))}
            <div style={{ display: "flex", marginTop: 22, fontSize: 32, color: COLOR.ink }}>
              {site.mockBasis ?? "本番"}と同じ{spec.mock.total}問・{spec.mock.minutes}分／分野別の練習
            </div>
            <div style={{ display: "flex", marginTop: 26 }}>
              <div
                style={{
                  display: "flex",
                  padding: "10px 32px",
                  borderRadius: 999,
                  background: COLOR.accent,
                  color: COLOR.paper,
                  fontSize: 36,
                  fontWeight: 700,
                }}
              >
                全問無料
              </div>
            </div>
          </div>
          <ExamMock total={spec.mock.total} minutes={spec.mock.minutes} />
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: "Noto Sans JP", data: fontRegular, weight: 400, style: "normal" },
        { name: "Noto Sans JP", data: fontBold, weight: 700, style: "normal" },
      ],
    },
  );
}
