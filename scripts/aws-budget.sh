#!/usr/bin/env bash
#
# =============================================================================
#  aws-budget.sh — このアプリ専用の「予算アラート」を AWS Budgets に作るスクリプト
# =============================================================================
#
# ■ 何をするか
#   AWS Budgets（ひと月に使ってよい金額を決めて、超えそうになったらメールで
#   知らせてくれる AWS のしくみ）に、次の予算を 1 つ作ります。
#
#     - 予算の名前 : kamokub-app-monthly
#     - 種類       : COST（金額で見る）、MONTHLY（ひと月ごとに 0 から数え直す）
#     - 金額       : 20 USD
#     - 対象       : このアプリが使う AWS のサービスの費用だけ（下の SERVICES）
#     - 通知       : (1) 実際に使った金額（実績）が 80%（16 USD）を超えたとき
#                    (2) 月末までの見込み（予測）が 100%（20 USD）を超えそうなとき
#                    送り先はメールアドレス 1 つ（引数か環境変数で受け取る）
#
# ■ なぜ「サービス」で絞るのか
#   この AWS アカウントは、このアプリ以外の用途（EC2 など）と共用です。
#   アカウント全体の費用はすでに既存の予算「My Monthly Cost Budget」（30 USD）で
#   見ています。全体の予算だけだと、EC2 の費用に埋もれて「このアプリの費用が
#   急に増えた」ことに気づけません。そこで、このアプリが使うサービスの費用だけを
#   数える予算を別に足します。
#   ※ 本当はタグ（リソースに付ける名札）で絞るのがいちばん正確ですが、
#     Amplify Gen 2 が作るリソースすべてにタグを付けて「コスト配分タグ」として
#     有効にする手間がかかるため、まずはサービス単位で絞ります。
#     そのため、ほかの用途が同じサービス（S3 や Lambda など）を使うと、
#     その費用もこの予算に数えられます（多めに出る＝安全側にずれる）。
#
# ■ 既存の予算・コスト異常検出は変えない
#   - 既存の予算「My Monthly Cost Budget」には一切さわりません。
#   - コスト異常検出（Cost Anomaly Detection：いつもと違う使い方を AWS が
#     自動で見つけて知らせるしくみ）は、このアカウントにすでにモニターと
#     購読「private」があり、アカウント全体を見ています。新しく作ると
#     同じ内容の通知が二重に届くだけなので、このスクリプトでは作りません。
#
# ■ 費用
#   AWS Budgets は、アカウントごとに予算 2 つまで無料です（通知つきの予算も含む）。
#   既存の 1 つ＋この 1 つで 2 つなので、費用はかかりません。
#   （3 つ目以降は 1 予算あたり 1 日 0.02 USD 程度かかります。）
#
# ■ 2 回実行しても同じ結果になる（冪等性）
#   冪等性（べきとうせい）とは「同じ操作を何回くり返しても、結果が 1 回目と
#   同じになる」性質のことです。このスクリプトは最初に、同じ名前の予算が
#   あるかを調べ、すでにあれば何も作らずに終わります。
#   注意：すでにある予算の中身（金額や通知先）を書き換えることはしません。
#   変えたいときは、AWS のコンソール（Billing and Cost Management → 予算）で
#   直すか、予算を消してからこのスクリプトをもう一度実行してください。
#
# ■ 実行のしかた
#   事前に `aws login` で AWS にログインしておきます。
#
#     # 作る内容（JSON）を表示するだけ。AWS には何も送りません。
#     scripts/aws-budget.sh --dry-run --email you@example.com
#
#     # 実際に作る（メールアドレスは引数で渡す）
#     scripts/aws-budget.sh --email you@example.com
#
#     # 環境変数で渡してもよい
#     KAMOKUB_BUDGET_EMAIL=you@example.com scripts/aws-budget.sh
#
#   メールアドレスは、個人情報なのでこのファイルには書きません（Git に残るため）。
#   既存の予算と同じ送り先にするには、AWS のコンソールで既存の予算の通知先を
#   確かめてから渡してください。
#
# ■ macOS の bash 3.2 でも動くように書いています
#   （連想配列や `${変数,,}` など、bash 4 以降の書き方は使っていません。）
# =============================================================================

# set -e : どれかのコマンドが失敗したら、そこで止まる（失敗に気づかず先へ進まないため）
# set -u : 定義していない変数を使ったらエラーにする（変数名の打ち間違いを防ぐため）
# set -o pipefail : `a | b` のように「|」でつないだとき、途中の a が失敗しても失敗とみなす
set -euo pipefail

# -----------------------------------------------------------------------------
# 設定（開発者の決定 2026-11-10 にもとづく値）
# -----------------------------------------------------------------------------

BUDGET_NAME="kamokub-app-monthly"
BUDGET_AMOUNT="20"          # USD
ACTUAL_THRESHOLD="80"       # 実績が何 % を超えたら知らせるか
FORECAST_THRESHOLD="100"    # 予測が何 % を超えそうなら知らせるか

# AWS Budgets の API は、どのリージョンを指定しても同じ 1 つの窓口
# （グローバルなサービス）ですが、念のため us-east-1 に固定します。
AWS_BUDGETS_REGION="us-east-1"

# このアプリが使う AWS のサービス。
# ここに書く名前は、Budgets の「Service」で絞り込むときの正式な名前で、
# 画面に出る名前と少し違うことがあります（例：CloudWatch は「AmazonCloudWatch」で、
# 間に空白がありません）。名前が 1 文字でも違うと、そのサービスの費用は
# 黙って数えられなくなるため、Cost Explorer の GetDimensionValues（SERVICE）で
# このアカウントに実際に出てきた名前を確かめて書いています（2026-11-10 時点）。
#
#   確かめ方：aws ce get-dimension-values --dimension SERVICE \
#              --time-period Start=2026-01-01,End=2026-11-10
#   （Cost Explorer の API は 1 回 0.01 USD かかります）
#
# bash 3.2 でも使える、ふつうの配列（番号で並ぶ配列）です。
SERVICES=(
  "AWS Amplify"                   # Amplify Hosting（画面の配信・ビルド）
  "AWS AppSync"                   # Amplify Data の API（GraphQL）
  "AWS Lambda"                    # 採点・Stripe Webhook などの関数
  "Amazon DynamoDB"               # 解答履歴などのデータ
  "Amazon Cognito"                # ログイン（認証）
  "Amazon Simple Email Service"   # メールの送信（SES）
  "Amazon Route 53"               # 独自ドメインの DNS
  "AmazonCloudWatch"              # Lambda のログなど
  "Amazon Simple Storage Service" # Amplify が使う S3（デプロイ用のファイルなど）
  "AWS Key Management Service"    # 暗号化のかぎ（SSM の SecureString など）
)
#
# まだ費用が一度も出ていないため、Cost Explorer で名前を確かめられなかった
# サービスは入れていません。
#   - EventBridge（Scheduler）：M7 の定期実行で使い始める予定
#   - Systems Manager（Parameter Store）：標準のパラメータは無料
#   - CloudFront：Amplify Hosting の配信費用は「AWS Amplify」に含まれる
# これらに費用が出始めたら、Cost Explorer で正式な名前を確かめて上に足し、
# コンソールで予算の絞り込みにも足してください（このスクリプトは、すでにある
# 予算は書き換えないため）。
#
# あえて入れていないもの：
#   - Amazon Registrar（ドメインの登録・更新料）：年に 1 回だけ大きく（16 USD 前後）
#     かかるため、入れるとその月だけ必ず通知が届き、ふだんの変化が見えにくくなります。
#   - Tax（消費税）：サービスで絞ると、税は別の「Tax」として数えられるため入りません。

# -----------------------------------------------------------------------------
# 使い方の表示
# -----------------------------------------------------------------------------

# usage: 使い方を表示する。受け取る値・返す値はなし。
usage() {
  cat <<'USAGE'
使い方:
  scripts/aws-budget.sh [--dry-run] [--email <メールアドレス>]

オプション:
  --dry-run          作る予算と通知の内容（JSON）を表示するだけで、AWS には何も送りません
  --email <アドレス>  通知を送るメールアドレス（環境変数 KAMOKUB_BUDGET_EMAIL でも可）
  -h, --help         この使い方を表示します
USAGE
}

# -----------------------------------------------------------------------------
# 引数の読み取り
# -----------------------------------------------------------------------------

DRY_RUN="false"
# ${名前:-} は「変数が未定義なら空文字にする」書き方です。
# set -u のもとで、環境変数が設定されていなくてもエラーにしないために使います。
EMAIL="${KAMOKUB_BUDGET_EMAIL:-}"

while [ "$#" -gt 0 ]; do
  case "$1" in
    --dry-run)
      DRY_RUN="true"
      shift
      ;;
    --email)
      if [ "$#" -lt 2 ]; then
        echo "エラー: --email のあとにメールアドレスを書いてください。" >&2
        exit 1
      fi
      EMAIL="$2"
      shift 2
      ;;
    -h | --help)
      usage
      exit 0
      ;;
    *)
      echo "エラー: 知らないオプションです: $1" >&2
      usage >&2
      exit 1
      ;;
  esac
done

if [ -z "$EMAIL" ]; then
  echo "エラー: 通知を送るメールアドレスを --email か 環境変数 KAMOKUB_BUDGET_EMAIL で渡してください。" >&2
  exit 1
fi

# メールアドレスの形をかんたんに確かめます。
# このあと、アドレスをそのまま JSON の文字列に埋め込むため、「"」や「\」、空白などが
# 混ざっていると JSON が壊れたり、意図しない項目が入り込んだりするおそれがあります。
# そこで「使ってよい文字だけでできているか」を正規表現（文字の並びのパターン）で調べます。
if ! printf '%s' "$EMAIL" | grep -Eq '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'; then
  echo "エラー: メールアドレスの形が正しくないようです: $EMAIL" >&2
  exit 1
fi

# -----------------------------------------------------------------------------
# 作る内容（JSON）を組み立てる
# -----------------------------------------------------------------------------
#
# jq（JSON を扱うコマンド）は入っていない環境もあるため、printf で組み立てます。
# サービス名とメールアドレスには「"」などの特別な文字が入らないことを
# 上で確かめているので、そのまま埋め込んでも JSON は壊れません。

# build_service_list: SERVICES 配列を、JSON の配列の中身（"A", "B", ...）にする。
#   受け取る値：なし（SERVICES を読む）
#   返す値   ：標準出力に、カンマ区切りの文字列を書き出す
build_service_list() {
  local first="true"
  local s
  for s in "${SERVICES[@]}"; do
    if [ "$first" = "true" ]; then
      first="false"
    else
      printf ',\n'
    fi
    printf '        "%s"' "$s"
  done
}

# 予算そのもの（create-budget の --budget に渡す JSON）
#   - TimePeriod を書かないと、今月の初めから始まり、終わりのない予算になります。
#   - CostTypes を書かないと、AWS の標準の数え方（税・返金・クレジットなどの扱い）になります。
BUDGET_JSON=$(printf '{
  "BudgetName": "%s",
  "BudgetType": "COST",
  "TimeUnit": "MONTHLY",
  "BudgetLimit": { "Amount": "%s", "Unit": "USD" },
  "CostFilters": {
    "Service": [
%s
    ]
  }
}' "$BUDGET_NAME" "$BUDGET_AMOUNT" "$(build_service_list)")

# 通知と送り先（create-budget の --notifications-with-subscribers に渡す JSON）
#   - ACTUAL     ：実績（もう使った金額）
#   - FORECASTED ：予測（今のペースで使うと、月末にいくらになるかの見込み）
#   - PERCENTAGE ：しきい値を「予算の何 %」で書く
NOTIFICATIONS_JSON=$(printf '[
  {
    "Notification": {
      "NotificationType": "ACTUAL",
      "ComparisonOperator": "GREATER_THAN",
      "Threshold": %s,
      "ThresholdType": "PERCENTAGE"
    },
    "Subscribers": [ { "SubscriptionType": "EMAIL", "Address": "%s" } ]
  },
  {
    "Notification": {
      "NotificationType": "FORECASTED",
      "ComparisonOperator": "GREATER_THAN",
      "Threshold": %s,
      "ThresholdType": "PERCENTAGE"
    },
    "Subscribers": [ { "SubscriptionType": "EMAIL", "Address": "%s" } ]
  }
]' "$ACTUAL_THRESHOLD" "$EMAIL" "$FORECAST_THRESHOLD" "$EMAIL")

# -----------------------------------------------------------------------------
# --dry-run：表示だけして終わる
# -----------------------------------------------------------------------------

if [ "$DRY_RUN" = "true" ]; then
  echo "【dry-run】AWS には何も送りません。次の内容で予算を作ります。"
  echo
  echo "--- 予算（--budget）---"
  echo "$BUDGET_JSON"
  echo
  echo "--- 通知と送り先（--notifications-with-subscribers）---"
  echo "$NOTIFICATIONS_JSON"
  exit 0
fi

# -----------------------------------------------------------------------------
# アカウント ID を調べる
# -----------------------------------------------------------------------------
#
# Budgets の API は「どのアカウントの予算か」を毎回指定する必要があります。
# アカウント ID をファイルに書くと、別のアカウントで実行したときに食い違うため、
# いまログインしているアカウントの ID を sts get-caller-identity で毎回調べます。
# （STS は、いまの認証情報が「だれか」を教えてくれるサービスです。）

ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
echo "AWS アカウント: $ACCOUNT_ID"

# -----------------------------------------------------------------------------
# 同じ名前の予算がすでにあるか調べる（冪等性のため）
# -----------------------------------------------------------------------------
#
# describe-budget は、予算がないと NotFoundException というエラーで終わります。
# set -e のもとでエラーが出るとスクリプトが止まってしまうため、
# 「if ! コマンド; then」の形で、失敗しても止まらずに結果を受け取ります。
# ただし、ログイン切れや権限不足など「ない」以外の理由で失敗したときに
# 「ないから作る」と進んでしまわないよう、エラーの文面に NotFoundException が
# 含まれるときだけを「まだない」と判断します。

if DESCRIBE_OUTPUT=$(aws budgets describe-budget \
  --region "$AWS_BUDGETS_REGION" \
  --account-id "$ACCOUNT_ID" \
  --budget-name "$BUDGET_NAME" 2>&1); then
  echo "予算「${BUDGET_NAME}」はすでにあります。何も変えずに終わります。"
  echo "（中身を変えたいときは、AWS のコンソールの「予算」で直してください。）"
  exit 0
fi

if ! printf '%s' "$DESCRIBE_OUTPUT" | grep -q "NotFoundException"; then
  echo "エラー: 予算があるかどうかを調べられませんでした。" >&2
  echo "（ログインが切れている場合は \`aws login\` を実行してください。）" >&2
  echo "$DESCRIBE_OUTPUT" >&2
  exit 1
fi

# -----------------------------------------------------------------------------
# 予算を作る
# -----------------------------------------------------------------------------
#
# 予算と通知を 1 回の呼び出しでまとめて作ります。
# 別々に作ると、途中で失敗したときに「予算はあるのに通知がない」状態が残り、
# 次に実行しても「すでにある」と判断されて通知が作られないままになるためです。

echo "予算「${BUDGET_NAME}」を作ります（月 $BUDGET_AMOUNT USD）。"

aws budgets create-budget \
  --region "$AWS_BUDGETS_REGION" \
  --account-id "$ACCOUNT_ID" \
  --budget "$BUDGET_JSON" \
  --notifications-with-subscribers "$NOTIFICATIONS_JSON"

echo "作りました。"
echo "通知は、実績が ${ACTUAL_THRESHOLD}% を超えたときと、予測が ${FORECAST_THRESHOLD}% を超えそうなときに、"
echo "指定したメールアドレスに届きます。"
echo "（AWS Budgets の数字は 1 日に数回まとめて更新されるため、通知は少し遅れて届きます。）"
