/*
  ================================================================
  ホーム画面のアイコン（PWA 用）を作る（cd apps/fe && node scripts/make-pwa-icons.mjs）
  ================================================================
  PWA（Progressive Web App ＝ ホーム画面に追加して、アプリのように使える Web サイト）にするには、
  manifest（src/app/manifest.ts）に 192×192 と 512×512 のアイコンを書く必要があります（Chrome がインストールできると判断する条件）。
  3つのアプリ（apps/fe・apps/aif・apps/portal）は同じマークなので、この1本で3つの public/ に書き出します。

    public/pwa-icon-192.png          … 192×192。角丸の四角（src/app/icon.png と同じ形）
    public/pwa-icon-512.png          … 512×512。同じ形の大きいもの
    public/pwa-icon-maskable-512.png … 512×512。「maskable（マスク可能）」用

  ■ maskable とは
    Android は、ホーム画面のアイコンを機種ごとの形（丸・角丸・しずく形など）に切り抜きます。
    ふつうのアイコンをそのまま切り抜くと、端の絵が欠けたり、角丸の外の透明な部分が白く見えたりします。
    そこで、紺色で四隅まで塗りつぶし、マークを中央の「安全な範囲」（中心から半径 40% の円の中）に収めた画像を別に用意し、
    manifest で purpose: "maskable" と書いて「切り抜いてよい画像」だと伝えます。
    ここでは、マークを 80% に縮めて中央に置きます（いちばん外側のオレンジの丸の端も、半径 40% の円の中に入る）。

  ■ もとの絵
    既存の src/app/icon.png（192×192）を引き伸ばすと 512 ではぼやけるので、
    icon.png のもとの絵 src/assets/logo/logo.svg（scripts/make-icons.sh と同じ）から、大きさごとに描き直します。

  ■ 使う道具
    描くのは Playwright（E2E で使っているブラウザ）。新しいパッケージは足していません。
*/

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";

/** apps/fe のフォルダ（このファイルの1つ上） */
const FE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
/** 書き出す先（3つのアプリの public/） */
const OUT_DIRS = ["fe", "aif", "portal"].map((name) => resolve(FE_ROOT, "..", name, "public"));

/** もとの SVG（先頭の説明のコメントは取り除く。HTML に埋め込むときに邪魔になるため） */
const LOGO_SVG = readFileSync(resolve(FE_ROOT, "src/assets/logo/logo.svg"), "utf8").replace(/<!--[\s\S]*?-->/, "");

/** maskable のとき、マークを縮める割合（ファイル先頭の「maskable とは」） */
const MASKABLE_SCALE = 0.8;
/** 紺色（globals.css の --color-navy と同じ） */
const NAVY = "#1f3a68";

/**
 * 1枚の HTML を作る。
 * @param size 画像の一辺（ピクセル）
 * @param maskable true なら、紺で塗りつぶした上に、マークを縮めて置く
 * @returns ブラウザに読み込ませる HTML の文字列
 */
function html(size, maskable) {
  const inner = maskable ? Math.round(size * MASKABLE_SCALE) : size;
  return `<!doctype html><html><head><style>
    html, body { margin: 0; background: ${maskable ? NAVY : "transparent"}; }
    body { width: ${size}px; height: ${size}px; display: flex; align-items: center; justify-content: center; }
    svg { display: block; width: ${inner}px; height: ${inner}px; }
  </style></head><body>${LOGO_SVG}</body></html>`;
}

/** 作る画像の一覧（ファイル名・大きさ・maskable かどうか） */
const TARGETS = [
  { file: "pwa-icon-192.png", size: 192, maskable: false },
  { file: "pwa-icon-512.png", size: 512, maskable: false },
  { file: "pwa-icon-maskable-512.png", size: 512, maskable: true },
];

const browser = await chromium.launch();
for (const t of TARGETS) {
  const page = await browser.newPage({ viewport: { width: t.size, height: t.size } });
  await page.setContent(html(t.size, t.maskable));
  // omitBackground ＝ 背景を透明のまま撮る（ふつうのアイコンの角丸の外を透明にするため）
  const png = await page.screenshot({ omitBackground: !t.maskable });
  await page.close();
  for (const dir of OUT_DIRS) writeFileSync(resolve(dir, t.file), png);
}
await browser.close();
console.log(`作りました: ${TARGETS.map((t) => t.file).join("・")}（${OUT_DIRS.length} つのアプリの public/）`);
