/*
  ================================================================
  SNS でシェアされたときの画像（OGP 画像）を作る（共通テスト「情報Ⅰ」）
  ================================================================
  OGP（Open Graph Protocol）＝ X・LINE・Facebook などで URL を貼ったときに出る「題名・説明・画像のカード」の決まり。
  ここでは、そのカードに出る画像（1200×630 ピクセル）を作ります。
  src/app/opengraph-image.tsx（OGP 用）と src/app/twitter-image.tsx（X 用）の両方から使います。
  形は基本情報・AWS AI のアプリ（apps/aif/src/lib/og-image.tsx）とそろえています（同じ「スタディしけん」のサイトのため）。

  ■ ImageResponse（next/og）のしくみ
    JSX で図を書くと、ビルドのときに PNG の画像にしてくれます（だれが見ても同じなので、1回だけ作られる）。
    中で動く Satori という道具は、使える CSS が限られます（並べ方は flex だけ。Tailwind の className は使えない）。

  ■ 日本語のフォント
    画像を作るサーバーには日本語のフォントがないことがあるので、Noto Sans JP（SIL Open Font License。同梱・再配布してよい）を
    src/assets/fonts/ に置いて読み込みます。基本情報のアプリと同じファイルで、よく使う漢字（JIS 第1水準）とかなが入っています。
    第2水準の漢字など、入っていない字を使うと「□」になるので、文言を変えたら画像を見て確かめてください。
*/

import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { APP_NAME, SITE_NAME } from "@/lib/brand";

/** 画像の大きさ。X の summary_large_image・Facebook が勧める 1.91:1 */
export const OG_SIZE = { width: 1200, height: 630 };
/** 画像の代わりの文（画像が見えない人や、読み上げソフトのため。og:image:alt になる） */
export const OG_ALT = `${APP_NAME}｜${SITE_NAME}。共通テスト「情報Ⅰ」の模擬試験（60分・100点）と論点ごとの練習。登録なし・無料。`;

/** 色（src/app/globals.css と同じ値。基本情報のアプリとそろえている。用語・論点のページの画像〈og-label-image.tsx〉でも使う） */
export const COLOR = {
  navy: "#1f3a68",
  bg: "#eef1f5",
  paper: "#ffffff",
  ink: "#1a1a1a",
  line: "#c9d1dc",
  accent: "#e8833a",
  sel: "#2c6bd6",
};

/*
  フォントのファイルを読む。関数の外で await すると、このファイルが読み込まれたときに1回だけ読みます。
  process.cwd() は、ビルドを動かしているフォルダ（apps/joho1）。
*/
const FONT_DIR = join(process.cwd(), "src/assets/fonts");
const fontBold = await readFile(join(FONT_DIR, "NotoSansJP-Bold-og.ttf"));
const fontRegular = await readFile(join(FONT_DIR, "NotoSansJP-Regular-og.ttf"));

/** ImageResponse に渡すフォント（用語・論点のページの画像〈og-label-image.tsx〉でも使う） */
export const OG_FONTS = [
  { name: "Noto Sans JP", data: fontRegular, weight: 400 as const, style: "normal" as const },
  { name: "Noto Sans JP", data: fontBold, weight: 700 as const, style: "normal" as const },
];
/** 太字のフォントのファイルの中身（画像に描く字がフォントに入っているかを調べるため。og-label-image.tsx） */
export const OG_FONT_BOLD = fontBold;

/**
 * 右側に置く「マークシートの見本」。空欄の記号と、⓪①②③ の丸を図形だけで小さく描きます
 * （細かい文字は、SNS の小さなカードではつぶれて読めないため。丸の中の数字もフォントに頼らず、塗りで示す）。
 */
function SheetMock() {
  const row = (label: string, marked: number) => (
    <div key={label} style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 16 }}>
      <div
        style={{
          display: "flex",
          width: 52,
          height: 44,
          alignItems: "center",
          justifyContent: "center",
          border: `3px solid ${COLOR.navy}`,
          fontSize: 26,
          fontWeight: 700,
          color: COLOR.navy,
        }}
      >
        {label}
      </div>
      {[0, 1, 2, 3, 4].map((i) => (
        <div
          key={i}
          style={{
            display: "flex",
            width: 34,
            height: 44,
            borderRadius: 17,
            border: `3px solid ${i === marked ? COLOR.ink : COLOR.line}`,
            background: i === marked ? COLOR.ink : COLOR.paper,
          }}
        />
      ))}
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
        <span>第3問</span>
        <span>残り 60:00</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", padding: "6px 28px" }}>
        {row("ア", 2)}
        {row("イ", 1)}
        {row("ウ", 3)}
        {row("エ", 0)}
      </div>
    </div>
  );
}

/**
 * OGP 画像（PNG）を作って返す。
 *
 * @returns ImageResponse（opengraph-image.tsx・twitter-image.tsx の default export がそのまま返す）
 */
export function renderOgImage(): ImageResponse {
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
          {SITE_NAME}
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", padding: "0 64px" }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ display: "flex", fontSize: 46, fontWeight: 700, color: COLOR.navy }}>大学入学共通テスト</div>
            {/* 「Ⅰ」は、同梱のフォント（よく使う字だけを入れたもの）に入っていないおそれがある字（JIS 第1水準の外）なので、画像ではローマ字の「I」で書く */}
            <div style={{ display: "flex", fontSize: 64, fontWeight: 700, color: COLOR.navy, lineHeight: 1.2 }}>情報I 模擬試験</div>
            <div style={{ display: "flex", marginTop: 22, fontSize: 32, color: COLOR.ink }}>60分・100点／論点ごとの練習</div>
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
                登録なし・無料
              </div>
            </div>
          </div>
          <SheetMock />
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: OG_FONTS,
    },
  );
}
