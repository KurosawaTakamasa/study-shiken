#!/bin/bash
# ================================================================
# SES の鍵を、本番と dev の API の Worker に入れる（Cloudflare 移行の CF-10。計画書の17章・20章の P7）
# ================================================================
# 開発者が、Mac の「ターミナル」で自分で動かします（鍵をほかの人や道具に見せないため）。
#   cd ~/Library/CloudStorage/Dropbox/02_dev/study-shiken/apps/api
#   bash scripts/migrate/put-ses-key.sh
#
# ■ しくみ
#   read -rs … 打った（貼り付けた）文字を画面に出さずに読む。-r は「\」をそのまま読む指定
#   読んだ値が空・形が違う（アクセスキーは AKIA で始まる20文字、シークレットは40文字）なら、入れずに止める
#   （1回めに、空の値が入ってしまったため）
#   入れたあと、値を消す（unset）。画面には値を出さず、文字数だけを出す

set -euo pipefail

read -rsp "アクセスキー（AKIA で始まる方）を貼り付けて Enter: " KEY_ID
echo
read -rsp "シークレットアクセスキーを貼り付けて Enter: " SECRET
echo

# 貼り付けで前後に入った空白・改行を取り除く
KEY_ID="$(printf '%s' "$KEY_ID" | tr -d '[:space:]')"
SECRET="$(printf '%s' "$SECRET" | tr -d '[:space:]')"

echo "読んだ文字数：アクセスキー ${#KEY_ID} 文字・シークレット ${#SECRET} 文字"
if [[ ! "$KEY_ID" =~ ^AKIA[A-Z0-9]{16}$ ]]; then
  echo "アクセスキーの形が違います（AKIA で始まる20文字のはず）。入れずに止めました"
  exit 1
fi
if [[ ${#SECRET} -ne 40 ]]; then
  echo "シークレットの文字数が違います（40文字のはず）。入れずに止めました"
  exit 1
fi

for WORKER in study-shiken-api study-shiken-api-dev; do
  npx cf workers secrets update SES_ACCESS_KEY_ID --worker "$WORKER" --text "$KEY_ID" --type secret_text --quiet >/dev/null
  npx cf workers secrets update SES_SECRET_ACCESS_KEY --worker "$WORKER" --text "$SECRET" --type secret_text --quiet >/dev/null
  echo "入れました：$WORKER"
done

unset KEY_ID SECRET
echo "終わりました。チャットには「入れた」とだけ書いてください"
