# 05 運用まわり

## 1. 予算アラート（最初に設定）

開発者が手作業で、またはスクリプト `scripts/aws-budget.sh`（AWS CLI）で設定する。**ほかの AWS 作業より先に行う。**

- 月の予算：20 USD（約3,000円）
- 通知：実際の費用が予算の80%を超えたとき、月末の予測額が100%を超えそうなとき、開発者のメールへ
- Cost Anomaly Detection（コスト異常検出）も有効にする

## 2. 独自ドメインと SSL 証明書

前提：開発者が Route 53 でドメインを購入済み（要確認事項 Q1）。

1. Amplify Hosting のカスタムドメインに、ルートドメインと `www` を設定（`www` はルートへリダイレクト）。
2. SSL 証明書は Amplify のマネージド証明書（ACM）。DNS 検証のレコードが Route 53 に作られ、状態が AVAILABLE になるまで確認。
3. 新しいドメインに合わせて更新するもの：Cognito のコールバック URL とサインアウト URL、Stripe の Checkout の戻り先（`return_url`）と Webhook の URL、OGP 用のサイト URL（環境変数）。
4. 確認：https で証明書エラーなし、http は https へ転送される。

## 3. メール（SES）

- 用途：誤り報告の通知（管理者宛て）、3か月パックの期限のお知らせ（利用者宛て）。
- 送信元：独自ドメインのアドレス（例：`noreply@<ドメイン>`）。ドメインの認証（DKIM）を Route 53 に設定。
- 開発者の手作業：SES の本番利用申請（サンドボックス解除）。解除されるまでは、検証済みのアドレスにしか送れない。
- Cognito の確認コードのメールは、最初は Cognito 標準の送信機能でよい（1日の上限に注意）。利用者が増えたら SES に切り替える。

### 3-1. 設定した内容（2026-11-10。開発者の確認のうえで実施）

| 項目 | 値 |
| --- | --- |
| SES のリージョン | ap-northeast-1（東京） |
| 送信元 | `noreply@study-shiken.com`（返信を受けないアドレス。本文に問い合わせ先を書く。`shared/pass-notice.ts`） |
| 問い合わせ先 | `support@study-shiken.com`（受信は無料の転送サービス〈ImprovMX〉で開発者の Gmail へ転送） |
| DKIM | Easy DKIM（RSA 2048）。Route 53 に CNAME 3つ（`<token>._domainkey.study-shiken.com` → `<token>.dkim.amazonses.com`） |
| MAIL FROM | `mail.study-shiken.com`（ほかの試験のアプリでも共通に使えるよう、`fe-kamoku-b` から変更）。MX `10 feedback-smtp.ap-northeast-1.amazonses.com`、TXT `v=spf1 include:amazonses.com ~all` |
| DMARC | `_dmarc.study-shiken.com` TXT `v=DMARC1; p=none;`（まずは様子を見る設定。届き方が安定したら quarantine へ強める） |
| 受信（転送） | ルートドメインの MX を転送サービスに向ける（`mx1.improvmx.com` 10、`mx2.improvmx.com` 20）。SPF はルートに `v=spf1 include:spf.improvmx.com ~all` |

- 送信元のアドレスは secret の `NOTICE_FROM_EMAIL`（環境ごと。sandbox は `npx ampx sandbox secret set`、dev・main は Amplify コンソール）。開発者が設定する。
- SES のサンドボックスの解除（本番利用の申請）は開発者が行う。解除までは、SES で検証済みのアドレスにしか届かない。

## 4. バックアップ

- すべての DynamoDB テーブルでポイントインタイムリカバリ（PITR）を有効にする（`amplify/backend.ts` で CDK の設定を上書き）。
- 問題データ（`content/questions/`）は Git で管理されているので、DB が壊れても投入スクリプトで戻せる。

## 5. 退会とデータ削除

マイページの「退会する」から Lambda `deleteAccount()`。

1. 確認画面で注意を表示：「月額プランは解約されます」「3か月パックの残り期間は失われ、返金はありません」「学習履歴はすべて削除され、元に戻せません」。
2. Stripe の subscription があれば即時に解約する（Customer は売上記録のため Stripe 側に残る）。
3. 本人の `ExamSession`、`Attempt`、`AnswerHistory`、`Entitlement`、`UserSettings`、`UserStats`、`Rating`、`Report`、`PassPurchase` を削除する（購入の記録は Stripe 側に残る）。`Report` の内容を問題の修正に使いたい場合は、`userId` を消して内容だけ残す。
4. 最後に Cognito のユーザーを削除する。
5. 途中で失敗したら、どこまで消えたかをログに残し、もう一度実行すれば残りが消えるようにする。

## 6. SNS（X・インスタグラム）での1日1問の自動配信（M1.5）

決まったこと（2026-11-08、開発者）：
- 配信には、問題プール（200問）とは別の**配信専用の問題**を使う（有料の問題を無料で公開しないため）。
- **M1 のあと**（M2 より前）に作り、早めに宣伝を始める。
- **自動で1日1問**、X とインスタグラムの両方に投稿する。

### 6-1. 開発者の手作業（Claude Code はできない）

SNS のアカウントは、本人確認（電話番号・画像認証）と規約への同意が必要なため、開発者が作る。手順は `docs/sns/account-setup.md`。
登録に使うメールアドレスなどは `private/sns/accounts.md` に記録する（Git に入れない）。

- X：配信専用アカウントの作成、Developer Portal でのアプリ登録、書き込み権限つきのキーの発行、料金プランの確認（1日1投稿ができること）
- インスタグラム：アカウントの作成、プロアカウント（ビジネスまたはクリエイター）への切り替え、Facebook ページとの連携、Meta for Developers でのアプリ登録と、投稿の権限つきの長期のアクセストークンの発行
- キー・トークンは Amplify の `secret()` で登録する（`npx ampx sandbox secret set`、本番はコンソール）

### 6-2. 配信専用の問題と配信の予定

- 問題：`content/sns/body/sns-0001.json` と `content/sns/key/sns-0001.json`（QuestionBody / QuestionKey と同じ形。`source: "original"`）。
  作り方・検証・開発者の確認（`reviewed`）は、問題プールと同じ流れ（`kamokub-question-author` → `kamokub-question-verify` → 開発者）。
  `reviewed` 以外の問題は配信しない。
- 配信の予定：`content/sns/queue.json`。マーケティング担当（`kamokub-marketing`）が作り、**開発者が `approved: true` にしたものだけ**を投稿する。

```json
[
  {
    "date": "2026-11-20",
    "questionId": "sns-0001",
    "xText": "（X の本文。リンクは自動で付ける）",
    "instagramCaption": "（インスタの本文）",
    "approved": false
  }
]
```

### 6-3. 公開の問題ページ `/q/[questionId]`

- 配信専用の問題（`sns-` で始まる ID）だけを表示する。それ以外の ID は 404（ID を順に試して有料の問題を見られないようにするため）。
- ログインなしで解答を選び、その場で採点して、正解・解説を表示する。採点前のページには正解・解説を含めない（Server Action で採点してから返す）。
- 最後に「ほかの問題も解いてみる」として、無料の模擬試験・練習へ案内する。
- OGP（リンクを貼ったときに出るカード）に、問題の画像を使う。

### 6-4. 画像

- Next.js の画像生成（`ImageResponse`）で、問題文とプログラムを読みやすい画像にする。正解・解説は入れない。
- X 用（横長）とインスタグラム用（縦長 4:5）を作る。インスタグラムの API が受け付ける画像の形式（JPEG など）と大きさは、実装時に公式ドキュメントで確認する。
- 画像のルートも、配信専用の問題以外は 404 にする。
- 日本語のフォントを同梱する（M12 の結果カードでも使う）。

### 6-5. 自動投稿

1. EventBridge Scheduler で毎日 7:30（Asia/Tokyo）に Lambda `snsDailyPost` を起動する。
2. `queue.json` から、今日の日付で `approved: true` の項目を選ぶ。なければ投稿せず、ログに残して開発者に知らせる。
3. X：画像をアップロードし、本文＋問題ページの URL（`?utm_source=x&utm_medium=social&utm_campaign=daily_q`）で投稿する。
4. インスタグラム：画像の公開 URL から投稿を作って公開する（本文のリンクは押せないので「答えと解説はプロフィールのリンクから」）。
5. 投稿できたら `SnsPostLog`（DynamoDB）に記録する。同じ問題・同じ SNS に2回投稿しないよう、条件つき書き込みで防ぐ。
6. 失敗したらログに残し、開発者に知らせる（SES の送信元の検証は M4 と同じ方法。独自ドメインは M7）。
7. X とインスタグラムの API の仕様と料金はよく変わるので、実装時に公式ドキュメントで確認する。
8. （あとで）翌日に、前日の問題の答え合わせの投稿をする。

### 6-6. バックエンドについて

M1.5 は、AWS のバックエンド（Amplify Gen 2）を初めて作るマイルストーンになる。ここでは、配信に必要な最小限（関数・スケジュール・`SnsPostLog`・秘密情報）だけを作り、認証とほかのデータは M2 で足す。

## 7. 監視

- Lambda のエラーは CloudWatch に記録。Webhook・退会・X 投稿の失敗は SES で管理者に通知。
- 本番公開前に、主要な流れ（無料で受験→登録→購入→有料セット受験）を本番環境のテストモードで通しで確認する（`08-roadmap.md` の「公開前チェック」）。
