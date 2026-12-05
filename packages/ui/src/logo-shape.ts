/*
  ================================================================
  ロゴのシンボルマークの「形と色」だけを決めるファイル（2026-12-05）
  ================================================================
  シンボルマーク（紺の角丸の四角・白い「し」・右上のオレンジの丸）の形は、次の3か所で使います。
    1. 画面のロゴ（Logo.tsx の LogoMark）
    2. SNS の画像の帯（各アプリの og-image.tsx。Logo.tsx の LogoMark を使う）
    3. ファビコン・ホーム画面のアイコンの PNG を作るスクリプト（apps/fe/scripts/make-icons.mjs）
  3つで形がずれないよう、数値はここに1回だけ書きます。
  JSX を含まない、ただの TypeScript のファイルにしているのは、3 のスクリプト（Node.js でそのまま動かす）からも読めるようにするためです
  （Node.js は .ts の型を取り除いて動かせるが、JSX〈.tsx〉は動かせない）。
  決まりの説明は docs/design/brand.md の 3章。
*/

/** 色（各アプリの globals.css の --color-navy・--color-accent と同じ値。SNS の画像やアイコンでは CSS の変数が使えないので、値を書く） */
export const LOGO_COLORS = {
  navy: "#1f3a68",
  accent: "#e8833a",
  white: "#ffffff",
} as const;

/** 色の組み合わせ。onLight ＝ 白い背景の上（紺の四角に白い「し」）、onDark ＝ 紺の背景の上（白い四角に紺の「し」） */
export type LogoTone = "onLight" | "onDark";

/**
 * 形の数値（48 の方眼の上。viewBox="0 0 48 48"）。
 * 48 にしたのは、16 ピクセルのファビコンで 1/3 の倍率になり、線がにじみにくいため。
 */
export const LOGO_SHAPE = {
  /** 四角の角の丸み */
  radius: 11,
  /** 「し」の線：縦にまっすぐ下ろし、底で丸く曲げて、右上へはね上げる */
  shiPath: "M17 11.5V27Q17 37 26.5 37Q33.5 37 37.5 29",
  /** 「し」の線の太さ（16 ピクセルでもかすれない太さ。もとの案A〈512 の方眼で 70〉とほぼ同じ割合） */
  shiWidth: 6.4,
  /** オレンジの丸（見直しの付箋の印）の中心と半径 */
  dot: { cx: 34.5, cy: 14, r: 4.6 },
} as const;

/**
 * 色の組み合わせから、四角と「し」の色を決める。
 *
 * @param tone 色の組み合わせ
 * @returns box ＝ 四角の色、stroke ＝ 「し」の色
 */
export function logoToneColors(tone: LogoTone): { box: string; stroke: string } {
  return tone === "onDark"
    ? { box: LOGO_COLORS.white, stroke: LOGO_COLORS.navy }
    : { box: LOGO_COLORS.navy, stroke: LOGO_COLORS.white };
}

/**
 * シンボルマークの SVG を文字列で作る（アイコンの PNG を作るスクリプトで使う）。
 *
 * @param opts.tone 色の組み合わせ（省略時は onLight）
 * @param opts.fullBleed true なら、四角の角を丸めず、絵の端まで紺で塗る（iPhone・Android のアイコン用。
 *                       端末が自分で角を丸めたり丸く切り抜いたりするので、こちらで丸めると、角に色のない部分が出るため）
 * @param opts.scale 「し」と丸を、中心に向けて縮める割合（1 ＝ そのまま。Android の maskable アイコンは、切り抜かれても
 *                   欠けないよう、中身を中央の「安全な範囲」に収める必要がある）
 * @returns <svg> から始まる SVG の文字列
 */
export function logoMarkSvg(opts: { tone?: LogoTone; fullBleed?: boolean; scale?: number } = {}): string {
  const { box, stroke } = logoToneColors(opts.tone ?? "onLight");
  const scale = opts.scale ?? 1;
  // 中心（24, 24）を基準に縮める：「中心へ移す → 縮める → 元へ戻す」の3つを1つの transform に書く
  const t = scale === 1 ? "" : ` transform="translate(24 24) scale(${scale}) translate(-24 -24)"`;
  const { dot } = LOGO_SHAPE;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">`,
    `<rect width="48" height="48" rx="${opts.fullBleed ? 0 : LOGO_SHAPE.radius}" fill="${box}"/>`,
    `<g${t}>`,
    `<path d="${LOGO_SHAPE.shiPath}" fill="none" stroke="${stroke}" stroke-width="${LOGO_SHAPE.shiWidth}" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<circle cx="${dot.cx}" cy="${dot.cy}" r="${dot.r}" fill="${LOGO_COLORS.accent}"/>`,
    `</g>`,
    `</svg>`,
  ].join("");
}
