/*
  ================================================================
  ロゴのシンボルマークから、すべてのサイトのアイコンの画像を作る（cd apps/fe && node scripts/make-icons.mjs）
  ================================================================
  2026-12-05（ロゴを作ったとき。docs/design/brand.md の 3章）に、それまでの2本のスクリプト
  （make-icons.sh ＝ ファビコン、make-pwa-icons.mjs ＝ ホーム画面のアイコン）を、この1本にまとめました。
  形のもとは packages/ui/src/logo-shape.ts（画面のロゴ Logo.tsx と同じ数値）です。形を変えたら、これを動かし直します。

  ■ 作るもの（すべてのアプリ apps/<名前>/ に、同じものを書き出す）
    src/app/favicon.ico            … 16・32・48 ピクセルの3つを1つにまとめたもの。ブラウザのタブと、検索結果のマーク
    src/app/icon.png               … 192×192。Google は「48 の倍数で、48 より大きい正方形」を勧めている
    src/app/apple-icon.png         … 180×180。iPhone で「ホーム画面に追加」したときのアイコン。
                                     iPhone は自分で角を丸めるので、角を丸めず端まで紺で塗る（丸めると、角に黒い部分が出る）
    public/pwa-icon-192.png        … 192×192。PWA（ホーム画面に追加して使う形）のアイコン。角丸の四角
    public/pwa-icon-512.png        … 512×512。同じ形の大きいもの
    public/pwa-icon-maskable-512.png … 512×512。Android 用の「切り抜いてよい」アイコン（maskable）。
                                     端まで紺で塗り、「し」と丸を 80% に縮めて、中央の安全な範囲（半径 40% の円）に収める
    Next.js は src/app/ にある favicon.ico・icon.png・apple-icon.png を見つけて、<head> にアイコンの指定を自動で書きます
    （node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/01-metadata/app-icons.md）。

  ■ 気をつけること
    検索結果のマークは、URL を変えないことが大事です（Google の決まり）。ファイルの名前は変えないでください。
    マークを変えたあと、検索結果に反映されるまで、数日〜数週間かかります。

  ■ 使う道具
    SVG を PNG にするのは sharp（リポジトリにすでに入っている画像の道具）。.ico は、PNG をそのまま入れられる形式なので、
    ここで決まった並びのバイト（見出し＋目次＋PNG）を書いて作ります（新しい道具を足さないため）。
*/

import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Node.js は .ts のファイルの型を取り除いて、そのまま読み込める（Node 23.6 から）
import { logoMarkSvg } from "../../../packages/ui/src/logo-shape.ts";

/** リポジトリのいちばん上のフォルダ */
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
// sharp はリポジトリのいちばん上の node_modules に入っているので、そこから読み込む
const sharp = createRequire(resolve(ROOT, "package.json"))("sharp");

/** アイコンを書き出すアプリ（すべてのサイトが同じマークを使う。サイトの見分けは、ヘッダーの試験の名前で付ける） */
const APPS = ["portal", "fe", "aif", "clf", "saa", "aib", "sc", "joho1", "bio"];

/**
 * SVG の文字列を、指定の大きさの PNG にする。
 *
 * @param svg SVG の文字列
 * @param size 一辺のピクセル数
 * @returns PNG のバイト列
 */
async function png(svg, size) {
  // density ＝ SVG を描くときの細かさ。大きくしておくと、縮めたときの線のふちがなめらかになる
  return sharp(Buffer.from(svg), { density: 600 }).resize(size, size).png().toBuffer();
}

/**
 * いくつかの PNG を1つの .ico にまとめる。
 * .ico の並び：見出し（6バイト）→ 画像ごとの目次（16バイトずつ）→ 画像の中身（PNG のまま）。
 *
 * @param images 大きさと PNG のバイト列の組
 * @returns .ico のバイト列
 */
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // 決まった値（0）
  header.writeUInt16LE(1, 2); // 種類：1 ＝ アイコン
  header.writeUInt16LE(images.length, 4); // 画像の数
  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, data }) => {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0); // 幅（256 は 0 と書く決まり）
    e.writeUInt8(size >= 256 ? 0 : size, 1); // 高さ
    e.writeUInt8(0, 2); // 色の数（PNG なので 0）
    e.writeUInt8(0, 3); // 予備
    e.writeUInt16LE(1, 4); // 色の面の数
    e.writeUInt16LE(32, 6); // 1画素のビット数
    e.writeUInt32LE(data.length, 8); // 画像の中身の長さ
    e.writeUInt32LE(offset, 12); // 画像の中身が始まる位置
    offset += data.length;
    return e;
  });
  return Buffer.concat([header, ...entries, ...images.map((i) => i.data)]);
}

const rounded = logoMarkSvg(); // 角丸の四角（ふつうのアイコン）
const bleed = logoMarkSvg({ fullBleed: true, scale: 0.9 }); // 端まで紺（iPhone。少しだけ縮めて、まわりに余白を取る）
const maskable = logoMarkSvg({ fullBleed: true, scale: 0.8 }); // 端まで紺・80%（Android の maskable）

const files = {
  "src/app/favicon.ico": ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(rounded, size) })))),
  "src/app/icon.png": await png(rounded, 192),
  "src/app/apple-icon.png": await png(bleed, 180),
  "public/pwa-icon-192.png": await png(rounded, 192),
  "public/pwa-icon-512.png": await png(rounded, 512),
  "public/pwa-icon-maskable-512.png": await png(maskable, 512),
};

for (const app of APPS) {
  for (const [path, data] of Object.entries(files)) {
    const out = resolve(ROOT, "apps", app, path);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, data);
  }
}
// 形の見本の SVG も書き出しておく（デザインの資料や、ほかの道具で使うとき用）
const SVG_NOTE = `<!--
  スタディしけん のシンボルマーク（2026-12-05。docs/design/brand.md の 3章）。
  紺の角丸の四角に、白い「し」と、右上のオレンジの丸。2026-11-15 に開発者が決めた「案A」を整えたもの。
  このファイルは scripts/make-icons.mjs が packages/ui/src/logo-shape.ts から作る見本です。形を直すときは logo-shape.ts を直す。
-->
`;
writeFileSync(resolve(ROOT, "apps/fe/src/assets/logo/logo.svg"), `${SVG_NOTE}${rounded}\n`);
console.log(`作りました：${Object.keys(files).join("・")}（${APPS.length} つのアプリ）と src/assets/logo/logo.svg`);
