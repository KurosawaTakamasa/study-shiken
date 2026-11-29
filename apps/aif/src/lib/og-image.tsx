/*
  ================================================================
  SNS でシェアされたときの画像（OGP 画像）を作る（AWS AI プラクティショナー。2026-11-29 の SEO の対策）
  ================================================================
  OGP（Open Graph Protocol）＝ X・LINE・Facebook などで URL を貼ったときに出る「題名・説明・画像のカード」の決まり。
  ここでは、そのカードに出る画像（1200×630 ピクセル）を作ります。
  src/app/opengraph-image.tsx（OGP 用）と src/app/twitter-image.tsx（X 用）の両方から使います。
  形は基本情報のアプリ（apps/fe/src/lib/og-image.tsx）とそろえています（同じ「スタディしけん」のサイトのため）。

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
export const OG_ALT = `${APP_NAME}｜${SITE_NAME}。AWS 認定 AI プラクティショナーの模擬試験（65問・90分）と分野別の練習。全問無料。`;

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

/*
  フォントのファイルを読む。関数の外で await すると、このファイルが読み込まれたときに1回だけ読みます。
  process.cwd() は、ビルドを動かしているフォルダ（apps/aif）。
*/
const FONT_DIR = join(process.cwd(), "src/assets/fonts");
const fontBold = await readFile(join(FONT_DIR, "NotoSansJP-Bold-og.ttf"));
const fontRegular = await readFile(join(FONT_DIR, "NotoSansJP-Regular-og.ttf"));

/**
 * 右側に置く「試験の画面の見本」。A〜D の選択肢と、複数選択の印を図形だけで小さく描きます
 * （細かい文字は、SNS の小さなカードではつぶれて読めないため）。
 */
function ExamMock() {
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
        <span>問1 / 65</span>
        <span>残り 90:00</span>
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
            <div style={{ display: "flex", fontSize: 46, fontWeight: 700, color: COLOR.navy }}>AWS 認定</div>
            {/* 1行に収まる大きさ（左の文字の欄は約650ピクセル）。大きくすると2行に折れる */}
            <div style={{ display: "flex", fontSize: 54, fontWeight: 700, color: COLOR.navy, lineHeight: 1.2 }}>
              AI プラクティショナー
            </div>
            <div style={{ display: "flex", fontSize: 64, fontWeight: 700, color: COLOR.navy, lineHeight: 1.2 }}>模擬試験</div>
            <div style={{ display: "flex", marginTop: 22, fontSize: 32, color: COLOR.ink }}>本番と同じ65問・90分／分野別の練習</div>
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
          <ExamMock />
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
