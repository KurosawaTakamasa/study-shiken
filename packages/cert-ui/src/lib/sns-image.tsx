/*
  ================================================================
  X の「今日の1問」（夜 21:00 の枠）の画像を作る（S-2。支援士・CLF・SAA・AWS AI・AIB の8つのサイトで共通）
  ================================================================
  配信の問題の本文から、X に投稿する画像（1200×900 の PNG）を作ります。各アプリの src/app/q/[questionId]/x-image/route.ts
  （画像の URL）から使い、API の Worker の定期実行（apps/api/src/scheduled/sns-daily-post.ts）が、その URL から画像を取ってきます。
  答えのページのリンクを貼ったときのカード（OGP）の画像にも、同じものを使います。
  形は基本情報の画像（apps/fe/src/lib/sns-image.tsx）を手本に、上の帯の下の線と記号の色を、試験のアクセントの色にしました
  （docs/design/brand.md 8章。主色の紺とロゴの色は、どの試験でも同じ）。

  ■ 正解・解説は入れない
    受け取るのは本文（SnsBody）だけです。画像に答えが入ると、答えのページに来てもらう理由がなくなるうえ、
    「正解は先に見せない」という決まり（CLAUDE.md のルール1）にも反するためです。

  ■ 文字の大きさを、問題の長さに合わせて決める
    基本情報の問題は「1枚に収まる長さ」で作る決まりがありますが、ほかの試験の問題は、ふつうの問題と同じ長さで作っています
    （AWS の選択肢は1つが60字ほどになることもある）。そこで、文の長さから「1枚に収まる、いちばん大きな文字」を計算します（fitFontSize）。
    計算は目安なので、新しい問題を入れたら、手元で /q/<ID>/x-image を開いて、はみ出していないかを目で確かめてください。

  ■ フォント
    OGP 画像と同じ Noto Sans JP（public/og-fonts/。よく使う漢字〈JIS 第1水準〉とかなだけのもの）を使います（og-image.tsx の loadFont）。
    第2水準の漢字など、入っていない字は「□」になります。

  ■ 画像を作る道具（ImageResponse ＝ next/og）の決まり
    使える CSS が限られていて、並べ方は flex だけ、子が2つ以上ある div には display: "flex" が要ります。
*/

import { ImageResponse } from "next/og";

import { LogoMark } from "@study-shiken/ui/Logo";

import { SNS_EXAM_COLORS, SNS_EXAM_LABELS, snsLabels, type SnsBody } from "@study-shiken/cert-core/sns";
import type { QuestionBlock } from "@study-shiken/cert-core/types";

import { SITE_NAME } from "../site";
import { loadFont } from "./og-image";

/** 画像の大きさ（4:3。X のタイムラインで、切り取られずに全体が見える比率。基本情報と同じ） */
export const SNS_IMAGE_SIZE = { width: 1200, height: 900 };

/** 共通の色（基本情報の画像と同じ値） */
const COLOR = { navy: "#1f3a68", paper: "#ffffff", codeBg: "#f1f4f9", ink: "#1a1a1a", sub: "#5b6470", line: "#c9d1dc" };

/** 解答群の下に出す案内 */
const GUIDE = "答えと解説は、投稿のリンクから見られます。";

/** 本体（上下の帯の間）の幅と高さ（px）。上の帯 104＋線 8、下の帯 84、上下の余白 28＋20 を引いた残り */
const BODY_WIDTH = 1200 - 56 * 2;
const BODY_HEIGHT = 900 - 112 - 84 - 48;

/** 問題文の中の書き方（**語句** ＝ 太字）を、画像用のふつうの文字に直す（画像では太字を使い分けない） */
function plainText(text: string): string {
  return text.replace(/\*\*(.+?)\*\*/g, "$1");
}

/**
 * 文を、決まった幅に並べたときの行の数の目安（全角を 1 字、半角を 0.55 字として数える）。
 *
 * @param text 文
 * @param fontSize 文字の大きさ（px）
 * @param width 並べる幅（px）
 */
function lineCount(text: string, fontSize: number, width: number): number {
  let units = 0;
  for (const char of text) units += (char.codePointAt(0) ?? 0) <= 0xff ? 0.55 : 1;
  return Math.max(1, Math.ceil((units * fontSize) / width));
}

/** 選択肢を2列に並べたときの、1つの枠の幅（px。間の 10px を引いて半分にする） */
const HALF_WIDTH = (BODY_WIDTH - 10) / 2;

/**
 * 選択肢を2列（A B ／ C D）に並べるか。
 *
 * コードのある問題は、縦に「問題文・コード・4つの選択肢」が並ぶので、文字がとても小さくなり、スマホで読めません（2026-12-27 に見つけた）。
 * 選択肢がどれも短ければ（枠の半分の幅に1行で入れば）2列に並べて、空いた高さの分だけ文字を大きくします。
 * コードのない問題は、今のままでも読める大きさなので変えません。
 *
 * @param body 問題の本文
 */
export function usesTwoColumns(body: SnsBody): boolean {
  return body.code !== undefined && choicesFitHalf(body, 20);
}

/** 文字の大きさが size のとき、すべての選択肢が枠の半分の幅に1行で入るか */
function choicesFitHalf(body: SnsBody, size: number): boolean {
  return body.choices.every((choice) => lineCount(choice, size, HALF_WIDTH - 56 - 40) === 1);
}

/**
 * 1枚に収まる、いちばん大きな文字の大きさを決める（30px から 1px ずつ小さくして、収まった大きさ。いちばん小さくて 16px）。
 *
 * @param body 問題の本文
 * @returns 文字の大きさ（px）
 */
export function fitFontSize(body: SnsBody): number {
  const twoColumns = usesTwoColumns(body);
  for (let size = twoColumns ? 24 : 30; size > 16; size--) {
    // 2列のときは、選択肢が枠の中で折り返さない大きさまで小さくする
    if (twoColumns && !choicesFitHalf(body, size)) continue;
    if (estimateHeight(body, size) <= BODY_HEIGHT) return size;
  }
  return 16;
}

/**
 * 文字の大きさが size のときの、本体の高さの目安（px）。
 *
 * @param body 問題の本文
 * @param size 文字の大きさ（px）
 */
function estimateHeight(body: SnsBody, size: number): number {
  const line = size * 1.5;
  let height = lineCount(body.question, size, BODY_WIDTH) * line + 12;
  for (const block of body.blocks ?? []) height += blockLines(block, size) * line + 12;
  if (body.code) height += body.code.text.split("\n").length * Math.min(size, 24) * 1.5 + 40;
  // 選択肢：記号の分（56px）だけ幅が狭い。1つごとに枠の余白（上下 10＋10）と間（10）
  if (usesTwoColumns(body)) height += Math.ceil(body.choices.length / 2) * (line + 34);
  else for (const choice of body.choices) height += lineCount(choice, size, BODY_WIDTH - 56 - 40) * line + 30;
  return height + 40; // 解答群の下の案内
}

/**
 * 問題文の部品（段落・小見出し・箇条書き・表・コード）の行の数の目安。
 *
 * @param block 部品
 * @param size 文字の大きさ（px）
 */
function blockLines(block: QuestionBlock, size: number): number {
  switch (block.t) {
    case "p":
    case "h":
      return lineCount(block.text, size, BODY_WIDTH);
    case "ul":
      return block.items.reduce((n, item) => n + lineCount(item, size, BODY_WIDTH - 30), 0);
    case "table": {
      // 表は列を同じ幅で並べる。1行の高さは、いちばん長いセルの行の数で決まる
      const cellWidth = BODY_WIDTH / block.head.length - 16;
      return [block.head, ...block.rows].reduce((n, row) => n + Math.max(...row.map((cell) => lineCount(cell, size * 0.9, cellWidth))) * 0.9 + 0.4, 0);
    }
    case "code":
      return block.text.split("\n").length;
  }
}

/** プログラムや設定の1行（頭の空白の数だけ、左に余白を付ける。画像の道具は行の頭の空白を詰めてしまうため） */
function CodeLines({ text, size }: { text: string; size: number }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        padding: "14px 20px",
        marginBottom: 12,
        borderRadius: 10,
        border: `2px solid ${COLOR.line}`,
        background: COLOR.codeBg,
        fontSize: size,
        lineHeight: 1.5,
      }}
    >
      {text.split("\n").map((line, i) => (
        <div key={i} style={{ display: "flex", paddingLeft: (line.length - line.trimStart().length) * size * 0.5, minHeight: size * 1.5 }}>
          {line.trimStart()}
        </div>
      ))}
    </div>
  );
}

/**
 * 問題文の部品1つ（段落・小見出し・箇条書き・表・コード）。
 *
 * @param props.block 部品
 * @param props.size 文字の大きさ（px）
 */
function BlockView({ block, size }: { block: QuestionBlock; size: number }) {
  if (block.t === "p" || block.t === "h") {
    return <div style={{ display: "flex", marginBottom: 12, fontSize: size, lineHeight: 1.5, fontWeight: block.t === "h" ? 700 : 400 }}>{plainText(block.text)}</div>;
  }
  if (block.t === "ul") {
    return (
      <div style={{ display: "flex", flexDirection: "column", marginBottom: 12, fontSize: size, lineHeight: 1.5 }}>
        {block.items.map((item, i) => (
          <div key={i} style={{ display: "flex" }}>{`・${plainText(item)}`}</div>
        ))}
      </div>
    );
  }
  if (block.t === "code") return <CodeLines text={block.text} size={Math.min(size, 24)} />;
  // 残りは表だけ（TypeScript に「ここから先は表」と分かるように書く）
  if (block.t !== "table") return null;
  // 表：見出しの行を紺の薄い色に、ほかの行を白にして、列を同じ幅で並べる
  const cellSize = Math.round(size * 0.9);
  const row = (cells: string[], head: boolean, i: number) => (
    <div key={i} style={{ display: "flex", borderTop: i === 0 ? "none" : `1px solid ${COLOR.line}`, background: head ? "#eef3fa" : COLOR.paper }}>
      {cells.map((cell, j) => (
        <div
          key={j}
          style={{
            display: "flex",
            flex: 1,
            padding: "6px 8px",
            borderLeft: j === 0 ? "none" : `1px solid ${COLOR.line}`,
            fontSize: cellSize,
            lineHeight: 1.4,
            fontWeight: head ? 700 : 400,
          }}
        >
          {plainText(cell)}
        </div>
      ))}
    </div>
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", marginBottom: 12, border: `2px solid ${COLOR.line}`, borderRadius: 8 }}>
      {row(block.head, true, 0)}
      {block.rows.map((r, i) => row(r, false, i + 1))}
    </div>
  );
}

/**
 * 「今日の1問」の画像（PNG）を作って返す。
 *
 * @param body 問題の本文（正解・解説は受け取らない）
 * @param siteHost 下の帯に出すサイトの名前（例："clf.study-shiken.com"）
 * @returns ImageResponse（画像の Response。Route Handler がそのまま返せる）
 */
export async function renderSnsImage(body: SnsBody, siteHost: string): Promise<ImageResponse> {
  const [regular, bold] = await Promise.all([loadFont("NotoSansJP-Regular-og.ttf"), loadFont("NotoSansJP-Bold-og.ttf")]);
  const color = SNS_EXAM_COLORS[body.exam];
  const labels = snsLabels(body.exam);
  const size = fitFontSize(body);
  const twoColumns = usesTwoColumns(body);
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: COLOR.paper, fontFamily: "Noto Sans JP", color: COLOR.ink }}>
        {/* 上の紺の帯：「今日の1問」と試験の名前。下に試験の色の線 */}
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            height: 112,
            padding: "28px 56px 0",
            background: COLOR.navy,
            color: COLOR.paper,
            borderBottom: `8px solid ${color.line}`,
          }}
        >
          <div style={{ display: "flex", fontSize: 44, fontWeight: 700 }}>今日の1問</div>
          <div style={{ display: "flex", marginLeft: 24, fontSize: 26 }}>{SNS_EXAM_LABELS[body.exam]}</div>
        </div>

        {/* 本体：上に問題文（と表・コード）、下に解答群。画像の幅いっぱいを使う */}
        <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "28px 56px 0" }}>
          <div style={{ display: "flex", marginBottom: 12, fontSize: size, lineHeight: 1.5 }}>{plainText(body.question)}</div>
          {(body.blocks ?? []).map((block, i) => (
            <BlockView key={i} block={block} size={size} />
          ))}
          {body.code && <CodeLines text={body.code.text} size={Math.min(size, 24)} />}
          {body.answerCount > 1 && (
            <div style={{ display: "flex", marginBottom: 8, fontSize: size, fontWeight: 700, color: COLOR.navy }}>{`（${body.answerCount}つ選択）`}</div>
          )}
          <div style={{ display: "flex", flexDirection: twoColumns ? "row" : "column", flexWrap: twoColumns ? "wrap" : "nowrap", gap: 10 }}>
            {body.choices.map((choice, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  alignItems: "center",
                  ...(twoColumns ? { width: HALF_WIDTH } : {}),
                  padding: "10px 18px",
                  borderRadius: 12,
                  border: `2px solid ${COLOR.line}`,
                  background: COLOR.paper,
                  fontSize: size,
                  lineHeight: 1.5,
                }}
              >
                <div style={{ display: "flex", width: 56, flexShrink: 0, fontWeight: 700, color: color.ink }}>{labels[i]}</div>
                <div style={{ display: "flex", flex: 1 }}>{plainText(choice)}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", marginTop: 12, fontSize: 21, color: COLOR.sub }}>{GUIDE}</div>
        </div>

        {/* 下の帯：サイトの名前と URL */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            height: 84,
            padding: "0 56px",
            borderTop: `4px solid ${color.line}`,
          }}
        >
          {/* ロゴのシンボル（packages/ui/src/Logo.tsx。どの試験でも同じ色） */}
          <div style={{ display: "flex", alignItems: "center", fontSize: 30, fontWeight: 700, color: COLOR.navy }}>
            <LogoMark size={44} tone="onLight" style={{ marginRight: 14 }} />
            {SITE_NAME}
          </div>
          <div style={{ display: "flex", fontSize: 24 }}>{`無料の模擬試験と練習　${siteHost}`}</div>
        </div>
      </div>
    ),
    {
      ...SNS_IMAGE_SIZE,
      fonts: [
        { name: "Noto Sans JP", data: regular, weight: 400, style: "normal" },
        { name: "Noto Sans JP", data: bold, weight: 700, style: "normal" },
      ],
    },
  );
}
