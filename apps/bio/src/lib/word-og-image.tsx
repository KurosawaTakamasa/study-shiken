/*
  ================================================================
  用語のページ・章の用語の一覧のページの SNS 用の画像（OGP 画像。1200×630）を作る
  ================================================================
  サイト全体の画像（src/lib/og-image.tsx）と同じ色・フォントで、「生物基礎の用語」と、用語（または章）の名前を大きく出します。
  YouTube の説明文や SNS で用語のページの URL が貼られたとき、何の用語のページかが画像だけで分かるようにするためです。

  ■ フォントにない字
    同梱のフォント（よく使う漢字とかなだけ）にない字を描くと「□」になります。
    名前の字がフォントにないときは、名前を出さずに「生物基礎の用語」だけの画像にします（src/lib/font-coverage.ts）。
    2026-11-29 の時点では、すべての用語の名前と読みがフォントに入っていることを、単体テスト（word-og-image.test.ts）で確かめています。

  ImageResponse（next/og）のしくみと、使える CSS の決まりは src/lib/og-image.tsx の説明と同じです。
*/

import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { APP_NAME, SITE_NAME } from "@/lib/brand";
import { covers, fontCodePoints } from "@/lib/font-coverage";

/** 画像の大きさ（サイト全体の画像と同じ） */
export const WORD_OG_SIZE = { width: 1200, height: 630 };

/** 色（src/app/globals.css と同じ値） */
const COLOR = { navy: "#1f3a68", bg: "#eef1f5", paper: "#ffffff", ink: "#1a1a1a", sub: "#5b6470", accent: "#e8833a", line: "#c9d1dc" };

const FONT_DIR = join(process.cwd(), "src/assets/fonts");
const fontBold = await readFile(join(FONT_DIR, "NotoSansJP-Bold-og.ttf"));
const fontRegular = await readFile(join(FONT_DIR, "NotoSansJP-Regular-og.ttf"));
/** 太字のフォントに入っている字（名前は太字で描くので、太字で調べる） */
const BOLD_POINTS = fontCodePoints(new Uint8Array(fontBold));

/**
 * 名前の長さに合わせて、字の大きさを決める（長い名前でも1〜2行に収まるように）。
 *
 * @param name 名前
 */
function nameSize(name: string): number {
  const n = [...name].length;
  if (n <= 4) return 150;
  if (n <= 7) return 112;
  if (n <= 10) return 84;
  return 64;
}

/**
 * 用語（または章）の SNS 用の画像を作る。
 *
 * @param props.name 大きく出す名前（用語の名前、または「第1章 生物の特徴」）
 * @param props.sub 名前の下に出す文（読み、または用語の数）
 * @param props.note いちばん下に出す文（章とレクチャー）
 * @returns ImageResponse
 */
export function renderWordOgImage({ name, sub, note }: { name: string; sub: string; note: string }): ImageResponse {
  // フォントにない字があれば、その文は出さない（「□」の画像にしないため）
  const show = (s: string) => (covers(s, BOLD_POINTS) ? s : "");
  const title = show(name);
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: COLOR.bg, fontFamily: "Noto Sans JP", color: COLOR.ink }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            height: 96,
            padding: "0 64px",
            background: COLOR.navy,
            color: COLOR.paper,
            fontSize: 36,
            fontWeight: 700,
          }}
        >
          <span>{SITE_NAME}</span>
          <span style={{ fontSize: 30 }}>{APP_NAME}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", padding: "0 72px" }}>
          <div style={{ display: "flex" }}>
            <div style={{ display: "flex", padding: "8px 26px", borderRadius: 999, background: COLOR.accent, color: COLOR.paper, fontSize: 34, fontWeight: 700 }}>
              生物基礎の用語
            </div>
          </div>
          {title ? (
            <div style={{ display: "flex", marginTop: 24, fontSize: nameSize(title), fontWeight: 700, color: COLOR.navy, lineHeight: 1.15 }}>{title}</div>
          ) : (
            <div style={{ display: "flex", marginTop: 24, fontSize: 96, fontWeight: 700, color: COLOR.navy }}>用語を覚える</div>
          )}
          {title && show(sub) && <div style={{ display: "flex", marginTop: 12, fontSize: 40, color: COLOR.sub }}>{show(sub)}</div>}
          <div style={{ display: "flex", marginTop: 28, fontSize: 30, color: COLOR.ink }}>{show(note) || "意味・例・まちがえやすい用語"}</div>
        </div>
      </div>
    ),
    {
      ...WORD_OG_SIZE,
      fonts: [
        { name: "Noto Sans JP", data: fontRegular, weight: 400, style: "normal" },
        { name: "Noto Sans JP", data: fontBold, weight: 700, style: "normal" },
      ],
    },
  );
}
