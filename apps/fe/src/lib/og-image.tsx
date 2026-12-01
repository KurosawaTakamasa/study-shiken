/*
  ================================================================
  SNS でシェアされたときの画像（OGP 画像）を作る
  ================================================================
  OGP（Open Graph Protocol）＝ X・LINE・Facebook などで URL を貼ったときに出る
  「題名・説明・画像のカード」の中身を、ページの <head> に書いておくための決まり。
  ここでは、そのカードに出る画像（1200×630 ピクセル）を作ります。

  src/app/opengraph-image.tsx（OGP 用）と src/app/twitter-image.tsx（X 用）の両方から使います。
  2つのファイルに同じ図を書くと、片方だけ直してずれるおそれがあるので、ここに1つだけ書いています。

  ■ ImageResponse（next/og）のしくみ
    JSX（HTML に似た書き方）で図を書くと、ビルドのときに PNG の画像にしてくれます。
    中では Satori という道具が動いていて、ふつうの CSS のうち、使えるものが限られています。
      - 並べ方は flex（display: "flex"）だけ。要素が2つ以上ある div には display: "flex" が必要
      - className（Tailwind）は使えないので、style に直接書く
    このページの文字はだれが見ても同じなので、画像はビルドのときに1回だけ作られます（リクエストごとには作らない）。

  ■ 日本語のフォントを同梱する理由
    画像を作るサーバーには日本語のフォントが入っていないことがあり、そのままだと文字が「□」になります。
    そこで、Noto Sans JP（SIL Open Font License。同梱・再配布してよいライセンス）を
    src/assets/fonts/ に置いて読み込みます。元のファイルは約9MB と大きいので、画像に使う文字だけを残した
    小さなファイル（サブセット）にしています。作り方は scripts/og-font.sh を見てください。
    ここの文言を変えて、新しい漢字を使ったときは、scripts/og-font.sh を実行し直します
    （しないと、その字だけが「□」になる）。
*/

import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { OG_TITLE, SITE_NAME } from "../../shared/brand";

/** 画像の大きさ。X の summary_large_image・Facebook が勧める 1.91:1 */
export const OG_SIZE = { width: 1200, height: 630 };

/** 画像の代わりの文（画像が見えない人や、読み上げソフトのため。og:image:alt になる） */
export const OG_ALT = `${OG_TITLE}。本番CBTに近い画面で科目Bを練習。全問無料。`;

/** 画像の中の文言 */
const TEXT = {
  lead: "本番CBTに近い画面で科目Bを練習",
  free: "全問無料", // 2026-11-16 にすべて無料にした（それまでは「第1回は無料」）
};

/** 色（src/app/globals.css の @theme と同じ値） */
const COLOR = {
  navy: "#1f3a68",
  navy2: "#2c4f8a",
  bg: "#eef1f5",
  paper: "#ffffff",
  ink: "#1a1a1a",
  sub: "#5b6470",
  line: "#c9d1dc",
  accent: "#e8833a",
  sel: "#2c6bd6",
};

/*
  フォントのファイルを読む（CF-1 の試作：読み込まれた瞬間ではなく、画像を作るときに初めて読む形に変えた）。
  ファイルの一番外側で読むと、ページの題名（metadata）を作るためにこのファイルが読み込まれただけで読みに行き、
  ディスクのない Cloudflare Workers では失敗して、記事などのページが表示できなくなったため。
  1回読んだら fontsPromise に覚えておき、画像を作るたびに読み直さない。
*/
const FONT_DIR = join(process.cwd(), "src/assets/fonts");
let fontsPromise: Promise<[Buffer, Buffer]> | null = null;
function loadFonts(): Promise<[Buffer, Buffer]> {
  fontsPromise ??= Promise.all([
    readFile(join(FONT_DIR, "NotoSansJP-Bold-og.ttf")),
    readFile(join(FONT_DIR, "NotoSansJP-Regular-og.ttf")),
  ]);
  return fontsPromise;
}

/**
 * 右側に置く「CBT の画面の見本」。
 * 本番の試験の画面（左に問題・右に解答の欄、上に残り時間）を、図形だけで小さく描きます。
 * 文字を細かく書くと、SNS の小さいカードではつぶれて読めないので、線と記号だけにしています。
 */
function CbtMock() {
  const bar = (width: number) => (
    <div style={{ height: 12, width, borderRadius: 6, background: COLOR.line, marginBottom: 14 }} />
  );
  const choice = (label: string, selected: boolean) => (
    <div
      key={label}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: 64,
        height: 52,
        borderRadius: 10,
        border: `3px solid ${selected ? COLOR.sel : COLOR.line}`,
        background: selected ? COLOR.sel : COLOR.paper,
        color: selected ? COLOR.paper : COLOR.ink,
        fontSize: 26,
        fontWeight: 700,
      }}
    >
      {label}
    </div>
  );
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: 420,
        height: 330,
        borderRadius: 18,
        background: COLOR.paper,
        border: `3px solid ${COLOR.line}`,
        boxShadow: "0 18px 40px rgba(31,58,104,0.18)",
        overflow: "hidden",
      }}
    >
      {/* 上の帯：問題番号と残り時間 */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "12px 20px",
          background: COLOR.navy,
          color: COLOR.paper,
          fontSize: 22,
          fontWeight: 700,
        }}
      >
        <span>問1 / 20</span>
        <span>残り 99:59</span>
      </div>
      {/* 左に問題文（線で表す）、右に解答の欄 */}
      <div style={{ display: "flex", flex: 1, padding: 22 }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingRight: 18 }}>
          {bar(200)}
          {bar(180)}
          {bar(210)}
          {bar(150)}
          {bar(190)}
          {bar(120)}
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 10,
            paddingLeft: 18,
            borderLeft: `3px solid ${COLOR.line}`,
          }}
        >
          {choice("ア", false)}
          {choice("イ", true)}
          {choice("ウ", false)}
        </div>
      </div>
    </div>
  );
}

/**
 * OGP 画像（PNG）を作って返す。
 *
 * @returns ImageResponse（画像の Response。opengraph-image.tsx の default export がそのまま返す）
 */
export async function renderOgImage(): Promise<ImageResponse> {
  const [fontBold, fontRegular] = await loadFonts();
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

        {/* 本体：左に文字、右に CBT の画面の見本 */}
        <div style={{ display: "flex", flex: 1, alignItems: "center", padding: "0 64px" }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            {/* アプリの名前は長いので、「試験の名前」と「科目B模試」の2行に分ける */}
            <div style={{ display: "flex", fontSize: 50, fontWeight: 700, color: COLOR.navy }}>基本情報技術者試験</div>
            <div style={{ display: "flex", fontSize: 92, fontWeight: 700, color: COLOR.navy, lineHeight: 1.15 }}>
              科目B模試
            </div>
            <div style={{ display: "flex", marginTop: 28, fontSize: 34, fontWeight: 400, color: COLOR.ink }}>
              {TEXT.lead}
            </div>
            {/* 「全問無料」は、目立つようにオレンジの札にする */}
            <div style={{ display: "flex", marginTop: 32 }}>
              <div
                style={{
                  display: "flex",
                  padding: "10px 32px",
                  borderRadius: 999,
                  background: COLOR.accent,
                  color: COLOR.paper,
                  fontSize: 38,
                  fontWeight: 700,
                }}
              >
                {TEXT.free}
              </div>
            </div>
          </div>
          <CbtMock />
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      // fontFamily の "Noto Sans JP" に、太さごとのファイルを結び付ける
      fonts: [
        { name: "Noto Sans JP", data: fontRegular, weight: 400, style: "normal" },
        { name: "Noto Sans JP", data: fontBold, weight: 700, style: "normal" },
      ],
    },
  );
}
