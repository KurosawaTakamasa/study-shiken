/*
  ================================================================
  SNS でシェアされたときの画像（OGP 画像）を作る（入口のサイト。2026-11-29 の SEO の対策）
  ================================================================
  それまでは基本情報（科目B）の画像を借りていましたが、入口は「試験を選ぶ」ページなので、専用の画像にしました。
  形は基本情報・AWS AI のアプリ（各 src/lib/og-image.tsx）とそろえています。
  ImageResponse（next/og）は JSX の図を PNG にする道具で、使える CSS が限られます（並べ方は flex だけ）。
  日本語のフォント（Noto Sans JP。SIL Open Font License）は src/assets/fonts/ にあり、JIS 第1水準の漢字とかなが入っています。
*/

import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { SITE_NAME } from "./brand";
import { EXAMS } from "./exams";

/** 画像の大きさ（1.91:1） */
export const OG_SIZE = { width: 1200, height: 630 };
/** 画像の代わりの文（og:image:alt） */
export const OG_ALT = `${SITE_NAME}。資格試験の模擬試験と練習問題を無料で解ける学習サイト。`;

/** 色（src/app/globals.css と同じ値） */
const COLOR = { navy: "#1f3a68", bg: "#eef1f5", paper: "#ffffff", ink: "#1a1a1a", line: "#c9d1dc", accent: "#e8833a" };

// フォントは、このファイルが読み込まれたときに1回だけ読む（process.cwd() は apps/portal）
const FONT_DIR = join(process.cwd(), "src/assets/fonts");
const fontBold = await readFile(join(FONT_DIR, "NotoSansJP-Bold-og.ttf"));
const fontRegular = await readFile(join(FONT_DIR, "NotoSansJP-Regular-og.ttf"));

/**
 * OGP 画像（PNG）を作って返す。公開中の試験の名前を、src/lib/exams.ts から並べる（試験を足すと画像にも出る）。
 *
 * @returns ImageResponse（opengraph-image.tsx・twitter-image.tsx の default export がそのまま返す）
 */
export function renderOgImage(): ImageResponse {
  const open = EXAMS.filter((e) => e.status === "open");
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
        { name: "Noto Sans JP", data: fontRegular, weight: 400, style: "normal" },
        { name: "Noto Sans JP", data: fontBold, weight: 700, style: "normal" },
      ],
    },
  );
}
