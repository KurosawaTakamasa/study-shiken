/*
  ================================================================
  SNS の「今日の1問」の画像を作る（M1.5。docs/spec/05-operations.md 6-4）
  ================================================================
  配信専用の問題（content/sns/body/）の本文から、X に投稿する画像（1200×900 の PNG）を作ります。
  src/app/q/[questionId]/x-image/route.tsx（画像の URL）から使い、投稿する Lambda がその URL から画像を取ってきます。
  問題ページのリンクを貼ったときのカード（OGP）の画像にも、同じものを使います。

  ■ 正解・解説は入れない
    受け取るのは本文（QuestionBody）だけです。正解・解説（QuestionKey）は、この関数に渡せない型にしてあります。
    画像に答えが入ると、アプリに来てもらう理由がなくなるうえ、「正解は先に見せない」という決まりにも反するためです。

  ■ 画像の作り方
    src/lib/og-image.tsx と同じく、ImageResponse（next/og）を使います。JSX で図を書くと PNG にしてくれます。
    使える CSS が限られていて、並べ方は flex だけ、子が2つ以上ある div には display: "flex" が必要です。
    プログラムの字下げは、行の頭の空白の数を数えて、その分だけ左に余白（paddingLeft）を付けて表しています
    （画像を作る道具は、行の頭の空白を詰めてしまうことがあるため）。

  ■ 1枚に収まる問題だけを画像にする
    表や図のある問題、長いプログラムは収まりません。収まる形かどうかは shared/sns.ts の snsImageProblems で
    確かめていて、npm run content:check がエラーにします。

  ■ フォント
    日本語のフォント（Noto Sans JP のサブセット）は scripts/og-font.sh で作ります。
    よく使う漢字（JIS 第1水準）は入れてあるので、ふつうの問題文なら作り直しは要りません。
*/

import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { SITE_NAME, SITE_ORIGIN } from "../../shared/brand";
import { CATEGORY_LABELS, CHOICES, type Block, type QuestionBody } from "@/types/question";

/** 画像の大きさ（4:3。X のタイムラインで、切り取られずに全体が見える比率） */
export const SNS_IMAGE_SIZE = { width: 1200, height: 900 };

/** 色（src/app/globals.css の @theme と同じ値。og-image.tsx と合わせる） */
const COLOR = {
  navy: "#1f3a68",
  paper: "#ffffff",
  codeBg: "#f1f4f9",
  ink: "#1a1a1a",
  sub: "#5b6470",
  line: "#c9d1dc",
  accent: "#e8833a",
};

/** 解答群の下に出す案内 */
const GUIDE = "答えと解説は、投稿のリンクから見られます。";

/** プログラムの文字の大きさ（px）と、字下げの空白1つ分の幅（px） */
const CODE_FONT_SIZE = 23;
const CODE_INDENT_PX = 12;

/*
  フォントを読む。
  1回読んだら、その結果（Promise ＝ あとで値が届く約束）を覚えておき、2回目からは読み直しません。
  ファイルの一番外側ではなく関数の中で読むのは、問題が見つからないとき（404）には読まずに済ませるためです。

  ファイルの場所は、src/lib/og-image.tsx と同じく join(process.cwd(), "src/assets/fonts", "ファイル名") と、
  1回で全部書いています（Next.js が「どのファイルを読むか」を読み取りやすい書き方）。
*/
let fontsPromise: Promise<{ regular: Buffer; bold: Buffer }> | null = null;
function loadFonts() {
  if (!fontsPromise) {
    fontsPromise = Promise.all([
      readFile(join(process.cwd(), "src/assets/fonts", "NotoSansJP-Regular-og.ttf")),
      readFile(join(process.cwd(), "src/assets/fonts", "NotoSansJP-Bold-og.ttf")),
    ]).then(([regular, bold]) => ({ regular, bold }));
  }
  return fontsPromise;
}

/**
 * 問題文の中の書き方（{{a}} ＝ 空欄、**語句** ＝ 太字）を、画像用のふつうの文字に直す。
 * 画像では枠や太字を使い分けないので、空欄は「［ a ］」、太字は記号を取るだけにしています。
 */
function plainText(text: string): string {
  return text.replace(/\{\{([^{}]*)\}\}/g, (_, label: string) => `［ ${label} ］`).replace(/\*\*(.+?)\*\*/g, "$1");
}

/** プログラムの1行（頭の空白の数だけ、左に余白を付ける） */
function CodeLine({ line }: { line: string }) {
  const indent = line.length - line.trimStart().length;
  return (
    <div style={{ display: "flex", paddingLeft: indent * CODE_INDENT_PX, minHeight: CODE_FONT_SIZE * 1.6 }}>
      {plainText(line.trimStart())}
    </div>
  );
}

/**
 * 問題文の部品1つ（文章か、プログラム）。解答群は別に置くので、ここでは何も出さない。
 *
 * @param props.block 部品
 * @param props.textSize 文章の文字の大きさ（プログラムのない問題は文章が長いので、少し小さくする）
 */
function LeftBlock({ block, textSize = 26 }: { block: Block; textSize?: number }) {
  if (block.t === "code") {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          marginTop: 8,
          marginBottom: 16,
          padding: "20px 24px",
          borderRadius: 12,
          border: `2px solid ${COLOR.line}`,
          background: COLOR.codeBg,
          fontSize: CODE_FONT_SIZE,
          lineHeight: 1.6,
        }}
      >
        {block.text.split("\n").map((line, i) => (
          <CodeLine key={i} line={line} />
        ))}
      </div>
    );
  }
  if (block.t === "lead" || block.t === "p" || block.t === "setsumon" || block.t === "note") {
    return (
      <div style={{ display: "flex", marginBottom: 12, fontSize: textSize, lineHeight: textSize < 26 ? 1.5 : 1.6 }}>
        {plainText(block.text)}
      </div>
    );
  }
  // label（〔プログラム〕など）は、画像では場所を取るだけなので出さない。それ以外の部品は content:check で止めている
  return null;
}

/**
 * 解答群（「ア 7」のように、記号と選択肢を1つずつ枠に入れて並べる）。
 *
 * @param props.items 選択肢
 * @param props.fontSize 文字の大きさ（プログラムのない問題では、選択肢が長いので少し小さくする）
 */
function Options({ items, fontSize = 28 }: { items: string[]; fontSize?: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {items.map((option, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            alignItems: "center",
            padding: "12px 20px",
            borderRadius: 12,
            border: `2px solid ${COLOR.line}`,
            background: COLOR.paper,
            fontSize,
          }}
        >
          <div style={{ display: "flex", width: 56, fontWeight: 700, color: COLOR.navy }}>{CHOICES[i]}</div>
          <div style={{ display: "flex", flex: 1 }}>{plainText(option)}</div>
        </div>
      ))}
    </div>
  );
}

/**
 * 「今日の1問」の画像（PNG）を作って返す。
 *
 * @param body 問題の本文（正解・解説は受け取らない）
 * @returns ImageResponse（画像の Response。Route Handler がそのまま返せる）
 */
export async function renderSnsImage(body: QuestionBody): Promise<ImageResponse> {
  const fonts = await loadFonts();
  // 解答群（list か grid）を探す。配信専用の問題は、このどちらかを1つだけ持つ（content:check で確認済み）
  const options = body.blocks.flatMap((block) => (block.t === "list" || block.t === "grid" ? block.items : []));
  // プログラムがあるかどうかで、並べ方を変える（書ける長さの決まりは shared/sns.ts の SNS_IMAGE_LIMITS）
  const hasCode = body.blocks.some((block) => block.t === "code");

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          height: "100%",
          background: COLOR.paper,
          fontFamily: "Noto Sans JP",
          color: COLOR.ink,
        }}
      >
        {/* 上の紺の帯：「今日の1問」と、試験・分野の名前 */}
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            height: 104,
            padding: "26px 56px 0",
            background: COLOR.navy,
            color: COLOR.paper,
          }}
        >
          <div style={{ display: "flex", fontSize: 44, fontWeight: 700 }}>今日の1問</div>
          <div style={{ display: "flex", marginLeft: 24, fontSize: 26 }}>
            {`基本情報技術者試験 科目B・${CATEGORY_LABELS[body.category]}`}
          </div>
        </div>

        {hasCode ? (
          /* 本体（プログラムのある問題）：左に問題文とプログラム、右に解答群 */
          <div style={{ display: "flex", flex: 1, padding: "36px 56px 0" }}>
            <div style={{ display: "flex", flexDirection: "column", width: 620, paddingRight: 40 }}>
              {body.blocks.map((block, i) => (
                <LeftBlock key={i} block={block} />
              ))}
            </div>
            <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
              <div style={{ display: "flex", marginBottom: 16, fontSize: 26, fontWeight: 700, color: COLOR.navy }}>
                どれが正しい？
              </div>
              <Options items={options} />
              <div style={{ display: "flex", marginTop: 20, fontSize: 21, lineHeight: 1.6, color: COLOR.sub }}>
                {GUIDE}
              </div>
            </div>
          </div>
        ) : (
          /*
            本体（プログラムのない問題。セキュリティの事例の問題）：上に問題文、下に解答群。
            文章も選択肢も長いので、左右に分けずに、画像の幅いっぱいを使う。
          */
          <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "32px 56px 0" }}>
            {body.blocks.map((block, i) => (
              <LeftBlock key={i} block={block} textSize={24} />
            ))}
            {/* flexDirection: "column" にすると、中の解答群が、画像の幅いっぱいに広がる */}
            <div style={{ display: "flex", flexDirection: "column", marginTop: 8 }}>
              <Options items={options} fontSize={23} />
            </div>
            <div style={{ display: "flex", marginTop: 14, fontSize: 21, color: COLOR.sub }}>{GUIDE}</div>
          </div>
        )}

        {/* 下の帯：サイトの名前と URL */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            height: 84,
            padding: "0 56px",
            borderTop: `4px solid ${COLOR.accent}`,
          }}
        >
          <div style={{ display: "flex", fontSize: 30, fontWeight: 700, color: COLOR.navy }}>{SITE_NAME}</div>
          <div style={{ display: "flex", fontSize: 24 }}>{`本番CBTに近い画面で練習　${SITE_ORIGIN.replace("https://", "")}`}</div>
        </div>
      </div>
    ),
    {
      ...SNS_IMAGE_SIZE,
      // fontFamily の "Noto Sans JP" に、太さごとのファイルを結び付ける
      fonts: [
        { name: "Noto Sans JP", data: fonts.regular, weight: 400, style: "normal" },
        { name: "Noto Sans JP", data: fonts.bold, weight: 700, style: "normal" },
      ],
    },
  );
}
