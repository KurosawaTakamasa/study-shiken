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

### 2-1. 設定した内容（2026-11-10〜11。開発者の決定のうえで実施）

| 項目 | 値 |
| --- | --- |
| URL の形 | 試験ごとにサブドメインを分ける（開発者の決定）。このアプリは **`https://fe.study-shiken.com`**（`shared/brand.ts` の `SITE_ORIGIN`） |
| つないだ先 | Amplify Hosting の main ブランチ（ステージ PRODUCTION）。dev は `https://dev.d2qyfr6ai85ouq.amplifyapp.com` のまま |
| ルートと www | このアプリにはつないでいない。将来の試験の一覧のページのために空けている（1つのドメインを複数の Amplify アプリで分けられるかを公式ドキュメントで確かめられなかったため、このアプリはサブドメインだけをつないだ）。ルートの MX（メールの受信）はそのまま |
| DNS | Amplify が Route 53 の study-shiken.com のゾーンに自動で作成（`fe` の A〈エイリアス〉と、証明書の確認用の CNAME） |
| 証明書 | Amplify のマネージド証明書（`*.fe.study-shiken.com`、Amazon 発行。自動で更新） |
| http | 301 で https へ転送 |
| 公開前のアクセス制限 | main に Basic 認証（ユーザー名・パスワードとも kamokub）。公開前チェックで外す |

- 上の手順の 1 の「www をルートへリダイレクト」は、サブドメインの形にしたので行っていない。
- 手順の 3 の更新：
  - Cognito のコールバック URL・サインアウト URL は**更新不要**。ログインは画面の中の部品（Amplify UI の Authenticator）で行い、Cognito のログイン画面（Hosted UI）を使わないため、URL を登録していない。
  - Stripe の戻り先：`amplify/backend.ts` の `APP_ORIGINS`（戻り先として許可するサイト）に、main のときだけ `SITE_ORIGIN` を先頭に足した（先頭はパックの期限のお知らせのメールのリンクにも使う）。
  - Stripe の Webhook の URL は変わらない（Lambda の Function URL で、サイトのドメインとは関係ない）。main 用の Webhook を `npm run stripe:setup -- --target main` でテストモードに作り、署名シークレットは main 専用の置き場所（`/amplify/<アプリID>/main/`）に保存した。
  - OGP 用のサイト URL は、まだ使っていない（M12 で `SITE_ORIGIN` を使う）。
- 確認（2026-11-11）：https で証明書エラーなし、http は https へ。本番の画面で、新規登録の確認コードのメールが SES から届くことを開発者が確認。ゲストの E2E（スモーク・法務）が通過。
- 本番の Webhook の署名シークレットの置き場所を誤っていたため、購入が Entitlement に反映されていなかった（progress.md の「M7 の不具合」）。ブランチ専用の秘密の置き場所は `/amplify/<アプリID>/<ブランチ名>-branch-<ランダムな文字>/` で、配置された Lambda の環境変数 AMPLIFY_SSM_ENV_CONFIG に書いてある。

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
- 誤り報告の通知（M10）の宛先は secret の `ADMIN_NOTICE_EMAIL`（環境ごと。設定のしかたは上と同じ）。**登録していない環境にデプロイすると失敗する**ので、M10 を dev・main に入れる前に登録する。
- 管理画面（`/admin/reports`。M10）を使うには、Cognito のユーザープールで、自分のアカウントを `admin` グループに入れる（環境ごと。開発者の手作業。入れたあと、ログインし直すと使える）。
- SES のサンドボックスの解除（本番利用の申請）は開発者が行う。解除までは、SES で検証済みのアドレスにしか届かない。

## 4. バックアップ

- DynamoDB のポイントインタイムリカバリ（PITR。過去35日のうちの好きな時刻の状態に戻せる機能）を、**本番（main ブランチ）のすべてのテーブルだけ**で有効にする（M6。`amplify/backend.ts` で `cfnResources.amplifyDynamoDbTables` の設定を上書き）。
- sandbox と dev ブランチでは有効にしない（2026-11-10 開発者の決定）。理由：
  - そこの問題データは投入スクリプトで、利用者のデータはテスト用なので、なくなっても作り直せる。
  - PITR はテーブルの大きさに応じて料金がかかるため、必要のない環境では付けない。
- 問題データ（`content/questions/`）は Git で管理されているので、DB が壊れても投入スクリプトで戻せる。
- プライバシーポリシーの「バックアップは最大35日で消える」は、この PITR の保存期間に合わせた書き方。

## 5. 退会とデータ削除

マイページの「退会の手続きへ」（ページの一番下の小さなリンク）→ `/mypage/delete` → mutation `deleteAccount()`（`amplify/functions/delete-account/`）→ `/account-deleted`。

### 5-1. 画面（M6）

1. `/mypage/delete` で注意を表示：「月額プランは解約されます」「3か月パックの残り期間は失われ、返金はありません」「学習履歴はすべて削除され、元に戻せません」。購入したことがある人には、退会の前に「プランの管理」で領収書を確かめるよう案内する（退会後は Customer Portal を開けないため）。
2. 「上の内容を理解しました」にチェックを入れると「退会する」を押せる（2026-11-10 開発者の決定）。
3. 成功したら、ブラウザに保存したこのアプリのデータ（キーが `kamokub:` で始まる localStorage・sessionStorage。`src/lib/guest-storage.ts` の `clearAllAppStorage`）を消し、ログアウトして `/account-deleted` へ移る（`router.replace` で、戻るボタンで確認画面に戻れないようにする）。
4. 失敗したら、エラーを表示し、もう一度押せるようにする（下の冪等性により、残りの手順だけが進む）。

### 5-2. Lambda `deleteAccount` の手順（実装の順番）

消す相手は、AppSync が渡すログイン情報の `sub` だけで決める（引数はない）。

1. Entitlement を読み、Stripe の Customer ID・subscription ID を得る。
2. Stripe の Customer に退会の印（metadata の `kamokub_deleted_at`＝退会の日時）を付ける。すでに付いていれば書き換えない。Customer そのものは売上の記録のため消さない。
3. その Customer の subscription を**すべて Stripe から取り直して**、終わっていないもの（`canceled`・`incomplete_expired` 以外。状態が分からないときも）は全部、即時に解約する（返金・日割りなし）。Entitlement に記録していない subscription（Webhook の遅れや二重の申し込みで残ったもの）も含める（要確認事項 Q9。2026-11-10 開発者の決定）。退会のあとに引き落としが続かないようにするため。開いている Checkout Session も閉じる（expire）。
   - 2 を 3 より先にするのは、解約で届く Webhook が印を見て権利を書かずに処理済みにするため（04-billing.md 4-2 の 3）。印より先に解約すると、消すはずの Entitlement を Webhook が作り直すおそれがある。
4. `ExamSession`・`Attempt`・`AnswerHistory`・`Rating`・`PassPurchase` を、`userId` の GSI で探して削除する（BatchWrite で25件ずつ。購入の記録は Stripe 側に残る）。
5. `Report` は消さず、`userId` を `"deleted"` に置き換える（下の 5-3）。
6. 1人1件の `UserSettings`・`UserStats`・`Entitlement` を削除する。`Entitlement` を最後にするのは、それより前で失敗して呼び直したときに、Stripe の ID をもう一度読めるようにするため。
7. **最後に** Cognito のユーザーを削除する（`AdminDeleteUser`）。先に消すとログインできなくなり、失敗したときに呼び直せないため。

権限（2026-11-10 開発者の了承）：本人のデータのテーブルの読み書き、各 `userId` 索引への `dynamodb:Query`、Cognito の `AdminDeleteUser`、Stripe の秘密の値（`STRIPE_SECRET_KEY`）。問題・正解・セットのテーブルは読めない。

### 5-3. 誤り報告（Report）の扱い

- 内容を問題の修正に使うため、退会しても報告は残し、`userId` を `"deleted"`（`shared/account-deletion.ts` の `DELETED_USER_ID`）に置き換えて本人と結びつかないようにする。`userId` は必須の項目なので空にはできない。Cognito の `sub` は UUID の形なので、`"deleted"` がだれかの本人のデータとして見えることはない。
- 置き換えは「`userId` がまだ本人」を条件にした書き込みにする（検索してから書き換えるまでの間に変わった項目を、誤って書き換えないため）。
- 本人が書いた自由記述（`comment`）も残す（要確認事項 Q7。2026-11-10 開発者の決定）。プライバシーポリシーに「退会したときも、問題の誤りのご報告は、本人と結びつかない形にしたうえで残すことがある」と書いている。

### 5-4. 途中で失敗したとき（冪等性）

- どの手順も「もう終わっていたら何もしない（成功として次へ進む）」作りにする：Stripe の「見つからない」（`resource_missing`）、すでに終わった subscription、すでに付いている印、ない項目の削除、Cognito の `UserNotFoundException` は、どれも成功として扱う。
- 失敗したら、どの手順で止まったか・終わった手順・件数を `console.error`（CloudWatch Logs）に残し、画面には「途中（手順の名前）で止まりました。もう一度お試しください」とだけ返す。秘密の値と、エラーの細かい内部の情報は画面に返さない。
- **古いトークン**：Cognito のユーザーを消しても、すでに発行されたトークン（1時間ほど有効）は AppSync ではしばらく通る（AppSync は署名と期限だけを見て、Cognito に問い合わせないため）。そのトークンで `deleteAccount` をもう一度呼んでも、成功して何も作り直されないことを統合テストで確かめている。画面は退会のあとすぐにログアウトしてトークンを消す。

### 5-5. テスト

- 単体：`shared/account-deletion.test.ts`（解約が必要かの判定、`resource_missing` の判定、25件ずつの小分け、`"deleted"` が UUID と重ならないこと）、`shared/billing.test.ts`（退会の印の判定）。
- 統合（sandbox ＋ Stripe テストモード）：`tests/integration/delete-account.test.ts`（ゲストは呼べない、本人のデータと Cognito のユーザーが消える、Report は残って `userId` が置き換わる、ほかの人のデータは消えない、途中まで消えた状態からの再実行、古いトークンでの再実行、月額の即時解約と Customer の印）。
- E2E：`tests/e2e/account-delete.spec.ts`（退会するとログアウトし、ブラウザの保存データと Cognito のユーザーが消える）、`tests/e2e/a11y.spec.ts` に `/mypage/delete` を追加。

## 6. SNS（X・インスタグラム）での1日1問の自動配信（M1.5）

決まったこと（2026-11-08、開発者）：
- 配信には、問題プール（200問）とは別の**配信専用の問題**を使う（有料の問題を無料で公開しないため）。
- **M1 のあと**（M2 より前）に作り、早めに宣伝を始める。
- **自動で1日1問**、X とインスタグラムの両方に投稿する。

実装のときの決定（2026-11-15、開発者）：
- **まず X だけ**を作る。インスタグラムは後回し（下の説明のうち、インスタグラムの部分はまだ作っていない）。
- X の API は従量課金（2026-11-15 に docs.x.com で確認）：投稿 1件 $0.015、**URL を含む投稿は 1件 $0.200**、代替テキスト 1件 $0.005。
  1日1件でリンクを付けると、月に約 $6。アプリに来てもらうことを優先して、**本文にリンクを付ける**
  （費用を抑えたくなったら、`shared/sns.ts` の `X_POST_INCLUDES_LINK` を false にすると、リンクなしで投稿する）。
- 認証は OAuth 1.0a（期限のない4つの鍵。secret の名前は `X_API_KEY`・`X_API_SECRET`・`X_ACCESS_TOKEN`・`X_ACCESS_TOKEN_SECRET`）。
- API での返信は制限があり、自分の投稿への返信ができるかは公式ページで確かめられなかったので、翌日の答え合わせの投稿（6-5 の 8）は作っていない。
- 配信の予定の1件分は `date`・`questionId`・`xText`・`altText`（画像の代替テキスト。必須）・`approved`。`instagramCaption` は、インスタグラムを作るときに足す。
- 画像は 1200×900（4:3）の1枚。URL は `/q/[questionId]/x-image`。1枚に収まる問題だけを配信専用の問題にする
  （文章・プログラム14行まで・list か grid の解答群。`shared/sns.ts` の `snsImageProblems`。`content:check` がエラーにする）。
- **自動で投稿するのは本番（main）だけ**（`SNS_POST_ENABLED`）。Lambda は sandbox・dev にも作られて毎朝動くので、全部が投稿すると同じ問題が何回も投稿されるため。
  sandbox・dev では、手で `{ "force": true }` を渡したときだけ投稿する。
- 配信の予定と問題の本文は、import で Lambda に取り込む（予定を変えたら、push してデプロイし直すと反映される）。
- 公開の問題ページは、本番では `reviewed`・`published` の問題だけを出す（手元の開発サーバーでは、確認前の問題も出る）。
  配信専用でない ID は「ページが見つかりません」の画面になる（画像の URL は状態コードも 404。ページのほうは、
  Cache Components のしくみ上、状態コードは 200 のまま、見つからない画面を出す。`/sets/[setId]` と同じ動き）。

配信を続けるための決定（2026-11-15、開発者）：
- 問題は、**X 専用の完全なオリジナル**にする（問題プールの問題も、IPA の公開問題も使わない・似せない）。
- **6か月間、毎日1問**を自動で配信する。分野の割合は、本番の科目B（20問のうちアルゴリズムとプログラミング16問・情報セキュリティ4問）に
  合わせて、**アルゴリズム 4：セキュリティ 1**（5日に1回がセキュリティ）。
- **確認と承認は自動にする**（それまでの「開発者が目で確認して reviewed、開発者が approved: true」から変更）。
  次の検証をすべて通った問題だけを、自動で `reviewed` にし、配信の予定を `approved: true` にする。通らなかった問題は使わない。
  1. アルゴリズム：正解を見ない検証役が、プログラムを **Python に書き直して実際に動かし**、すべての選択肢について
     「実行結果と一致するか」を判定する。正解の選択肢だけが一致すること（`content/sns/verify/<問題ID>/python.py`・`python.json`）。
     セキュリティ：プログラムがないので、正解を見ない検証役が本文だけを読み、すべての選択肢の正誤を判定する（`review.json`）
  2. 擬似言語の実行エンジン（`shared/pseudo`）でも動かして、同じ結果になること（アルゴリズム）
  3. `npm run content:check` が通る（形式、画像1枚に収まるか、**承認済みの予定の問題に 1 の結果があって正解と合っていること**）
  （検証は、最初は Python・Java・Rust の3人の案だったが、開発者の決定で Python の1回にした。最初の8問は3つの言語で一致を確認済み）
  開発者は、あとから見て、気になる問題を差し替えられる（`queue.json` の該当の日を直して push）。
- 先の日付の問題も、URL（`/q/sns-0100` など）を直接開けば見られる。配信専用の問題は無料で公開するものなので、問題にしない。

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
