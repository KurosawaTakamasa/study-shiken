#!/bin/bash
# ================================================================
# OGP 画像用の日本語フォント（サブセット）を作る
# ================================================================
# OGP 画像（src/lib/og-image.tsx）に使う Noto Sans JP を、画像に使う文字だけに絞った
# 小さなファイル（サブセット）にして、public/og-fonts/ に置きます。
# （以前は src/assets/fonts/。Cloudflare Workers にはディスクがないため、静的なファイルの置き場所から取り出せるように
#   public/ へ移した。CF-8。読み方は src/lib/og-fonts.ts）
#
# ■ なぜサブセットにするのか
#   元のフォント（NotoSansJP[wght].ttf）は約9MB あり、そのままリポジトリに入れると重いためです。
#   ひらがな・カタカナ・英数字・記号と、よく使う漢字（JIS 第1水準）だけを残します。
#
# ■ 使い方
#   1. Noto Sans JP の可変フォント（太さを変えられるフォント）をダウンロードする
#      https://github.com/google/fonts/raw/main/ofl/notosansjp/NotoSansJP%5Bwght%5D.ttf
#   2. bash scripts/og-font.sh <ダウンロードした .ttf のパス>
#   JIS 第1水準にない漢字や記号を、画像の文言・配信専用の問題（content/sns/body）で使ったときは、実行し直してください。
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
OUT="$ROOT/public/og-fonts"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

# 残す文字：画像の文言が書いてあるファイルの文字すべて（コメントの字も入るが、少し増えるだけ）
cat "$ROOT/src/lib/og-image.tsx" "$ROOT/src/lib/sns-image.tsx" "$ROOT/shared/brand.ts" > "$WORK/text.txt"
# SNS の「今日の1問」の画像（src/lib/sns-image.tsx）は、問題文をそのまま画像にするので、どの漢字が出るか決まっていない。
# 問題を足すたびにフォントを作り直すのは忘れやすい（忘れると、その字だけが「□」のまま投稿されてしまう）ので、
# よく使う漢字（JIS 第1水準の 2,965 字。常用漢字のほとんどを含む）を、まとめて残す。
# JIS 第1水準は、EUC-JP という文字コードで「1バイト目が 0xB0〜0xCF」の範囲に並んでいるので、
# その範囲のバイトを文字に直して一覧を作る（最後の行 0xCF は 0xD3 まで）。
python3 -c "
import sys
chars = ''.join(bytes([r, c]).decode('euc_jp') for r in range(0xB0, 0xD0) for c in range(0xA1, 0xFF) if not (r == 0xCF and c > 0xD3))
sys.stdout.write(chars)
" >> "$WORK/text.txt"
# それでも足りない字（第1水準にない漢字や記号）に備えて、配信専用の問題の本文の文字も入れる
cat "$ROOT"/content/sns/body/*.json >> "$WORK/text.txt" 2>/dev/null || true
# それに加えて、英数字・記号（U+0020-007E）、句読点（U+3000-303F）、ひらがな・カタカナ（U+3040-30FF）、
# 全角の英数字・記号（U+FF00-FFEF）は、文言を少し直しても困らないように、まるごと残す。
# 擬似言語のプログラムで使う記号（× ÷ ← → ≠ ≦ ≧ − … ○ など）も残す：
#   U+00A0-00FF（× ÷ など）、U+2010-2027（ダッシュ・…）、U+2190-21FF（矢印）、U+2200-22FF（数学の記号）、
#   U+25A0-25FF（○ □ などの図形）、U+2600-26FF（★ ☆ などの記号。問題文で「★の行」のように印に使うことがある）
UNICODES="U+0020-007E,U+00A0-00FF,U+2010-2027,U+2190-21FF,U+2200-22FF,U+25A0-25FF,U+2600-26FF,U+3000-303F,U+3040-30FF,U+FF00-FFEF"

mkdir -p "$OUT"
for pair in "400:Regular" "700:Bold"; do
  weight="${pair%%:*}"
  name="${pair##*:}"
  uvx --from fonttools fonttools varLib.instancer "$SRC" "wght=$weight" -q -o "$WORK/$name.ttf"
  uvx --from fonttools pyftsubset "$WORK/$name.ttf" \
    --text-file="$WORK/text.txt" --unicodes="$UNICODES" \
    --layout-features='*' --no-hinting \
    --output-file="$OUT/NotoSansJP-$name-og.ttf"
  echo "作りました: public/og-fonts/NotoSansJP-$name-og.ttf ($(wc -c < "$OUT/NotoSansJP-$name-og.ttf") バイト)"
done
