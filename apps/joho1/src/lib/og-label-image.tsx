/*
  ================================================================
  用語・論点のページの SNS 用の画像（OGP 画像）を作る
  ================================================================
  用語のページ（/words/<slug>）と論点のページ（/topics/<ID>）は、ページごとに「○○とは」の画像を作ります。
  SNS でリンクを共有したとき、どの用語のページかが画像で分かるようにするためです。
  しくみ（ImageResponse・同梱のフォント〈読み方は src/lib/og-fonts.ts〉）は、サイト共通の画像（src/lib/og-image.tsx）と同じです。

  ■ フォントに入っていない字
    同梱のフォントには、よく使う漢字（JIS 第1水準）とかなしか入っていません。入っていない字は「□」になるので、
    描く前に、太字のフォントのファイルの中身で調べ（src/lib/font-glyphs.ts）、次のように直します。
      - 「Ⅰ」（ローマ数字の1）は、見た目の近い「I」にする（サイト共通の画像と同じ）
      - それ以外の入っていない字がある文は、画像に出さない（題名が「□」入りで出るより、出さないほうがよいため）
    どの用語・論点の名前もそのまま描けることは、単体テスト（src/lib/og-label-image.test.ts）で確かめます。

  ■ 字を調べる関数（hasGlyph）を引数で受け取る理由（Cloudflare 移行の CF-8。2026-12-02）
    以前は、このファイルが読み込まれたときに、フォントのファイルから調べる関数を1回だけ作っていました。
    フォントを「あとで届く」形（非同期。og-fonts.ts）で読むようにしたので、画像を作る関数の中でフォントを読み、
    調べる関数を作って渡す形にしました。単体テストでは、ディスクのフォントから作った関数を渡します。
*/

import { ImageResponse } from "next/og";

import { LogoMark } from "@study-shiken/ui/Logo";

import { SITE_NAME } from "@/lib/brand";
import { glyphChecker, missingGlyphs } from "@/lib/font-glyphs";
import { loadOgFonts, ogFontOptions } from "@/lib/og-fonts";
import { COLOR, OG_SIZE } from "@/lib/og-image";

/** 字（Unicode の番号）がフォントに入っているかを調べる関数の形 */
export type HasGlyph = (codePoint: number) => boolean;

/**
 * 画像に描ける形に文字を直す（ファイルの先頭の説明）。
 *
 * @param text 描きたい文字
 * @param hasGlyph 太字のフォントに入っている字かを調べる関数
 * @returns 描ける文字。描けない字が残るときは null
 */
export function ogSafeText(text: string, hasGlyph: HasGlyph): string | null {
  const fixed = text.replace(/Ⅰ/g, "I");
  return missingGlyphs(fixed, hasGlyph).length === 0 ? fixed : null;
}

/**
 * 論点のページの画像の題名。論点の名前（YouTube のロードマップと同じ名前なので変えない）に、
 * フォントにない字（例：「貪欲法」の「貪」）があるときは、「論点 P15」のように ID で出す。
 *
 * @param id 論点の ID
 * @param shortName 論点の短い名前
 * @param hasGlyph 太字のフォントに入っている字かを調べる関数
 * @returns 画像に描ける題名
 */
export function topicOgTitle(id: string, shortName: string, hasGlyph: HasGlyph): string {
  return ogSafeText(shortName, hasGlyph) ?? `論点 ${id}`;
}

/**
 * 「○○とは」の画像を作る。
 *
 * title は文字か、「字を調べる関数を受け取って題名を返す関数」のどちらか。
 * 論点のページは、名前に描けない字があるとき ID で出す（topicOgTitle）ので、調べる関数が要る。
 *
 * @param props.kicker 上の小さな文字（例：「共通テスト 情報I の用語」）
 * @param props.title 大きな文字（用語・論点の名前）
 * @param props.sub 下の文字（読み・分野など）
 * @returns ImageResponse（opengraph-image.tsx の default export がそのまま返す）
 */
export async function renderLabelOgImage({
  kicker,
  title,
  sub,
}: {
  kicker: string;
  title: string | ((hasGlyph: HasGlyph) => string);
  sub: string;
}): Promise<ImageResponse> {
  const fonts = await loadOgFonts();
  // 太字のフォントの中身から、字を調べる関数を作る（画像の大きな字は太字で描くため）
  const hasGlyph = glyphChecker(new Uint8Array(fonts.bold));
  const rawTitle = typeof title === "function" ? title(hasGlyph) : title;
  const safeTitle = ogSafeText(rawTitle, hasGlyph) ?? "用語の意味と例";
  const safeSub = ogSafeText(sub, hasGlyph) ?? "";
  const safeKicker = ogSafeText(kicker, hasGlyph) ?? "";
  // 長い名前は字を小さくする（2行までに収めるため。1行におよそ 1072 ÷ 字の大きさ の字が入る）
  const len = [...safeTitle].length;
  const size = len <= 8 ? 104 : len <= 14 ? 80 : len <= 24 ? 60 : 46;
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: COLOR.bg, fontFamily: "Noto Sans JP", color: COLOR.ink }}>
        <div style={{ display: "flex", alignItems: "center", height: 96, padding: "0 64px", background: COLOR.navy, color: COLOR.paper, fontSize: 40, fontWeight: 700, letterSpacing: 2 }}>
          {/* ロゴのシンボル（packages/ui/src/Logo.tsx。2026-12-05 docs/design/brand.md） */}
          <LogoMark size={56} tone="onDark" style={{ marginRight: 20 }} />
          {SITE_NAME}
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", padding: "0 64px" }}>
          <div style={{ display: "flex", fontSize: 36, fontWeight: 700, color: COLOR.accent }}>{safeKicker}</div>
          <div style={{ display: "flex", marginTop: 16, fontSize: size, fontWeight: 700, color: COLOR.navy, lineHeight: 1.2 }}>{safeTitle}</div>
          {safeSub && <div style={{ display: "flex", marginTop: 24, fontSize: 34, color: COLOR.ink }}>{safeSub}</div>}
        </div>
        <div style={{ display: "flex", height: 16, background: COLOR.accent }} />
      </div>
    ),
    { ...OG_SIZE, fonts: ogFontOptions(fonts) },
  );
}
