# 04 料金プランと決済

> **2026-11-16 から停止中（開発者の決定）**：有料プランをやめ、すべての機能を無料にした。
> いずれまた有料にする予定なので、この文書は「有料プランがあったころの仕様」として残している。
> - 有料プランがあったころのコード（Stripe の Lambda・料金ページ・特定商取引法の表記・権利の判定 `shared/entitlement.ts` など）は、ブランチ **`paid-version`**（2026-11-16 の dev の `4679f51`）にそのまま残っている。
> - dev・main からは、決済の Lambda（`createCheckoutSession`・`createPortalSession`・`stripeWebhook`・`passExpiryNotice`）、`/pricing`、`/legal/tokushoho`、`stripe` のパッケージを削除した。
> - DB の `Entitlement`・`PassPurchase`・`ProcessedStripeEvent` のテーブルは、定義を消すと本番のテーブルが中身ごと消えるので、使わないまま残している（退会のときは、残っている古い記録も消す）。
> - また有料にするときは、`paid-version` を今の dev に取り込み直し（その間に増えた機能との食い違いを直す）、利用規約・プライバシーポリシーの文面と改定日（`shared/brand.ts` の `LEGAL_REVISED`）も戻す。Stripe の本番の Webhook・商品・価格は Stripe のダッシュボードに残っている（開発者が無効にしていなければ）。

## 1. 料金プラン

| プラン | 料金 | 支払い方 | 有効期間 | 解約 |
| --- | --- | --- | --- | --- |
| 無料 | 0円 | — | — | — |
| 月額プラン | 500円／月（税込） | Stripe のサブスクリプション（自動更新） | 支払いごとに1か月 | いつでも。次の更新日から課金が止まり、それまでは使える |
| 3か月パック | 1,200円（税込。月あたり400円で、月額プランの3か月分より2割安い） | 1回払いの買い切り（自動更新なし） | 購入から90日間 | 不要（自動で終わる） |

料金ページには「3か月パックは自動更新なし。解約し忘れの心配なし」と表示する。

### 無料でできること・有料でできること

| 機能 | ゲスト | 無料会員 | 有料会員 |
| --- | --- | --- | --- |
| 模擬試験 第1回、練習 第1〜3回 | ○ | ○ | ○ |
| その他の模擬試験・練習 | — | — | ○ |
| 1問ずつモード | — | — | ○ |
| 採点結果・解説（解いたセット） | ○ | ○ | ○ |
| 結果の保存とマイページ | — | 直近1回のみ | 全履歴・推移・苦手分野・解き直し |
| 誤り報告・評価 | — | — | ○ |
| 受験日カウントダウン | ○（端末に保存） | ○ | ○ |
| SNS シェア | ○ | ○ | ○ |
| 連続学習日数 | — | ○ | ○ |
| 今日の1問（苦手分野から） | 無料問題から | 無料問題から | 苦手分野から |

## 2. 権利（Entitlement）の判定

`shared/entitlement.ts` に純粋な関数として書き、Lambda から使う。単体テスト必須。

```ts
// 有料会員かどうか
isPremium(ent, now) =
  (ent.subscriptionStatus が "active" または "trialing" かつ ent.currentPeriodEnd > now)
  または (ent.passExpiresAt > now)
```

- `past_due`（支払い失敗）は有料扱いにしない。
- 3か月パックの新しい期限は `extendPass(今の passExpiresAt, 支払い時刻)`＝「今の期限と支払い時刻の遅いほう」＋90日。期限内に追加購入したときは**今の期限から**延ばし（購入日からではない）、初回や期限切れのあとは支払い時刻から延ばす。
- 要確認事項 Q5（パック期間中の月額申し込み）は、決まるまで「申し込みは受け付け、両方の権利をそのまま持つ」実装にする。

## 3. Stripe の設定（`scripts/stripe-setup.ts`）

Stripe API（テストモードのキー）で次を作るスクリプト。**何度実行しても同じ結果になる**（すでにあれば作り直さない。`lookup_key` で探す）。

| 作るもの | 内容 |
| --- | --- |
| 商品 | 「科目B演習 プレミアム」 |
| 価格（月額） | 500 JPY、`recurring: month`、`lookup_key: monthly_500` |
| 価格（3か月パック） | 1200 JPY、一回払い、`lookup_key: pass_90d_1200` |
| Webhook エンドポイント | 環境ごとの Webhook Lambda の Function URL を登録し、下記のイベントを購読 |

- 日本円は小数のない通貨なので、`unit_amount` は **500 / 1200**（50000 などにしない）。
- Stripe の API バージョンは **`2026-03-25.dahlia`** に固定する（`stripe-node` の初期化時に `apiVersion` で指定する。埋め込みフォームにはこのバージョン以降が必要）。SDK はこのバージョンに対応した版を使う。2025年以降のバージョンでは、サブスクリプションの期間の終わり（`current_period_end`）は Subscription 本体ではなく **items 側（`items.data[0].current_period_end`）** にあるので、実装時に使うバージョンの API リファレンスで確認する。
- Webhook の Lambda は、`defineFunction` に URL の設定がないため、`amplify/backend.ts` で `resources.lambda.addFunctionUrl({ authType: FunctionUrlAuthType.NONE })` を追加し、その URL を `backend.addOutput` で出力する。M4 では sandbox の URL を登録するか、`stripe listen` で手元に転送して確認する。本番の URL 登録は公開前チェックで開発者が行う。

- 引数でテスト／本番を切り替えられるようにするが、本番の実行は開発者が手作業で行う。
- 発行された価格IDと Webhook の署名シークレットを `npx ampx sandbox secret set`（本番はコンソール）で登録する手順を出力する。
- ローカル開発では `stripe listen --forward-to <URL>` で Webhook を受け取れるようにする。

## 4. 処理の流れ

### 4-1. 購入

1. 料金ページでプランを選ぶ（未ログインならログインへ）。
2. Lambda `createCheckoutSession(plan)`：
   - Entitlement（`id`＝`sub`）に `stripeCustomerId` がなければ Stripe の Customer を作り、保存する（Customer の metadata に Cognito の `sub` を入れる）。Entitlement を書けるのはこの関数と Webhook と退会の Lambda だけ。
   - 月額は `mode: subscription`、3か月パックは `mode: payment` で Checkout Session を作る。`client_reference_id` に Cognito の `sub`。
   - **埋め込みフォーム**（アプリの画面の中に Stripe の支払いフォームを表示する方式）にする。Checkout Studio で決めた次の値をそのまま使う（`docs/stripe/checkout-studio.md`）。

     | パラメーター | 値 |
     | --- | --- |
     | `ui_mode` | `form` |
     | `billing_address_collection` | `auto` |
     | `phone_number_collection` | `{ enabled: false }` |
     | `automatic_tax` | `{ enabled: false }` |
     | `submit_type` | `auto` |
     | `integration_identifier` | `custom_embedded_web_0001` |
     | `payment_method_collection` | `always`（**月額プランのときだけ**付ける） |

   - `line_items` は、`lookup_key`（`monthly_500` / `pass_90d_1200`）で探した Price を数量1で入れる。
   - 支払いが終わったあとの戻り先（`return_url`）は `/pricing/success`。指定の仕方は、実装時に使う API バージョンのリファレンスで確認する。
   - 画面には Checkout Session の `client_secret` だけを返す（URL へは移動しない）。
3. 料金ページ（`/pricing`）で支払いフォームを表示する。
   - Stripe.js は `https://js.stripe.com/dahlia/stripe.js` から直接読み込む（カード情報の安全基準〈PCI DSS〉のため、npm でまとめたり自分のサーバーに置いたりしない）。
   - 公開鍵（publishable key、`pk_test_…`）で初期化し、`stripe.initCheckoutFormSdk({ clientSecret, appearance })` → `checkout.createForm({ layout: "expanded" })` → `form.mount(...)` の順でフォームを表示する。`checkout.loadActions()` で得た `confirm` を、フォームの `confirm` イベントで呼ぶ。
   - 公開鍵は秘密ではない（ブラウザに渡すための鍵）ので、環境変数 `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` で渡してよい。秘密鍵（`sk_…`）は Lambda だけが `secret()` で受け取り、画面側には絶対に渡さない。
   - フォームの見た目（appearance）は Checkout Studio の設定（`docs/stripe/checkout-studio.md`）を使う。アプリの色に合わせて変えるときは M5 で開発者に確認する。
   - カード番号などはフォーム（Stripe の iframe の中）に入力されるので、アプリのサーバーにも DB にも届かない。
4. 支払いのあとに表示する画面（`/pricing/success`）では「反映まで少し時間がかかることがあります」と表示し、Entitlement が更新されるまで数秒おきに確認する。**権利の付与は Webhook でだけ行う**（フォームの完了や戻り先 URL を開いただけで有料にしない。画面側の「支払いが終わった」という知らせは改ざんできるため）。

### 4-2. Webhook（Lambda `stripeWebhook`、Function URL）

1. 署名を検証する。失敗したら 400 を返して何もしない。
2. `ProcessedStripeEvent` にイベントIDがあれば、処理済みとして 200 を返す（冪等性）。
   - ただし、これは同じ通知を何度も処理しないための目印にすぎない。同じ通知がほぼ同時に2回届くと、両方とも「未処理」に見える。状態を取り直して書く処理（下の3）なら2回行っても結果は同じだが、パックの延長は期限に足していく処理なので、2回行うと2回分延びてしまう。そのため、パックの延長は 4-2-1 の方法で防ぐ。
3. イベントは**届く順番が保証されない**ので、イベントの中身をそのまま書き込まない。イベントから Customer ID を取り出し、Entitlement を `stripeCustomerId` の GSI で探し（見つからなければ Customer の metadata の `sub`）、**Stripe から最新の状態を取得し直して**書き込む（パックの延長だけは例外。4-2-1）。
   - **退会した人の Customer**（Stripe から取り直した metadata に `kamokub_deleted_at` がある）の通知は、月額・3か月パックのどちらも権利を書かずに処理済みとして 200 を返す（GSI で Entitlement が見つかっても同じ。退会の途中で届いた解約の通知で、消した Entitlement を作り直さないため）。判定は `shared/billing.ts` の `isDeletedCustomer`。
   - Entitlement への書き込み（月額・3か月パックとも）は、いつも「まだあること」（`attribute_exists(id)`）を条件にする。正しい申し込みでは createCheckoutSession の `ensureCustomer` がフォームより先に Entitlement を作るので、この条件で正しい購入が止まることはない。印を確かめた直後に退会で消された場合は 500 にして（パックの延長も、やり直しの対象にせずすぐ失敗にする。`_lib/pass-extension.ts`）、再送時に上の判定で見送る。
   - 最後の守り：退会した人の Customer の subscription の通知では、Stripe から取り直して、まだ生きている subscription（`shared/account-deletion.ts` の `shouldCancelSubscription` が true）があれば即時に解約し、`console.error` で知らせる。退会後に届いた3か月パックの支払い（`mode=payment`）は、権利を付けずに `console.error` で知らせる（ログは Customer ID と Checkout Session ID だけ）。返金は自動でせず、開発者が判断する。
4. イベントごとの処理：

| イベント | 処理 |
| --- | --- |
| `checkout.session.completed` | `mode: payment`（3か月パック）で支払い済みなら `passExpiresAt` を延ばす（4-2-1 の方法で、同じ Checkout Session で2回延ばさない）。`mode: subscription` なら subscription を取得し直して反映 |
| `customer.subscription.created` / `updated` | subscription を取得し直し、`subscriptionId`、`subscriptionStatus`、`currentPeriodEnd`、`cancelAtPeriodEnd` を更新 |
| `customer.subscription.deleted` | subscription を取得し直して反映（`canceled`） |
| `invoice.payment_failed` | 状態の更新は subscription イベントに任せ、ログだけ残す |

5. 処理したイベントIDを保存して 200 を返す。途中で失敗したときは保存せずに 500 を返し、Stripe の再送でやり直してもらう。

#### 4-2-1. 3か月パックの延長（二重延長の防止）

DynamoDB のトランザクション（複数の書き込みを「全部成功」か「全部失敗」のどちらかにする仕組み）と、条件つき書き込みを使う。

1. Checkout Session を Stripe から取得し直し、`mode: payment` かつ `payment_status: paid` であることを確かめる。
2. Entitlement を読み、`extendPass(今の passExpiresAt, 支払い時刻)` で新しい期限を計算する。支払い時刻にはイベントの `created` を使う（Webhook が遅れて届いても、利用者が損をしないように）。
3. 次の2つを1つのトランザクションで書く。
   - `PassPurchase` に、Checkout Session の ID を `id` として追加する。条件：同じ `id` がまだないこと（`attribute_not_exists(id)`）
   - Entitlement の `passExpiresAt` を新しい期限に更新する。条件：`passExpiresAt` が手順2で読んだ値のままであること（読んでから書くまでの間に、別の処理が期限を変えていないことの確認。初回は「`passExpiresAt` がまだないこと」）
4. 結果ごとの対応：
   - 成功 → 延長が完了。
   - `PassPurchase` の条件で失敗 → この支払いは処理済み。何もせずに 200 を返す。
   - Entitlement の条件で失敗 → 別の支払い（追加購入）の処理と重なった。手順2からやり直す（3回まで。それでも失敗したら 500 を返して、Stripe の再送に任せる）。
5. Webhook の Lambda には、`Entitlement` と `PassPurchase` のテーブルへの書き込み権限を付ける。

`PassPurchase` は購入の記録にもなる（いつ支払い、期限をいつからいつまで延ばしたか）。

### 4-3. 解約・支払い方法の変更

- マイページの「プランの管理」から Lambda `createPortalSession()` で Stripe Customer Portal を開く。解約・カード変更・領収書は Portal に任せる。
- Portal の設定（解約は期間末、プラン変更なし）は Stripe ダッシュボードで開発者が行う。手順は `docs/stripe/portal-setup.md`。
- M4 の間は、「プランの管理」の入口を `/pricing` に置く（マイページは M9。開発者の了承済み）。

### 4-4. 3か月パックの期限のお知らせ

- 毎日 9:00（Asia/Tokyo）に EventBridge Scheduler で Lambda を起動。
- `passExpiresAt` が7日後の人と、昨日切れた人に SES でメール（延長するか、月額に切り替えるかを案内）。
- 月額プランが有効な人には送らない。
- Entitlement にメールアドレスは持たないので、対象者の `sub` から Cognito の `AdminGetUser` でメールアドレスを取得する（この Lambda に Cognito の読み取り権限だけを付ける）。対象者は Entitlement を走査して探す（利用者が少ないうちはこれで十分。増えたら `passExpiresAt` の GSI を検討）。
- M4 の時点では独自ドメインがないため、開発者が SES で自分のメールアドレスを送信元として検証し、検証済みのアドレスにだけ送って確認する。
- 送信元のアドレスは秘密の値 `NOTICE_FROM_EMAIL` で渡す（個人のアドレスをリポジトリに書かないため）。M7 で独自ドメインのアドレスに替える。
- 起動は Amplify の `defineFunction` の `schedule`（`{ cron: "0 9 * * ? *", timezone: "Asia/Tokyo" }`）。裏側で EventBridge Scheduler が作られる。
- 手で確かめるときは、Lambda に `{ "now": "<ISO 形式の時刻>" }` を渡して「今」をずらして動かせる。

## 5. テスト

- `shared/entitlement.ts`：期限の境目、`past_due`、パックの延長（`extendPass`：期限内の追加購入、期限切れのあと、初回）、パックと月額の両方。
- パックの二重延長：同じ Checkout Session の `checkout.session.completed` を同時に2回処理しても、期限が90日しか延びない（sandbox の DynamoDB で確認）。2つの別の購入を同時に処理したときは、180日延びる。
- Webhook：署名なし／不正署名は拒否、同じイベント2回で結果が変わらない、各イベントで Entitlement が正しく変わる（Stripe CLI の `stripe trigger` で確認）。
- 「権利のない利用者が `getSet` / `startSession` / `submitAttempt` で有料セットの本文・解説を取れない」ことのテスト。
- イベントの順番が入れ替わっても最終的な状態が正しいことのテスト（Stripe の取得をモックにして確認）。

## 6. 実装で決めたこと（M4、2026-11-09）

- **SDK**：`stripe@22.0.2` に固定（API バージョン `2026-03-25.dahlia` に合う最後の版。23.x は `2026-10-28.endive` 用）。
- **サブスクリプションの反映**：通知のたびに、その Customer のサブスクリプションを `status: "all"` ですべて取り直し、有効なもの（active・trialing）を優先して1つ選ぶ（`shared/billing.ts` の `pickSubscription`）。1人に解約済みの古いものと新しいものがあるとき、古いものの通知で上書きしないため。期間末の解約は `cancel_at_period_end` か `cancel_at` のどちらかで表されるので、両方を見る。
- **月額の二重申し込み**：月額プランが有効な人の `createCheckoutSession(monthly)` は断る。
- **Customer の作成**：冪等キー（`kamokub-customer-<sub>`）と、Entitlement への条件つき書き込みで、同時に呼ばれても1人1つにする。
- **戻り先の URL**：画面から届いた origin は、環境ごとに許可した一覧（`APP_ORIGINS`。sandbox は `http://localhost:3000`、ブランチは `https://<ブランチ>.<アプリID>.amplifyapp.com`）にあるときだけ使う（オープンリダイレクトの防止）。M7 で独自ドメインを足す。
- **パックの延長**：4-2-1 のトランザクションに加えて、DynamoDB が同時の書き込みを「ぶつかった」（`TransactionConflict`）として取り消したときも、少し間をおいて読み直してやり直す（最大5回）。統合テストで見つけた（`amplify/functions/_lib/pass-extension.ts`）。
- **`checkout.session.async_payment_succeeded`** も受け取る（支払いが後から完了する方法のため。カードでは使われない）。
- **Webhook の署名シークレット**：`scripts/stripe-setup.ts` が Webhook を登録したときに、SSM（Amplify の秘密）に直接保存する（画面に出さない）。秘密の値の書き込みは開発者が実行する。
- **Stripe CLI**：テストモード（sandbox）に切り替えて使う（`stripe switch`）。本番（live）では何も実行しない。
