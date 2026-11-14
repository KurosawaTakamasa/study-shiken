#!/bin/bash
# ================================================================
# OGP 画像用の日本語フォント（サブセット）を作る
# ================================================================
# OGP 画像（src/lib/og-image.tsx）に使う Noto Sans JP を、画像に使う文字だけに絞った
# 小さなファイル（サブセット）にして、src/assets/fonts/ に置きます。
#
# ■ なぜサブセットにするのか
#   元のフォント（NotoSansJP[wght].ttf）は約9MB あり、そのままリポジトリに入れると重いためです。
#   画像に出る文字は決まっているので、その文字と、ひらがな・カタカナ・英数字・記号だけを残します（1つ約330KB になる）。
#
# ■ 使い方
#   1. Noto Sans JP の可変フォント（太さを変えられるフォント）をダウンロードする
#      https://github.com/google/fonts/raw/main/ofl/notosansjp/NotoSansJP%5Bwght%5D.ttf
#   2. bash scripts/og-font.sh <ダウンロードした .ttf のパス>
#   src/lib/og-image.tsx や shared/brand.ts の文言に新しい漢字を足したときは、実行し直してください。
#
# ■ 使う道具
#   fonttools（Python のフォントの道具）。uvx で、その場だけ取ってきて動かします（インストールは不要）。
#     varLib.instancer … 可変フォントから、決まった太さ（400＝標準、700＝太字）のフォントを取り出す。
#                        画像を作る道具（Satori）は可変フォントの太さの切り替えに対応していないため
#     pyftsubset       … 指定した文字だけを残す
set -euo pipefail

if [ $# -ne 1 ] || [ ! -f "$1" ]; then
  echo "使い方: bash scripts/og-font.sh <NotoSansJP[wght].ttf のパス>" >&2
  exit 1
fi
SRC="$1"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/src/assets/fonts"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

# 残す文字：画像の文言が書いてあるファイルの文字すべて（コメントの字も入るが、少し増えるだけ）
cat "$ROOT/src/lib/og-image.tsx" "$ROOT/shared/brand.ts" > "$WORK/text.txt"
# それに加えて、英数字・記号（U+0020-007E）、句読点（U+3000-303F）、ひらがな・カタカナ（U+3040-30FF）、
# 全角の英数字・記号（U+FF00-FFEF）は、文言を少し直しても困らないように、まるごと残す
UNICODES="U+0020-007E,U+3000-303F,U+3040-30FF,U+FF00-FFEF"

mkdir -p "$OUT"
for pair in "400:Regular" "700:Bold"; do
  weight="${pair%%:*}"
  name="${pair##*:}"
  uvx --from fonttools fonttools varLib.instancer "$SRC" "wght=$weight" -q -o "$WORK/$name.ttf"
  uvx --from fonttools pyftsubset "$WORK/$name.ttf" \
    --text-file="$WORK/text.txt" --unicodes="$UNICODES" \
    --layout-features='*' --no-hinting \
    --output-file="$OUT/NotoSansJP-$name-og.ttf"
  echo "作りました: src/assets/fonts/NotoSansJP-$name-og.ttf ($(wc -c < "$OUT/NotoSansJP-$name-og.ttf") バイト)"
done
