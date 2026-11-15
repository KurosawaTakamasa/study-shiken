#!/bin/bash
# ================================================================
# サイトのマーク（ファビコンなど）の画像を作る（bash scripts/make-icons.sh）
# ================================================================
# もとの絵は src/assets/logo/logo.svg です。これを、大きさごとに PNG に描いて、次の3つの画像にします。Next.js は src/app/ にあるこれらの名前のファイルを見つけて、<head> にアイコンの指定を自動で書きます
# （node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/01-metadata/app-icons.md）。
#
#   src/app/favicon.ico    … 16・32・48 ピクセルの3つを1つにまとめたもの。ブラウザのタブと、検索結果のマーク
#   src/app/icon.png       … 192×192。Google は「48 の倍数で、48 より大きい正方形」を勧めている
#   src/app/apple-icon.png … 180×180。iPhone で「ホーム画面に追加」したときのアイコン
#
# ■ 気をつけること
#   検索結果のマークは、URL を変えないことが大事です（Google の決まり）。ファイルの名前は変えないでください。
#   マークを変えたあと、検索結果に反映されるまで、数日〜数週間かかります（Search Console でトップページの再クロールを頼める）。
#
# ■ 使う道具
#   描くのは Playwright（E2E で使っているブラウザ）、.ico にまとめるのは Pillow（Python の画像の道具。uvx でその場だけ使う）。
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

# 1. SVG を HTML の中に置いて、大きさごとに PNG にする
node - "$ROOT" "$WORK" <<'JS'
const [root, work] = process.argv.slice(2);
const { readFileSync } = await import("node:fs");
const { chromium } = await import(`${root}/node_modules/@playwright/test/index.mjs`);
const svg = readFileSync(`${root}/src/assets/logo/logo.svg`, "utf8").replace(/<!--[\s\S]*?-->/, "");
const browser = await chromium.launch();
for (const size of [16, 32, 48, 180, 192]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  // SVG を HTML の中に直接書いて、背景を透明にして撮る（角丸の外は透明になる）
  await page.setContent(`<!doctype html><html><head><style>
    html, body { margin: 0; background: transparent; }
    svg { display: block; width: ${size}px; height: ${size}px; }
  </style></head><body>${svg}</body></html>`);
  await page.screenshot({ path: `${work}/icon-${size}.png`, omitBackground: true });
  await page.close();
}
await browser.close();
JS

# 2. 置き場所に写す。favicon.ico は Pillow で3つの大きさをまとめる
cp "$WORK/icon-192.png" "$ROOT/src/app/icon.png"
cp "$WORK/icon-180.png" "$ROOT/src/app/apple-icon.png"
uvx --from pillow python -I -c "
import sys
from PIL import Image
work, out = sys.argv[1], sys.argv[2]
base = Image.open(f'{work}/icon-48.png')
others = [Image.open(f'{work}/icon-{s}.png') for s in (16, 32)]
base.save(out, format='ICO', sizes=[(16, 16), (32, 32), (48, 48)], append_images=others)
" "$WORK" "$ROOT/src/app/favicon.ico"
echo "作りました: src/app/favicon.ico・icon.png・apple-icon.png"
