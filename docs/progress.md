# 進捗

Claude Code は、マイルストーンを終えるたびにここを更新する（チェック、日付、残った課題）。
詳しい範囲と完了条件は `docs/spec/08-roadmap.md`。

## 最初の公開（MVP）

- [x] 環境構築・Next.js プロジェクト作成・既存データの変換（手作業＋チャットで実施）
- [x] M0 土台づくり（テスト環境、shared/、既存135問の取り込み、形式チェック）… 2026-11-08
- [x] M0.5 問題の表示（表示部品、プレビュー画面、日本語のレイアウト）… 2026-11-08
- [x] M1 CBT 演習（ローカルのデータで学校用アプリの機能を再現）… 2026-11-08
- [x] M1.5 SNS で1日1問の自動配信（配信専用の問題、問題ページ、画像、自動投稿）… X の分は完了（sandbox での試し投稿は 2026-11-15 に確認済み〈投稿 ID 2121784505749164247、2回目は already〉。11-15 から本番が毎朝 7:30 に自動で投稿。下の 2026-11-15）。インスタグラムは後回し（開発者の決定）
- [x] M2 バックエンドと認証 … 2026-11-08（新規登録の手動確認と、Amplify Hosting の dev ブランチへの試しのデプロイも済み）
- [x] M3 3つの出題モード … 2026-11-08
- [x] M4 課金 … 2026-11-09
- [x] M5 本番画面の仕上げ … 2026-11-10 完了（開発者が画面を確認して OK）
- [x] M6 法務・退会・バックアップ … 2026-11-10 完了（sandbox で結合テストと E2E、dev でゲストの E2E が通過。dev での退会を開発者が確認。PITR は main をつなぐ M7 で確認）
- [x] M7 ドメイン・メール・予算 … 2026-11-12 完了（2026-11-11 にいったん完了としたが、本番の Webhook の不具合を直して確かめ直した。下のメモ）。ドメイン・SES・予算・PITR は済み
- [x] M8 問題プールを200問にする … 2026-11-12 完了（200問すべて reviewed、模擬試験10・練習30。sandbox・dev・本番に投入し、本番の画面でゲストの E2E が通過。下のメモ）
- [x] 公開前チェック … 2026-11-14 完了（公開）

## 公開後

- [x] M9 マイページ … 2026-11-09（公開前に前倒し。受験日カウントダウンも M11 から前倒し）
- [x] M10 誤り報告・評価 … 2026-11-14 完了（sandbox で結合テスト・E2E、dev で通知メール、本番に反映してゲストの E2E 45本が通過。下のメモ）
- [x] M11 カウントダウン・連続日数・今日の1問・トレース表 … 2026-11-22 完了（連続学習日数は 2026-11-17、トレース表つき解説は 11-22 の main ジョブ27、今日のおすすめ問題は 11-22 の main ジョブ28 で本番へ。本番でログインしての表示は開発者が手で確かめる）
- [x] M12 SNS シェア — 2026-11-23 に実装し、本番に反映（main ジョブ30）。開発者が本番で確認して完了（2026-11-23）
- [ ] ~~M13 PWA~~（2026-11-23 開発者の決定で取りやめ。PC で操作する前提のため）
- [ ] ~~M14 X 自動配信~~（M1.5 に移動）
- [x] M15 学習日記 … 2026-11-23 完了（本番に反映〈2026-11-21 main ジョブ26〉。本番の PITR・Lambda の環境変数を確認〈2026-11-22〉。本番でログインしての手の確認も開発者が済ませた〈2026-11-23〉）

## 開発者の手作業

- [x] 個人 AWS アカウント、MFA、IAM Identity Center、AWS CLI
- [x] 予算アラート（月 20 USD）とコスト異常検出（2026-11-10。予算「kamokub-app-monthly」。コスト異常検出はアカウントに既存）
- [x] `2026_ymg_fe` リポジトリを非公開にする（2026-11-14）
- [x] Stripe アカウント作成・本人確認・口座登録・テストキー発行（2026-11-09：アカウント作成とテストキー。2026-11-12：本番利用の申請が通り、本番モードへ切り替え）
- [x] ドメイン購入（study-shiken.com、2026-11-09）
- [x] SES 本番利用申請（承認済み）
- [ ] X・インスタグラムの配信用アカウントと API の準備（`docs/sns/account-setup.md`。M1.5 の前に）
- [x] AWS のログインのし直し（`aws login`）
- [x] 就業規則の確認（2026-11-14）

## 残っている課題・メモ

- M0（2026-11-08）
  - 既存135問は全問 `subCategory: "unclassified"`（未分類）。M8 で1問ずつ付ける（`content:check` が警告を出す）。
  - 難易度の分布は 1＝61、2＝73、3＝1。目標（30%・50%・20%＝60・100・40）に近づけるには、新規65問のうち約39問を難易度3にする必要がある（M8 の配分表で相談）。
  - vitest 5 の要求に合わせて `@types/node` を ^20 から ^24 に上げた。手元の Node.js は v26。Lambda の Node.js のバージョンは M2 で確認して合わせる。
  - npm が esbuild のインストール時スクリプトを止めたという警告が出るが、tsx・vitest は動いている。
- 作業場所（2026-11-08）
  - Dropbox の中に置くと、作ったファイルがすぐ「オンライン専用」にされ、読み込み（git・開発サーバー）が止まるため、`~/dev/kamokub-app` に戻した。Dropbox の `fe-kamokub-app` は使わない。
- 料金の変更（2026-11-08、開発者の決定）
  - 月額プラン 300円 → 500円、3か月パック 800円 → 1,200円（どちらも税込）。`04-billing.md`・`07-legal.md`・`docs/stripe/checkout-studio.md` に反映し、Stripe の `lookup_key` を `monthly_500` / `pass_90d_1200` に変えた。
  - 企画担当のスキル `kamokub-product` を追加（月の収益目標5万円と、必要な人数の概算）。
- M0.5（2026-11-08）
  - `next.config.ts` の Turbopack の設定が `.module.css` にも Tailwind の処理をかけていて、CSS Modules のクラス名が空になっていた。`.module.css` を除く条件を追加した。
  - 本番（`next start`）で `/preview` が 404 になること、ビルド結果に解説の文が含まれないことを確認した。
  - 表の見た目はスマホ幅だと横スクロールになる。全体のデザインの調整は M5 で行う。
  - 等幅フォントは学校用アプリと同じ指定のまま（Mac には BIZ UDゴシックなどが入っていないため、標準の等幅フォントになる）。
- M1（2026-11-08）
  - 画面：`/mock`（セット一覧。M1 の間は12セットすべてを、お試し・5問ミニ・本番形式に分けて並べる。M3 で `/mock` と `/practice` に分ける）、`/sets/[setId]`（開始画面）、`/exam/[sessionId]`（解答画面）、`/result/guest`（結果画面）。
  - 保存：解答中のセッション・前回の結果・文字の大きさは localStorage、採点結果（正解・解説を含む）は sessionStorage（`src/lib/guest-storage.ts`）。解答中のセッションは同時に1つだけ。
  - 「中断」は、途中の解答を保存したままセット一覧に戻る（開始画面から再開できる。中断中も時間は進む）。仕様に細かい決まりがなかったため、この動きにした。
  - Playwright（`tests/e2e/exam.spec.ts`）で完了条件を確認：通しの流れ、時間切れの自動提出（画面を開いているときと、閉じている間に切れたとき）、開き直したときの解答と残り時間の復元、提出前の HTML・通信に「出題のねらい」が含まれないこと、ページ離脱の確認、375px での操作。
  - zod を画面・Server Action で使うようになったので、devDependencies から dependencies に移した。
  - 細かい分野の表示名 `SUB_CATEGORY_LABELS` を `shared/types/question.ts` に追加した（結果画面の分野別の表）。今は全問「未分類」と表示される（M8 で分類する）。
  - 存在しないセット（`/sets/nope`）は 404 の画面になるが、表示を流しながら送る方式（ストリーミング）のため、状態コードは 200 になる（`noindex` は付く）。
  - 締め切りの猶予と、時間を過ぎて届いた提出の扱い（02-data-model.md 2-7）は、サーバーで締め切りを管理する M2 で行う。M1 は画面側の時間切れの自動提出だけ。
  - 解答を「未解答」に戻す操作はない（選び直しはできる）。必要なら M5 で相談。→ M5 で追加（もう一度押すと未解答に戻る）。
  - スマホ幅では、プログラムの長い行は横にスクロールして読む（M0.5 の設定のまま）。見た目の調整は M5。
- M2 の最初の確認（2026-11-08）… **止めて開発者に報告**（要確認事項 Q6）
  - `@aws-amplify/adapter-nextjs` 1.8.1：peerDependencies が `next >=13.5.0 <17.0.0` で、Next.js 16 に対応している。
  - Amplify Hosting：公式の対応表（Amplify support for Next.js）は「Next.js 15 まで」。Next.js 16 の記載はない。非対応の機能に「Next.js streaming」「On-Demand ISR」「Edge」がある。このアプリは Cache Components（Suspense で後から流し込む部分あり）を使っている。
  - Lambda の Node.js：正式版は `nodejs24.x`（2028-04-30 まで）と `nodejs22.x`。`nodejs26.x` はプレビュー（本番には使わないよう案内あり。正式版は 2026年11月の予定）。手元は v26 なので、Lambda は Node.js 24 にし、型の確認は `@types/node` ^24 のままにする。
  - AWS CLI のログインが期限切れ。sandbox の起動の前に、開発者が `aws login` を実行する。
  - 開発者の決定：まず M1 の画面を Amplify Hosting に試しにデプロイして動くか確かめる（案 A）。M2 はそれと並行して進める。
- M2（2026-11-08）
  - バックエンド：auth（メール＋パスワード、確認コード、admin グループ）、data（02-data-model.md の全モデル。本人のデータは userId＝sub で本人だけ読める。書き込みは Lambda のみ＝mutations を作らない。Question・QuestionKey は API なし）、Lambda 5つ（getSet / startSession / saveSession / submitAttempt / submitGuestAttempt、Node.js 24）。関数ごとに必要なテーブルだけ権限を付けた（backend.ts）。
  - sandbox：東京リージョンに CDK の bootstrap を実施（開発者の了承済み）。`npx ampx sandbox --once` で作成（約6分）。`npm run seed` で 135問・12セットを投入。
  - 無料セット：M3 までの仮のセットのうち、お試し（sample-01）と本番形式 第1回（full-01）を無料にした（開発者の決定。shared/legacy-sets.ts）。5問ミニテストと本番形式 第2〜5回は有料。
  - 画面：ログイン画面（Amplify UI を日本語で）、ヘッダーのログイン状態とログアウト、ログイン中は解答をサーバーに途中保存（1件ずつ順番に送る）、結果は Attempt・AnswerHistory に保存して /result/<受験ID> で表示。M1 の Server Action は削除。
  - テスト：単体テスト 89本、認可のテスト 12本（`npm run test:authz`。他人のデータ、Question・QuestionKey の直接読み取り、ゲスト・無料会員の有料セット、締め切り後の提出、2回目の提出）、E2E 11本（ゲストとログインユーザーの通し）。
  - 仕様に足したもの：ExamSession に `minutes`・`current`、Attempt に `late`（02-data-model.md に反映）。
  - あとのマイルストーンに回したもの：UserStats の更新（連続日数。M11）、シェア用の署名つきトークン（M12）、解説を見直す getReview（M9。今は提出したタブでだけ解説を表示し、別のタブでは記録だけ）、UserSettings の本人の書き込み（M9）、Report・Rating の書き込み（M10）、TTL と PITR の設定（M6・M12）、サーバー側でのログイン状態の利用（createServerRunner。必要になったとき）。
  - Amplify の Cognito は、標準のメール送信（1日50通まで）を使っている。本番の前に SES に切り替える（M7）。
  - テスト用の利用者（kamokub-test-a/p/b/e2e@example.com）は、sandbox の Cognito に管理者の操作で作っている（tests/integration/test-users.ts）。
- M3（2026-11-08）
  - セット：`npm run content:build-sets` で、プールから模擬試験と練習を組み、`content/sets/sets.json` に保存する（組み方とルールは `shared/set-builder.ts`）。135問なので、模擬試験は6セット（どの模試にも入らない問題が15問）、練習は30セット。M8 で200問になったら作り直す（模擬試験10セット）。
  - 無料：模擬試験 第1回と練習 第1〜3回。どの20問が無料になるかは組み方で決まり、M2 までの仮のセット（お試し＋本番形式 第1回）とは変わった。
  - 練習の第4〜30回は、135問だと無料の練習で使った15問をもう一度使う必要がある。同じ中身のセットができないよう、使い回す問題は別々のセットに散らし、「どの2つの練習も重なりは1問まで」をルールに加えた（`checkSets`）。
  - 練習の標準の試験時間は「制限なし」（`ExamSet.minutes` を空にできるようにした）。開始画面で時間を選ぶこともできる。
  - `content:check` が `sets.json` も構成ルールで確かめる。`npm run seed` は `sets.json` にないセット（古い12セット）を DB から消す。
  - 1問ずつモードの対象はプール全体（要確認事項 Q4。開発者の決定）。画面 `/single` の中に「間違えた問題を解き直す」のタブを置いた。問題は10問ずつ受け取り、解き終えたら、解いた結果を反映した順番で次の10問を受け取る。
  - 「克服済み」は、`submitSingle`（1問ずつ・解き直し）で正解したときに付く。模擬試験・練習で正解したときは付けていない（仕様どおり）。
  - Lambda を3つ追加（`getQuestions`・`submitSingle`・`getRetryQuestions`）。有料会員かどうかは各 Lambda の最初で確かめる（`amplify/functions/_lib/premium.ts`）。
  - IAM：`grantReadData` では GSI への Query の権限が付かないため、AnswerHistory を検索する3つの Lambda にだけ、索引 `answerHistoriesByUserIdAndAnsweredAt` への `dynamodb:Query` を付けた（開発者の了承済み）。
  - セット一覧の「前回の得点」と開始画面の「前回の結果」は、ログイン中は DB（Attempt）から、ゲストはこのブラウザから表示する。Attempt の一覧は今は全件を読む（件数が増えたら M9 で索引を検討）。
  - テスト：単体テスト 127本（構成ルール・1問ずつの判断を追加）、認可のテスト 17本（1問ずつの3つの API がゲスト・無料会員に使えないこと、有料会員の絞り込みと克服済み）、E2E 16本（一覧・1問ずつ・375px）。
  - 料金ページ（/pricing）がまだないので、有料会員でない人への案内にはリンクを付けていない（M4 で足す）。
  - 連続学習日数（UserStats）の更新は、M2 と同じく M11 で行う。
- Amplify Hosting の試しのデプロイ（2026-11-08。旧・要確認事項 Q6）
  - アプリ `kamokub-app`（アプリID d2qyfr6ai85ouq）。つないでいるのは `dev` ブランチだけ（https://dev.d2qyfr6ai85ouq.amplifyapp.com）。最初に `main` がつながっていたが、ビルドが失敗していて本番用のバックエンドは作られていなかったので、開発者の決定で接続を外した。
  - 最初のビルドは `npm ci` がロックファイルとの食い違いで止まった（Amplify のパッケージの同梱の依存関係が原因。ロックファイルを作り直しても直らない）。`amplify.yml` を `npm install` に変えて成功。
  - Next.js 16 は動いた（ビルド、サーバー側の表示、Suspense の流し込み、/preview の 404）。公開された画面に対して、ゲストの E2E（tests/e2e/exam.spec.ts の7本）が通った。新規登録（確認コードのメール）は開発者が確認した。
  - dev のバックエンドに 135問・36セットを投入（`--target dev`。verified の問題も入れる。開発者の決定）。
  - 今後の作業は `dev` ブランチで行う。`main` は公開するとき（M7 ごろ）に合わせる。
- M4（2026-11-09）
  - Stripe（テストモード／sandbox、アカウント AkisawaStudy）：商品・価格2つ（`monthly_500`・`pass_90d_1200`）と Webhook を `npm run stripe:setup` で作成（何度実行しても同じ結果）。`stripe@22.0.2` に固定。
  - Lambda：`createCheckoutSession`（埋め込みフォーム `ui_mode: form`）、`createPortalSession`、`stripeWebhook`（Function URL）、`passExpiryNotice`（毎日 9:00 Asia/Tokyo、SES）。
  - 画面：`/pricing`（プラン・支払いフォーム・プランの管理）、`/pricing/success`（権利の反映を待つ）。有料会員でない人への案内から料金ページへのリンク。
  - 確認：開発者が手で月額・3か月パックを購入 → 有料、Portal で解約 → 「期間末に解約」になる。期限のお知らせのメール2通（7日前・期限切れ）が届いた。
  - 統合テスト（`tests/integration/billing.test.ts`、sandbox ＋ Stripe テストモード）：署名の確認、パックの二重延長の防止（同じ支払い3回同時 → 90日、別々の2つ同時 → 180日）、月額の申し込み・解約・通知の順番の入れ替わり・2回届く通知、テスト用の時計で期間末に無料に戻る。`npm run test:authz` で認可のテストと一緒に動く（23本）。
  - テストで見つけた不具合：パックの通知が同時に届くと DynamoDB が `TransactionConflict` で取り消し、500 になっていた → やり直すように修正。
  - 権限（開発者の了承済み）：Entitlement・AnswerHistory の索引への Query、Webhook の Entitlement・PassPurchase・ProcessedStripeEvent の読み書き、Cognito の AdminGetUser、SES の SendEmail（`identity/*` と `configuration-set/*`。SES に既定の設定セット `my-first-configuration-set` があるため）。
  - 秘密の値：sandbox は `STRIPE_SECRET_KEY`・`STRIPE_WEBHOOK_SECRET`・`NOTICE_FROM_EMAIL`。Amplify Hosting は全ブランチ共通（shared）に同じ3つ、公開鍵はアプリの環境変数 `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`。
  - 公開前チェックに足すこと：Amplify の Stripe の秘密は全ブランチ共通（shared）に**テストの鍵**で登録している。main（本番）をつなぐときは、main 専用に本番の鍵を登録し、`amplify/functions/_lib/stripe.ts` のテストの鍵だけを受け付ける確認を外す。公開鍵もアプリ全体の環境変数なので、main は本番の公開鍵にする。本番の Customer Portal の設定と Webhook の登録も行う。
  - 要確認事項 Q5（パック期間中の月額申し込み）は、仕様どおり「両方の権利をそのまま持つ」で実装（開発者の購入で、両方を持つ状態を確認）。
  - 名前とドメイン（Q1）：サイト「しけんスタディ」、アプリ「科目B模試」、ドメイン study-shiken.com（開発者が取得。SES は確認待ち。M7 で設定）。
- M9（2026-11-09。公開前に前倒し。開発者を含めた10人で分担）
  - 範囲：マイページ `/mypage`（受験日のカウントダウン、プランの状態と管理、受験の履歴、模擬試験の得点の推移〈SVG のグラフ、600点の線〉、細かい分野別・難易度別の正答率〈苦手の印〉、間違えた問題〈克服済みつき〉）、トップのカウントダウン、ヘッダーの「マイページ」、結果画面での過去の受験の見直し。
  - Lambda：`getReview`・`getMyStats`・`updateMySettings`。判断は `shared/my-stats.ts`（集計・見直しの範囲・カウントダウン・受験日の確認）。Attempt に索引（userId＋submittedAt）を追加。
  - 開発者の決定：無料会員の直近1回が有料セットなら、得点と正誤だけ（解説なし）。受験日のカウントダウンを前倒し。スマホ幅のヘッダーでは「ログイン中」を出さない。
  - 仕様の変更：UserSettings は本人が直接書くのではなく、Lambda `updateMySettings` だけが書く（ほかの人の sub で先に作られるおそれを防ぐ）。getMyStats を追加。
  - 権限（開発者の了承済み）：getReview（Attempt・AnswerHistory・ExamSet・Question・QuestionKey・Entitlement の読み取り、Attempt の userId 索引と AnswerHistory の attemptId 索引への Query）、getMyStats（QuestionKey 以外の読み取り、索引への Query）、updateMySettings（UserSettings の読み書き）。
  - テスト：単体テスト 182本、認可・課金・マイページのテスト 41本（他人の受験、無料会員の直近1回・有料セットは解説なし・それより前は不可、受験日の確認、UserSettings を直接書く API がないこと など）、E2E 23本。
  - 気になった点：E2E の「閉じて開き直すと、解答と残り時間が戻る」が、全部のテストを同時に動かしたときに1回だけ落ちた（単独では8回続けて通る。開発サーバーの組み立てと Lambda の起動が重なったときの待ち時間と思われる）。統合テストも、デプロイの直後の1回だけ4本落ちた（直後に2回続けて全部通った。原因は未確認）。続けて落ちるようなら調べる。
  - 見直し（getReview）は今の正解で採点し直すので、M8 で問題の正解を直すと、過去の得点と違って見えることがある。
- M5（2026-11-10。開発者を含めた10人で分担。完了条件の「開発者の画面の確認」待ち）
  - 名前を「しけんスタディ｜科目B模試」に置き換え（`src/lib/brand.ts`）。共通の部品（`src/components/ui/` の Button・Card・Notice・PageHeader）とデザインの決まり（`docs/design/guidelines.md`）を作り、全画面をそろえた。
  - 画面：ヘッダー（2段のロゴ）・フッター（法務ページは M6 まで「準備中」の文字だけ）・404、トップページ、セット一覧・開始画面、解答画面、結果画面、1問ずつ、料金、マイページ、ログイン。
  - 解答画面は、IPA の受験者向けチュートリアル（CBT-Solutions のページからリンク）の配置と機能の考え方を参考にした（上の帯・左に解答状況・中央に問題文と文字の大きさ・右に解答欄・下の帯に前へ／次へ。画像やロゴは使っていない）。本番にある「白黒反転」「欄の幅の変更」「もう一度押すと未回答に戻る」は仕様にないので入れていない（入れるかは開発者の判断）。
  - 文字の大きさを、ログイン中の人は UserSettings にも保存（`updateFontScale`。`src/lib/font-scale.ts` の useFontScale）。
  - アクセシビリティ：`@axe-core/playwright` で主な画面を自動で調べる E2E（`tests/e2e/a11y.spec.ts`）。キーボードだけの操作、375px で横にはみ出さないこと。緑（--color-ok）が文字の読みやすさの基準に届かなかったので #177a42 に濃くした。
  - そのほか：Stripe の支払いフォームを日本語で表示（`locale: "ja"`）。開始画面は準備が終わるまで試験時間を選べないようにした（準備中に選んだ値が消えて、E2E がたまに落ちていた原因の1つ）。
  - テスト：単体テスト 186本、認可・課金・マイページのテスト 47本、E2E 44本（a11y を含む）。
  - 開発サーバーが古い CSS を配り続けたことがあった（Turbopack のキャッシュ）。`.next/dev` を消して起動し直すと直る。
  - 開発者に確かめたいこと：(1) 解答画面を本番の CBT にどこまで近づけるか（上記の入れていない3つ）、(2) Stripe の支払いフォームの色（Checkout Studio の設定のまま。アプリの紺色に合わせるか）、(3) 無料会員のマイページで primary のボタンが2〜3個になることがある（どれを控えめにするか）。
  - ヘッダーの出題モード（模擬試験・練習・1問ずつ）の文字を大きく太くし、アイコン（SVG を直接書いたもの）を付けた（開発者の依頼）。
  - 法務ページ（特定商取引法の表記・利用規約・プライバシーポリシー）を前倒しで作成し、フッターからリンクした（開発者の依頼。M6 の範囲の一部。詳細は 07-legal.md の冒頭）。E2E：フッターから開けて【要記入】が残っていないこと、a11y の検査に3ページを追加（E2E 合計 54本）。
  - サイト名を「スタディしけん」に変更（2026-11-10 開発者。ドメイン study-shiken.com と同じ並び。`shared/brand.ts` の SITE_NAME）。
  - アプリ名を「基本情報技術者試験科目B模試」に変更（2026-11-10 開発者。`src/lib/brand.ts` の APP_NAME。スマホ幅ではロゴの文字を少し小さくした）。
  - 開発者の回答（2026-11-10）と反映：(1) 3つとも入れる → 白黒反転（CSS の invert ＋ hue-rotate で問題文と解答の欄を反転）、境目のドラッグ・← → キーで解答の欄の幅を変える（`src/components/exam/PaneResizer.tsx`）、もう一度押すと未解答に戻る（`shared/exam-session.ts` の toggleAnswer）。白黒反転と幅は localStorage に保存（`src/lib/exam-display.ts`）。(2) Stripe の支払いフォームの色をアプリの色（紺・赤・緑・文字の色）に合わせた。(3) 無料会員のマイページの「料金プランを見る」を secondary（控えめ）にした。テスト：単体 197本（+11）、E2E の解答画面 10本（+3）。
  - 見つけた問題データの課題（M8 で直す）：解答群がア〜エなのに optionCount が5の問題がある。問題文の表の先頭の見出しのセルが空（読み上げの課題。axe の minor）。
- M6（2026-11-10。実装済み・デプロイと結合テスト待ち。完了のチェックはまとめ役が確認後に付ける）
  - 退会：mutation `deleteAccount`（`amplify/functions/delete-account/`、`amplify/functions/_lib/user-data-db.ts`、`shared/account-deletion.ts`）。手順：Stripe の Customer に印（metadata `kamokub_deleted_at`）→ subscription を Stripe から取り直して即時解約 → `ExamSession`・`Attempt`・`AnswerHistory`・`Rating`・`PassPurchase` を userId 索引で削除 → `Report` は userId を `"deleted"` に置き換え（comment は残る）→ `UserSettings`・`UserStats`・`Entitlement` を削除 → 最後に Cognito の AdminDeleteUser。冪等（途中で失敗しても、呼び直せば残りが進む）。詳細は 05-operations.md 5章。
  - 索引の追加：`ExamSession`・`Rating`・`Report`・`PassPurchase` に userId の GSI（`PassPurchase` は `queryField(null)` で画面向けの API を作らない）。
  - Webhook：退会の印がある Customer の通知は、権利を書かずに 200（04-billing.md 4-2 の 3）。
  - PITR：本番（main）のすべてのテーブルだけで有効（開発者の決定。sandbox・dev は投入スクリプトで戻せる、費用。05-operations.md 4章）。
  - 権限（2026-11-10 開発者の了承）：deleteAccount に、本人のデータのテーブルの読み書き、userId 索引への Query、Cognito の AdminDeleteUser、Stripe の秘密の値。
  - 画面：マイページの一番下に「退会の手続きへ」→ `/mypage/delete`（注意の表示、「上の内容を理解しました」のチェック →「退会する」。開発者の決定）→ `/account-deleted`。ブラウザの `kamokub:` で始まる保存データも消してログアウトする。
  - 法務の表示：料金ページに「解約・返金について」の要約と、利用規約・特定商取引法の表記へのリンク（`src/components/legal/PurchaseTerms.tsx`）。新規登録に「利用規約とプライバシーポリシーに同意して登録」（`SignUpConsent.tsx`。表示だけで、チェックで必須にはしていない）。
  - テスト：`shared/account-deletion.test.ts`、`shared/billing.test.ts` に退会の印の判定、`tests/integration/delete-account.test.ts`、`tests/e2e/account-delete.spec.ts`・`legal.spec.ts`、`a11y.spec.ts` に `/mypage/delete` を追加。
  - sandbox へのデプロイ（2026-11-10）：最初は `shared/brand` の名前が見つからずに止まった。`amplify/` は `"type": "module"`（ESM）なのに `shared/` には指定がなく、Amplify に同梱の tsx（4.19.4）が `shared/*.ts` を CommonJS に変えていたため（`amplify/backend.ts` が読む `shared/account-deletion` も同じ）。`shared/package.json` に `"type": "module"` を置いて解決。
  - テスト（sandbox）：単体 230本、結合（認可・課金・マイページ・退会）60本、E2E 60本がすべて通過。E2E の `legal.spec.ts` は、法務のリンクが新しいタブで開くことと、同意のチェックがないと「アカウントを作る」が押せないこと（Q8 の決定）に合わせて直した。
  - dev ブランチへの最初のデプロイ（2026-11-10）は Cognito の設定で失敗した。M7 で前倒しした確認コードのメールの送信元を、Amplify が「メールアドレス単位の SES の ID」（identity/noreply@study-shiken.com）として Cognito に渡すが、SES で確認しているのはドメイン単位の ID だけだったため。`backend.ts` で SourceArn をドメインの ID（identity/study-shiken.com）に上書きして解決（sandbox で確認済み）。
  - dev へのデプロイは成功（2026-11-10。Cognito の送信元の修正のあと）。dev で新規登録し、確認コードのメールが noreply@study-shiken.com（SES）から届くことを開発者が確認。
  - 公開された dev の画面に、ゲストの E2E 43本（解答画面・一覧・法務ページ・a11y・キーボード操作）を当てて全部通過。`playwright.config.ts` は環境変数 `E2E_BASE_URL` で接続先を変えられるようにした（ログインを使うテストは sandbox の Cognito に利用者を作るので、公開された画面には当てない）。
  - PITR は本番（main）のテーブルだけで有効にする作りなので、main をつなぐとき（M7）に確かめる。
  - dev での退会を開発者が確認（2026-11-10）：マイページから退会 → 完了画面とログアウト → 同じメールアドレスとパスワードでログインできない。M6 完了。
  - 開発者の決定（2026-11-10。要確認事項 Q7〜Q9）：退会後も Report の comment は本人と結びつかない形で残す（プライバシーポリシーに明記）、新規登録の同意はチェックボックスで必須、退会では Customer の続いている subscription を全部解約する。3つとも実装と仕様書に反映済み。
- 既存135問の Python による再検証（2026-11-10。開発者の指示。50人で分担）
  - 方法：解く役36人（1人3〜5問）が正解を見ずに問題文だけを読み、`tools/verify/pseudo.py` の `Array`・`Array2D`（要素番号は1から。範囲の外はエラー）で擬似言語を Python に書き直して、誤りの選択肢も含めて全部を実行した。別の確かめる役14人（1バッチ1人）が、書き直しの誤りと、誤りの選択肢がたまたま正解に見えないか（意地の悪い入力を足して）を確かめた。照合は `compare.py` だけが正解ファイルを読んで行った。
  - 結果：**135問すべてで、実行の結果が正解と一致**（条件を満たす選択肢がちょうど1つで、正解と同じ）。不一致は0問。
  - `compare.py` の合格は91問。要確認の44問は、答えは正解と一致しているが、問題文にあいまいな点の指摘があるもの（`content/verify/<バッチ名>/report.md`）。とくに、読み方によって答えが変わりうるという指摘：sec-0002、sec-0010、sec-0011、sec-0019、sec-0023。そのほか、問われていない注記（alg-0042 の α）、説明の不足（alg-0055）、0から数える配列（alg-0108。問題文に明記あり）など。
  - 解答群の記号（ア〜エ）が本文のデータにないという指摘は、画面の部品が記号を付ける作りなので除いた（answers.json から除き、元の申告は workflow.json に残した）。
  - 問題文の修正（2026-11-10。開発者の指示）：要確認の44問のうち、読み方で答えが変わりうるものと、問題文に不足・余分があるもの10問を直した（sec-0002・0010・0011・0019・0023・0024、alg-0019・0042・0045・0055。正解の記号は変えていない）。残りの34問の指摘は「意味は一つに決まる」「答えに影響しない」「誤りの選択肢が例だけではたまたま通る（誤りの選択肢として妥当）」などで、直していない。
  - 直した10問はバッチ `batch-20261110-01` として、正解を見ない別の検証役2人が再検証した。途中で出た新しい指摘（alg-0045 の負の数の切り捨て、sec-0002 の行動の順）も直して確かめ直し、**10問とも合格**（`compare.py --set-status` で verified に戻した）。sandbox に投入し直し済み。
  - `compare.py` は、バッチの一覧を `questionIds`（scripts/lib/batch.ts の決まり）と `ids`（legacy-* のバッチ）の両方で読めるようにした。legacy-* のバッチ名は `content:review` の名前の決まり（batch-年月日-連番）に合わないので、reviewed にするときは別の形で行う必要がある。
  - 残りの34問も修正（2026-11-10。開発者の指示）：問題文に書き足して直したのは14問（alg-0028・0047・0059・0071・0082・0101・0108、sec-0003・0005・0009・0015・0021・0026 など。正解の記号は変えていない。確かめた Python は content/questions/work/）。そのほかの指摘は、問題の不備ではなく検証の道具・手順の側の課題だったので、`pseudo.py` に `remove_last`・`remove_first`（末尾・先頭の要素の削除）と `base`（問題文が0から始まると決めた配列）を足し、検証のスキルに「ambiguities に書かないこと」（解答群の記号・選択肢の数・IPA の記述形式・誤りの選択肢が例だけではたまたま通ること など）を書いた。
  - 34問を正解を見ない検証役4人がバッチ `batch-20261110-02`〜`05` として解き直し、途中の指摘2件（alg-0071 の文、alg-0108 の配列の初期化の書き方）も直して、**34問とも合格**。
  - これで既存135問は、すべて Python の実行で正解と一致し、あいまいな点の指摘も残っていない（status は全問 verified。reviewed にするのは開発者のレビューの後）。
  - 開発者のレビュー：legacy-* の14バッチを単位にする（開発者の了承 2026-11-10）。`scripts/lib/batch.ts` がバッチ名 `legacy-(alg|sec)-NN` と説明の `note` を受け付けるようにし、legacy-* のバッチファイルを `questionIds` にそろえた。チェック表 `docs/review/legacy-review.md`：問題文・解説を実際に変えた23問は全問、ほかは1バッチ2〜3問の抜き取り（合計65問）。見終わったバッチから `npm run content:review -- legacy-alg-01` のように実行する。
  - 作業中に、確かめるつもりで `content:review -- legacy-alg-01 --help` を実行し、知らないオプションが無視されて本当に reviewed になってしまった（すぐ verified に戻した。コミット・投入の前）。そこで `--dry-run`（変わる問題を表示するだけ）を足し、知らないオプションが付いていたら何も書き換えずに止めるようにした（`parseReviewArgs`。単体テストあり）。
  - 開発者のレビューが終了（2026-11-10）。14バッチを `content:review` で reviewed にし、135問すべてが reviewed（本番に投入できる状態）。sandbox と dev に投入し直した。
- M7（2026-11-10。開発者の決定：URL は試験ごとのサブドメイン〈B 案〉、main を今つなぐ、公開まではアクセス制限）
  - 予算アラート「kamokub-app-monthly」（月 20 USD。このアプリのサービスだけ。実績 80%・予測 100% で開発者のメールへ）を `scripts/aws-budget.sh` で作成。bash 3.2 で全角の文字の直前の変数が読めない不具合を直した。
  - main ブランチを Amplify Hosting につないだ（ステージ PRODUCTION、自動ビルド、アクセス制限〈Basic 認証。ユーザー名 kamokub〉）。本番のバックエンドができ、PITR は main の15テーブルすべてで ENABLED（sandbox・dev は DISABLED）。
  - 独自ドメイン：`fe.study-shiken.com` だけを main につないだ（ルートの study-shiken.com は将来の試験の一覧のために空けている。1つのドメインを複数の Amplify アプリで分けられるかは公式ドキュメントで確かめられなかったため）。Route 53 のレコードは Amplify が自動で作成。証明書は Amplify のマネージド（*.fe.study-shiken.com、Amazon 発行）。http は 301 で https へ。
  - `shared/brand.ts` に `SITE_ORIGIN`。main の `APP_ORIGINS` の先頭に独自ドメイン（パックのお知らせのメールのリンクにも使う）。
  - Cognito のコールバック URL は更新不要（Hosted UI を使わず、画面の中の Authenticator でログインしているため登録していない）。Stripe の Webhook の URL も変わらない（Lambda の URL のため）。
  - `stripe:setup` を main にも使えるように（テストモードの鍵のときだけ）。main の Webhook の署名シークレットは main 専用の置き場所に書く（shared に書くと dev のものを上書きするため）。
  - `playwright.config.ts`：`E2E_HTTP_USER`・`E2E_HTTP_PASSWORD` でアクセス制限のかかった画面にも当てられるように。本番の画面でスモーク・法務の E2E 4本が通過。
  - main 用の Stripe の Webhook を作成（開発者の許可。we_1UaFj5…、署名シークレットは /amplify/d2qyfr6ai85ouq/main/STRIPE_WEBHOOK_SECRET。shared には触れていない）。反映のため main をビルドし直し中（ジョブ2）。
  - 本番の DB への問題の投入は、`seed` の決まり（本番には subCategory が未分類の問題を入れない）で135問とも外れ、何も書き込まれていない。分類は M8 で行うので、本番の問題の投入は M8 の後。決まりは弱めていない。
  - アクセス制限のパスワードを開発者が変更（ユーザー名・パスワードとも kamokub）。2026-11-10 の終わりの時点では、新しいパスワードでまだ 401。main のビルドし直しの後に試し直す。
  - 2026-11-11：アクセス制限は、コンソールで登録した値が意図と違っていたため、kamokub / kamokub で設定し直して入れることを確認。本番の画面でゲストの E2E（スモーク・法務）が通過。開発者が本番の画面で、新規登録（SES からの確認コードのメール）・テストカードでの月額の購入（main 用の Webhook で有料に）・Customer Portal での解約を確認。05-operations.md 2-1 に設定した内容を記録し、08-roadmap.md の完了条件から Cognito の URL の更新を外した（Hosted UI を使わないため不要）。M7 完了。
  - 公開前チェックに残すこと：~~本番の DB への問題の投入（M8 の分類の後）~~（2026-11-12 済み）、アクセス制限を外す、Stripe の本番の鍵と本番の Webhook・Customer Portal（開発者の手作業）、~~`amplify/functions/_lib/stripe.ts` のテストの鍵だけを受け付ける確認を外す~~（2026-11-12 済み。下の「Stripe の本番モードへの切り替え」）、本番の公開鍵。
- M8（2026-11-11〜）
  - 手順1：既存135問に subCategory を付け、アルゴリズムの104問にトレース表（key の traceTable）と確かめの Python（content/questions/work/）を付けた（作成役11人）。トレース表のない4問（alg-0046・0050・0051・0060）は、例の呼び出しがなく変数の値が移り変わらないため。`check_trace.py` で104問とも一致。分類とトレース表以外は変わっていないことを Git と比べて確認。
  - 照合スクリプト compare.py が、トレース表を body の中から探していて一度も確かめていなかった不具合を直した（決まりでは key の traceTable）。トレース表だけを確かめる `tools/verify/check_trace.py` を追加。
  - 難易度を6問変更、新規65問の配分を決定（開発者。06-question-pool.md 1-1）。
- M7 の不具合（2026-11-11 に M8 の結合テストで発見）
  - 本番（main）の stripeWebhook が、すべての通知を「署名が合わない」として断っていた。`stripe:setup --target main` が、main 専用の署名シークレットを `/amplify/<アプリID>/main/` に書いたが、Amplify が Lambda に渡す置き場所は `/amplify/<アプリID>/main-branch-<ランダムな文字>/` で、Lambda は shared（dev 用）の値を使っていたため。
  - そのため、2026-11-11 に開発者が本番の画面で確かめた月額の購入は、本番の Entitlement に反映されていなかった（Entitlement は空）。「購入 OK」と記録したのは誤り。
  - あわせて、sandbox の結合テスト（退会）が、Stripe の「まだ届けていない Webhook の数」が0にならずに失敗した（同じテストモードのアカウントの main の Webhook が断り続けるため）。
  - 直したこと：`scripts/lib/amplify-secrets.ts` の `branchSecretPrefix`（ブランチ専用の置き場所を、配置された Lambda の AMPLIFY_SSM_ENV_CONFIG から読み取る）、`stripe-setup.ts` の書き込み先。
  - 署名シークレットを正しい置き場所へ移した（開発者が実行。2026-11-11）→ main をビルドし直した（ジョブ4）→ main の Webhook が署名の確認を通して通知を受け付けることをログで確認。
  - 結合テスト（退会）の待ち方を、Stripe の pending_webhooks（全環境の Webhook を数える）から、sandbox の ProcessedStripeEvent の記録（sandbox の Webhook が 200 を返した印）に変えた。ほかの環境の Webhook は sandbox のテストの利用者を知らずに 500 を返し、Stripe が送り直し続けるため。結合テスト60本が通過。
  - 2026-11-12：開発者が本番の画面でもう一度確認。1回目は購入のあとマイページの「退会」を押したため、購入は active で反映された（Webhook のログ）が、その後の退会で Entitlement・アカウントが消えた（退会の動きとしては正しい）。2回目は新規登録 → テストカードで月額を購入 → Customer Portal で解約。本番の Entitlement に subscriptionStatus: active で記録され、解約の後は cancelAtPeriodEnd: true・currentPeriodEnd: 2026-12-12 に更新されたことを確認（checkout.session.completed と customer.subscription.updated を main の Webhook が処理）。M7 完了。
  - 気づいたこと：sandbox・dev・main の Webhook は同じ Stripe のテストモードのアカウントにあるので、どの環境のテストの通知も3つの Webhook すべてに届く。ほかの環境の Customer の通知は「どの利用者のものか分からない」として処理されない（データは書かれない）が、公開前チェックで本番の鍵に切り替えれば、本番の Webhook には本番の通知だけが届くようになる。
- M8 の仕上げ（2026-11-12）
  - 開発者が docs/review/m8-review.md で新しい65問を目視し、7バッチ（batch-20261111-01〜07）を `content:review` で reviewed に（先に `--dry-run`）。200問すべて reviewed。
  - `npm run seed` で sandbox・dev・本番に投入（どれも問題200・セット40。本番は QuestionKey も200）。sandbox・dev の Question に unclassified が残っていないことを確認。
  - 本番の画面（https://fe.study-shiken.com、アクセス制限 kamokub / kamokub）にゲストの E2E を当てて45本通過。使った命令：
    `E2E_BASE_URL=https://fe.study-shiken.com E2E_HTTP_USER=kamokub E2E_HTTP_PASSWORD=kamokub npx playwright test tests/e2e/smoke.spec.ts tests/e2e/legal.spec.ts tests/e2e/exam.spec.ts tests/e2e/a11y.spec.ts tests/e2e/pricing.spec.ts tests/e2e/modes.spec.ts tests/e2e/mypage.spec.ts --grep-invert "有料会員|無料会員|ログインして解き|退会|料金ページへ進める|一覧と1問ずつモードが"`
    （ログインを使うテストは sandbox の Cognito に利用者を作るので外す。pricing の「1問ずつモードの案内から、料金ページへ進める」と modes の375px のテストも、中で sandbox の利用者でログインするため外す）
- Stripe の本番モードへの切り替え（2026-11-12〜）
  - 手順（開発者の手作業が中心）：①Stripe の本番利用の申請 ②本番モードで商品・価格（lookup_key は monthly_500・pass_90d_1200）③Customer Portal の設定（docs/stripe/portal-setup.md）④Webhook の登録（URL は main の stripeWebhook：https://al3dnhgoi7ldrfbtygfqlou7na0sgprw.lambda-url.ap-northeast-1.on.aws/、通知は shared/billing.ts の WEBHOOK_EVENTS、API バージョン 2026-03-25.dahlia）⑤Amplify の秘密の値 STRIPE_SECRET_KEY・STRIPE_WEBHOOK_SECRET を **main ブランチ専用** に登録（shared に入れない。dev が本番の鍵を使わないように）⑥環境変数 NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY を main だけ pk_live_ に上書き ⑦本番の DB のテストの記録（今日のテスト購入の Entitlement とアカウント）を消す（まとめ役。本番への書き込みなので開発者の許可を得る）⑧main をビルドし直し、本物のカードで購入・解約を確かめて返金。
  - コード（済み）：Stripe の鍵の確認を、テストの鍵だけから「本番モードの鍵は main の Lambda だけ」に変えた。`shared/billing.ts` の stripeKeyProblem（単体テスト4本）、`amplify/backend.ts` で main のときだけ STRIPE_ALLOW_LIVE_KEY=true（createCheckoutSession・createPortalSession・deleteAccount・stripeWebhook）、`amplify/functions/_lib/stripe.ts` で使う。sandbox に反映して、4つの Lambda が false になること、結合テスト（課金・退会）19本と E2E（料金）3本が通ることを確認。main に入れるのは、⑤⑥より前にする。
- 2026-11-12 の作業の終わり（Stripe の本番モード）
  - 済み：コード（main だけ本番の鍵を受け付ける）を main に入れた（main ジョブ5・dev ジョブ27 成功。main の4つの Lambda は STRIPE_ALLOW_LIVE_KEY=true、dev は false。本番の画面でゲストの E2E 45本が通過）。開発者が①〜⑥を実施。
  - 確認の結果（鍵は頭の文字だけを確認）：main 専用の STRIPE_SECRET_KEY は rk_live_、STRIPE_WEBHOOK_SECRET は whsec_（21:15 更新）で OK。
  - 直すこと（開発者が Amplify のコンソールで）：
    1. 全ブランチ共通（shared）の STRIPE_SECRET_KEY・STRIPE_WEBHOOK_SECRET が消えている（NOTICE_FROM_EMAIL だけ残っている）。dev が Stripe を呼べない。テストモードの秘密鍵と、テストモードの dev 用 Webhook の署名シークレットを shared に戻す。
       **戻すまで dev に push しない**（secret() の値がないと、バックエンドのデプロイが失敗するおそれがあるため）。
    2. 環境変数 NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY がアプリ全体で pk_live_ になっている（main 専用の上書きはない）。アプリ全体を pk_test_ に戻し、main だけ pk_live_ に上書きする。
  - そのあと（まとめ役）：上と同じ確かめ（scratchpad の check_live.py と同じ内容。鍵は表示しない）→ dev・main をビルドし直す（main は開発者に一言確認）→ dev でテストカードの購入を確認。
  - 開発者の許可待ち：本番の DB のテストの記録（今日のテスト購入の Entitlement 1件と、Cognito の利用者1人）を消す。
  - そのあと：本物のカードで本番の購入・解約を確かめて返金 → テストモードの main 用の Webhook を Stripe から削除 → アクセス制限を外して公開。
- 2026-11-14 の作業（Stripe の本番モードの続き）
  - 開発者が上の「直すこと」1・2 を実施。確認：shared は sk_test_・whsec_、main 専用は rk_live_・whsec_、公開鍵はアプリ全体 pk_test_・main だけ pk_live_ に上書き。
  - 確認の途中で、まとめ役のコマンドの書き方の誤り（「_ で区切った2つ目まで」を表示）で、本番・テストの STRIPE_WEBHOOK_SECRET の値が会話に出てしまった。
    開発者が両方の送信先を作り直し、新しい署名シークレットを Amplify に入れ直した（古い送信先は削除済み。テストモードの main 用の送信先もなくなった）。
    **今後、鍵を確かめるときは頭の6文字・長さ・更新日時だけを表示する**（`${val:0:6}` のように文字数で切る。区切り文字で切らない。whsec_ は _ が1つしかないため）。
  - Stripe の送信先（今の状態）：テストモードは dev の URL（vce4us7…）で API バージョン 2026-03-25.dahlia。本番モードは main の URL（al3dnhgo…）で **2026-08-26.dahlia**
    （本番モードの画面では 2026-03-25.dahlia を選べなかった）。Webhook の Lambda が通知から使うのは type・id・created と data.object の id・customer・mode だけで、
    判断は Stripe から取り直したデータ（コードで 2026-03-25.dahlia に固定）で行うため、同じ dahlia の世代なら動きは変わらない。
  - dev をビルドし直し（ジョブ28 成功）、dev の画面の公開鍵が pk_test_ だけであることを確認。開発者がテストカードで月額を購入し、
    dev の stripeWebhook で checkout.session.completed・customer.subscription.created の署名の確認が通り、Entitlement が active になった。
  - 開発者の許可を得て、本番の DB のテストの記録を削除：Entitlement 1件、Cognito の利用者1人（本番の利用者はこの1人だけだった）、
    ProcessedStripeEvent 8件（すべて本番の鍵を入れる前のテストモードの通知）。ほかの利用者ごとのテーブルは0件。問題200問・セット40はそのまま。
  - main をビルドし直し（ジョブ6 成功）、本番の画面の公開鍵が pk_live_ だけであることを確認。
  - 開発者が本番の画面で、本物のカードで月額を購入（13:20）。main の stripeWebhook で checkout.session.completed・customer.subscription.created の署名の確認が通り、
    本番の Entitlement が active に。Customer Portal での解約（13:21、customer.subscription.updated で「期間の終わりに解約」が反映）、Stripe の本番モードで全額返金（500円）も確認。
    **Stripe の本番モードへの切り替えは完了。**
  - 公開前チェック（08-roadmap.md）の残り：`2026_ymg_fe` リポジトリがまだ公開されている（GitHub で誰でも見られる。135問の正解が載っているので、公開前に非公開にする）、
    法務ページの内容の確定、就業規則の確認（いずれも開発者）。済んだらアクセス制限（Basic 認証）を外して公開する。
  - 2026-11-14：開発者がリポジトリ `2026_ymg_fe` を非公開にした（ログインなしで 404 を確認）。法務ページの内容の確定と、就業規則の確認も済み。
    ただし、もとのアプリが Amplify のアプリ `2026_ymg_fe`（d4axq4z24skba、https://main.d4axq4z24skba.amplifyapp.com/）でアクセス制限なしで公開されたままで、
    問題のファイル（data/full-01.js など）が正解付きで取れる。開発者が検討して、**そのまま残すと決めた**（学校用の問題として公開されていてよい、という判断。2026-11-14）。
- 2026-11-14 OGP と Twitter Card（開発者の依頼。マイルストーンの外）
  - `src/app/layout.tsx` の metadata に openGraph・twitter（summary_large_image）と metadataBase（SITE_ORIGIN）を追加。
    og:title は `shared/brand.ts` の OG_TITLE（「スタディしけん｜基本情報技術者試験 科目B模試」。カードでは読みやすさのため空白あり）、
    og:description はトップの説明文（TAGLINE）。各ページは title だけを決めているので、どのページも同じカードになる。
  - 画像は `src/app/opengraph-image.tsx`・`twitter-image.tsx`（中身は `src/lib/og-image.tsx`。1200×630、ビルドのときに作る）。
    日本語フォントは Noto Sans JP（OFL）を `scripts/og-font.sh` でサブセットにして `src/assets/fonts/` に同梱（約330KB×2、OFL.txt も同梱。2026-12-02 の CF-8 で `public/og-fonts/` に移した）。
    画像の文言に新しい漢字を足したら、このスクリプトを実行し直す。
  - 確認：build・lint・単体テスト228本が通過。手元の本番用サーバーで、/・/pricing・/mock の <head> に og:*・twitter:* が出ることと、画像の見た目を確認。
- **2026-11-14 公開**：開発者の許可を得て、main のアクセス制限（Basic 認証）を外した（`aws amplify update-branch --no-enable-basic-auth`。ビルドし直しは不要）。
  ログインなしで https://fe.study-shiken.com が開けることと、本番の画面にゲストの E2E 45本（アクセス制限の E2E_HTTP_USER・E2E_HTTP_PASSWORD なし）が通ることを確認。
  かけ直すときは `aws amplify update-branch --region ap-northeast-1 --app-id d2qyfr6ai85ouq --branch-name main --enable-basic-auth --basic-auth-credentials <base64(ユーザー名:パスワード)>`。`ymg-fe-cbt`（d133zpnipqccpx）は Amplify の初期画面だけで問題なし。
- 次にやること（2026-11-11 の作業の終わり）
  1. ~~開発者が本番の画面で月額をテストカードで購入 → 本番の Entitlement を確認 → 解約も確認 → M7 を完了にする~~（2026-11-12 完了）
  2. ~~開発者が M8 の新しい65問を目視 → 7バッチを `content:review`~~（2026-11-12 完了）
  3. ~~sandbox・dev・本番に投入~~（2026-11-12 完了。本番は開発者の許可を得て実行）
  4. ~~本番の画面にゲストの E2E を全部当てる → M8 を完了にする~~（2026-11-12 完了）
  5. ~~subCategory の仮の値 unclassified を型から消す~~（2026-11-12 完了。型・スキーマ・1問ずつモードの絞り込み・マイページの表示・形式チェック・投入スクリプトから消した。開発者の決定で、既存問題の取り込みスクリプト import-legacy・legacy-convert とそのテスト、`npm run content:import-legacy` も削除。CLAUDE.md のコメントの基準のファイルを seed-plan.ts・stripe-webhook/handler.ts に変更。lint・test 224本・build・content:check が通過）
- 2026-11-14 M10 誤り報告・評価・管理画面（sandbox まで）
  - 計画の決定（開発者の了承）：通知の宛先は secret `ADMIN_NOTICE_EMAIL`、回数の制限は報告だけ（1分1件・1日10件）、
    制限の値は UserStats に条件つきの書き込みで保存、報告の状態の変更は Report のモデルの update を admin にだけ許す、種類は `wrong_answer`（`_`）。
  - 作ったもの：`shared/feedback.ts`（単体テスト21本）、Lambda `createReport`・`rateQuestion`、`_lib/db.ts` の questionExists、
    `src/components/feedback/QuestionFeedback.tsx`（結果画面と1問ずつモードの解説の下）、`src/lib/use-feedback.ts`、管理画面 `/admin/reports`、
    `src/lib/api.ts` の関数、結合テスト `tests/integration/feedback.test.ts`（12本）、E2E `tests/e2e/feedback.spec.ts`（3本）。仕様書 02・03・05 に決定を記録。
  - 確認：lint・単体テスト249本・build。sandbox で結合テスト72本（6本は従来どおり skip）・E2E 全部が通過
    （E2E は全体を流したとき8本が読み込みの途中切れ・時間切れで失敗。流し直して8本とも通過＝開発サーバーの負荷による一時的なもの）。
  - sandbox で見つかって直したこと（M10 とは別）：
    - sandbox の NOTICE_FROM_EMAIL が2文字の仮の値で、メールが送れなかった → 開発者が noreply@study-shiken.com に登録し直した。
    - Stripe のテストモードの sandbox の Webhook の送信先がなくなっていた（11/14 に送信先を整理したとき）→ `npm run stripe:setup` で作り直し、課金の結合テストが通過。
    - 秘密の値を変えたあと、起動中の Lambda は古い値のまま。説明文（description）を書き換えて起動し直させた。
  - 次（開発者）：①Amplify のコンソールで `ADMIN_NOTICE_EMAIL` を登録（全ブランチ共通でよい）**→ そのあとで dev に push**（登録前に push するとデプロイが失敗する）
    ②dev・main の Cognito で、自分のアカウントを admin グループに入れる ③通知メールが届いたかを確かめる。
  - 2026-11-14 の続き：開発者が sandbox の通知メールの受信と、Amplify の全ブランチ共通の `ADMIN_NOTICE_EMAIL` の登録を確認（①済み）。dev に push（ジョブ31）。
    開発者の許可を得て、dev・本番のユーザープール（それぞれ利用者は開発者の1人だけ）で、そのアカウントを admin グループに入れた（②済み。ログインし直すと反映）。
  - dev（ジョブ31 成功）で開発者が報告を送ったが、メールが届かなかった。原因は Amplify の `ADMIN_NOTICE_EMAIL` が送信元と同じ noreply@study-shiken.com
    になっていたこと（noreply@ は受信も転送もしないので BOUNCE。SES のアカウントの「送らないリスト」に noreply@ が載った。送信元として使うだけなので影響なし）。
    開発者が Gmail のアドレスに直し、dev の createReport の Lambda を起動し直して、通知メールが届くことを確認（③済み）。
  - 気をつけること：secret を変えたあと、起動中の Lambda は古い値のまま。説明文を書き換える（update-function-configuration）か、デプロイし直して起動し直させる。
  - 本番（main ジョブ8）に反映：createReport・rateQuestion の Lambda と /admin/reports を確認。本番の画面でゲストの E2E 45本が通過。**M10 完了。**
- 2026-11-14 SEO（開発者の依頼。A：技術的な設定）
  - `src/app/robots.ts`（全ページ可・sitemap の場所）、`src/app/sitemap.ts`（トップ・一覧・料金・法務と40セットの開始画面。計48件）。
  - 題名と説明を、検索される言葉（基本情報・科目B・無料・模試）を前に出す形に（開発者の了承）。`shared/brand.ts` の SEO_HOME_TITLE・SEO_TITLE_SUFFIX・SEO_HOME_DESCRIPTION。
    OGP の題名（OG_TITLE）とヘッダーの名前（FULL_NAME）は変えていない。
  - `src/lib/seo.ts`：publicPage（題名・説明・正規の URL）と NOINDEX。解答・結果・マイページ・退会・ログイン・支払い後・プレビューは noindex
    （robots.txt で止めない理由は seo.ts）。トップに構造化データ（WebSite。`src/components/JsonLd.tsx`）。
  - 確認：lint・単体テスト249本・build、手元の本番用サーバーで robots・sitemap・題名・説明・canonical・noindex・JSON-LD（1つ）、ゲストの E2E 31本。
  - 次：B（開発者が Google Search Console・Bing に登録して sitemap を送る。ドメインの確認に Route 53 の TXT レコード）、
    C（記事ページ・問題の公開ページ。調査役の結果は作業用フォルダの seo-research/keywords.md。仕様の案を作って相談する）。
  - 新機能の希望（2026-11-14）：擬似言語をそのまま書いて、ブラウザの中だけで実行できる環境（配列は1から など IPA の記述形式に合わせる）。仕様の案を作って相談する。
- 2026-11-15 SEO の C：解説記事（開発者の了承。マイルストーンの外。仕様は 03-features.md 9章）
  - 決定：記事は TSX で書く（MDX は入れない）。記事の例題は記事専用に作り、問題プールの正解・解説は記事に書かない。
    問題プールの問題の公開ページは作らない（M1.5 の `/q/[questionId]` に任せる）。下書きはまとめ役、開発者が読んで直す。
  - 作ったもの：`src/lib/articles.ts`（記事の一覧と metadata）、`src/components/article/ArticlePage.tsx`（枠・章・表・出典・案内）、
    `/articles`（一覧）、記事2本（`kamoku-b-overview`「科目Bとは」、`kamoku-b-time-management`「時間配分」）。
    sitemap.xml・フッター・トップページに記事を足した。E2E `tests/e2e/articles.spec.ts`（5本）、a11y.spec.ts のページ一覧に記事3ページ。
  - 本文の根拠：`docs/research/fe-kamoku-b-facts-2026-11-14.md`。以前の午後試験の時間・問題数は IPA の 2022-04-25 のページで 2026-11-15 に確認。
    本番の CBT の画面の操作は公式資料で確かめられないので、記事には書いていない。
  - 気づいたこと：ページで openGraph を書くと、上の階層の opengraph-image（ファイルで決める画像）が引き継がれない。記事の metadata に画像の URL を書いて対応。
  - 確認：lint・単体テスト249本・build、記事の E2E 5本と smoke、記事3ページとトップの axe（serious・critical 0件）とスマホ幅のはみ出しなし。
    `aws login` のあと、a11y.spec.ts の全体（36本）も通過。開発者が記事2本を読んで OK（2026-11-15）。
    Playwright の Chromium が手元から消えていたので入れ直した（`npx playwright install chromium`）。
  - 次：①開発者が記事2本を読んで直す → dev に push して確認 → main へ ②書き手の表示を出すかどうかを決める
    ③CBT の再開（2027年1月下旬の予定）のあと、記事の制度の記述を見直す ④次の記事（トレース・セキュリティ）
    ⑤B（Search Console・Bing への登録）はまだ ⑥擬似言語の実行環境の仕様の案はまだ
  - 2026-11-15 の続き：dev に push（ジョブ35 成功。dev の画面でゲストの E2E 56本が通過）。
    開発者が Bing Webmaster Tools に登録したところ「発見されましたがクロールされていません」と出た（登録した当日なので普通の状態）。
    調べると、**本番には SEO の A（robots.txt・sitemap.xml・正規の URL）がまだ入っていなかった**（11/14 のコミットは dev だけで、本番の /robots.txt・/sitemap.xml は 404）。
    開発者の許可を得て dev を main に入れた（main ジョブ9 成功）。本番で robots.txt・sitemap.xml（51件）・記事3ページが 200、
    題名と正規の URL が新しいもの、ゲストの E2E 56本が通過。
  - SEO の B 完了（2026-11-15 開発者）：Google Search Console・Bing Webmaster Tools に登録し、sitemap（https://fe.study-shiken.com/sitemap.xml）を送った。
    Bing ではトップページの「インデックス作成を要求」も実施。数日後に、インデックスの状態と検索での表示回数を確かめる。
  - 擬似言語の実行環境（開発者の指示で開発を開始。2026-11-15）：第1段階として、実行エンジン（字句解析・構文解析・実行）を `shared/pseudo/` に作る作業を別の担当が進めている。
    画面はそのあと。公開の範囲（無料か有料か、どこから入るか）は未定。
  - 2026-11-15 の続き（実行エンジンの確認）：`shared/pseudo/` に単体テストを足した（字句解析17本に加えて、実行46本・構文解析11本。計74本）。
    実行のテストは、選択・繰返し・配列（1から／0から、二次元、追加と削除、参照渡し）・再帰・大域変数・短絡評価・未定義・「の商」・
    トレース・無限ループと終わらない再帰の打ち切り・エラーの行番号。構文解析のテストには、問題プールの空欄のないプログラム55本が
    すべて読めることの回帰テストを入れた（図の alg-0074・alg-0089 と、「…」で省いた文のある alg-0126 は対象外）。
    エンジンの不具合は見つからなかった。lint・型チェック・単体テスト全体が通過。
  - 気づいたこと：空欄 `{{a}}` のあるプログラムは、`{{a}}` が「配列の中身の書き方」として読まれて文法の誤りにならないことがある。
    画面を作るとき、空欄つきのプログラムをそのまま実行させない（空欄を埋めてから実行する）ようにする。
  - X の自動投稿（開発者の依頼。M1.5）：X の API の今の仕様と料金を公式ドキュメントで確認（2026-11-15）。
    従量課金で、投稿は1件 $0.015、**URL を含む投稿は1件 $0.200**、代替テキストは1件 $0.005。画像は `POST /2/media/upload`（5MB まで）。
    API での返信は制限があり、自分の投稿への返信ができるかは公式ページで確かめられなかった。計画を示して、開発者の決定を待っている。
- 2026-11-15 M1.5 X で1日1問の自動配信（開発者の決定：X だけ。インスタグラムは後回し。答えはアプリの問題ページで見せる）
  - 作ったもの：
    - `shared/sns.ts`（配信の予定の形と確認、X の文字数、画像に収まるかの確認、投稿の流れ runDailyPost。単体テスト26本）
    - 配信専用の問題 `content/sns/body|key/sns-0001.json`（11/15 に開発者が X に出した問題。status は draft）、
      配信の予定 `content/sns/queue.json`（2026-11-20 に sns-0001、approved: false）、`shared/sns-bodies.ts`・`src/lib/sns-keys.ts`
    - `npm run content:check` に、配信専用の問題・配信の予定・画像に収まるかの確認を追加。型から `xPublish` を削除
    - 公開の問題ページ `/q/[questionId]`（採点は Server Action。配信専用の問題だけ）、画像 `/q/[questionId]/x-image`（1200×900）
    - Lambda `snsDailyPost`（毎日 7:30。`amplify/functions/sns-daily-post/`）、OAuth 1.0a の署名 `amplify/functions/_lib/oauth1.ts`
      （X の公式ドキュメントの例と同じ署名になることを単体テストで確認）。投稿の記録は、前からあるモデル SnsPostLog を使う
    - フォント（`scripts/og-font.sh`）に、JIS 第1水準の漢字と、擬似言語の記号を入れた（1つ約1.3MB。問題を足すたびの作り直しは不要）
    - E2E `tests/e2e/sns-question.spec.ts`（5本）
  - 確認：lint・型チェック・単体テスト354本・build・content:check、E2E（問題ページ5本・smoke・articles・preview）。
    問題ページで、スマホ幅のとき、プログラムと表の横スクロールの枠がキーボードで選べないという axe の指摘（serious）が出たので、
    共通の表示部品 `BlockView` を直した（枠に tabIndex・role・aria-label。解答画面などにも効く）。
  - 気づいたこと：開発サーバーのキャッシュ（`.next/dev`）が壊れると、どのページも読み込み直しを繰り返して、ボタンが押せなくなる。
    開発サーバーを止めて `.next/dev` を消す（または退避する）と直る（2026-11-15 に起きた。原因は分かっていない）。
  - **まだ確かめていないこと**：sandbox へのデプロイと、X への実際の投稿（AWS のログインが切れていたため）。
    4つの鍵（OAuth 1.0a）で画像のアップロードが通るかは、公式ページで確かめられなかったので、実際に1件試す必要がある。
  - 次（開発者）：
    1. `aws login` でログインし直す（2026-11-15 済み）
    2. X の4つの鍵を sandbox に登録（`npx ampx sandbox secret set X_API_KEY` など。`docs/sns/account-setup.md`）
    3. sns-0001 を確認して `reviewed` にする（検証役 → 開発者の目視 → `npm run content:review`）
    4. **Amplify のコンソールに4つの鍵を登録してから**、dev に push（登録前に push すると、デプロイが失敗する）
    5. 問題ページが公開されたあと、sandbox で1件、試しに投稿する（本物のアカウントに投稿されるので、開発者の了承を得てから）
    6. `queue.json` の approved を true にして main へ
  - 2026-11-15 の続き（sandbox）：開発者が `aws login` と、X の4つの鍵の sandbox への登録を完了。sandbox にデプロイ成功（`npx ampx sandbox --once`）。
    Lambda `snsDailyPost` を手で動かして、投稿しない経路を確認：何も渡さない → `disabled`（本番以外は自動で投稿しない）、
    `{"force": true, "now": "2026-11-16T00:00:00Z"}` → `no-item`（予定がない日。管理者に通知メール）。
    **X への実際の投稿はまだ**。画像は公開された URL から取るので、sns-0001 を `reviewed` にして dev か本番に出してからでないと試せない
    （dev・本番では、確認前の問題のページと画像は出ないため）。
  - 気づいたこと：sandbox の秘密の値の一覧に、X の4つとは別に、英数字25文字の名前のものが1件ある。
    鍵の値を、名前のところに入れて登録してしまった可能性がある（開発者に確認を依頼）。
  - 2026-11-15 の続き：開発者が Amplify のコンソールに X の4つの鍵を登録。dev に push（ジョブ36）。
    sns-0001 は、開発者の決定で、検証役を通さずに目視だけで `reviewed` にした
    （開発者が 11/15 に自分で X に出した問題で、正解のイ 11 は擬似言語エンジンの単体テストでも確かめてあるため）。
    配信の予定の `approved` は false のまま（開発者が true にする）。
  - 2026-11-15 の続き（dev）：ジョブ36（M1.5 のコード）が成功（Amplify の X の4つの鍵が効いている。dev の snsDailyPost は自動投稿が無効）。
    sns-0001 を reviewed にしたコミットを push し、dev で `/q/sns-0001` と画像が出ることを確認。
    dev の画面で、問題ページ5本・smoke・記事のゲストの E2E 12本が通過（Amplify Hosting でも Server Action の採点が動く）。
    残り：X への試し投稿（開発者の了承のあと）、`queue.json` の承認、main への反映。
  - 2026-11-15 の続き（X への試し投稿。開発者の了承のうえ）：配信の予定を手元でだけ approved: true にして sandbox にデプロイし、
    `{"force": true, "now": "2026-11-20T00:00:00Z", "origin": "<dev の URL>"}` で手で動かした。
    - 結果は `posted`（X の投稿の ID 2121784505749164247）。**OAuth 1.0a の4つの鍵で、画像のアップロード・代替テキスト・投稿のすべてが通った。**
    - もう一度動かすと `already` で、2回目は投稿されなかった。SnsPostLog に `x#sns-0001` の記録（postId つき）がある。
    - M1.5 の完了条件（08-roadmap.md）は、X の分はすべて確認済み。インスタグラムは後回し（開発者の決定）。
    - 試し投稿のあと、`queue.json` の approved は false に戻した（コミットはしていない）。
  - 残り（開発者）：①試し投稿を X の画面で消す ②11/20 に sns-0001 をもう一度出すか、新しい問題に差し替えるかを決める
    ③`queue.json` を承認（approved: true） ④main へ反映（本番だけが毎朝 7:30 に自動で投稿する）
    ⑤sandbox の秘密の値の一覧にある、英数字25文字の名前のものを確認して消す
  - 2026-11-15 の続き（配信の開始。開発者の指示「今日の分はすぐに投稿、明日から配信を始める」）：
    開発者が試し投稿を X の画面で削除。sandbox の秘密の値の一覧の25文字の名前のものは、開発者が確認して「問題なし」。
    sns-0001 の予定を 2026-11-15 にして approved: true にした（開発者の指示）。dev を main に入れて、本番の Lambda を手で動かして投稿する。
  - 2026-11-15 の続き（X 専用のオリジナル問題。開発者の希望「問題は X 用のオリジナルにしたい」）：
    sns-0002〜0008 の7問を作成（アルゴリズムの短いトレース問題。基礎4・標準3。テーマは問題プールと重ねていない）。
    - 確かめ方：①擬似言語の実行エンジン（shared/pseudo）でプログラムを実際に動かし、7問とも実行結果が正解の選択肢と一致
      ②正解を見ない検証役（別の担当）が本文だけで解き、7問とも正解と一致。不備の指摘は sns-0008 の不要な注記の1件で、取り除いた
      ③7問の画像を目で見て、文字が切れていないことを確認
    - 状態は draft、配信の予定（11/16〜11/22）は approved: false。開発者の確認待ち。
  - 2026-11-15 の続き（開発者の決定）：6か月間、毎日1問を自動で配信する。問題は X 専用の完全なオリジナル。
    分野はアルゴリズム 4：セキュリティ 1（本番の科目B の 16問：4問に合わせる）。**確認と承認は自動**
    （AI の検証をすべて通った問題だけを reviewed・approved: true にする。05-operations.md 6章に記録）。
    これに従って、sns-0002〜0008 を reviewed に、11/16〜11/22 の予定を approved: true にした。
  - 2026-11-15 の続き（今日の分の投稿と、検証の関門）：
    - main ジョブ10 が成功。本番の画面で問題ページと smoke の E2E 7本が通過。**本番の Lambda を手で動かし、今日の分（sns-0001）を投稿**
      （投稿の ID 2121787726542622832。リンクは本番の /q/sns-0001）。以後は、毎朝 7:30 に本番の Lambda が自動で投稿する。
    - 検証（開発者の決定）：正解を見ない検証役が Python に書き直して実際に動かし、すべての選択肢を判定する
      （`content/sns/verify/<問題ID>/python.py`・`python.json`）。最初は Python・Java・Rust の3人の案で、sns-0001〜0008 は3つとも一致を確認。
      そのあと「Python の1回でよい」となり、Java・Rust のファイルは取り除いた。
    - `npm run content:check` に関門を追加：承認済み（approved: true）の予定の問題に、検証役の結果がなければ・正解と合わなければエラー。
    - 開発者の指示：この Mac が起動していなくても、6か月間は何もしなくても配信されるようにする
      （投稿は AWS の Lambda と EventBridge Scheduler が行うので、問題と予定を本番に入れておけばよい）。
  - 2026-11-15 の続き（6か月分の用意）：
    - main ジョブ11 が成功。**本番に 11/16〜11/22 の7日分（承認済み）が入った。明日 7:30 から、本番の Lambda が自動で投稿する。**
    - 量産の土台：セキュリティ用の画像の並べ方（プログラムのない問題は、上に問題文・下に選択肢。問題文 300 文字まで）、
      `npm run sns:build`（問題を1つにまとめる。手で一覧に足す方式をやめた）、`npm run sns:check`（1問だけ確かめる）、
      `npm run sns:schedule`（関門を通った問題だけを reviewed にして、配信の予定に approved: true で並べる。5日に1回がセキュリティ）。
      手引き `docs/sns/x-question-guide.md`（作り方）・`docs/sns/x-verify-guide.md`（検証のしかた）。
    - 量産を開始：企画役4人 → 作成役38人（5問ずつ）→ 検証役38人（正解を見ずに Python で全選択肢を判定）→ 合わなければ修正と再検証。
      目標は 190 問（アルゴリズム 150・セキュリティ 40。不合格に備えて多め）。配信に使うのは 11/23〜2027-05-15 の 174 日分。
- 2026-11-15 擬似言語の実行環境（開発者の決定：無料、1日5回まで、有料会員は制限なし、回数はブラウザで数える）
  - 画面 `/playground`（`src/app/playground/`）：書く欄・見本6個・関数と引数・出力・戻り値・エラー・トレース表・1日5回の制限。E2E 9本。
  - エンジンにクラスの実行を追加（`shared/pseudo/classes.ts`。「クラス: 名前」の宣言と、外から渡す定義 `RunOptions.classes`）。
    問題プールの oop 8問とリスト2問を、問題文の説明どおりの定義で動かすテストを含め、擬似言語のテストは計106本。
  - 確認：単体テスト434本・lint・content:check・build（コミットした状態で）、/playground の E2E 9本。dev に push。
  - 次：開発者が dev の画面（/playground）を見て OK なら main へ。
- 2026-11-15 X の6か月分の配信（開発者の指示：この Mac が起動していなくても、6か月間は自動で配信される）
  - 企画4人・作成・検証・修正の担当（Opus に切り替えたあと、3つの流れで最大18人）で、sns-0009〜0198 の190問
    （アルゴリズム150・セキュリティ40）を作成。正解を見ない検証役が、アルゴリズムは Python で実際に動かして全選択肢を判定、
    セキュリティは本文だけで全選択肢を判定し、190問すべてが正解と一致（不合格0）。
  - 追加の確認：`npm run sns:schedule` が検証の Python 150本を動かし直し、すべて記録と一致。擬似言語の実行エンジン（Python とは別の実装）でも、
    呼出しの形の問題を自動で動かし、比べられた60問すべてが正解と一致（回数・途中の値を問う問題は、自動では比べられないので対象外）。
  - `npm run sns:schedule -- --until 2027-05-15` で、174日分（2026-11-23〜2027-05-15）を承認済みで予定に追加（5日に1回がセキュリティ）。
    予定は全部で182日分（2026-11-15〜2027-05-15、抜け・重複なし）。予備が16問（draft のまま）。
  - 予備の16問も、開発者の指示で関門に通し直して（Python の再実行を含む）、2027-05-16〜05-31 に追加。
    予定は全部で198日分（2026-11-15〜2027-05-31、抜け・重複なし。アルゴリズム158・セキュリティ40）。予備は0問。
  - 2027-05 の中ごろまでに、次の分を作る必要がある（6月1日以降の予定がないと、毎朝「予定がありません」のメールが届く）。
- 2026-11-15 配信専用の問題の品質点検（開発者の目視の代わり。20人で198問）と修正
  - 指摘42件（high 1・medium 16・low 25、35問）。high は sns-0134 の投稿の1行目が答えをほぼ言っていたもの。
    ほかに、局所変数を手続の実行後に読む問い（sns-0089・0090 → 大域変数に）、二次元配列の [i][j] の書き方（sns-0115 → [i, j]）、
    choiceNotes の理由の誤り、投稿の文の手がかり、表記の揺れなど。修正役が1件ずつ確かめて直した（見送りは理由つき）。
  - 本文か正解を変えた11問は、正解を見ない検証役が確かめ直し、すべて正解と一致。sns-0130 は選択肢を昇順に並べ替えて、正解がイ → ウ。
  - `npm run sns:schedule -- --recheck` を追加：予定に入っている問題を全部関門に通し直し（検証の Python の再実行を含む）、
    投稿の文（post）から予定の xText・altText を作り直す。198問すべて通過、投稿の文が変わった19問を予定に反映。
- 2026-11-15 擬似言語の実行環境の続き
  - Python から擬似言語への翻訳（開発者の決定：ブラウザの中で決まった規則で訳す、回数に数えない、左右に並べて実行欄に送れる）。
    `shared/py2pseudo/`（テスト123本。Python で動かした出力と、訳した擬似言語の実行の出力が一致することを37本で確認）と、
    /playground の「Python から訳す」のタブ。
  - コードレビュー（正しさ・安全・使いやすさの3人）の指摘21件を修正：ブラウザを固まらせる入力への上限、プロトタイプ汚染の対策、
    戻り値の表示、フォーカス、iOS の拡大など。
  - 確認：単体テスト587本・lint・型チェック・content:check・build、E2E（playground 16本・問題ページ・smoke）。
- 2026-11-15 SEO の更新とヘッダー（開発者の依頼）
  - SEO：/playground に構造化データ（WebApplication・無料）、トップページ・記事「科目Bとは」・問題ページから /playground へリンク、
    sitemap.xml に配信専用の問題ページ（/q/sns-*。正解・解説は HTML に入らない）、トップの説明文に「擬似言語を動かせる」。
  - ヘッダーに4つ目のリンク「擬似言語を動かす」（/playground）。スマホ幅では2行目に折り返す。
    /playground は URL の ?tab=python で「Python から訳す」のタブを直接開ける（TabFromQuery.tsx）。
  - トップページの「このサイトの特長」に「擬似言語をブラウザで動かせる」「Python から擬似言語に変換」を追加。
  - 確認：単体テスト587本・lint・build、E2E（playground・問題ページ・記事・smoke・a11y・出題モード）。
  - 気づいたこと：開発サーバーの読み込み直しの繰り返しが、また起きた（.next/dev を退避して直る）。本番には関係ない。

- 2026-11-15 サイトのマーク（検索結果のファビコン。開発者が4案から「案A」を選んだ）
  - 紺の角丸の四角に白い「し」（スタディしけん）と、右上のオレンジの丸（付箋の印）。将来ほかの試験のサブドメインでも同じマークを使える。
  - もとの絵は `src/assets/logo/logo.svg`（「し」はフォントではなく線で描く。16px でかすれないように）。
    `bash scripts/make-icons.sh` で `src/app/favicon.ico`（16・32・48）・`icon.png`（192）・`apple-icon.png`（180）を作る。
    Next.js の Next 標準のマークを置き換えた。ファイル名（URL）は変えないこと（Google の決まり）。
  - 検索結果に出るまで数日〜数週間。早めたいときは、Search Console の「URL 検査」でトップページの再クロールを頼む。
- 2026-11-15 ヘッダーの並べ方の修正（開発者の指摘：リンクが2行目に落ちる、PC でもマイページなどのボタンが2行目に落ちる）
  - 1024px 以上は全部を1行に。640〜1023px は1行目にロゴとボタン、2行目にリンク4つ。スマホ幅（360px 以上）はアイコンを隠して文字を15px にし、リンクを1行に。
  - ボタンの横の「ログイン中」の文字を外した（マイページとログアウトで分かる）。user.spec.ts をログアウトのボタンで確かめる形に。
  - 幅 320〜1440px で、ゲストとログイン中の両方の形を測って確かめた。E2E に行数とはみ出しの確認を追加。
  - 開発サーバーの読み込み直しの繰り返しは、next.config.ts の experimental.agentFeedback（.next/dev/logs にログを書き続ける）が
    関係しているかもしれない（未確認）。起きたら .next/dev を退避して起動し直す。

- 2026-11-15 SEO の更新（2回目。開発者の依頼）
  - 問題ページ198ページが、すべて同じ題名・説明文だった（同じ内容のページが多いと見られやすい）→ ページごとに違う形に。
    題名「今日の1問 No.5：配列（科目B・アルゴリズム・基礎）」、説明文は問題文の先頭。テーマは答えの手がかりになりうるので入れない。
  - IndexNow（Bing・Yandex などに、ページが増えた・変わったことを知らせるしくみ）：鍵のファイル `public/<鍵>.txt` と
    `npm run seo:indexnow`（本番の sitemap.xml の URL をまとめて送る）。本番に新しいページを入れたあとに手で実行する。
  - 開発者の手作業（Google）：Search Console で sitemap を送り直す、トップページの「URL 検査」で再クロールを頼む（新しいマークを早く反映させるため）。

- 2026-11-16 有料プランをやめ、すべて無料にした（開発者の決定。いずれまた有料にする予定）
  - 有料プランがあったころのコードは、ブランチ `paid-version`（`4679f51`）に残して GitHub に push した。自動でデプロイされないことを確認済み（Amplify の自動ブランチ作成は off）。
  - 削除：Stripe の Lambda（createCheckoutSession・createPortalSession・stripeWebhook・passExpiryNotice）、`/pricing`・`/pricing/success`・`/legal/tokushoho`、
    権利の判定（`shared/entitlement.ts`・`_lib/premium.ts` ほか）、`shared/billing.ts`・`money.ts`・`pass-notice.ts`・`playground-limit.ts`、
    `scripts/stripe-setup.ts`・`dev-set-entitlement.ts`・`scripts/lib/amplify-secrets.ts`、パッケージ `stripe`・`@aws-sdk/client-lambda`・`@aws-sdk/client-ssm`。
  - 動き：どのセットもだれでも（ゲストも）解ける。1問ずつ・解き直し・誤り報告と評価はログインした人なら使える。マイページは全部の項目を出す（プランの欄はなし）。
    getReview は本人の受験ならどれでも解説つき。退会は Stripe の手順を外した。/playground の1日5回の制限を外した。
  - DB の Entitlement・PassPurchase・ProcessedStripeEvent のテーブルは、定義を消すと本番のテーブルが中身ごと消えるので残した（開発者の決定）。退会のときは古い記録も消す。
  - 利用規約（第3条を「料金：無料」に、条の番号を詰めた）とプライバシーポリシー（Stripe・有料プランの記述を外した）を改定。改定日 2026年11月16日（`LEGAL_REVISED`）。
  - 仕様書：04-billing.md の冒頭に「停止中」と戻し方、ほかの仕様書と CLAUDE.md・スキル kamokub-dev も今の動きに合わせた。
  - 確認：lint・単体テスト506本・build、sandbox に反映して結合テスト52本・E2E 94本が通過。
  - 本番（main ジョブ16）に反映（開発者の指示）。本番の画面でゲストの E2E 48本が通過。/pricing・/legal/tokushoho は 404、sitemap.xml からも消えた。
  - 開発者の手作業（main に反映したあと）：Stripe の本番モードの Webhook（main の stripeWebhook の URL）を無効にするか削除する（Lambda がなくなり、届くと失敗し続けるため）。
    Amplify の秘密の値 STRIPE_SECRET_KEY・STRIPE_WEBHOOK_SECRET、環境変数 NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY は使われなくなった（残しても害はない）。
    Search Console で、消えたページ（/pricing・/legal/tokushoho）は 404 になる。
  - 残り：sandbox に、前のテストの利用者（有料会員の役など）と、その Entitlement が残っている（害はない）。

- 2026-11-16 ゲストが解ける範囲を決めた（開発者の決定）と、SEO の更新（開発者の依頼）
  - アカウントなしで解けるのは、模擬試験の第1〜3回と練習の第1〜5回だけ。それより後の回はログインが必要（登録は無料）。
    決まりは `shared/guest-access.ts`（`isGuestSet`・単体テスト5本）。Lambda の getSet・submitGuestAttempt がゲストには断り、
    セット一覧のカードに「🔑 ログインが必要（無料）」、開始画面にログインの案内を出す。
  - SEO：模擬試験・練習の一覧の題名と説明を「全10回無料・第1〜3回は登録不要」の形に（回の数は sets.json から数える）。
    トップに構造化データ WebApplication（無料。isAccessibleForFree）を追加。トップ・セット・記事・配信の問題ページ・擬似言語のページの
    「第1回は無料」「1日5回」の文言を直した。OG 画像の札を「全問無料」に。記事2本の更新日を 2026-11-16 に（sitemap・構造化データに出る）。
  - 確認：lint・単体テスト511本・build、sandbox で結合テスト55本・E2E 全部が通過。
  - 本番に反映したあと：`npm run seo:indexnow` で検索エンジンに知らせる。Search Console で sitemap の再送信（開発者）。
  - 本番（main ジョブ17）に反映（開発者の指示）。本番の画面でゲストの E2E 52本（第4回・第6回のログインの案内、一覧の印を含む）が通過。
    /mock の題名・トップの WebApplication を確認。`npm run seo:indexnow` で 248件を送信（200）。残り：Search Console で sitemap の再送信（開発者）。
- 2026-11-16 SEO の更新（3回目。開発者の依頼）：配信の問題ページに、配信の翌日から解説を載せる
  - `/q/[問題ID]` の下に「正解と解説」のまとまりを追加（`<details>` で閉じておく）。配信の当日までは出さない（`shared/sns.ts` の isSnsExplanationPublic、単体テスト2本）。
    今日の日付は見に来たときに決める（`connection()`）。問題文の部分はビルドのときに作るまま（部分的な事前レンダリング）。
  - 提案した「練習問題の構造化データ（Quiz）」は、Google が 2026-01-06 に検索結果へ出すのをやめていたので、入れていない。
  - 確認：lint・単体テスト513本・build、E2E（問題ページ8本。配信前の問題の HTML に解説がないこと・配信後の問題は HTML に解説があり押すと開くこと）、
    本番と同じビルド（next start）で sns-0001（配信済み）は HTML に解説あり・sns-0026（12/10 配信）はなしを確認。
- 2026-11-16 SEO の更新（4回目。開発者の依頼）：パンくずと、今日の1問の一覧
  - 共通の部品 `src/components/Breadcrumbs.tsx`（画面の案内と BreadcrumbList を同じ並びから作る）。問題ページ・セットの開始画面・記事で使う
    （セットの「一覧へ戻る」はパンくずに置き換え）。
  - 一覧ページ `/q`：配信した問題（今日の分まで）を分野ごとに。まだ配信していない問題は並べない（`deliveredSnsItems`、単体テスト3本）。
    今日の日付は見に来たときに決める（`connection()`）。フッターと sitemap.xml に追加。
  - 確認：lint・単体テスト516本・build、E2E 99本。
  - 本番（main ジョブ18・19）に反映（開発者の指示）。本番で配信済みの問題に解説あり・配信前はなし、/q の一覧、パンくずを確認。
    本番の画面でゲストの E2E 53本が通過。`npm run seo:indexnow` を送信。残り：Search Console で sitemap の再送信（開発者）。
- M11 連続学習日数（2026-11-17）
  - ログインした人だけ記録する（開発者の決定）。ゲストのトップページには「ログインすると記録できます」と案内する。
  - 計算は `shared/streak.ts`（単体テスト11本）。`submitAttempt`・`submitSingle` が保存のあとに `amplify/functions/_lib/streak.ts` で UserStats を更新する（条件つきの書き込み。失敗しても提出は成功のまま）。2つの Lambda に UserStats の書き込み権限を足した。
  - 表示は `StudyStreak`（トップページは1行、マイページはカード）。DB の値は解かない日が続いても変わらないので、表示のときに途切れていれば 0 にする。今日まだ解いていなければ「今日1問解くと○日連続」と、1問ずつモードへのリンクを出す。
  - sandbox で確認：結合テスト 62本（連続日数 7本を含む）、E2E 40本（連続日数・マイページ・トップ・アクセシビリティ。連続日数の3本は `tests/e2e/streak.spec.ts`）が通過。スマホ幅（375px）のスクリーンショットも確認。
  - 本番（main ジョブ20）に反映（開発者の指示）。本番の画面でゲストのテスト3本（トップページ・法務ページ・連続日数の案内）が通過。本番の submitSingle・submitAttempt に UserStats のテーブルが設定されていることを確認。ログインした人の表示は、本番では自動テストできない（テスト用の利用者は sandbox にだけ作るため）。
- 模擬試験 第11回の追加（2026-11-18 開発者の依頼。決定は docs/spec/06-question-pool.md 1-2）
  - プールを20問増やし、第1〜10回・練習は変えずに第11回を足す。難易度3を多めにし、模擬試験の難易度の許容幅を ±0.4 に広げる。
  - [x] バッチ `batch-20261118-01`（alg-0161〜0168・sec-0041〜0042、draft）を作成。アルゴリズムは content/questions/work の Python で正解とトレース表を確認。content:check・単体テスト527本が通過
  - [x] バッチ1の検証（10問すべて合格）
  - [x] バッチ `batch-20261118-02`（alg-0169〜0176・sec-0043〜0044、draft）を作成。分類は oop・basic・stack-queue・control・sort・search・recursion・tree-graph・network・threat（06 の 1-2 の配分どおり。20問で難易度 2 / 10 / 8）。アルゴリズムは content/questions/work の Python で正解とトレース表を確認。content:check が通過
  - [x] バッチ2の検証。解答群の並べ替えのあと、`batch-20261118-03`・`04` で再検証して19問合格。sec-0041 は前提を足して `batch-20261118-05` で合格
  - [x] reviewed（開発者の指示。照合スクリプトの `--set-status` で verified にしてから `content:review`）。本番・dev の DB に問題220問を投入（セットはこの時点では40のまま）
  - [x] セットの組み方の変更：上限 11、模擬試験の許容幅 ±0.4。`appendMockSets`（今のセットを残して、どの模擬試験にも入っていない問題で回を足す）を作り、`content:build-sets` のふだんの動きにした（全部の組み直しは `--rebuild`）。単体テスト6本。sets.json に mock-11（新しい20問、難易度の平均 2.3、無料ではない）を足し、第1〜10回・練習30セットが変わっていないことを確認。仕様 02 を更新。記事3本の「全10回」を「全11回」に
  - [x] dev の DB に新しいセット（41個）を投入。dev（ジョブ58〜60）の画面で一覧の「全11回」・/sets/mock-11 の内訳・sitemap の mock-11・記事3本の「全11回」を確認
  - [x] main に反映（開発者の指示。`git push origin dev:main` で 7bc07da まで早送り、main ジョブ21。SEO の作業と一緒に、その最後の確認が通ってから）。本番の DB にセット41個を投入（mock-11 があることを確認）
- 2026-11-18 SEO の小さな修正（開発者の依頼）
  - /mock・/practice の題名を短く（後ろのサイト名と合わせて34〜35字）し、「全◯回無料・第1〜◯回は登録不要」は説明文の最初へ。問題ページの題名から「科目B・」を外して60字以内に。問題ページの h1 を題名と同じ形（「今日の1問 No.1：配列（アルゴリズム・基礎）」）に。
  - 構造化データ：運営者（Organization。名前・URL・ロゴ /icon.png・@id）を `src/lib/seo.ts` の ORGANIZATION に1つにまとめ、トップで単独でも出す。記事（Article）に image（OGP と同じ画像の絶対 URL）。
  - sitemap.xml：配信の問題ページに lastModified（配信の当日は配信の日、翌日からは解説が入った日＝翌日。未配信は付けない。`shared/sns.ts` の snsPageLastModified、単体テスト3本）。日付を毎日正しくするため、sitemap は見に来たときに作る（`connection()`）。
  - 確認：lint・単体テスト530本・build、E2E（問題ページ・トップ 12本）。`next start` で sitemap の lastmod（sns-0001→11-16、sns-0003→11-18、未配信はなし）と /icon.png の 200 を確認。
- 2026-11-18 SEO の内部リンク（開発者の依頼）
  - 問題ページ（/q/[問題ID]）の最後に「ほかの問題も解く」：前の問題・次の問題・同じ分野の問題（3問まで）・一覧へのリンク。配信した問題だけから選ぶ（`shared/sns.ts` の pickRelatedSnsQuestions、単体テスト4本）。今日の日付で変わるので `connection()` のあと・Suspense の中で決める。リンクの文字は「No.1：配列（アルゴリズム・基礎）」の形（`snsQuestionLabel`。題名・h1 と同じ）。
  - 記事の本文の最後（`ArticlePage` の共通部品 ArticleDailyQuestions）に、配信した今日の1問へのリンク3件。分野は記事ごとに `questionSubCategories` で指定でき、指定がなければ新しいものから（既存の2本は指定なし。正解・解説は出さない）。
  - 確認：lint・単体テスト534本・build、E2E（問題ページ・記事 18本。新しく、前・次のリンクとその行き先、記事のリンクと行き先の3本）。
  - レビューの指摘を修正：前・次は配信の順で番号の順ではないので、リンクの文字を「前に配信した問題：」「次に配信した問題：」に。分野を指定しない記事の見出しを「最近の今日の1問」に。記事の分野の絞り込みを `shared/sns.ts` の pickLatestDelivered に移して単体テスト3本。記事の E2E は HTML の文字そのもので、解説（出題のねらい・選択肢ごとの解説・choiceNotes）と未配信の問題へのリンクがないことを確かめる。確認：lint・単体テスト537本・build、E2E（問題ページ・記事 18本）。
- 2026-11-18 SEO：セットの開始画面に回ごとの内訳（開発者の依頼）
  - 開始画面（/sets/[setId]）に「分野と難易度の内訳」（細かい分野ごと・難易度ごとの問題数）を表示。本文・テーマ名・正解・解説は出さない。計算は `src/lib/set-summary.ts`（ファイルを読まない純粋な関数）、読み込みは `src/lib/sets.ts` の getSetSummary。
  - 説明文（description）のセット名のすぐあとに、その回の特徴（模擬試験は多い分野4つまで、練習は全分野と、難易度ごとの問題数）を入れた。
  - 確認：lint・単体テスト546本（新しく9本。本物の40セットで説明文も、回の番号を除いた特徴の文も重ならないこと）・build、E2E（a11y・modes 36本。/sets/mock-01 のアクセシビリティと 375px ではみ出さないことを含む）。
  - レビューの指摘を修正：説明文が全ページで134〜170文字あり、検索結果で後ろ（「会員登録なしでも解けます」「全問に解説つき」）が切れていた。モードの説明（問題数・時間。題名と同じ内容のくり返し）をやめ、120文字（`DESCRIPTION_MAX_LENGTH`）を超えるときは特徴の文に書く分野の数を1つずつ減らして収めるようにした。ビルド後の40ページは112〜118文字。確認：lint・単体テスト549本（新しく、本物の全セットで120文字以内・最後まで書かれていること、長さの調整の2本、セット名を除いた部分の重なり）・build。
- 2026-11-18 性能：全ページで読む JS を減らす（開発者の依頼）
  - ヘッダーなどのログイン状態を、Amplify UI の useAuthenticator から自作の `src/lib/use-auth-status.ts`（getCurrentUser と Hub の signedIn・signedOut。Authenticator.Provider と同じ判定）に置き換えた（ヘッダーを含め12ファイル）。Amplify UI と日本語の文言の読み込みは /login の LoginScreen だけに移し、AmplifyClient は Amplify.configure だけにした。
  - prerender 済みの HTML の `<script src>` を gzip（level 9）して合計：トップ 378.0→249.4KB、記事 338.9→210.2KB、/q/sns-0001 343.2→214.5KB、/legal/terms 338.9→210.2KB、/mock 406.9→278.4KB（/login は 342.0→338.3KB）。
  - 確認：lint・単体テスト549本・build、ゲストの E2E 64本（smoke・articles・legal・playground・preview・sns-question・exam）。exam のスマホ幅の1本は、開発サーバーの Next.js の印（Dev Tools）がボタンに重なって押せず失敗（変更前のコードでも同じ）。ログインしての通しの確認（sandbox）はまだ。
  - レビューの指摘を修正：`src/lib/use-auth-status.test.ts`（単体テスト11本）を足した。aws-amplify/auth と Hub をモックにして、getCurrentUser の成功・失敗、getCurrentUser の失敗より先に signedIn が届いたときに上書きしないこと、signedOut、関係のない知らせで変わらないこと、何個登録しても確認は1回だけ、値が変わらないときは知らせないこと、signOut が失敗しても例外を投げないことを確かめる（テストから呼べるよう、subscribeAuthStatus・getAuthStatusSnapshot を export した）。LoginScreen のコメントに、Authenticator が外側に Provider がないときは自分の中に Provider を作ること（FormFields の useAuthenticator はそれを読む）を書き足した。確認：lint・単体テスト560本・build。
    - **まだ：** sandbox でのログイン・ログアウト・新規登録（autoSignIn）の通しの確認（user.spec.ts・mypage.spec.ts）。main に入れる前に開発者が `npx ampx sandbox` を起動して行う。
    - **開発者に伝えること：** レビューでは `npm run build` が全ページの生成のあと「Next.js 16.4.4 に既知の脆弱性がある」という `SecurityFatalError` で終了コード1になったと報告された（この変更とは関係なく、環境の問題）。この修正のときに手元で build したところ、467ページを生成して終了コード0で終わった（同じ脆弱性の警告「⚠ Your version of Next.js is affected by a known security vulnerability. This command is continuing after the upgrade reminder.」は出るが、止まらずに続いた）。ただし Amplify Hosting で出るとデプロイが失敗するおそれがあるので、Next.js を上げるかどうかは開発者が決める（上げたら JS の量の測り直しと E2E のやり直しが必要）。エラーの出力にあった更新のコマンドは実行していない。
- 2026-11-18 SEO：解説記事を6本追加（開発者の依頼。調査 `docs/research/seo-keywords-2026-11-14.md` の記事2〜7）
  - 追加した記事：`/articles/kamoku-b-trace`（トレースのやり方）・`kamoku-b-security`（情報セキュリティ）・`kamoku-b-passing-score`（合格点と IRT）・`kamoku-b-pseudocode`（擬似言語の読み方）・`kamoku-b-algorithm`（アルゴリズムの解き方）・`kamoku-b-study-method`（勉強法）。例題はどれも記事専用に作り、runPseudo で答えとトレース表を確かめたもの（各ファイルの先頭のコメント）。
  - `src/lib/articles.ts` の ARTICLES に足し、並びを読む順（科目Bとは → 合格点 → 勉強法 → 擬似言語 → トレース → アルゴリズム → セキュリティ → 時間配分）にした。記事の一覧・トップページ・sitemap.xml・各記事の「ほかの記事」は ARTICLES から作るので、そのまま並ぶ（フッターは一覧へのリンク）。
  - 記事の最後の「今日の1問」の分野を、ArticlePage の引数（questionSubCategories）ではなく ARTICLES の `relatedSubCategories` に書くようにした（記事のページと E2E が同じ値を読むため）。アルゴリズムの記事は、本文の「処理の型」に合わせて探索・整列・再帰。合格点の記事と既存の2本は指定なし。指定した分野の問題がまだ配信されていないとき（今はセキュリティ・アルゴリズムの記事）は、分野を問わず新しいものを並べる（見出しは「最近の今日の1問」）。記事から問題ページへのリンクを切らさないため。
  - 記事どうしのリンクを本文に足した（既存の「科目Bとは」から合格点・擬似言語・アルゴリズム・セキュリティ・勉強法・トレースへ、「時間配分」から合格点・アルゴリズムへ。新しい記事どうしも、勉強法の各章から擬似言語・トレース・合格点・アルゴリズム・セキュリティへ、など）。既存の2本は本文を変えたので、更新日を 2026-11-18 にした。
  - E2E：`articles.spec.ts` は ARTICLES から作るので8本ぶん。新しく、分野を書いた記事でその分野の問題を配信済みなら「この分野の今日の1問」でその分野の問題だけが並ぶこと、そうでなければ「最近の今日の1問」になることを確かめる。`a11y.spec.ts` の記事のページの一覧も ARTICLES から作るようにした。
  - 確認：lint・単体テスト560本・build（473ページ）、E2E の articles.spec.ts 19本が通過。a11y.spec.ts は最初にテスト用の利用者を Cognito に作るため（AWS の操作はしない決まり）、その部分を外した一時的な写しで、記事の一覧と8本の axe（serious・critical 0件）と 375px ではみ出さないこと（18本）を確かめて、写しは消した。ログインして調べる部分は sandbox で開発者が行う。
  - build と開発サーバーは、1回目に「Next.js 16.4.4 に既知の脆弱性がある」（SecurityFatalError）で止まり、同じコマンドをもう一度実行すると通る（前の項と同じ。更新のコマンドは実行していない）。
  - レビューの指摘を直した（2026-11-18）：
    - アルゴリズムの記事の例題を作りかえた。前の例題 zoukaKaisu（直前の要素より大きい箇所を数える。i を2から始める）は、問題プールの alg-0063（模擬試験 第7回）と同じ形で、記事の説明がその空欄の答えになっていたため。新しい例題 kikakunai は、重さが規格の下限以上・上限以下に入る個数を数える（範囲の端を含むかを問う）。theme だけでなく、プログラムの形（下限と上限の両方と比べる条件など）でも問題プールと配信専用の問題を調べ、runPseudo で4つの選択肢（ア 3・イ 1・ウ 0・エ 0）とトレース表を確かめた。
    - 記事の最後の「今日の1問」の説明の文に出す分野を、記事に設定した分野ぜんぶではなく、実際に並べた問題の分野だけにした（トレースの記事で、再帰の問題がないのに「…・再帰の問題です。」と出ていた）。E2E でも、説明の文の分野とリストの問題の分野が合うことを確かめる。
    - 記事の一覧の説明（meta description とページの説明）を、8本の話題が入る1つの文（104字）にした。
    - 擬似言語の記事の行番号つきのプログラムを、行番号を別の span（select-none・aria-hidden）にして、コピーしたときに行番号が入らないようにした（「貼り付けるとそのまま実行できます」の案内と合わせるため）。
    - 確認：lint・単体テスト566本・build（474ページ）・E2E の articles.spec.ts 19本が通過。E2E 全体は 128本通過・1本失敗（exam.spec.ts の「スマホ幅（375px） 問題一覧を開いて移動し、解答できる」。開発サーバーの Next.js Dev Tools の「Insight」の表示が「問題一覧」のボタンに重なってクリックできないため。開発サーバーだけで出るもので、今回の変更とは関係ない）。
- 2026-11-18 SEO の作業の最後の確認
  - lint・単体テスト566本・build（474ページ）・content:check（220問・エラーなし）・E2E 全体 129本が通過（ログインを使う user.spec・mypage.spec・streak.spec も、手元の sandbox で通過）。
  - exam.spec.ts のスマホ幅の1本は、開発サーバーの左下の札（Next.js の dev overlay の Security Insight）がボタンに重なっていたので、このテストの中だけ CSS で隠すようにした。
  - `next start` で確かめた：/mock・/practice の題名（サイト名を含めて36・37字）、問題ページの h1（題名と同じ形）、記事8本の Article の image と運営者（@id つきの Organization 1つ）、sitemap の配信済みの問題ページの lastmod、記事8本から問題ページへのリンク、問題ページの前・次・同じ分野のリンク、/sets/mock-05 の内訳と説明文、/sets/mock-11 の 200。gzip 後の JS はトップ 248KB・記事 209KB・/q/sns-0001 214KB・/mock 277KB・/login 337KB。
  - main に反映（main ジョブ21、7bc07da。模擬試験 第11回と一緒に）。本番の画面で：/sets/mock-11 が 200、sitemap.xml が 200（セット41件・記事8本・配信済みの問題ページに lastmod）、記事3本の「全11回」、ゲストの E2E 68本（smoke・exam・articles・legal・sns-question・playground）が通過。`npm run seo:indexnow` で256件を送信（200）。
  - **まだ：** Search Console の sitemap の再送信（開発者）。本番でログイン・ログアウトの表示の切り替わり（40d075b・6c75b8f）を一度確かめる（本番には自動テストの利用者がいないので開発者の手で）。Next.js 16.4.4 の脆弱性の警告への対応（上げるかどうか）は開発者が決める。

- 2026-11-21 Next.js を 16.4.4 → 16.4.6 に上げた（開発者の指示）
  - 理由：16.4.4 に既知の脆弱性が7件あり（`npm audit`。`"use cache"` のキャッシュがほかの値のページに漏れるものなど）、build と開発サーバーが1回目に `SecurityFatalError` で止まっていたため。16.4.6 ですべて直っている。`eslint-config-next` も同じ版にそろえた。
  - 確認：`npm audit` で next の指摘が0件。lint・単体テスト566本・build（474ページ。1回目から終了コード0で、脆弱性の警告は出ない）が通過。E2E はログインを使わない70本（articles・exam・legal・playground・preview・smoke・sns-question）が通過。
  - `aws login` のあとで E2E 全体をやり直し、129本すべてが通過（ログインを使う7ファイルも手元の sandbox で通過）。Amplify Hosting の dev のビルド（ジョブ62、56ec108）も成功。
  - **まだ：** main への反映は開発者の指示を待つ。

- 2026-11-21 SEO：解説記事を2本追加（調査 `docs/research/seo-keywords-2026-11-14.md` の「次の候補」記事9・10）
  - 追加した記事：`/articles/kamoku-b-past-questions`（過去問・公開問題・サンプル問題の一覧と使い方）・`/articles/kamoku-b-study-time`（勉強時間のかわりに「何を何問、どの順で」の計画）。なぜ：調査（1-5・1-9）で需要が大きいと分かっている検索語（科目B 過去問・公開問題・サンプル問題・勉強時間・何ヶ月）なのに記事がなく、今ある8本と主題も重ならないため。
  - 過去問の記事：事実集7章にあることだけ（公開日・問題数・解答の有無・公式の解説がないこと）。IPA の問題文・解答例は載せず、IPA のページへのリンクだけ。このサイトの問題は自作で IPA の過去問ではないと明記。2022年4月25日のサンプル問題の問題数と解答の有無は、事実集にないので数字を書かず「IPA のページで確認してください」とした。一部しか公開されない理由も、資料にないので「説明は見つからなかった」と書いた。
  - 勉強時間の記事：時間数（「○時間で合格」）は1つも書いていない。段階は「読める → 追える → 時間内に解ける」の3つ（勉強法の記事の「型を知る」は3つ目にまとめたと本文に書いた）。1か月・3か月の計画の表は「何を何問」で書き、問題の数は公式の目安ではなく例だと明記。合格率は書いていない（合格点の記事に表があるため）。
  - `src/lib/articles.ts`：ARTICLES に2件（並びは 科目Bとは → 合格点 → 過去問 → 勉強法 → 勉強時間 → 擬似言語 → …）。説明文の上限 `ARTICLE_DESCRIPTION_MAX_LENGTH`（120字）を足した。単体テストから読めるよう、`@/lib/brand` の import を相対パス（`./brand`）にした（Vitest に `@/` の設定がないため）。
  - 既存の記事：「科目Bとは」の「何から始めればよいか」に2本、「勉強法」の「全体の流れ」に勉強時間・「教材の選び方」に過去問へのリンクを足し、2本の updated を 2026-11-21 に。記事の一覧の説明文に2つの話題を足した（112字）。`docs/spec/03-features.md` 9章の「記事の予定」を公開済みに直した。
  - テスト：`src/lib/articles.test.ts`（新しく21本）。一覧の形（名前の重なり・日付・記事のファイルがあること・フォルダと一覧が合うこと）、並び、新しい記事の説明文が120字以内、過去問の記事に「全○回」がなく IPA の PDF へ直接リンクしていないこと、勉強時間の記事に2けた以上の時間数がないこと、記事どうしのリンク切れがないこと。
  - 確認：lint・単体テスト587本・build（476ページ。新しい2本も ◐ で生成）が通過。目次の id と章の id が合うことを、ファイルとビルドした HTML で確かめた。
  - **まだ：** E2E（`articles.spec.ts`・`a11y.spec.ts` は ARTICLES から作るので、2本は自動で対象になる）は実行していない（ほかの作業とぶつからないよう、まとめて実行する決まりのため）。本文の内容（とくに計画の例の問題の数と、科目Aとの時間の分け方の考え方）は、開発者の目で一度読んでほしい。2022年4月25日のサンプル問題の問題数を IPA のページで確かめたら、表に足せる。
  - レビュー（2026-11-21）：動かして確かめた（10:00 のビルドを `next start -p 3100` で起動し curl）。2本とも、題名・説明・canonical・OGP・構造化データ（Article・パンくず）・目次の id・sitemap.xml（lastmod 2026-11-21）・記事の一覧・トップページのリンクが合っていて、noindex は付いていない。正解・解説・例題は載っていない。`"use cache"` は使っていない。
  - レビューで直したこと：過去問の記事の表で「IPA のページで確認してください」になっていた 2022年4月25日のサンプル問題を、IPA の PDF を開いて確かめ、「6問」「あり（解答例と出題趣旨）」にした（問1〜5がプログラム、問6が情報セキュリティ。問6は20問セットの問17と同じ題材）。事実集（`docs/research/fe-kamoku-b-facts-2026-11-14.md` 7章）にも、確認日 2026-11-21 の行を足した。20問セットの「実際に出題された問題ではありません」という言い切りを、「今の形式が始まる前に見本として公開されたもので、公開問題とは別のもの」に直した。かぎかっこ付きの言いかえ（「こういう問題が出ます」）をやめた。`tests/e2e/a11y.spec.ts` のコメントの「8本」を10本に直した。

- 2026-11-21 SEO：内部リンク（模擬試験・練習・セットの開始画面・擬似言語・今日の1問 → 個々の解説記事）と、/playground の題名の短縮
  - なぜ：本番の HTML では、個々の記事へのリンクはトップページ・/articles・記事どうしにしかなく、/mock・/practice・/sets/*（41ページ）・/playground・/q・/q/*（198ページ）からはフッターの一覧へのリンクだけだった。記事→問題ページ（2026-11-18）の逆向きを作り、記事の題名（検索語を含む）をリンクの文字にして、検索エンジンに記事の大事さと内容を伝える。問題を解いた人がそのまま記事を読める流れにもなる。
  - `src/lib/articles.ts`：`pickArticlesForSubCategory(subCategory, category, max = 2)`（relatedSubCategories が合う記事を ARTICLES の順で max 本まで。なければ algorithm → kamoku-b-algorithm、security → kamoku-b-security）。
  - `src/components/article/RelatedArticles.tsx`（サーバー側の部品）：見出し・任意の説明・記事の名前の配列を受け、getArticle で題名を読んで（一覧にない名前はビルドで気づける）section＋h2＋ul で並べる。見た目はトップページの「科目Bの解説記事」と同じ。
  - 置いた場所（どれもページの最後）：/mock（時間配分・合格点・科目Bとは）、/practice（勉強法・トレース・擬似言語）、/sets/[setId] の開始ボタンの下（mock：時間配分・合格点、practice：勉強法・トレース）、/playground の「対応している書き方」の下（擬似言語・トレース）、/q の一覧の下（勉強法・アルゴリズム・セキュリティ。Suspense の外）、/q/[questionId] の「ほかの問題も解く」の下（「この分野の解説記事」。subCategory で選ぶ。日付で変わらないので Suspense・connection() の外。theme は使わない）。SetListPage の「全◯回」の文やセットの並びには触っていない。
  - /playground：題名を「擬似言語をオンラインで実行（科目B・トレース表つき）」に（サイト名と合わせて56字 → 44字）。説明文を97字に（実行・トレース表・Python から変換・無料・登録不要を残す）。h1・構造化データの name は変えていない。題名を確かめている E2E はなかった（grep）。
  - テスト：`src/lib/articles.test.ts` に4本（分野が合う記事・合わないときの代わり・max を超えない・返した記事が必ず ARTICLES にある）。E2E：`tests/e2e/sns-question.spec.ts` に「この分野の解説記事」のリンクを押すと記事が開くテスト、`tests/e2e/smoke.spec.ts` に /mock・/practice・/sets/mock-01・/playground・/q の main の中に /articles/ へのリンクがあり、開けるテスト（modes.spec.ts は sandbox の利用者が要るので、ゲストで確かめられる smoke.spec.ts に置いた）。
  - 確認：lint 通過。単体テストは 589/591 本が通過（落ちた2本は、別の作業中の content/questions の書きかけ〈alg-0182・0194・0197〉による parser.test.ts と、負荷による interpreter.test.ts の時間の上限で、単独で実行すると通る）。build 通過。ビルドした HTML で、/q/sns-0001・/playground・/mock・/practice・/sets/mock-01・/q に記事へのリンクがあることと、/playground の題名を確かめた。E2E は smoke.spec.ts・sns-question.spec.ts の15本が通過（a11y.spec.ts は未実行。まとめて実行するとき、/mock・/practice・/sets/mock-01 は既存の一覧でそのまま調べられる）。
- 2026-11-21 SEO：/single（1問ずつ）を「分野別に解ける問題」の入口ページにした（分野・難易度の説明をサーバー側の HTML に足す）
  - なぜ：/single は sitemap に載っている（priority 0.7）のに、本番の HTML の本文は見出しと説明1文と「読み込んでいます…」だけ（約250字、h2 なし）で、中身のないページと見られやすかった。「科目B 分野別」「科目B 練習問題 再帰」のように分野で問題を探す人に合うのはこのページなので、分野の言葉を、だれが見ても同じ文章としてサーバー側で出す。
  - `src/lib/single-guide.ts`（新規）：`SUB_CATEGORY_GUIDE: Record<SubCategory, { text; articleSlug? }>`（18分野の「どんなことを問うか」を1〜2文。問題プールの個々の問題・theme は見ずに一般的な説明として書いた。問題数は書かない）と `DIFFICULTY_GUIDE: Record<Difficulty, string>`。記事は basic → 擬似言語、control・array → トレース、search・sort・recursion → アルゴリズム、セキュリティの6分野 → セキュリティ、そのほかは省略。
  - `src/app/single/SingleGuide.tsx`（新規。サーバー側の部品）：SingleScreen の下に h2「選べる分野」（分野ごとの h3 と dl。記事があれば「解説記事：<題名>」）、「難易度の目安」、「1問ずつモードの使い方」（SingleScreen・shared/single-mode.ts の今の動きのとおり：未解答 → 前にまちがえた → 前に正解した の順、すぐに正誤と解説、「間違えた問題を解き直す」のタブと克服済み、マイページの分野別・難易度別の正答率）、「ログインしないで試すなら」（/q・/sets/practice-01・/sets/mock-01。回の数は GUEST_SET_LIMIT から読む）。
  - `src/app/single/page.tsx`：題名を「科目B 分野別の練習問題（1問ずつ・解説つき）」に、説明を99字に（分野の例と「無料の会員登録で使えます」）。h1「1問ずつ」は変えていない（ヘッダーのリンクの名前と同じため）。
  - 要確認：難易度の説明は、06-question-pool.md に段階ごとの詳しい定義がなかったため、02-data-model.md の「1＝基礎、2＝標準、3＝応用」と取り込み時の対応（基礎・基礎～応用・応用）に合わせて書いた。開発者の目で確かめてほしい。
  - テスト：`src/lib/single-guide.test.ts`（4本：18分野すべてに説明・長さ、記事の名前が ARTICLES にある、セキュリティの6分野の記事、3つの難易度）。E2E `tests/e2e/modes.spec.ts` に1本（request.get で受け取った HTML に18分野の名前〈dt〉と /q・/sets/mock-01・/sets/practice-01 へのリンクがある、画面に見出しとリンクが見える）。a11y.spec.ts の一覧には /single がもうあった。
  - 確認：lint 通過。単体テストは 652/653 本が通過（落ちた1本は、別の作業中の content/questions の書きかけ〈alg-0182・0194・0197・0217・0225〉による parser.test.ts）。build 通過。ビルドした `.next/server/app/single.html` で、18分野の名前・3つのリンク・h2・題名・説明があり、script を除いた本文がおよそ2,600字になったことを確かめた。E2E は modes.spec.ts の5本と、a11y.spec.ts の /single の3本（axe のゲスト・ログイン、375px）が通過。
  - レビュー（2026-11-21）：分野ごとの記事を `SUB_CATEGORY_GUIDE` の articleSlug に別に書いていたため、`src/lib/articles.ts` の relatedSubCategories（問題のページの「この分野の解説記事」が使う）と2か所に分かれ、すでに再帰の記事（問題のページ：トレース、/single：アルゴリズム）が食い違っていた。articleSlug をやめて `SUB_CATEGORY_GUIDE` を `Record<SubCategory, string>` にし、SingleGuide は `pickArticlesForSubCategory(sub, category, 1)` で選ぶようにした（記事のなかった文字列処理などの6分野にも、分野ごとの代わりの記事が付く）。テストは「記事の名前が ARTICLES にある」「セキュリティの6分野」の2本を、「並べる分野すべてに記事が1本つく」1本に置き換えた。
- 2026-11-21 SEO：分野別の解説記事を2本追加（再帰の読み方・スタックとキューと連結リスト）
  - 追加した記事：`/articles/kamoku-b-recursion`（呼出しを1行ずつ表に書き、字下げで深さを表す。出力の順を問う例題 openBox を最後まで追う。よくある間違い・全部を追わない工夫・/playground で見比べる）・`/articles/kamoku-b-data-structures`（スタックとキューの違い、配列で作るときの位置の変数と空の条件、例題1：番号札のキュー、連結リスト、例題2：停留所のリスト、よくある間違い）。なぜ：今の記事は試験の全体と解き方の手順が中心で、分野を1つ深く説明する記事がなかった。「科目B 再帰 トレース」「科目B スタック キュー」「科目B 連結リスト」は試験要綱の出題範囲の言葉で、つまずいた人が分野の名前で探す。例題を /playground で動かして確かめる流れは、このサイトにしかない。
  - 例題：記事専用に新しく作り、プログラムは `src/lib/article-programs.ts` に置いた（page.tsx は Vitest から読めないため）。問題プール・SNS の問題と、theme だけでなくプログラムの形（終わる条件・呼出しの形・出力の位置、配列の使い方、参照の付け替え）でも比べた。先頭に足す形・p の次に差し込む形は alg-0151・alg-0116・alg-0023・alg-0069 の空欄の答えになるので使わず、末尾に足す形にした。リングバッファの式（alg-0004 の空欄）も書いていない。調べたことは各記事の先頭のコメントに書いた。実装の最後にもう一度調べ直した。
  - `src/lib/articles.ts`：ARTICLES のアルゴリズムの後に2件（説明文は107字・103字）。`pickArticlesForSubCategory` を、分野の解説の記事の中で relatedSubCategories の数が少ない記事を先にするようにした（再帰の問題・/single で、再帰の記事が2本の枠に入るように。前は ARTICLES の順でトレース・アルゴリズムだけだった）。single-guide.ts は articleSlug をもたず、この関数で選ぶので、変更は要らなかった。
  - リンク：アルゴリズムの記事の「処理の型」の表（再帰・スタックとキュー・リストの行）と、トレースの記事の「繰返し・配列・関数の呼出しでの書き方」の再帰のところから新しい記事へ。2本の updated を 2026-11-21 に。記事の一覧の説明文に「再帰」「スタック・キュー・連結リスト」を足した（120字。「過去問（公開問題）」→「過去問」、「擬似言語の読み方」→「擬似言語」に短くした）。`docs/spec/03-features.md` 9章を更新。
  - テスト：`src/lib/article-programs.test.ts`（新規17本。runPseudo で答え・呼出しの表・トレース表の front と rear・まちがいの選択肢になる読み方・空のときの扱い・配列の範囲の外を確かめる）。`src/lib/articles.test.ts`（並び、説明文の言葉、2本の決まり〈article-programs から読む・要素番号の書き方・全○回がない・出典・先頭のコメント・リンク〉、記事どうしのリンク、再帰・スタックとキュー・リストの記事の選び方）。
  - 確認：lint 通過。単体テストは 728/730 本が通過（落ちた2本は、別の作業中の content/questions の書きかけ〈alg-0182・0194・0197・0217・0225〉による parser.test.ts と、負荷による interpreter.test.ts の時間の上限。interpreter.test.ts は単独で 118 本すべて通過）。build 通過。ビルドした HTML で、2本の題名・目次の id・「出題のねらい」などが入っていないこと、トレース・アルゴリズムの記事と /single に新しい記事へのリンクがあることを確かめた。
  - **まだ：** E2E（`articles.spec.ts`・`a11y.spec.ts` は ARTICLES から作るので、2本は自動で対象になる）は実行していない（足したのは Vitest だけで、E2E のファイルは足していないため）。本文（とくに例題と「よくある間違い」）は、開発者の目で一度読んでほしい。
- 2026-11-21 SEO：分野別の解説記事を2本追加（クラス〈オブジェクト指向〉の読み方・二分木とグラフの読み方）
  - 追加した記事：`/articles/kamoku-b-class`（クラスの出方〈記述形式にクラスの宣言の決まりがなく、問題文の表で説明される〉、言葉の整理、インスタンスを1つの箱として書く表、例題：鉢植えのクラス Plant のインスタンス2つ、よくある間違い〈同じインスタンスを指す2つの変数・未定義の参照・初めの値〉、/playground で確かめる〈「クラス: 名前」はこのサイトの書き方で IPA の書き方ではない、継承は実行できない〉）・`/articles/kamoku-b-tree-graph`（木とグラフの言葉、二分木を配列で表す〈要素番号と左右の子の表〉、例題1：配列で表した二分木を通りがけ順にたどる、隣接行列、例題2：つながっている地点を並べる、よくある間違い〈要素番号の始まり・行と列・子がないときの値〉。図は使わず表と字下げした文字）。なぜ：クラスと「木・グラフを配列で表す問題」は、プログラムの追い方より前に表現の意味が分からず止まる人が多い分野で、「科目B オブジェクト指向」「基本情報 二分木 配列」「隣接行列 擬似言語」で探す人に合う。細かい分野 oop・tree-graph に対応し、「今日の1問」と /single へつながる。
  - 例題：記事専用に新しく作り、`src/lib/article-programs.ts` に3つ（PLANT_CLASS_PROGRAM・TREE_VISIT_PROGRAM・ROAD_NEIGHBORS_PROGRAM）。問題プール・SNS の oop（26問）・tree-graph（30問）のすべてのプログラムと空欄・答えを読み、名前・形でも探した。子から親の要素番号を求める式は sns-0103 の空欄の答えなので書かない（テストで「÷ 2」がないことを確かめる）。隣接行列は alg-0039 の空欄（出ている辺を数える式）に近づかないよう、向きのない辺のグラフにし、if で数える形にした。alg-0044 の c.add(a.value) の形も避けた。調べたことは各記事の先頭のコメントに書き、実装の最後にもう一度調べ直した。
  - `src/lib/articles.ts`：ARTICLES のスタック・キュー・連結リストの後に2件（題名はサイト名と合わせて60字・51字、説明文は108字・103字）。oop・tree-graph の問題の「この分野の解説記事」と /single は、今までの代わりの記事（アルゴリズム）から新しい記事になる（single-guide.ts は pickArticlesForSubCategory で選ぶので、変更は要らなかった）。
  - リンク：アルゴリズムの記事の「処理の型」（木・グラフの行にリンク、クラス・オブジェクトの行を追加）と、擬似言語の記事の「普段のプログラム言語と違うところ」（6. 二次元配列のあとにリンク、7.「.」の説明を追加）から新しい記事へ。2本の updated を 2026-11-21 に。記事の一覧の説明文に「クラス」「木・グラフ」を足した（120字に収めるため、言い回しを短くした）。`docs/spec/03-features.md` 9章を更新。
  - テスト：`src/lib/article-programs.test.ts`（新規23本。runPseudo で答え・箱の表・呼出しの表・トレース表・まちがいの選択肢になる読み方・同じインスタンスを指す変数・未定義の参照・要素番号が0から始まるとき・行列が対称なことを確かめる）。`src/lib/articles.test.ts`（並び、説明文の言葉、題名の長さ、2本の決まり〈article-programs から読む・全○回がない・出典・先頭のコメント・リンク、クラスの宣言の決まりがないこと・継承、要素番号の書き方・親の式を書かない・画像を使わない〉、記事どうしのリンク、oop・tree-graph の記事の選び方）。
  - 確認：lint 通過、`tsc --noEmit` 通過。単体テストは 783/784 本が通過（落ちた1本は、別の作業中の content/questions の書きかけ〈alg-0182・0194・0197・0217・0225・0252〉による parser.test.ts）。build 通過。ビルドした HTML で、2本の題名（60字・51字）・目次の id、アルゴリズム・擬似言語の記事と /single に新しい記事へのリンクがあることを確かめた。
  - **まだ：** E2E は実行していない（E2E のファイルは足していないため。`articles.spec.ts`・`a11y.spec.ts` は ARTICLES から作るので、2本は自動で対象になる）。本文（とくに例題と「よくある間違い」）は、開発者の目で一度読んでほしい。
- M15 学習日記（2026-11-21 設計。開発者の決定：ログインした人だけ、本人だけが読み書き、1日1件、日本の日付）
  - 設計で決めたこと：モデル `StudyDiary`（`id`＝`${sub}#${date}`、GSI `userId`＋`date`）。書くのは Lambda `saveStudyDiary` だけ（UserSettings と同じ理由）、読むのは `getStudyDiary`（1か月分＋その月の日ごとの解いた数・正解の数を AnswerHistory から求める。日記には写さない）。要確認 D1〜D6 は 03-features.md 11-6
  - [x] `shared/study-diary.ts` と単体テスト（36本。日付の境目 UTC 14:59:59.999／15:00、2026-11 の日曜はじまり、2027-02、月またぎ）
  - [x] モデル `StudyDiary` とカスタム操作（`amplify/data/resource.ts`）、Lambda `get-study-diary`・`save-study-diary`（DB の読み書きは `_lib/study-diary-db.ts`）、`backend.ts` の権限と `custom.tables`
  - [x] 退会で日記も消す（`USER_ID_INDEX`・`delete-account/handler.ts`・05-operations.md 5章）と、退会の結合テストへの追加
  - [x] 画面から呼ぶ関数 `fetchStudyDiary`・`saveStudyDiary`（`src/lib/api.ts`）
  - [x] 結合テスト `tests/integration/study-diary.test.ts`（19本。2026-11-21 に sandbox へ反映して通過。索引の名前 `studyDiariesByUserIdAndDate` は、sandbox のテーブルを DescribeTable して確かめた〈userId＋date〉）
  - [x] 画面：マイページの「学習日記」の欄（日記を書く・カレンダー）、ゲストへの案内、結果画面の「日記に書く」
    - 部品は `src/components/diary/`：`StudyDiarySection`（欄全体。ゲストには案内、ログイン中は選んだ日とカレンダー。読んだ月は覚えておき、読み直さない）、`DiaryDay`（選んだ日。書いてあれば保存した内容と「書き直す」、なければ入力欄。「保存しました」を aria-live で知らせる）、`DiaryEditor`（時間・手ごたえ・メモ。保存の前に parseDiaryInput、メモは「あと○文字」、通信中は「保存しています…」）、`DiaryAutoRecord`（解いた問題・正答率）、`DiaryCalendar`（日曜はじまりの table。✎・「12問」・今日の枠・aria-pressed・書けない日は disabled、前の月／次の月）。日付の書き方と月の移動は `src/lib/diary-format.ts`（単体テスト5本）
    - 計画とちがう点：手ごたえのボタンは radiogroup ではなく、`fieldset`＋`aria-pressed` のボタンにした（もう一度押すと選ばない状態に戻る動きが、ラジオボタンの決まりと合わないため）。書いてある日は、はじめは保存した内容（メモは whitespace-pre-wrap の文字）を出し、「書き直す」で入力欄にした
    - 結果画面（`ResultScreen.tsx`）：受験ID がある結果だけ「✎ 日記に書く」（`/mypage?diaryDate=<提出した日>#study-diary`）。マイページは URL の diaryDate を isDiaryDateSelectable で確かめ、その月を読み終えたら #study-diary までスクロールする（useSearchParams は Suspense が要るので使わない）
    - マイページ（`MyPageScreen.tsx`）：連続学習日数の直後に置いた。ゲストの表示にも日記の案内を出す
  - [x] E2E `tests/e2e/diary.spec.ts`（16本。ゲスト3本・ログイン13本。2026-11-21 に sandbox で全部通過。テストの前に今日と昨日の日記を管理者の権限で消す）
  - [x] `lint`・`test`・`build`
  - [x] 要確認 D1〜D6 の返事：すべて案のとおり（2026-11-21）。日記の欄の場所は「成績の項目のいちばん下（間違えた問題の下）」に決まったので移した（MyPageScreen.tsx、仕様 03 の 4-2・11-3）。
  - [x] dev に push して dev のビルドとゲストの E2E を確かめ、main に反映（2026-11-21 の main ジョブ26 で一緒に反映）。本番のテーブル StudyDiary の PITR と、Lambda の環境変数を確かめる（2026-11-22：本番のテーブル `StudyDiary-2ttpz…` の PITR は ENABLED。本番の getStudyDiary・saveStudyDiary・deleteAccount の Lambda の TABLE_STUDY_DIARY が本番のテーブルを指し、getStudyDiary の TABLE_ANSWER_HISTORY も本番のテーブル。実行環境は nodejs24.x）
  - [ ] 本番でログインした表示は開発者が手で確かめる
  - レビューの指摘で直したこと（2026-11-21）
    - **sandbox に反映できなかった**：カスタム操作の名前 `getStudyDiary` が、モデル `StudyDiary` を作ると Amplify が自動で作る「1件を読む」操作の名前と同じで、`Object type extension 'Query' cannot redeclare field getStudyDiary` で反映が止まっていた。GraphQL の操作の名前を `getMyStudyDiary` にした（`getMyStats` とそろえる。中の Lambda の名前は `getStudyDiary` のまま）。`src/lib/api.ts`・結合テスト・02-data-model.md・08-roadmap.md・03-features.md も合わせた。反映のあと、結合テスト（study-diary 19本・delete-account）と E2E を流した
    - 結果画面の「日記に書く」（Next.js の `<Link>` での移動）で、`diaryDate` を見落として今日が開くおそれ：Next.js 16 では URL の書き換えが新しいページを描いたあとになるため。`useSyncExternalStore` で URL を読むようにした（描いたあとに読み直し、変わっていれば描き直す）。選んだ日は「利用者が選んだ日 → URL の日 → 今日」の順に決める
    - 時間の欄：`type="number"` だと「1e」「abc」がブラウザで空の値になり、書き直しで前の時間が知らないうちに消えた。`type="text"`＋`inputMode="numeric"` にして、parseDiaryInput（サーバーと同じ関数）で「数字で書けます」と知らせる
    - 保存の失敗の文：サーバーの日本語の理由（例「日記を書けるのは、365日前までです。」）はそのまま出し、「通信の状態を確かめて…」は通信のエラー・英語のエラーのときだけにした（`saveStudyDiary` が文を決めて投げる）
    - 文言を命令口調でなくした：「0〜1440分で書けます」、エラーの文（「数字（0〜1440の整数）で書けます」「0〜1440分の整数で書けます」「小数は使えません」「3つから選べます」。`shared/study-diary.test.ts` の確かめも合わせた）
    - まだ書いていない日に空のまま保存したとき、「消しました」ではなく「書いた項目がないので、保存しませんでした。」
    - フォーカス：保存した・やめた → 「書き直す」、「書き直す」→ 勉強した時間の欄、カレンダーで日を選ぶ → 日記の欄の見出し（tabIndex=-1。見えていなければそこまで画面を動かす）
    - カレンダー：表の前に「カレンダーを飛ばす」ボタン（Tab で来たときだけ見える）。日のボタンの読み上げの名前を aria-label から sr-only の文字にした（ログインしての axe で、今日のボタンが label-content-name-mismatch〈serious〉になっていた。見た目の「21 12問」が名前にそのまま含まれていなかったため）
    - 書きかけがあるのにほかの日を押したら `confirm` で確かめる。開いたまま日付が変わったら、画面に戻ってきたとき（visibilitychange・focus）に今日と月のデータを新しくする（書きかけがあるときは次の機会に）
    - ゲストのマイページで「ログイン・新規登録」のボタンが2つ続いていたので、日記の案内のほうは文の中のリンク「ログインして学習日記を書く」にした
    - 03-features.md：11-3 を実装に合わせた（aria-pressed にした理由、保存した内容を出してから「書き直す」、0問のときの2つの文、上のフォーカス・失敗の文など）。4-2 にマイページの並び（連続学習日数の直後に学習日記）を書き足した
    - テストを足した：結合テストに「練習を提出すると、解いた問題がセットの問題の数だけ増える」。E2E に「結果画面から来たとき、解いた問題がセットの問題の数だけ増える」「前の日の受験の『日記に書く』で前の日が開く」「全部空にして消す」「空のまま保存」「保存の失敗（通信・サーバーの理由。page.route）」「時間に 1e」「キーボードだけで保存・書き直す・やめる」「カレンダーで選ぶと見出しにフォーカス」「ログインしての axe（入力欄・保存した内容・375px）」
    - 確認：lint・build 通過。単体テストは parser.test.ts の1本（別の作業中の content/questions の書きかけ）を除いて通過。sandbox に反映して、結合テスト `study-diary.test.ts`・`delete-account.test.ts` が通過、E2E `diary.spec.ts`（16本）・`mypage.spec.ts`・`a11y.spec.ts` が通過（mypage.spec.ts の1本は、まとめて流したときに1度だけ時間の都合で落ち、単独とファイルごとのやり直しでは通過）
  - 通しの確認（2026-11-21、sandbox）
    - `npx ampx sandbox --once` で今のバックエンドを sandbox に反映（getStudyDiary・saveStudyDiary の Lambda が更新。amplify_outputs.json は .gitignore で Git に入らないことを確認）
    - 結合テスト：`npx vitest run --config vitest.integration.config.mts tests/integration/study-diary.test.ts tests/integration/delete-account.test.ts tests/integration/streak.test.ts tests/integration/mypage.test.ts` → 4ファイル 53本が通過
    - 2人の利用者（study-diary-a・b）で「本人以外は読めない」を確かめるテストを2本足した：B が索引の API `listStudyDiaryByUserIdAndDate` に A の userId を入れても A の日記は出ない（userId を引数で受け取る入口なので、get・list とは別に確かめる）／B が同じ日付で保存しても A の日記は書き換わらず、B の日記ができる。study-diary.test.ts は 21本すべて通過
    - E2E：`npx playwright test tests/e2e/diary.spec.ts tests/e2e/mypage.spec.ts tests/e2e/streak.spec.ts tests/e2e/account-delete.spec.ts` → 23本すべて通過
    - 本番への反映は、dev → main に入れたときに Amplify Hosting が行う（sandbox には反映済み、dev・本番はまだ）

## 模擬試験 第12〜16回（新しい問題100問）

- 問題の作成と検証（2026-11-21）：alg-0177〜0256（80問）・sec-0045〜0064（20問）。status は 100問すべて verified（reviewed にするのは開発者の目視のあと。本番への反映もまだ）
  - バッチ01〜10（各10問。01：alg-0177〜0184・sec-0045〜0046、02：alg-0185〜0192・sec-0047〜0048、03：alg-0193〜0200・sec-0049〜0050、04：alg-0201〜0208・sec-0051〜0052、05：alg-0209〜0216・sec-0053〜0054、06：alg-0217〜0224・sec-0055〜0056、07：alg-0225〜0232・sec-0057〜0058、08：alg-0233〜0240・sec-0059〜0060、09：alg-0241〜0248・sec-0061〜0062、10：alg-0249〜0256・sec-0063〜0064）を、作成とは別のセッションで検証した。バッチ01〜07 は全問合格、08〜10 は各1問が要確認（答えはどれも一致）
  - 要確認だった3問と直し（どれも答えは変わらない。直したあとに1問ずつのバッチで再検証して合格）
    - alg-0235（バッチ08 → 11）：空欄 a・b と、関数 play の局所変数 a・b が同じ文字で読みにくい、という指摘。局所変数を cp・cq に変えた
    - sec-0061（バッチ09 → 12）：表2(二)の「最後の行」が、W に追記した行か、その後に追加された行か読み分けられる、という指摘。(一)(二) に「Wへの追記が済んだ直後（次の行が追加される前）」、(二) に「最後の行（Wに行番号が保管された行）」と書いた
    - alg-0253（バッチ10 → 13）：空欄 a・b と、配列 a・b が同じ文字で紛らわしい、という指摘。配列を dst・src に変えた
  - バッチ04 は照合の結果が全問合格（10/10、要確認 0。result.json の problems はすべて空）だったのに、status が draft のままだった（status を付ける指定 `--set-status` が付いていなかったと考えられる）。`uv run --project tools/verify tools/verify/compare.py content/verify/batch-20261121-04 --set-status` で10問を verified にした
- 擬似言語の構文解析の回帰テスト（`shared/pseudo/parser.test.ts`「空欄のないプログラムは、すべて文法の誤りなしで読める」）で落ちていた6問を直した（2026-11-21）。答えに関わらない書き方の直しなので、再検証はしていない。work/ の Python を実行して、トレース表と正解が変わらないことを確かめた
  - プログラムではないものを code に入れていた3問
    - alg-0182：住所録の1行（CSV の形のデータ）を code から box（枠で囲んだ図）に変えた。字の位置をそろえる必要がないため
    - alg-0197（座席番号を3行3列に並べた図）・alg-0252（「*」と「.」で描いた山の形）：字の位置をそろえて見せるため、既存の alg-0089（数のマス目）・alg-0074（回転の図）と同じく code のままにし、テストの NOT_PROGRAMS に理由を書いて足した
  - プログラムの最後の出力の行が、擬似言語の文法で読めない日本語の文だった3問
    - alg-0194：「d1，d2，d3 の順に，部署ごとの社員の id の並びを出力する」を、プログラム2に手続 show(Dept: d)（members[1]〜members[count] の id を for で順に出力する）を足して、main から show(d1)・show(d2)・show(d3) を呼ぶ形にした
    - alg-0217：「ev.joined（ev.waiting）の各要素の no を，要素番号の順に出力する」を、for で ev.joined[i].no（ev.waiting[i].no）を出力する形にした（main に「整数型: i」を足した）
    - alg-0225：「p.balance，q.balance，r.balance，s.balance の値を，この順に出力する」を「p.balance と q.balance と r.balance と s.balance をこの順に出力する」にした
  - 確認：`npx vitest run shared/pseudo/parser.test.ts` 18本通過、`npm run content:check` エラーなし（status：reviewed 220・verified 100）、`npm run lint` 通過、`npm run test` 784本すべて通過
- [x] セットの組み立て（2026-11-21、06-question-pool.md 1-3）：模擬試験の上限を 11 → 16。appendMockSets は、足す回が2つ以上のとき、スネーク配りでなく ID の順に16問・4問ずつ区切る（企画どおりの回にするため）。`npm run content:build-sets`（今のセットを残して足す）で sets.json に mock-12〜16 を足した（どの回も難易度 2 / 10 / 8・平均 2.3、isFree は false）。第1〜11回・練習30セットは1つも変わっていないことを、元の sets.json と比べて確かめた。記事3本の「全11回」を「全16回」に。仕様 02・06 を更新
  - 単体テスト（set-builder.test.ts）：上限16、第12〜16回が ID の順の企画どおりの組合せ・無料ではない・第1〜11回と練習が変わらない・上限を超えて足さない・くり返しても変わらない。本物の sets.json で、checkSets 合格・足し直すと同じ中身・各回が企画どおりの問題で 2 / 10 / 8
  - 確認：content:check エラーなし（320問、セットも構成ルールどおり）、lint 通過、build 通過、E2E（modes・smoke・articles）39本通過。単体テストは 792/793 本通過。**落ちた1本は src/lib/set-summary.test.ts「セットの名前を除いた部分も、ページごとに違う」**：第11〜16回は分類の数と難易度が同じなので、開始画面の説明文が「第◯回」のほかは同じになる（00-overview.md の要確認 Q6）
  - レビュー（2026-11-21）：第1〜11回・練習30セットが HEAD の sets.json と同じこと、第12〜16回が各20問（16＋4）・重複なし・ほかの回と重ならないこと、「全11回」の直し残しがないことを確かめた。**新しい100問の正解の並びに偏りがある**：どの回も問1から順に ア→イ→ウ→エ をくり返し（20問で ア5・イ5・ウ5・エ5）、解答群が5〜6個ある93問でも正解がオ・カになる問題が1問もない（前の220問では オ21・カ3）。reviewed にする前に、解答群の並べ替え（2026-11-18 の第11回と同じ対応）を開発者が決める
  - 要確認 Q6 の決定（2026-11-21、開発者）：回の番号だけが違う形を認める（テーマ名は出さない決まりはそのまま）。set-summary.test.ts のテストを「内訳（分野ごとの問題数・細かい分野の問題数の並び・難易度ごとの問題数）が同じセットどうしは、名前を除いた説明文が同じでもよい。内訳が違うセットどうしは違うこと」を確かめる形に直し、「セットの名前はすべて違う」テストを足した。題名・h1・本文の回の番号は回ごとに違うので、検索エンジンは別のページとして扱える
  - 確認（Q6 の決定のあと）：lint 通過、単体テスト 794本すべて通過、content:check エラーなし（reviewed 220・verified 100）、build 通過、E2E（modes・smoke）8本通過
- [x] 正解の並びの偏りの直し（2026-11-21 開発者の決定：並べ替えて再検証する。06-question-pool.md 1-3）
  - 決まった種（20261121）を使うスクリプト（リポジトリには残していない）で正解の位置を決めた：解答群の数ごとにどの記号もほぼ同じ数、1回の中で同じ記号が3問以上続かない、連続4問が記号の順にならない・周期2〜4のくり返しがない、回ごとの記号の数が見込みとの差1.5以内。並べ方は自然なものだけ（組合せの表は空欄 a の値ごとにまとめる、数や (一)・区画・PC の集合の列は小さい順）で、その中で元の並びからの変更が最も少ないもの
  - 56問の解答群の並びを変え、answer・choiceNotes（順番と文の中の記号。alg-0194 の「オと同じく」）・work/*.py の記号（CHOICES、assert の期待値、コメント。alg-0201・alg-0204 は位置で持つリストなので番号を直した）を同じ並べ替えで直した。正解の位置が元と同じになった44問は並びを変えていない
  - 正解の位置：全体 ア20・イ20・ウ20・エ18・オ16・カ6。4個（7問）ア2・イ2・ウ2・エ1、5個（53問）ア11・イ11・ウ11・エ10・オ10、6個（40問）ア7・イ7・ウ7・エ7・オ6・カ6
  - 回ごとの並び：第12回 アイオエアカウオアイウウアイオウイイエエ（ア4・イ5・ウ4・エ3・オ3・カ1）、第13回 アアウエアイイエウオウイエイアカウオウイ（ア4・イ5・ウ5・エ3・オ2・カ1）、第14回 アイエオオアエオアカウオイイウエアウカエ（ア4・イ3・ウ3・エ4・オ4・カ2）、第15回 アアオカウウオウアイエオアイエウイイエウ（ア4・イ4・ウ5・エ3・オ3・カ1）、第16回 アウウカアイエエアエエオイイオオウアオエ（ア4・イ3・ウ3・エ5・オ4・カ1）
  - 並べ替えにくかった問題：(一) などの集合や数だけの解答群は「小さい順」を保つと正解の位置が1〜2か所に決まる（alg-0204 はイ、alg-0207 はア、sec-0060 はウ、alg-0201・sec-0045・0049・0050・0052・0062・0064 は2か所から選んだ。sec-0051・0056・0058 は元の位置のまま）。この制約の中で上の分布にした
  - 100問の status を draft に戻し、再検証のバッチ `batch-20261121-14`〜`-23`（01〜10 と同じ問題を順に）を作った
  - 確認：100問のうち work/*.py がある92本をすべて `uv run --project tools/verify python` で実行して通過。100問を一時的に verified にした状態で `npm run content:check` エラーなし・`npm run test` 803本すべて通過。draft に戻した今は、draft がセットのプールに入らないため、content:check が mock-12〜16 についてエラー（22件）を出し、set-builder.test.ts の本物の sets.json のテスト3本が落ちる（再検証で verified に戻れば消える）。content:check には記号ごとの正解の数の表がないので、分布は上のとおりスクリプトで数えた
- 2026-11-21：バッチ14〜23 の再検証が全部合格。開発者の指示で `content:review` により100問を reviewed にした（問題プールは320問すべて reviewed）。
- 2026-11-21 本番に反映（開発者の指示）：`npm run seed` で dev・本番の DB に問題320問・セット46個を投入（本番は Question・QuestionKey が320件、ExamSet が46件）。dev のビルド（ジョブ69）と dev のサイトでゲストの E2E を確かめてから、main に d10b470 まで早送り（main ジョブ26）。本番の画面で /mock に第12〜16回、/sets/mock-12・mock-16 が 200、記事の「全16回」、ゲストの E2E 64本が通過。IndexNow 送信（29件、200）。
- 2026-11-21 SEO（インデックス登録）：Search Console の「検出 - 未登録 107・クロール済み - 未登録 88」を受け、開発者の決定で、解説が載る前の問題ページ（proxy で X-Robots-Tag: noindex, follow）とセットの開始画面（robots: noindex, follow）を noindex にして sitemap から外した（262件 → 29件）。/mock・/practice に各回の内訳と「選び方」を足した。dev に積んであった第12〜16回より先に出すため、93a8933 を main に cherry-pick（8ec3b9c、main ジョブ25）し、あとで dev に合流（d10b470）。
  - 残り（開発者）：Search Console で sitemap の再送信、2つの一覧で「修正を検証」、主なページの URL 検査でインデックス登録のリクエスト。本番で学習日記を書いて読み直せることを手で確かめる。

## 2026-11-21 擬似言語の実行環境の拡充

- トレース表に「どの手続の何段目か」を出し、値が変わったセルを目立たせる（拡充の1つ目。調査の擬似言語1・画面2・画面6の最初の一歩）
  - なぜ：科目Bのトレースは「どの手続の、どの変数が、いつ変わったか」を追う作業。今までの表は手続の区別がなく、再帰（recursion・tree-graph）では呼出しごとに別の n を見分けられず、呼び出し元に戻ると変数が消えたように見えた。全行で全部の変数を出すので、値が変わった所も目で探すしかなかった。
  - エンジン（足すだけ）：`RunOptions.traceDetail`（既定 false）。true のときだけ TraceStep に `proc`（主プログラムは null、メソッドは「クラス名.メソッド名」）・`depth`（callDepth）・`outputCount` を入れる。false のときは項目そのものを置かない（既存の toEqual のテスト・記事・SNS の確認は今までの形のまま）。内部の Frame に `proc` を足した。
  - 画面：TraceTable を `src/app/playground/TraceTable.tsx` に切り出し（「続きを表示」は `ShowMore.tsx` に）。/playground の実行だけ traceDetail: true。「どこ」の列（「主」「gcd（2段目）」、段数で字下げ）。同じ手続・同じ段の前の行と比べて、変わったセルを太字＋薄い accent の背景にし、sr-only の「（変わった）」を付ける。「順番」「行」「どこ」は sticky left。表の上の説明に「for の行の変数は、次の回の値に変わったあとの値です」などを足した。
  - テスト：interpreter.test.ts に5本（traceDetail なしならキーは line・vars だけ／再帰 f(3) の proc・depth／同じ名前の i で proc が分かれる／outputCount／メソッドの proc）。既存のテストは変えていない。E2E に3本（gcd で「gcd（2段目）」など／バブルソートで「（変わった）」／375px で横にスクロールしても「行」の列が見える）。
  - 確認：lint・build 通過。単体テストは 595/596 本が通過（落ちた1本は、別の作業中の content/questions の書きかけ〈alg-0182 など〉による parser.test.ts。interpreter.test.ts の重い2本は負荷で一度時間切れになったが、単独で 104 本すべて通過）。`npx playwright test tests/e2e/playground.spec.ts` は24本すべて通過。375px のスクリーンショットで、字下げ・固定列・印の見た目を確かめた。
  - 気づいたこと：sr-only の文字（position: absolute）は、基準になる要素がないと横スクロールの枠の外に置かれ、スマホ幅でページが横にはみ出す。変わったセルに relative を付けて直した（既存のはみ出しの E2E で見つかった）。
  - レビューで直したこと：「すぐ上の行が同じ手続・同じ段のときだけ比べる」だと、(1) `y ← gcd(84, 36)` のように関数から戻って代入した行（すぐ上は gcd の中）で y に印が付かない、(2) `fib(n − 1) + fib(n − 2)` の2つの fib（同じ手続・同じ段の別の呼出し）の n どうしを比べて「n が変わった」と見せてしまう、の2つが起きていた。エンジンが traceDetail のときに呼出しの通し番号 `call` を足し、比べる相手を「同じ呼出しの中で1つ前に記録した行」にした（`src/lib/playground-trace.ts` の comparisonRows、テストは `playground-trace.test.ts` に5本、interpreter.test.ts に1本、E2E に1本）。
- ステップ実行：1行ずつ進む・戻ると、プログラムの欄のその行に ▶ を付けて、その時点の変数を見せる（拡充の2つ目）
  - なぜ：結果がまとめて出るだけだと、トレース表の行番号を見てプログラムの欄を目で探すことになり、スマホ幅では欄と表の間を何度もスクロールする。科目Bで最も大事な「トレースする力」を、自分で1手順ずつ進めて、プログラムの行と変数の値を同じ画面で見比べながら身につけられるようにする。エンジンは変えていない（記録した trace を前から順に見せるだけ）。
  - 画面：`src/app/playground/TraceStepper.tsx`（新規）をプログラムの欄のすぐ下に出す。「最初へ」「1つ戻る」「1つ進む」「最後へ」（44px 以上、端では disabled。端で押せなくなったボタンのフォーカスは反対向きのボタンへ移す）、「12 / 全 85 手順（5行目）」（aria-live="polite"）、「どこ」、その時点の変数（変わった・新しく現れた変数は太字＋「（変）」）、その手順までの出力（最後の10個まで）。← → キーは枠の中にフォーカスがあるときだけ。PlaygroundScreen は位置を useState で持ち、実行するたびに 0、書き換えたら null（▶ も消す）。ProgramEditor の highlightLine に ▶ の行を渡す（エラーの × が優先）。TraceTable に任意の `onSelectStep`・`currentStep` を足し、「順番」をボタンにして押すとその手順へ移り、ステップ実行の枠までスクロールする。打ち切り時は「記録した最初の ◯ 手順まで進めます」。
  - 共通化：「変わった」の判定と「どこ」の文字を `src/lib/playground-trace.ts` に移した（`varChanged`・`whereLabel`・`stepVariables`）。表と一覧で印の付き方がずれないよう、どちらも comparisonRows の相手と比べる。
  - テスト：`playground-trace.test.ts` に6本（stepVariables：前の手順なし／値が変わった／新しく現れた／実際のトレースとの組み合わせ、varChanged、whereLabel）。E2E に5本（進む・戻るで ▶ と「◯ / 全 N 手順」が変わる〈← → キー・最後へ・出力も〉／「（変）」が付く／表の「順番」で移る／書き換えると ▶ が消える／390px で4つのボタンが 44px 以上・横にはみ出さない）。
  - 確認：lint・build 通過。単体テストは 648/649 本が通過（落ちた1本は、別の作業中の content/questions の書きかけ〈alg-0182 など〉による parser.test.ts）。`npx playwright test tests/e2e/playground.spec.ts` は30本すべて通過。390px・360px のスクリーンショットで、4つのボタンが1列に収まる（はじめは Button の px-4 が効いて「1つ／戻る」と折り返したので、px-1! で上書きした）ことを確かめた。
- 問題で使われる日本語の文を読めるようにする：「a と b の値を入れ替える」「X の先頭に v を追加する」「a ÷ b の余り」（拡充の3つ目）
  - なぜ：問題を作るときにこれからも使う書き方（配信専用の問題 sns-0134 の入れ替え、sns-0114 の先頭に追加）が読めず、学習者が問題の形を写して動かすとここで止まっていた。「÷ の商」は使えるのに「÷ の余り」が使えないのも予想外。新しい文・演算子を足すだけで、今まで読めていたプログラムの動きは変えていない。
  - エンジン：`ast.ts` に Stmt の `swap`・`prepend`。`lexer.ts` の語句に「入れ替える」「余り」。`parser.ts`：tryParseSwap（「式 [の値] と 式 [の値] を入れ替える」。出力の文より先に試し、違えば元の位置に戻す。左右とも変数・配列の要素・メンバ変数でなければ「入れ替えられるのは…」のエラー）、「の先頭 に 値 [の値] を追加する」（「先頭」のあとが「に」でも「の」でもないときのエラー文に両方の書き方を出す）、「÷ … の余り」は op "mod"（負の数のときの値をコメントに書いた：−7 ÷ 2 の商 は −3、余り は −1）。`interpreter.ts`：swap は両方の値を先に読み、既存の assign（型の確かめを含む）で入れ替えて record。prepend は append と同じ確かめ＋ removeFirst と同じく spend で手間を数える。0 で割った余りのエラー文に「÷ … の余り」も書いた。
  - テスト：parser.test.ts に7本、interpreter.test.ts に11本（配列の要素・変数・メンバ変数の入れ替え、型の違う変数の入れ替えはエラー、先頭に追加〈「の値を」の形・配列でない・型が合わない〉、7 ÷ 2 の余り＝1・−7 ÷ 2 の余り＝−1＝−7 mod 2、余り + 1 の優先順位、0 で割った余り）。既存のテストは変えていない。画面は変えていない。
  - 確認：lint 通過。単体テストは 670/671 本が通過（落ちた1本は、別の作業中の content/questions の書きかけ〈alg-0182・0194・0197・0217・0225・0252。どれも未コミット〉による parser.test.ts）。一時スクリプトで、問題プール（content/questions/body・content/sns/body）の code ブロック 436 個〈空欄は 1 に置き換え〉を変更前（HEAD）と変更後の parsePseudo にかけ、読めるものが 386 → 388（sns-0114・sns-0134 が新しく読める）、読めなくなったものは 0 個。
  - レビューで直したこと：swap が assign を2回呼ぶ作りだったため、「i と a[i] の値を入れ替える」で i を先に書き換えてから a[i] の場所を求め、別の要素（a[3]）に書いていた（{3, 1, 2}・i = 1 → {3, 1, 1} になっていた。正しくは {1, 1, 2}・i = 3）。`interpreter.ts` に resolvePlace（場所を先に決め、読む・確かめる・書くを分ける）を足し、「場所を決める → 両方読む → 両方の型を確かめる → 両方書く」の順にした。これで、型が合わないときに片方だけ書き換わった状態でエラーになることもなくなり、要素番号の中の関数も1回だけ呼ばれる。テストを2本足した（i と a[i]／a[i] と i、要素番号の中の関数は1回だけ）。手間の上限のエラー文に「先頭への追加」を足した。単体テストは 671/672 本が通過（落ちた1本は上と同じ書きかけの問題）。
  - 次の一歩：「同じインスタンスを参照している」「この順に出力する」の別の形。
- Python の print(a, b) を、Python と同じ1行の出力に訳す（拡充の4つ目）
  - なぜ：Python の授業でいちばんよく書く print(i, n)・print("合計は", n, "です") が「a と b をこの順に出力する」に訳され、実行すると値ごとに改行されて Python と出力が食い違っていた。notes にも説明がなく、訳が間違っていると受け取られやすかった。エンジンの「この順に続けて出力する」（output の concat。値を型を問わず文字にしてつなぐ）を使えば、str() なしで同じ1行にできる。エンジンは変えていない。
  - 翻訳（`shared/py2pseudo/emitter.ts` の emitPrint）：値が2つ以上なら `a と " " と b をこの順に続けて出力する`。sep= は文字列リテラルならそれをはさみ（sep="" なら何もはさまない）、変数・式はエラー（「sep= には、文字列（例："-"）を直接書きます」）。notes に「print(a, b) は，値のあいだに空白をはさんで1行に出力する形にしました」。値が1つのとき・pop() の出力・end= の扱いは今のまま。
  - テスト（`py2pseudo.test.ts`）：「この順に出力する」を期待していた4本を新しい形に直した（翻訳のテストなので。理由をコメントに書いた）。足したもの：print(a, b) の訳と notes、値1つなら今までどおり、sep="-"・sep=""、論理型・実数を含む print(a, b) で既存の notes も出る、sep= に変数で3行目のエラー、往復テストに print(a, b)・print("名前:", name, "年齢:", age)・print(x, len(q))・for の中の print(i, q[i])・print(1, 2, sep="-")・sep="" を、python3 で動かした出力と「行の配列」どうしで比べる1本（arrayBase 1・0）。ファイル先頭の説明も直した。見本（playground-py-samples.ts）には値が2つ以上の print がないので、変えていない。
  - 確認：lint 通過。単体テストは 678/679 本が通過（落ちた1本は、別の作業中の content/questions の書きかけ〈alg-0182・0194・0197・0217・0225・0252〉による parser.test.ts）。`npx playwright test tests/e2e/playground.spec.ts -g "Python から訳す"` は7本すべて通過。画面は変えていないので build は流していない。
  - レビューで直したこと：python3 と訳した擬似言語の実行結果を 17 本の例（負の数、「と」を含む文字列・空の文字列、再帰の中の print、論理型・実数、sep=", "・":"・"と"、pop() と組み合わせた while、日本語、二次元リスト、end= との組合せなど。arrayBase 1・0）で比べ、出力の食い違いはなかった。直したのは notes の文の2つ。(1) print-concat の notes が「空白をはさんで」だけで、sep=", " の訳と食い違って見えたので「空白（sep= を書いたときはその文字列）をはさんで」にした。(2) end= の notes が「値を1つずつ出力する形」のままで、値が2つ以上の print は1行にまとめるようになった今の訳と合わないので「print 1回ごとに1行ずつ出力する形」にした。テストは、sep= の notes・end= を付けた print(a, b) の訳と notes の確かめと、往復テスト（行ごと）に print("AとB", "", 3)・print(1, 2, sep=", ") を足した。値が1つの print(x, sep=s)（変数の sep）は、Python では sep が使われないのに訳せないエラーになるが、害は小さいので今のままにした。
  - 次の一歩：print(x, end=" ") を、ためておいて1行にまとめて出力する形。
- Python の f 文字列（f"x={x}"）を、+ でつないだ式に訳す（拡充の5つ目）
  - なぜ：今の Python の授業・教科書では出力をほぼ f 文字列で書くのに、f 文字列があるとプログラム全体が訳せず、学生が普段書いているプログラムの多くが入口で止まっていた。擬似言語の文字列の + と str() で素直に表せる（"n=" + str(n) の形はすでに訳せて出力も一致していた）。エンジンは変えていない。
  - 翻訳（`shared/py2pseudo/`）：lexer.ts で f"…"・f'…'・rf"…"・三重引用符を、kind "fstring" のトークン（parts＝文字の部分と { } の中の式の文字列の並び。{{ }} は文字の { }）として読む。書式の指定（{x:.2f}。かっこの中の : は除く）・変換の指定（{x!r}。!= は除く）・{x=}・{ } の中の引用符・「\」・入れ子の { }・閉じていない { と1つだけの }・空の { } は行番号つきのエラー。parser.ts の parseStrings／parseEmbedded で { } の中を小さな Parser で式1つとして読み（行番号は f 文字列の行に付け直す。入れ子の深さの上限は外側から続けて数える）、並べて書いた "a" f"{x}" もつなぐ。ast.ts に `fstring`、util.ts の childExprs に { } の中の式（名前の確認・for の範囲を 1 からに変えるかの判定がそのまま効く）、infer.ts で型は文字列。emitter.ts の exFString：文字列はそのまま、整数・実数は str(…)（実数なら既存の「実数は…」の notes）、論理型・リストなどはエラー（エンジンの str() は数だけを受け付けるため。interpreter.ts の str で確かめた）。空の文字の部分は省き、式1つなら str(x) だけ、2つ目以降の a + b はかっこで囲む。notes に「f 文字列は，文字列を + でつなぐ形にしました」。
  - テスト（`py2pseudo.test.ts`）：訳し方4本（"x=" + str(x) と notes、文字列の変数に str() を付けない・式1つなら str(n)、{{}}・かっこ、"a" f"{x}" "b"）。往復テスト2本（x・y・x + y の f 文字列と {{ok}}、for の中で f"{i + 1}番目: {scores[i]}点"。python3 の出力と行ごとに比べ、arrayBase 1・0）。エラー11本（「f 文字列」を訳せないとしていた1本は、:.2f のエラーに置き換えた）。例外を投げないテストに書きかけの f 文字列 17 個を、でたらめに並べるテストの部品に f 文字列2つを足した。
  - 確認：lint 通過。単体テストは 729/730 本が通過（落ちた1本は、別の作業中の content/questions の書きかけ〈alg-0182 など〉による parser.test.ts）。`npx playwright test tests/e2e/playground.spec.ts -g "Python から訳す"` は7本すべて通過。画面は変えていないので build は流していない。
  - レビュー（2026-11-21）：python3 と訳した擬似言語の出力を約30とおりで比べ、一致（違いは、すでに notes で知らせている実数の表示〈5.0 と 5〉だけ）。直したこと：{ } の中の「#」は、式として読み直すとコメントとして消え、Python では誤りのプログラムが訳せてしまっていたので、エラーにした（テスト1本を追加）。画面の「訳せる Python・訳せない Python を見る」に、f 文字列（書式の指定は除く）を足した。長い f 文字列（{x} を2万個）も、翻訳は約0.1秒で、実行はエンジンの深さの上限のエラーで止まり、固まらないことを確かめた。lint 通過、単体テスト 730/731（落ちた1本は上と同じ別の作業の書きかけ）、`tests/e2e/playground.spec.ts` は30本すべて通過。
- 見本のプログラムを分野ごとに増やし、クラスの書き方の見本も載せる（拡充の6つ目）
  - なぜ：見本は6個だけで、問題プールで多い分野（list・oop・tree-graph・search・stack-queue）の見本がなかった。とくにエンジンはクラスを実行できるのに、「クラス: 名前」（このアプリ独自の決まり）の書き方を知る手段が見本になかった。エンジンを変えずに、学習者が最初に触れる入口を広げる。
  - 見本（`src/lib/playground-samples.ts`）：PlaygroundSample に `category`（分野）と `point`（トレース表のどこを見るとよいかを1文）を足し、今の6個にも付けた。この画面のために新しく考えた見本を6個足して12個に：線形探索（maekara）、二分探索（hanbun。「÷ 2 の商」、hidari・migi・naka）、挿入ソート、キュー（「の先頭の要素を削除する」）、クラスで作る単方向リスト（「クラス: Node」、hinmoku・tsugi、コンストラクタ、tsugi をたどって出力）、二次元配列の行ごとの合計（hyo[gyo, retsu]・の行数・の列数）。分野は 基本・探索と整列・スタックとキュー・クラスとリスト・二次元配列・再帰・誤りの例。分野ごとのまとめは `groupSamplesByCategory`（最初に出てきた順）。既存の gcd の見本は、引数の名前を a, b → warareru, waru に変えた（下の「写していない」の確かめで、問題プールの alg-0022・alg-0184 と見出しの行「○整数型: gcd(整数型: a, 整数型: b)」などが同じになり、比べる行2行のうち1行〈50%〉が重なったため。id・関数名・引数は変えていないので E2E はそのまま）。
  - 画面（`PlaygroundScreen.tsx`）：見本の選択欄を分野ごとの <optgroup> にし、選んだ見本の「見どころ：…」を選択欄の下に出して aria-describedby で結んだ（自分で書いたプログラムのときは出さない）。「選んだ見本を source から探す」動きはそのまま。
  - テスト：`playground-samples.test.ts` の「5〜6個」を「10個以上・id が重ならない・どれも category と point がある」に直し、クラスの見本が「クラスとリスト」にある・分野のまとめの2本、新しい見本6個の期待する結果（紙で追った値：線形探索 4、二分探索 6、挿入ソート {1, 3, 5, 7, 8}、キュー A・B・C、リスト にんじん・たまねぎ・じゃがいも、行の合計 21・26・19）、「問題を写していない」の2本（content/questions/body と content/sns/body の code ブロックを読むだけで読み込み〈JSON.parse に失敗する書きかけは読み飛ばす〉、見本の空白を除いて8文字以上の行〈コメントは除く〉のうち、1つの問題に同じ行がある割合がどの問題とも 50% 未満）を足した。E2E に1本（375px で「クラスとリスト」の optgroup に class-list があり、探索と整列が4個、選ぶと見どころが出て aria-describedby で結ばれ、実行すると3行出力、横にはみ出さない、書き換えると見どころが消える）。
  - 確認：lint・build 通過。単体テストは 740/741 本が通過（落ちた1本は、別の作業中の content/questions の書きかけ〈alg-0182・0194・0197・0217・0225・0252。どれも未コミット〉による parser.test.ts。interpreter.test.ts の重い1本は全体を流したときに負荷で一度落ちたが、shared/pseudo だけで流すと通過）。`npx playwright test tests/e2e/playground.spec.ts` は31本すべて通過。
  - レビュー（2026-11-21）：新しい見本6個を IPA の記述形式（「÷ 2 の商」「の先頭の要素を削除する」「の行数」「の列数」「が 未定義でない」、要素番号 1 から）と照らし、エンジンでの結果と紙で追った値が一致することを確かめた。問題プール・配信の問題（518 ファイル）と行の重なりを数え直し、どの見本も最大で 2/11（endwhile・return −1 のような、どこにでもある行）だった。見本を選ぶと要素番号の始まりが 1 に戻ることも確かめた。直したこと：挿入ソートの見本の (j ≧ 1) and (fuda[j] > te) は、j が 0 のとき fuda[0] を計算しないこと（短絡評価）に頼っているので、そのことをコメントに書いた（IPA の記述形式は短絡評価を明記していないため、学習者が「fuda[0] で誤りにならないか」と迷わないように）。仕様書（03-features.md の 10.）に、分野ごとのまとめ・見どころ・重なりの確かめを書き足した。確認：lint 通過、`playground-samples.test.ts` 18本通過、`tests/e2e/playground.spec.ts` 31本すべて通過。

## 2026-11-22 M11 トレース表つき解説

- なぜ：問題プール320問のうち252問の正解・解説に traceTable（M8 で付けた）があり、採点のあとに Lambda も返していたのに、画面には出していなかった。科目Bで大事な「変数の値の移り変わり」を、解説の文だけでなく表で確かめられるようにする。
- 画面：`src/components/question/ExplanationView.tsx` で、解説の後ろ・「選択肢ごとの解説」の前に「■ トレース表」（`data-trace-table`）。表は `src/lib/trace-table.ts`（新規）の `traceTableToBlock` で TableBlock に直し、問題文の表と同じ BlockView で出す。セルがすべて20文字以下の列だけ中央揃え（`centeredTraceColumns`。長い文の列〈alg-0023 など〉まで折り返さないと、スマホ幅で表が長くなりすぎるため）。バックエンドは変えていない（traceTable を正解より先に送らないのは今までどおり）。仕様 03-features.md 6章に書いた。
- 見つけて直したこと：**sec-0048（第12回、本番に出ている）の問題文の枠と選択肢カの解説にある、空白のない長いパス（"/srv/map/public/private/members.csv" など）で、スマホ幅（375px）だと解答画面・結果画面が横に約30pxはみ出していた**。`question.module.css` の `.content`・`.expl` に `overflow-wrap: break-word`、選択肢ごとの解説の表 `.notes td` に `overflow-wrap: anywhere`（表の列の幅を決めるときにも折り返せるとみなされるのは anywhere だけ）。
- E2E のテストの直し：`modes.spec.ts` の `getByRole("heading", { name: "模擬試験" })` が、2026-11-21 に /mock に足した見出し「模擬試験と練習の違い」にも当たって落ちていた（変更の前の HEAD でも落ちることを確かめた）。`exact: true` を付けた。
- テスト：`src/lib/trace-table.test.ts`（新規7本：短い列だけ中央揃え、20文字ちょうど・21文字、絵文字は1文字、セルが足りない行、題・見出し・行の写し、題が空なら caption なし、問題プールの本物のトレース表がすべて直せる）。`tests/e2e/preview.spec.ts` に4本（alg-0001 で見出し・題・列の見出し・セル、sec-0001 には出ない、375px で alg-0124 の表の枠が画面に収まり表だけが横にスクロールする、375px で sec-0048 を開いてもページがはみ出さない）。
- 確認：lint 通過、単体テスト 810本すべて通過、build 通過。E2E：`preview.spec.ts` 6本、`exam`・`modes`・`a11y`・`sns-question` は modes の1本（上の直しの前）を除いて通過、直したあと `modes.spec.ts` 5本通過。375px のスクリーンショット（alg-0001・alg-0023）で、表が枠の中で横にスクロールし、題が中央にあることを確かめた。
- 本番に反映（2026-11-22、開発者の指示）：dev のビルド（ジョブ71）が成功。dev のサイトにゲストの E2E（smoke・exam・articles・legal・sns-question・playground・modes）を当てて98本通過（modes の2本はログインして使うテストで、公開された画面には当てないもの）。一時的なテストで、ゲストが練習 第1回を提出した結果画面の問1にトレース表が出ること・問5（sec-0001）には出ないこと・375px ではみ出さないことを確かめた。main に ba25408 まで早送り（main ジョブ27、成功）。本番（https://fe.study-shiken.com）でも同じ一時的なテストとゲストの E2E を合わせて96本通過。
- 今日の1問の決定（2026-11-22 開発者）：ログインした人は全員、苦手分野から出す。画面での名前は「今日のおすすめ問題」（SNS の「今日の1問」〈/q〉と分ける）。03-features.md 6章・02-data-model.md 2-4 に書いた。

## 2026-11-22 M11 今日のおすすめ問題

- 開発者の決定（2026-11-22）：ログインした人は全員苦手分野から。画面での名前は「今日のおすすめ問題」（SNS の「今日の1問」〈/q〉と分ける）。ゲスト・記録が10問未満の人の範囲は、模擬試験 第1〜3回の60問（仕様の「第1回の20問」から広げた）。ゲストにも解説を見せる。
- [x] `shared/daily-question.ts`（選び方。昨日までの記録で苦手分野を決める、候補の中はハッシュで決める、範囲はハッシュの順に1日1問）と単体テスト23本（日本の 0 時の境目、10問の境目、今日解いても変わらない、克服済みは選ばない、候補がなければ次の分野・範囲、60日重ならない、ゲストの採点で受け付ける問題）
  - 見つけたこと：はじめ FNV-1a だけで並べたら、最後の1文字だけ違う ID（alg-0001 と alg-0002）で上の桁がほぼ同じになり、セキュリティの問題が1周の最初に固まっていた。MurmurHash3 の仕上げ（fmix32）を足して直した（単体テストで見つけた）
- [x] Lambda `get-daily-question`（ゲスト・ログイン。ExamSet・Question・AnswerHistory を読むだけ。QuestionKey は読めない）・`submit-daily-question`（ゲストの採点。今日か昨日の範囲の問題でなければ、正解・解説を読む前に断る。書き込みの権限なし）。範囲の読み方は `amplify/functions/_lib/daily-pool.ts` に1つ。`amplify/data/resource.ts`・`backend.ts`（必要なテーブルだけ。AnswerHistory の索引への Query は、今までの仕組みで getDailyQuestion にだけ付く）
- [x] 画面：トップの連続学習日数のすぐ下に `DailyQuestionCard`、`/daily`（`DailyScreen`。noindex）。文は `src/lib/daily-question-text.ts`（単体テスト4本）。採点は `src/lib/api.ts` の `submitDailyAnswer`（ログインなら submitSingle、ゲストなら submitDailyQuestion）。1問ずつモードの解答ボタン・採点のあとの表示を `src/components/question/AnswerButtons.tsx`・`AnswerFeedback.tsx` に移し、/single と /daily で使う（/single の見た目と動きは変えていない）
- [x] 結合テスト `tests/integration/daily-question.test.ts`（8本。ゲストに今日の範囲の問題・正解や解説の項目がない／ゲストの採点：今日の問題は解説が返る、第4回の問題・範囲の別の日の問題・範囲の外の答えは断る／記録が10問以上の人は苦手分野〈再帰〉から、今日解いても同じ問題で今日の正誤が付く／記録のない別の人には範囲の問題）。記録は管理者の権限で「昨日解いた」行を直接書いて作る。後片付けの `clearAnswerHistory` を `tests/integration/test-users.ts` に足した
- [x] E2E `tests/e2e/daily.spec.ts`（3本。ゲストがトップのカードから解く・375px ではみ出さない・ログインした人が解くと「今日は解きました」）。`a11y.spec.ts` のゲストの画面に /daily を足した
  - E2E で気づいたこと：トップページから /daily に移ったあと `getByText("出題のねらい")` が1件見つかった。正解・解説が先に届いたのではなく、トップの「このサイトの特長」の文に同じ言葉があり、Next.js 16 が移る前のページを見えない形で残すため。/daily を直接開いたときの通信に解説のデータがないことも確かめ、テストは見出し（getByRole）で探すようにした
- 確認：lint・build 通過。単体テスト 837本すべて通過。`npx ampx sandbox --once` で sandbox に反映（約2.5分）。sandbox の DB が200問のままで `authz.test.ts` の1本（分野・難易度の問題の数）が落ちたので、`npm run seed` で320問・46セットを入れ直し、結合テスト 91本すべて通過。E2E（daily・modes・a11y・smoke・streak）すべて通過。375px のスクリーンショットでカードと /daily を確かめた
- 連続学習日数の「今日1問解く」の案内を、/single から /daily（「今日のおすすめ問題を解く」）に変えた（2026-11-22 開発者の指示。`StudyStreak.tsx`、E2E `streak.spec.ts` も案内のリンクから /daily で解く流れに）
- 本番に反映（2026-11-22 開発者の指示）：dev のビルド（ジョブ73、新しい Lambda を含む）が成功。dev のサイトにゲストの E2E（daily・smoke・exam・articles・legal・sns-question・playground）を当てて97本通過（スキップ1本はログインを使うテスト）。main に 301a927 まで早送り（main ジョブ28、成功）。本番の getDailyQuestion・submitDailyQuestion の Lambda の環境変数が本番のテーブル（…-2ttpz…）を指し、getDailyQuestion には QuestionKey がないことを確かめた。本番の画面でもゲストの E2E 97本が通過
  - 途中で、手元の Playwright のブラウザ（~/Library/Caches/ms-playwright）がフォルダごと消えていて、本番への E2E がすべて起動の段階で失敗した。`npx playwright install chromium`（約100MB）で入れ直して通した
- **残り（開発者）：** 本番でログインして /daily を解き、トップのカードに「今日は解きました」、連続学習日数が増えることを手で確かめる


## 2026-11-22 SEO の更新（開発者の依頼）：トレース表つき解説と今日のおすすめ問題を、検索向けの文言に

- なぜ：今日入れたトレース表つき解説（アルゴリズムの問題256問のうち252問）は、調べた検索語「科目B トレース」に直結する、ほかのサイトとの違い。トップの説明・特長と、トレースの記事から伝わるようにする。
- トップの説明文（`shared/brand.ts` の SEO_HOME_DESCRIPTION）に「アルゴリズムの問題にはトレース表も付いています」。
- トップの「このサイトの特長」：「全問に詳しい解説」にトレース表の一文、「毎日1問、今日のおすすめ問題」を追加（`src/app/page.tsx`）。
- 記事「トレースのやり方」（`/articles/kamoku-b-trace`）の「自分の表を、実行結果と見比べる」に、解説のトレース表で答え合わせする方法を1段落。更新日を 2026-11-22 に（sitemap・構造化データに出る）。
- 確認：lint 通過、単体テスト 837本すべて通過、build 通過。E2E（smoke・articles・daily）39本通過。
- 本番に反映（2026-11-22 開発者の指示）：dev のビルド（ジョブ75）が成功し、dev のサイトでゲストの E2E 97本が通過（スキップ1本はログインを使うテスト）。main に c425d61 まで早送り（main ジョブ29、成功）。本番でもゲストの E2E 97本が通過し、新しい文言と sitemap の更新日（kamoku-b-trace が 2026-11-22）を確かめた。`npm run seo:indexnow` で30件を送信（200）。
- 残り（開発者）：Search Console で sitemap の再送信。

## 2026-11-23 M12 SNS シェア

- 決定（2026-11-23 開発者）：（1）同じ結果は同じカード（カードの ID を受験ID〈ゲストはトークンの署名〉と秘密の鍵の HMAC で決める。「1人1時間10件」はやめる）（2）画像は横長 1200×630 の1種類だけ（3）シェアのボタンは模擬試験・練習の結果画面だけ。03-features.md 7-1・7-2、02-data-model.md（ShareCard・createShareCard・2-5）に記録。
- バックエンド：`amplify/functions/_lib/share-token.ts`（署名つきトークン・カードの ID）、Lambda `createShareCard`、`submitGuestAttempt` が `shareToken` を返す、ShareCard の TTL（`ttl`、90日。全環境）、`backend.ts` の権限（Attempt・UserStats・UserSettings を読み、ShareCard を書くだけ）。
- 画面：結果画面の「結果をシェアする」（`src/components/result/ShareResult.tsx`。カードを作る → 画像・書き直せる文面・X に投稿する〈intent URL のリンク〉・画像を保存〈Web Share API か、ダウンロード〉）、`/share/[shareId]`（カードのページ。OGP・noindex）、`/share/[shareId]/image`（PNG。`src/lib/share-image.tsx`）。サーバー側でカードを読むのは `src/lib/share-cards.ts`（adapter-nextjs の `createServerRunner`、`nextServerContext: null` でゲストの権限。このアプリで初めてのサーバー側の Amplify Data）。
- テスト：単体テスト 859本通過（`shared/share-card.test.ts`・`share-token.test.ts` を追加）。lint・build 通過。`npx ampx sandbox --once` で反映（約3分）。結合テスト 103本すべて通過（`tests/integration/share-card.test.ts` 12本を追加：トークンでカードを作る・同じ結果は同じカード・書き換えたトークン〈得点・期限〉は断られる・ほかの人の受験ID は断られる・userId がなく ttl は90日・list と書き込みの API がない）。E2E（share・exam・smoke・a11y・diary）すべて通過。カードの画像は目で確かめた。
- ない ID のシェアのページは、HTML を少しずつ送る作りなので状態コードは 200 のまま（「ページが見つかりません」と noindex を出す。/q と同じ）。画像は 404。
- サーバー側で Amplify を呼ぶと、内部で毎回違う値（randomUUID）を作るため、Next.js が前もって作ろうとしてエラーを出した。`getShareCard` の最初に `connection()` を置いて直した。
- 開発者が dev・main のブランチにも `SHARE_TOKEN_SECRET` を登録した（2026-11-23。値は環境ごとに別）。
- 手元の Playwright のブラウザがまた消えていたので、`npx playwright install chromium` で入れ直した。
- 本番に反映（2026-11-23 開発者の指示）：dev のビルド（ジョブ77）が成功し、dev のサイトでゲストの E2E（share・daily・smoke・exam・articles・legal・sns-question・playground）100本が通過（スキップ1本はログインを使うテスト）。main に 26d7226 まで早送り（main ジョブ30、成功）。本番の createShareCard・submitGuestAttempt の Lambda に SHARE_TOKEN_SECRET があり、テーブルは本番（…-2ttpz…）を指すこと、本番の ShareCard の TTL（ttl）が有効なことを確かめた。本番の画面でもゲストの E2E 100本が通過。
- 開発者が本番で確かめ、M12 を完了にした（2026-11-23）。
- sandbox の `SHARE_TOKEN_SECRET` は開発者が登録した（2026-11-23）。
- sandbox の secret の一覧にあった、名前がランダムな文字列の secret（`FRmnNOSpJuFo0Vua6GmQ7TLew`）を、開発者の指示で消した（2026-11-23）。

## 2026-11-23 SEO の更新（開発者の依頼）：結果のシェアを、トップの特長と勉強時間の記事に反映

- トップの「このサイトの特長」に「結果を SNS でシェア」（`src/app/page.tsx`）。
- シェアのページ（`/share/<ID>`）を noindex, nofollow から **noindex, follow** に。検索には出さないまま、X などから来た検索エンジンに、ページの中の模擬試験・練習・トップへのリンクをたどってもらう。
- 記事「科目Bの勉強時間の目安」の「進み具合の確かめ方」に、続けるための機能（連続学習日数・学習日記・結果のシェア）の段落。更新日を 2026-11-23 に（sitemap・構造化データに出る）。
- 確認：lint 通過、単体テスト 859本すべて通過、build 通過。E2E（smoke・articles・share）39本通過。
- 検索結果のアイコンが「N」のまま、と開発者から（2026-11-23）。本番の favicon.ico・icon.png は 11-15 に作ったサイトのマーク（手元と同じファイル）で、`<head>` の指定・robots.txt も問題なし。Google がアイコンを取り直すのを待つ（Search Console の URL 検査でトップの「インデックス登録をリクエスト」をすると早まることがある）。

- 本番に反映（2026-11-23 開発者の指示）：dev のビルド（ジョブ79）が成功し、dev のサイトでゲストの E2E 100本が通過。dev・main を 8558c98（M13 の取りやめ・M1.5 と M15 の完了の記録まで）に進めた（main ジョブ31、成功）。本番でもゲストの E2E 100本が通過。`npm run seo:indexnow` で31件を送信（200）。

## 2026-11-23 SEO：検索の1ページめをねらう取り組み（開発者の依頼）

- 決定（開発者）：①計測は Search Console の CSV（クエリ・ページ、過去3か月）を開発者が書き出して渡す ②書き手は名前を出さず肩書きだけ（文言「専門学校で情報処理技術者試験の授業を担当する教員」）③note・Qiita・Zenn などの外部の記事は、Claude が下書きまで。03-features.md 9-1 に記録。
- 書き手の表示：`shared/brand.ts` に `AUTHOR_TITLE`。運営者のページ `/about`（肩書き・このサイトでできること・問題と記事について・お問い合わせ。構造化データ AboutPage。sitemap とフッターに追加）。記事の末尾に「この記事を書いた人」、記事の構造化データの著者を Organization から Person（name は「スタディしけん 運営者」、jobTitle に肩書き、url は /about）に。
- 確認：lint・build・単体テスト 859本通過。E2E（articles・smoke・a11y）95本通過（記事ごとに書き手と著者の構造化データ、/about の肩書き・名前が出ないこと・フッターと sitemap を確かめるテストを追加）。
- 本番に反映（2026-11-23 開発者の指示）：dev のビルド（ジョブ81）が成功し、dev のサイトでゲストの E2E が通過（a11y のログインを使う3本は、sandbox のテスト用の利用者が dev の Cognito にいないため失敗。今回の変更とは関係なし）。main を 1eda471 に進め、本番でもゲストの E2E 101本が通過（スキップ1本はログインを使うテスト）。
- 方針の変更（2026-11-23 開発者）：外部の記事は Claude が投稿までする。Zenn に「基本情報 科目Bの擬似言語をブラウザで動かす実行エンジンを TypeScript で作った」を公開（https://zenn.dev/akisawa_takashi/articles/6112cf17e7828b 。/playground・kamoku-b-trace・kamoku-b-pseudocode へのリンク）。
- Search Console の CSV（2026-11-14〜21。表示59・クリック4）を分析：docs/research/seo-gsc-2026-11-23.md。決定（開発者）：「基本情報 科目b」などの大きな語は kamoku-b-overview が受け持つ（03-features.md 9-1）。
- 提案1・2を実装：kamoku-b-time-management（10.8位）の説明文と最初の段落に「時間配分」「CBT」を入れ、/mock へのリンクを追加。kamoku-b-overview の CBT の段落から時間配分の記事へリンク。2本とも更新日を 2026-11-23 に。単体テストを2本追加（articles.test.ts）。
- 本番に反映（2026-11-23 開発者の指示）：dev のビルド（ジョブ82）が成功し、dev のサイトでゲストの E2E 101本が通過。main を ec96a17 に進め（main ジョブ33、成功）、本番でもゲストの E2E 101本が通過（スキップ1本はログインを使うテスト）。sitemap で記事2本の更新日が 2026-11-23 になったことを確かめ、`npm run seo:indexnow` で32件を送信（200）。
- note のトレース表の記事（docs/note/note_trace-table.md）は、投稿しないことにした（2026-11-23 開発者の指示）。
- Qiita に2本目の外部の記事「Python のコードを基本情報 科目Bの擬似言語に変換する：規則の決め方と TypeScript での実装」を公開（2026-11-23。https://qiita.com/akisawa_takashi_0002/items/ee680a6e972b6d178845 。/playground?tab=python・kamoku-b-pseudocode・Zenn の記事へのリンク）。Claude が下書きと入力をし、利用規約への同意と投稿は開発者が行った。
- 残り：次の CSV（2026-12-07〜14 ごろ）で順位を見直す。

## 2026-11-24 SEO：探索と整列の記事（開発者の依頼。ブラッシュアップと SEO の A-1）

- なぜ：記事14本に、科目Bでよく出る探索・整列を深く説明する記事がなかった。「科目B 二分探索」「科目B ソート」のように、分野の名前で探す人に向ける。
- 記事：`/articles/kamoku-b-search`（線形探索・二分探索。例題は二分探索で調べた値の並びを問う形）、`/articles/kamoku-b-sort`（締切日と名前の2つの配列をバブルソートで並べる例題と、同じデータでの3つの整列の1周ごとの表）。一覧ではアルゴリズムの記事のすぐあと。relatedSubCategories は search・sort（問題のページの「この分野の解説記事」の1本目になる）。
- 例題のプログラム：`src/lib/article-programs.ts` の LINEAR_SEARCH_PROGRAM・BINARY_SEARCH_PROGRAM・DEADLINE_SORT_PROGRAM。答え・表の値・まちがいの選択肢・比べる回数・記事に書いた /playground の引数を `article-programs.test.ts` で実行して確かめる（23本追加）。選択ソート・挿入ソートのプログラムはテストの中だけに書き、記事にはのせない。
- 問題プールとの重なり：探索・整列の問題（プール各19問・配信専用の問題）をすべて読み、空欄の答えになっている形（挿入ソートのやめる条件、番兵、後ろから探す、挿入位置の二分探索、降順の二分探索、範囲を縮めるバブルソート、安定でない整列など）は説明しないことにした。各記事の先頭のコメントと `articles.test.ts` に記録。
- リンク：アルゴリズムの記事の「処理の型」の探索・整列の行、勉強法の記事の「処理の型を知る」から（2本とも更新日を 2026-11-24 に）。記事の一覧の説明文に「探索・整列」（114字）。
- 気づいたこと（直していない）：/playground の見本「差し込んで並べる（挿入ソート）」は挿入ソートの全体をのせているので、alg-0007（挿入ソートの空欄）の答えが分かる。今までの決まり（見本と問題の行の重なりが50%未満）には合っている。直すかは開発者が決める。
- 確認：lint・build 通過、単体テスト 901本すべて通過。E2E（articles・smoke・a11y の記事の分）通過（新しい2本の axe・375px ではみ出さないこと・構造化データ・今日の1問を含む）。375px のスクリーンショットで、例題と表を目で確かめた。
- 本番に反映（2026-11-25 開発者の指示）：dev のビルド（ジョブ85）が成功し、dev のサイトでゲストの E2E 105本が通過（スキップ1本はログインを使うテスト）。main を 2b3b61b に早送り（main ジョブ34）。本番でもゲストの E2E 105本が通過し、sitemap に新しい記事2本（更新日 2026-11-24）が出ることを確かめた。`npm run seo:indexnow` で36件を送信（200）。
- 残り（開発者）：Search Console で sitemap を送り直す。/playground の挿入ソートの見本を直すかを決める。

## 2026-11-25 SEO：記事どうしのリンクの見直し（開発者の依頼。SEO の A-3）

- 洗い出し：本文の中のリンクは、アルゴリズム10本・トレースと概要9本に対し、探索・整列・スタックとキュー・クラス・二分木とグラフは3本ずつ。大きな語を受け持つ概要の記事から、分野ごとの記事へのリンクがなかった。記事の最後の「ほかの記事」は、どの記事でも同じ15本が同じ順だった。
- 本文：概要の記事の出題範囲の表の下から分野ごとの6本へ、擬似言語の記事の「読めるようになる練習の順番」から探索・整列・再帰・スタックとキューへ、トレースの記事の「繰返し・配列・関数の呼出しでの書き方」から探索・整列へリンク。リンクの文字に検索語を入れた（「探索の記事」→「線形探索・二分探索の記事」、「クラスの読み方の記事」→「クラス（オブジェクト指向）の読み方の記事」）。3本の更新日を 2026-11-25 に。
- 記事の最後：「関連する記事」（分野〈relatedSubCategories〉が重なる記事。重なりの多い順。分野を持たない試験の全体の話の記事どうしも関連とする）と「ほかの記事」に分けた（`splitRelatedArticles`、`ArticlePage.tsx`）。セキュリティの記事は重なる記事がないので「ほかの記事」だけ。
- 確認：lint・build 通過、単体テスト 910本すべて通過（リンクと splitRelatedArticles の9本を追加）。E2E（articles・smoke・a11y）104本通過（関連する記事を押すと開くテストを追加）。
- 本番に反映（2026-11-25 開発者の指示）：dev のサイトでゲストの E2E 106本が通過（スキップ1本はログインを使うテスト）。main を df1d513 に早送り。本番でもゲストの E2E 106本が通過し、sitemap で3本の更新日が 2026-11-25 になったことを確かめた。`npm run seo:indexnow` で36件を送信（200）。
- 次：A-2（年末年始の CBT 休止に合わせた記事。12月の前半までに公開）。

## 2026-11-26 使いやすさの改善（開発者の依頼）：開始画面と結果画面

- 点検：ゲストで見られる主な画面を PC 幅・375px で撮って見た。直す候補を A（流れの迷いを減らす：開始ボタンの位置・結果画面の長さと次の操作・シェアの位置）、B（一覧とトップ：次に解く回の目立たせ方・トップの特長の数・スマホのヘッダー）、C（ログインした画面の点検）に分けて提案。開発者の指示で A の1〜3 を実装。
- 開始画面（`/sets/<回>`）：「時間を選んで始める」を題名のすぐ下へ。時間を決めたときは、開始ボタンの上に「閉じても時間は進む・時間になると自動で提出」の注意。そのあと、解く前に知っておきたいこと・セットの内容・内訳。
- 結果画面：得点の下に「次にやること」（間違えた○問の解説を見る・次の回を解く・もう一度解く・一覧へ）。次の回は `shared/next-set.ts` の nextSet（同じモードで番号が次の回。ID の数字を足して作らない）。セットの一覧は結果のページ（サーバー部品）が `setRefs()` で ID・モード・番号・名前だけを渡す。シェアの欄は「次にやること」の下。解説は1問ずつ開け閉めでき、最初は不正解だけ開く。「解説をすべて開く／閉じる」。正誤一覧の番号を押すと、その問題の解説を開く。5問の練習（1問正解）で、PC の長さは約8,400px から約7,500px に。
- 仕様：03-features.md 2-1・2-3 に追記。
- 確認：lint・build 通過、単体テスト 915本すべて通過（nextSet の5本を追加）。E2E 208本すべて通過（結果画面の次にやること・解説の開け閉めのテストを追加。「もう一度解く」が2か所になったので、既存のテストは「次にやること」の欄の中を押すように直した）。PC 幅と 375px のスクリーンショットで見た目を確かめた。
- 本番に反映（2026-11-27 開発者の指示）：dev のビルド（ジョブ90）が成功し、dev のサイトでゲストの E2E 107本が通過（スキップ1本はログインを使うテスト）。main を 8f4a24a に早送り。本番でもゲストの E2E 107本が通過。
- 残り：B（一覧で次に解く回を目立たせる・トップの特長を減らす・スマホのヘッダーを2段に）と C（ログインした画面の点検）は未着手。
- Search Console（2026-11-27 開発者から）：トップが「クロール済み - インデックス未登録」、sitemap が「一時的な処理エラー」。本番のトップを Googlebot（スマホ）の User-Agent で取得し、200・noindex なし・canonical はトップ自身・本文あり・robots.txt は許可・http は 301 で https へ、を確かめた（技術的な問題なし）。開発者に、トップの「インデックス登録をリクエスト」と sitemap の再送信をお願いした。

## 2026-11-27 使いやすさの改善 B（開発者の依頼）：一覧・トップ・スマホのヘッダー

- セット一覧（/mock・/practice）：まだ解いていない最初の回（`shared/next-set.ts` の firstUntakenSet）を「▶ 次に解く回」の印と太い紺の枠で目立たせる。1回でも解いた人には、一覧の上に「▶ 次は○○ 第N回」のボタン（スマホ幅では第5回のカードが何回もスクロールした先にあるため）。最後に解いた回の次ではなく、抜けている回を先に勧める。
- トップの「このサイトの特長」を10個から4個に（CBT に近い画面・全問の解説・苦手が分かるマイページ・途中で閉じても続きから）。外した6個は、同じページのほかの場所と重なるもの（今日のおすすめ問題・すべて無料・擬似言語の2つ）と、解く前に知らなくてよいもの（シェア・問題は順次追加）。外した理由は `src/app/page.tsx` のコメント。375px のトップの長さは約4,900px から約4,040px に。
- ヘッダー：スマホ幅（640px 未満）だけアプリ名を「基本情報技術者試験／科目B模試」の2行に分け、ボタンの左右の余白を少し詰めて、ロゴとボタンを1段めに戻した。375px の高さはゲストで 152px → 132px、ログイン中で 176px → 132px（3段 → 2段）。320px ではゲスト・ログイン中とも、はみ出さないように今までどおり折り返す。
- 仕様：03-features.md 3章（セット一覧）に追記。
- 確認：lint・build 通過、単体テスト 919本すべて通過（firstUntakenSet の4本を追加）。E2E 210本すべて通過（次に解く回・375px のヘッダーの2本を追加）。375px・320px・1280px のスクリーンショットで見た目を確かめた（ログイン中のヘッダーは、一時的にログイン中の表示にして撮り、元に戻した）。
- 本番に反映（2026-11-27 開発者の指示）：dev のビルド（ジョブ93）が成功し、dev のサイトでゲストの E2E 109本が通過（スキップ1本はログインを使うテスト）。main を 3dcec76 に早送りし、本番のビルド（ジョブ37）が成功。本番でもゲストの E2E 109本が通過。記事は変えていないので IndexNow は送っていない。
- 残り：C（ログインした画面の点検）は未着手。

## 2026-11-27 使いやすさの改善 C（開発者の依頼）：ログインした画面

- 点検：テスト用の利用者（sandbox）でログインし、マイページ・1問ずつ・トップ・開始画面・今日の1問を PC 幅と 375px で撮って見た。候補を4つ（C1〜C4）出し、開発者の指示で4つとも実装。
- C1 マイページの受験の履歴：最初は新しい5回だけ、「すべて表示（あと◯回）」で残り（`AttemptHistory` を "use client" に）。
- C2 マイページ：概要のすぐ下に「次にやること」（`src/components/mypage/NextActions.tsx`。間違えた問題の解き直し・いちばん苦手な分野・まだ受けていない最初の模擬試験。先頭だけ primary）。並びを「正答率 → 間違えた問題 → 履歴 → 推移」に。1問ずつモードを `?tab=retry`・`?sub=<細かい分野>` で、その状態で開けるようにした（`shared/single-query.ts`。SingleScreen は useSearchParams で読み、page.tsx で `<Suspense>` に入れた。最初は window.location で読んだが、Link で移ったときにまだ前の URL が読めてしまい、E2E で見つけて直した）。間違えた問題の欄の「1問ずつモードで解き直す」も解き直しのタブへ。
- C3 トップ：いちばん上のボタンを「まだ解いていない最初の模擬試験の回」に（`src/components/sets/NextMockButton.tsx`。ゲストにも効く。読み込む前とサーバーの HTML は第1回）。ログイン中は「会員登録をしなくても…」を出さない。
- C4 1問ずつ：ログイン中は「ログインしないで試すなら」と「ログインして使います」を出さない。ゲスト向けの文を隠す部品 `src/components/GuestOnly.tsx`（最初は出しておき、ログイン中と分かったら消す。サーバーの HTML には残るので、検索エンジンは読める。ビルドの HTML で確かめた）。
- マイページの長さ（テスト用の利用者、19回受験）：PC 約5,500px → 約4,450px、375px 約6,500px → 約5,500px。
- 仕様：03-features.md 1章（`/`・`/single`）と 4-2（マイページ）に追記。
- 確認：lint・build 通過、単体テスト 927本すべて通過（single-query の5本・nextActions の3本を追加）。E2E 212本すべて通過（マイページの次にやること・並び・履歴5回・?tab=retry・?sub=・ログイン中のゲスト向け案内なし、トップのボタンの2本を追加）。PC 幅と 375px のスクリーンショットで見た目を確かめた。
- Playwright のブラウザ（chromium）が手元から消えていたので、入れ直した（`npx playwright install chromium`）。
- 本番に反映（2026-11-28 開発者の指示）：dev のビルド（ジョブ95）が成功し、dev のサイトでゲストの E2E 110本が通過（スキップ1本はログインを使うテスト）。main を 5ed3c8b に早送り。本番でもゲストの E2E 110本が通過。記事は変えていないので IndexNow は送っていない。
  - 本番のテストのとき、手元にコミットされていない別の作業（CBT 休止の記事など）があり、そのテストが本番にまだない記事を探して9本落ちた。5ed3c8b を別の作業場所（git worktree）に取り出して流し直し、すべて通ることを確かめた（別の作業の変更には触れていない）。

## 2026-11-28 SEO A-2：CBT 休止の記事・ページごとの SNS カード・FAQ の構造化データ

- 手元にコミットされていない変更として見つかった作業（別のセッションの作業ではないことを確かめた）を、開発者の指示で引き継いで仕上げた。
- 記事 `kamoku-b-cbt-suspension`「基本情報 科目BのCBT休止期間（2026年末〜2027年1月）の受験計画と対策」：休止と再開の日程、年内の受験の注意、再受験の30日ルール、1月下旬の再開に向けた科目Bの進め方、よくある質問。概要・勉強時間・時間配分の記事からリンク。
  - 公開前に、IPA と CBT-Solutions の公式ページで12項目を照らし合わせた。合わなかった4つを直した：申込み受付の「順次」（公式にない言葉）、バウチャーの「返金なし」（条件つきの記述）、科目A免除の「開始日から1年間」（公式で確かめられない →「有効期間の最終日を確かめる」に）、見直し案の科目B「範囲に変更なし」（「出題範囲の一部変更」もあるので言い切らない）。
- よくある質問を `ArticleFaq`（画面の質問と FAQPage の構造化データを同じ配列から作る）に。合格点・過去問・勉強時間・CBT 休止の4本。
- ページごとの SNS カード：`publicPage` が openGraph・twitter もページごとに作る（Next.js の metadata は浅い合成で、子のページでもトップの題名が出ていたため）。トップにも明示。画像のパスの定数を `src/lib/seo.ts` にまとめた。
- パンくず：/mock・/practice・/single・/playground・/articles に。
- 確認：lint・build 通過、単体テスト 932本すべて通過。E2E は全221本のうち218本が一度で通り、時間切れの3本（preview と 375px のマイページ）は1本ずつ流し直して通過。途中、AWS のログイン切れ（開発者が `aws login`）、パソコンの高い負荷による時間切れ、壊れた `.next` による Turbopack の内部エラー（`.next` を消して直った）があった。
- 本番に反映（2026-11-28 開発者の指示）：モノレポへの移行（docs/spec/10-multi-exam.md の MX-1・MX-2）と一緒に、main を 5d87d9b に早送り。本番のビルド（ジョブ39）が成功。本番のバックエンドの21スタックで削除・作り直し・失敗は0件。本番でゲストの E2E 117本が通過（スキップ1本はログインを使うテスト）。IndexNow で40件を送信（200）。

## 2026-11-28 複数の試験に広げる（入口・基本情報・AWS AI プラクティショナー）

- 計画と記録は `docs/spec/10-multi-exam.md`（9-0〜9-6 節）。MX-1〜6・8 と、MX-4（画面の部品）・MX-5（画面）・MX-7（前半）・MX-3 を行った。
- 本番：main を 5d87d9b に（モノレポへの移行と、CBT 休止の記事など）。本番のバックエンドに作り直し・削除なし。本番のゲストの E2E 117本が通過、IndexNow 40件。
- dev：AWS AI の演習アプリの最小版（apps/aif）、問題439問（reviewed）、入口のサイト（apps/portal）、共通の画面の部品（packages/ui）。

## 2026-11-29 AWS AI のログイン・記録・マイページ（MX-7 後半）

- 開発者の決定：出題は決まった回（模擬試験 第1〜6回・分野別の練習）、ゲストは模擬試験の第1回と各分野の練習の第1回だけ、記録は AWS AI 専用の表。詳しくは `docs/spec/10-multi-exam.md` 9-7・9-8。
- 作ったもの：`packages/aif-core`（純粋なロジック）、`apps/aif/scripts/build-sets.ts`（回の組と Lambda 同梱の問題）、Lambda 4つと表3つ（apps/fe/amplify）、AWS AI の `/login`・`/mypage`・`/sets/[setId]`・回の一覧、結合テスト `apps/fe/tests/integration/aif.test.ts`、E2E `apps/aif/tests/e2e/guest.spec.ts`・`user.spec.ts`。
- 確認：単体テスト（aif 43本・fe 932本）・lint・build（fe・aif）、sandbox の結合テスト（fe 109本。AWS AI の分と退会を含む）、AWS AI の E2E 6本、375px と 1280px のスクリーンショット。
- フォルダの改名で sandbox が新しく作られた。基本情報の問題を投入し直した。古い sandbox（kamokubapp）は残っている。
- 開発者の指示で、古い sandbox（`amplify-kamokubapp-…-sandbox-9e998d0032`）を削除した（表・S3 も残っていないことを確かめた）。
- 開発者の指示で、規約・プライバシーポリシーを、すべてのサイトで共通の文書にした（07-legal.md の冒頭。改定日 2026年11月29日）。AWS AI のフッターにもリンク。
- 開発者の指示で dev に push（ea98a83。ジョブ110 成功。dev のバックエンドに削除・作り直し・失敗なし。dev のサイトで規約と基本の E2E 12本が通過）。
- 続けて、開発者の依頼で **続きから再開・過去の受験の見直し・1問ずつのモード** を AWS AI に足した（10-multi-exam.md 9-8-1）。Lambda `getAifResume`・`getAifReview`・`getAifSingle`・`submitAifSingle`。
  確認：単体テスト（aif 46本・fe 932本）・lint・build（3アプリ）、sandbox の結合テスト 112本、AWS AI の E2E 9本、375px のスクリーンショット。そのあと dev に push。

## 2026-11-29 入口と AWS AI の公開（MX-5・MX-9。開発者の指示）

- 詳しくは `docs/spec/10-multi-exam.md` 9-9。開発者がコンソールで2つの Amplify アプリを作り、こちらでサービスロールをそろえ、dev で確かめてから main を 72bd02c に早送りした。
- 本番：基本情報のビルド（ジョブ40）成功。本番のバックエンドの24スタックで削除・作り直し・失敗は0件。AWS AI の表3つができた。入口・AWS AI の main のビルドが成功（AWS AI は、基本情報のバックエンドの更新のあとにビルドし直した）。
- 本番の画面に当てた E2E：入口 4本・AWS AI のゲスト 7本が通過。基本情報は 187本が通過・34本が失敗・1本スキップ。失敗のうち33本は、本番に当てられないテスト（ログインを使うもの・本番では出さない /preview）。
  残りの1本は /daily のアクセシビリティの確認（今日のおすすめ問題 alg-0040 の図の SVG に代わりの文字がない。svg-img-alt）。元からある問題で、図のある8問すべてに aria-label がない（手元でも同じ。今回の変更とは関係ない）。
- ドメイン：study-shiken.com・www.study-shiken.com を入口に、aif.study-shiken.com を AWS AI につないだ（3つとも本番で表示を確かめた）。
  www は Amplify のルールでトップだけ転送できたが、/about などが転送されなかったので、入口の next.config.ts で 308 の転送にした（手元で確かめた。dev に push）。
- 続けて開発者の指示で、各試験のアプリ（基本情報・AWS AI）のフッターに入口へのリンクを足し、利用規約・プライバシーポリシーを入口のアプリへ移した
  （fe の /legal/… は入口へ 308 で転送）。確認：単体テスト（fe 932本・portal 7本）・lint・build（3アプリ）、E2E（入口 5本・AWS AI のゲスト 8本・基本情報の smoke・legal・a11y・articles 113本。落ちた1本は下の元からある図の問題）。dev に push。

## 2026-11-29 サイト全体の SEO の対策（開発者の依頼）

- 詳しくは `docs/spec/10-multi-exam.md` 9-10。AWS AI と入口の SNS 用の画像・構造化データ・回のページの中身・よくある質問、AWS AI の解説記事4本、IndexNow を3つのサイトに。
- 規約・ポリシーの入口への移動は本番に反映済み（main a4dd5bd。本番で入口 5本・AWS AI 8本・基本情報 68本の E2E が通過。fe の /legal/… は入口へ 308、www は入口へ 301）。
- AWS AI の分野の日本語名を、公式の日本語の試験ガイドの名前にした。

## 2026-11-29（午後）SEO の本番反映と、使いやすさ・解説・記事

- SEO の対策（7b33b6e）を本番に反映（main d75e39c）。本番で入口 5本・AWS AI 9本・基本情報 54本の E2E が通過。IndexNow（基本情報 39件・入口 4件・AWS AI 56件）。
- 図のある問題の10の図に、読み上げ用の説明（SvgBlock の alt）。図を包む div に role="img"・aria-label。SVG の role は形式チェックでエラー。sandbox に投入し直して a11y の E2E が通過（dev・本番の DB への投入はまだ）。
- 押せるボタンにマウスを乗せると指の形（3つのアプリの globals.css。Tailwind v4 の既定は矢印）。
- AWS AI の解説を、見出し・箇条書き・表・図（flow・nest）の部品の並び（key の expl）に。439問を AI エージェントが書き、別のエージェントが照合（79か所を修正）。expl がある問題は choiceNotes を別に出さない。`npm run content:check-expl`。
  照合で「開発者の判断に」とされた点：aif-0422 の「Lambda の1回の実行の上限は30分」（元の解説の数字。AWS 公式で確かめる必要あり）、aif-0307 の AWS Quick の改称の向き、aif-0199 の Clarify（保守モード）、表の長いマス（aif-0104・0235・0255・0382 など）。
- AWS AI の解説記事を8本追加（全12本）。事実は AWS 公式で確認し、出典は aws-sources.ts。
- 1問ずつのモードに出し方（おすすめ順・ランダム・未解答だけ・間違えた問題だけ）。基本情報と AWS AI の両方。Lambda の order は知らない値をエラーに。
- Lighthouse（スマホの測り方）：入口 99・AWS AI 99〜100・基本情報の一覧と記事 99〜100。基本情報のトップだけ 82（LCP 4.8秒。今日のおすすめ問題のカードの説明の文が、受け取ってから出ていた）→ 読み込み中も同じ形の文を出すように直した（本番で測り直す）。
- Search Console：基本情報のトップの「クロール済み - インデックス未登録」は技術的な問題なし。トップに科目Bの試験の概要・よくある質問（FAQPage）、読み込み中の文を説明に。新しいドメインのプロパティに3つの sitemap を送るのは開発者の手作業。
- 入口のトップの SEO：題名・説明に試験名、特長・2つの試験の比べ方・解説記事へのリンク・よくある質問、構造化データ（ItemList・FAQPage）。
- 外部記事の下書き3本（docs/note/）：Zenn（解説を部品の並びで持つ設計）、Qiita（Amplify Gen 2 のバックエンドをモノレポの3アプリで共有）、note（AIF-C01 の準備の進め方。有料部分つき。値段の案 300円）。
- 入口のログインと試験ごとのマイページの決定は 10-multi-exam.md 9-11（次の作業）。
- 本番に反映（main 8066f42。開発者の指示）：本番の DB に問題を投入（図の alt）、入口 6本・基本情報 56本・a11y 55本・AWS AI 10本の E2E が通過、IndexNow。Lighthouse の基本情報のトップは 82 のまま → 今日のおすすめ問題のカードで同じ <p> を使う形に直した（7a57eb2）。
- 外部記事：note を公開（https://note.com/calm_eagle3807/n/n150d13eaea2c 。300円、見出しの画像と図つき）。Zenn・Qiita は下書きを保存（公開前のチェック・利用規約への同意は開発者）。
- 1問ずつの作り直し（開発者の依頼）：両方のアプリで「条件を選んで開始 → 解く → 終了で結果（解いた数・正答率・一覧）」。崩れの原因は Amplify UI の CSS がログイン後も残っていたこと（styles.layer.css と @layer で直した）。
- PWA（開発者の依頼）：3つのアプリに manifest・アイコン・Service Worker・/offline（10-multi-exam.md 9-12）。

## 2026-11-29（夜）全サイトの SEO の点検・入口のトップの作り直し

- [x] 5つのサイト（入口・基本情報・AWS AI・情報Ⅰ・生物）の全ページの SEO の点検と直し。本番に反映（Lighthouse の SEO はすべて 100）。情報Ⅰ・生物の sitemap は開発者が Search Console に登録済み（304件・238件）
- [x] 入口：試験のカードのボタンが、スマホで語の途中（プラク／ティショナー）で折れるのを直した
- [x] 入口のトップを「分野」で分ける形に作り直した（docs/spec/10-multi-exam.md 9-15。これから試験を増やす前提）
- [x] 生物：第2〜6章の章別の練習問題 100問（作成・検証〈ok 89・直した 7・要確認 4〉。2026-11-30 開発者の確認で reviewed。章別の練習の回が 5→22 回、全部で 24 回）
- [x] 2026-11-30 スマホの文字の折り返し（iPhone の Safari でも文節で折り返す）と、引っぱって更新（解いている途中は確認）。docs/spec/10-multi-exam.md 9-16
- 本番の E2E：ログインを使う確認は、sandbox の試験用の利用者を使うので本番では落ちる（前から）。基本情報の /preview の確認も本番では使えない画面なので落ちる

## 2026-11-30 科目B 模擬試験 第17回（セキュリティは長文の事例問題）・外部記事3本

- [x] 科目Bの問題20問（alg-0257〜0272・sec-0065〜0068）を作成・検証（20問とも合格、verified）。模擬試験の上限を16→17回にし、第17回を組んだ（docs/spec/06-question-pool.md 1-4）。記事の「全16回」を「全17回」に。
  - 2026-11-30 開発者の確認（「確認OK」）で20問を reviewed にし、`npm run seed` で dev・本番の DB に投入（問題340問・セット47個）。
- [x] 外部記事3本（docs/note/）：
  - note「基本情報 科目Bのセキュリティは「読み落とし」で落とす。長文の事例問題を読む5つの手順」を公開（https://note.com/calm_eagle3807/n/nbb215649e1eb 。300円。開発者の決定で、書き手の授業の話にはせず一般的な読み方として書いた。見出し画像はなし）
  - Zenn「iPhone の Safari でも日本語を文節で折り返す：word-break: auto-phrase を BudouX で補う」は下書きを保存（題名は Zenn の上限70字に合わせて短くした）。公開前のチェック（規約・ガイドラインの確認）は開発者
  - Qiita「【Next.js / React 19】スマホの「引っぱって更新」を自作して、解答の途中なら <dialog> で確認する」は下書きを保存。公開は開発者
- [x] 情報Ⅰ・生物：1問ずつのモード `/single` と、記録のページ（/record・/history）の「1問ずつの記録」（開発者の依頼。記録は端末の中〈localStorage〉だけ）。共通の記録・出し方・集計は新しいパッケージ `packages/single-core`。docs/spec/12-joho1.md 13-4・11-biology.md 17章

## 2026-11-30 1問ずつの記録をマイページに（基本情報・AWS AI。開発者の依頼）

- [x] 基本情報：マイページに「1問ずつの記録」（1問ずつモードの解答だけの、解いた数・正答率・「全◯問のうち ◯問」、細かい分野別の正答率、最後に不正解だった問題の一覧、「間違えた問題を解き直す」「まだ解いていない問題を解く」のボタン）。集計は `apps/fe/shared/single-stats.ts`。`getMyStats` の返り値に `single`。`/single?order=wrong` などで出し方を選んだ状態で開く
- [x] AWS AI：同じ欄をマイページに。集計は `packages/aif-core/src/my-stats.ts` の `summarizeSingleStats`。`getAifMyStats` が本人の AifAnswerHistory も読む（backend.ts で読み取りと userId の索引への Query だけを追加）。`/single?order=` を読む
- [x] 確かめ：lint・build（fe・aif）、単体テスト（fe 973・aif-core 60・aif 99）、`npx ampx sandbox --once` で反映して結合テスト 122本、E2E（fe の mypage・modes・a11y、aif の user・guest・mobile・seo）すべて通過。375px・1280px の見た目も確認
- 仕様：docs/spec/10-multi-exam.md 9-17、03-features.md 3章・4-2
- 残り：本番への反映（dev → main）は親の作業。気になる点は 9-17-2 の「注意」（一覧は1問ずつだけ、「前回間違えた問題だけ」の出し方はすべての解答で決まる）

- 2026-11-30 本番に反映（main 744d57b）：1問ずつの記録（基本情報・AWS AI のマイページ、情報Ⅰ・生物の /single と記録のページ）。dev・本番の5つのアプリのビルドが成功、本番のログインを使わない E2E（情報Ⅰ 24・生物 20・AWS AI 22・基本情報 58・入口 16）が通過（基本情報の1本は1回目だけ失敗し、走らせ直して58本すべて通過）。IndexNow（5つのサイトとも 200）。

## 2026-12-01 UI の見直し（5つのサイト共通。開発者の依頼「UI をより洗練されたものにする」）

- [x] 共通の仕上げ `packages/ui/src/polish.css` を5つのアプリの globals.css で読み込む：文字をなめらかに描く（Mac・iPhone）、見出し（h1〜h3）の字間を詰める（palt）、リンクの下線を細く文字から離す、選んだ文字の色を紺の薄い色に
- [x] 画面の背景を少し明るく（#eef1f5 → #f3f5f8）
- [x] ボタン（packages/ui/src/Button.tsx）：枠を 2px → 1px、角を大きめに、primary に紺の薄い影、押したときに 1px 沈む。secondary の枠は紺の薄い色（灰色の背景の上でも形が分かる）
- [x] カード・お知らせ（packages/ui/src/Card.tsx）：角を大きめに、枠を薄く、影をやわらかく。お知らせは種類の色を左の太い線で示す。ページの見出しの行間を整える
- [x] 情報Ⅰ・生物のヘッダー：スマホの幅では、メニューを1行にして横に動かす（折り返して「記録」だけが2行めに残っていた）。右の端を少し透明にして、続きがあることを示す
- [x] 本文の行間を 1.5 → 1.8（body に書いて受けつがせる。問題文・解説〈1.95〉や leading-* を付けた所はそのまま。ボタン・入力欄は 1.5 のまま）。参考：過去問道場の、行間の広い本文
- 解答画面の「白い紙に黒い文字」（本番の CBT に近い見た目）は変えていない
- [x] 過去問道場の UI を参考に（開発者が選んだ3つ。見た目はこのサイトのまま）
  - 共通の部品：`packages/ui/src/Tabs.tsx`（WAI-ARIA のタブ。全パネルを HTML に入れる）・`packages/ui/src/CheckTiles.tsx`（チェックの枠・問題数・すべて選ぶ／外す）。`packages/single-core` の `pickSingle` が分野の配列を受け取る
  - 1問ずつの条件を、分野（fe は細かい分野と難易度）のチェックの枠で複数選べるように。何も選んでいないと開始できない。URL は今までの形も読む（joho1 `?area=1,3`、bio `?field=1,3`）
    - fe：Lambda getQuestions に `subCategories`・`difficulties`（zod で決まった値・長さを確かめる）、返り値に `pool`（問題数）。aif：getAifSingle に `domains`（parseDomainList）、返り値に `domainCounts`。前からの1つの値の引数も残す
  - トップの出題の入口をタブに（模擬試験／練習／1問ずつ。各パネルに説明・最初の数件・一覧へのボタン。bio の練習は各章の第1回）
  - 答えたあとを「分類」「正解」「解説」の見出しで区切り、解説は薄い色の枠に
  - 確かめ：fe 979・aif 103・aif-core 64・single-core 15・joho1 120・bio 94 の単体テスト、lint・build、ゲストの E2E が通過。sandbox の反映・結合テスト・ログインの E2E は AWS のログインの期限切れで未実施

## 2026-12-01 UI の SEO・UX 点検の指摘の直し（5つのサイト）

- 5つのアプリに日本語の error.tsx（共通の部品 packages/ui/src/ErrorView.tsx。「表示できませんでした」・読み込み直す・トップへ）。bio に日本語の not-found.tsx
- 一覧・回のページの h1 に試験名を小さい行で入れる（fe /mock・/practice・/single〈ExamHeading〉、aif /mock・/practice・/articles・/sets、joho1 /mock・/practice・/sets〈練習の回は論点名も〉、bio トップ・/practice）
- トップ：aif・joho1・bio の主なボタンを「模擬試験 第1回を解く（登録なし）」に。fe・aif に「無料・登録なしで解ける・全問解説つき・模擬試験 全◯回」。aif に解説記事の節と、分野の行から練習の第1回・記事へのリンク。fe・aif の「1問ずつ」タブにゲスト向けの案内と「無料登録で使えます」の印（ゲストへの開放はしない）
- 結果の画面（aif・joho1・bio）に「次の回を解く」と、いちばん低かった分野・論点・章の練習と記事へのリンク（aif の次の回は packages/aif-core/src/next-set.ts。ゲストは解ける回だけ）
- joho1 の回のページの論点を /topics へのリンクに（名前つき）、下に「関連する解説記事」（articlesForArea）
- fe /daily の読み込み中の表示に min-h-[70vh]（CLS 対策）
- 確かめ：5つのアプリの lint・build・単体テスト（fe 979・aif 109・aif-core 70・joho1 123・bio 94・portal 54）、ゲストの E2E が通過（同時に流して時間切れになったものは、やり直して通過）

## 次にやること（2026-11-29 の作業の終わり）

- SEO の対策を本番に入れる（開発者の指示のあと）。入れたら `npm run seo:indexnow -- --all`。

- 図のある問題8問の SVG に、読み上げ用の説明（aria-label）を足す（問題の中身の直しなので kamokub-question-author で）。
- サブドメインをまたいでログインしたままにする設定（cookie の Domain）を、dev で試すかどうか（dev はサブドメインでないので、試すには dev 用のサブドメインが要る）。
- Search Console に study-shiken.com と aif.study-shiken.com を登録し、sitemap を送る（開発者の手作業）。
- AWS AI：分野の日本語名を公式の日本語の試験ガイドで確かめる。入口専用の SNS カードの画像。
- これまでの続き：Search Console のトップの「インデックス登録をリクエスト」と sitemap の再送信、/playground の挿入ソートの見本の判断、2026-12-07〜14 ごろの CSV で SEO の順位の見直し。

## 次にやること（2026-11-28 の作業の終わり）

- 開発者の手作業：Claude Code を ~/Dropbox/02_dev/study-shiken で開き直す。`再生成手順.txt` のパスを直す（直したらコミットするかを決める）。
- 入口（study-shiken.com）と AWS AI（aif.study-shiken.com）の Amplify アプリを作ってドメインにつなぐ（本番・費用に関わるので開発者の確認のあと）。
- AWS AI のログイン・記録・マイページ（MX-7 後半）。採点などのロジックの共通化（packages/exam-core）もここで決める。
- AWS AI：分野の日本語名を公式の日本語の試験ガイドで確かめる。入口専用の SNS カードの画像。
- これまでの続き：Search Console のトップの「インデックス登録をリクエスト」と sitemap の再送信、/playground の挿入ソートの見本の判断、2026-12-07〜14 ごろの CSV で SEO の順位の見直し。

## 次にやること（2026-11-27 の作業の終わり）

- M12 SNS シェア：完了（2026-11-23）。M13 PWA は取りやめ（2026-11-23 開発者の決定。PC で操作する前提のため）。
- SEO（検索の1ページめ）：書き手の表示・CSV の分析・時間配分と概要の記事の直し・Zenn と Qiita の記事・探索と整列の記事（A-1）・記事どうしのリンクの見直し（A-3）まで済み、本番に反映（上の節）。
  - 次：A-2（年末年始の CBT 休止〈2026-12-28〜2027年1月下旬〉に合わせた記事。12月の前半までに公開）。2026-12-07〜14 ごろの CSV で順位を見直す。
- 使いやすさ：開始画面と結果画面（A の1〜3）は本番に反映済み（2026-11-27）。B（一覧で次に解く回・トップの特長を4つに・スマホのヘッダーを2段に）も本番に反映済み（2026-11-27）。C（ログインした画面：マイページの次にやること・履歴5回・トップのボタン・ゲスト向けの案内）も本番に反映済み（2026-11-28）。
  - 開発者に残っていること：Search Console でトップの「インデックス登録をリクエスト」と、sitemap の送り直し。/playground の挿入ソートの見本を直すかの判断。`再生成手順.txt` のパスの直しをコミットするかの判断。

## 2026-12-01 AWS からの通知：Lambda の Node.js 22 のサポート終了（2027-05-30）
- 東京の Lambda 103個のうち、Node.js 22 は2つだけ。どちらも Amplify が自動で作る「ブランチをつなぐ部品」（AmplifyBranchLinkerCustomResource、dev と main）。自分たちの関数はすべて Node.js 24。
- 原因は Amplify の部品（@aws-amplify/backend 1.25.1、最新）の中で Node.js 22 が決め打ちになっていること。配備のときだけ動く部品で、サイトの動きには関係しない。
- **2027年3月に確かめる**：Amplify の更新で Node.js 24 になっていれば、部品を更新して配備する。まだなら、backend.ts でこの関数だけ Node.js 24 に上書きする（本番のバックエンドの変更なので、dev で確かめてから）。

## 2026-12-01 AWS-6 共通のロジック（AWS クラウドプラクティショナー・SAA。docs/spec/13-aws-clf-saa.md）
- [x] `packages/cert-core` を新しく作った（npm workspaces の packages/* に入る）。試験の設定 `ExamSpec`（exam-spec.ts：CLF-C02 は4分野 24/30/34/12%・65問90分・目安70%・難易度 60:40、SAA-C03 は 30/26/24/20%・65問130分・目安72%・35:65。どちらも模擬試験は3回まで・練習10問・ゲストは第1回だけ・複数選択は2つまで。分野名は公式の日本語の試験ガイドで確認）を引数で受け取る形の、採点・回の組み方（難易度の割合をそろえる・模擬試験の回数の上限）・ゲストの範囲・セッション・1問ずつ・マイページの集計（exam で絞る・合格の目安）・次の回・問題の型（body の `code`、key の `factCheck`）・解説の `code` の部品
- [x] 回を組むスクリプトの土台：`src/build-files.ts`（読み終わった問題から sets.json と `<試験>-pool.json` の中身を作る）と `scripts/build-sets.ts`・`scripts/question-files.ts`（ファイルを読む部分。置き場所は apps/<試験>/content、AWS-1 の `packages/cert-content` と同じ）。`npm run sets:build -w @study-shiken/cert-core -- --exam clf`。問題がそろうまでは実行しない（0問でも空のファイルを書くため）
- AWS AI（aif-core・apps/aif）は変えていない。cert-core は解説の部品の決まりだけ aif-core を使う
- 確かめ：cert-core 73本（計画書の300問の配分のテストの問題で、模擬試験3回・練習29回・各回の分野の数と難易度）と型の確認、aif-core 70本・aif 109本の単体テスト、aif の build が通過

## 2026-12-01 AWS-1 範囲と計画（AWS クラウドプラクティショナー・SAA の問題作りの準備。docs/spec/13-aws-clf-saa.md）
- [x] 問題の置き場所と形：`apps/clf/content/questions/{body,key}/clf-0001.json`・`apps/saa/…/saa-0001.json`（計画書 5-1。アプリの画面はまだない）、バッチは `apps/<試験>/content/batches/<試験>-bNN.json`、検証は `apps/<試験>/content/verify/<バッチ名>/`。**型は `packages/cert-core/src/types.ts`（AWS-6）のものをそのまま使う**（body の `code`、key の `factCheck: { checkedOn, sources: [URL] }`）
- [x] `packages/cert-content` を新しく作った：形式チェック `npm run content:check -w @study-shiken/cert-content -- <clf|saa> [バッチ名・ID]`（形・body と key の一致・choiceNotes と expl・factCheck〈公式の URL・日付・92日より古いと警告〉・正解の選択肢に 2-8 の表のサービス／範囲外のサービスがないか〈出題しないものは問題文・選択肢のどこにもないか〉・長さの目安〈CLF 150字・SAA 400字、選択肢 40字・90字、コード15行前後〉・「、」・SAA の最優先の制約・正解だけ長い）と、分野×難易度の表。照合 `npm run content:compare -w @study-shiken/cert-content -- <試験> <バッチ名> [--apply]`。サービスの名前の一覧は `src/services.ts`（2-8 の表と、試験ガイドの範囲外の一覧〈2026-12-01 に公式の付録で確認〉）
- [x] スキル `kamokub-cert-question-author`（作る）・`kamokub-cert-question-verify`（別の文脈で正解を見ずに解いて照合）
- [x] 見本 10問（draft）：CLF `clf-0001`〜`0005`（バッチ `clf-b00`）、SAA `saa-0001`〜`0005`（`saa-b00`。saa-0001 は IAM ポリシーの JSON を code で読む問題）。数値・提供状況は 2026-12-01 に公式の文書で確認。形式チェックはエラー・警告なし
- 確かめ：cert-content の単体テスト 25本・lint・型の確認が通過
- 次：見本の10問を別のセッションで検証（kamokub-cert-question-verify）→ AWS-2（CLF の300問。模擬試験 第1回分から）

## AWS-7 サーバー側（CLF・SAA。2026-12-02）
- [x] Cert* の表3つ（CertSession・CertAttempt・CertAnswerHistory。exam の項目つき）と cert-* の Lambda 8つ、権限（使う表・索引だけ）、退会、入口のマイページ（certOverview）
- [x] 回を組んだ（clf：模擬試験3回＋練習30回、saa：模擬試験3回＋練習30回）。apps/*/content/sets と _lib/{clf,saa}-pool.json
- [x] 型・lint・単体テスト（fe 983件・cert-core 73件）・ビルドが通る
- [ ] **AWS には出していない（sandbox の結合テストも未実施）**。2026-12-02 開発者の決定で、アプリ全体を Cloudflare へ移すことになったため、コミットだけで止めた。移行の計画は docs/spec/14-cloudflare-migration.md

## AWS-8 画面（CLF・SAA。2026-12-02。Cloudflare の形で。docs/spec/13-aws-clf-saa.md 9章）
- [x] `packages/cert-ui`（CLF・SAA で共有する画面の部品とページの中身。案B）。AWS AI（apps/aif）は移していない（理由と次の一歩は計画書 9-2）。apps/aif のファイルは変えていない
- [x] `apps/clf`（3005）・`apps/saa`（3006）：ゲストの範囲（模擬試験の第1回・各分野の練習の第1回。サーバーアクションでも確かめる）、ログイン、マイページ、模擬試験・練習・1問ずつ・解き直し（続きから再開・見直し）、コードのかたまり（SAA の JSON）、PWA、スマホ、SEO の土台（**noindex のまま**・入口にカードなし・独自ドメインなし）
- [x] R2：study-shiken-clf-cache・-dev、study-shiken-saa-cache・-dev
- [x] ブラウザ用のファイル（.next/static・.open-next/assets）に正解・解説がないことを、ビルドのあとに確かめるテスト（src/app/bundle.test.ts）
- 結果（2026-12-03 に確かめ直した）：CLF・SAA の lint とテストが通過（CLF 14・SAA 14。CLF は本番用に組み立てたあとの、ブラウザ用のファイルに正解・解説がないことのテストを含む）、cert-ui の lint が通過。前の作業の E2E の結果は記録が残っていなかったので、CLF は公開の作業（AWS-11）で dev の URL で確かめる
- [ ] 残り：解説記事・構造化データ（AWS-9）、AWS AI を cert-ui に移すか（計画書 9-2）、SAA の公開
## AWS-11 クラウドプラクティショナーの公開（2026-12-03。開発者の指示「クラウドプラクティショナーも公開する」）
- [x] 公開の前の確かめ：公式の Coming soon と認定のページで、新しい版の発表がなく CLF-C02 のまま（試験ガイドのリンクも cloud-practitioner-02）
- [x] `apps/clf/src/lib/site.ts` の `indexable` を true、`wrangler.jsonc` に `clf.study-shiken.com` の custom_domain、入口（apps/portal の EXAMS）にカード、CI（test.yml）に clf を足した。SAA は公開しない（CI にも入れない）
- [x] 本番の API の CLF_ORIGIN は、もとから https://clf.study-shiken.com
- [x] dev で E2E（ゲスト・ログインして解く・マイページ・スマホ。15件）が通過。E2E の noindex の確かめを、公開の状態（tests/e2e/exam.ts の INDEXABLE）と dev かどうかで変えた（342a3cf）
- [x] 本番に公開（CI run 47050023616）：https://clf.study-shiken.com が開く、robots.txt に sitemap、入口にカード、マイページは noindex、知らない回は 404。本番の E2E は、本番にテスト用の利用者ができるので流していない
- [ ] 解説記事・構造化データ（AWS-9）、お知らせ、検索エンジンへの知らせ（IndexNow・Search Console）
## AWS-11 ソリューションアーキテクト アソシエイトの公開（2026-12-03。開発者の指示「ソリューションアーキテクトアソシエイトも」）
- [x] 公開の前の確かめ：公式の Coming soon と認定のページで、新しい版の発表がなく SAA-C03 のまま（試験ガイドのリンクも solutions-architect-associate-03）
- [x] CLF と同じ変更（indexable・saa.study-shiken.com の custom_domain・入口のカード・CI に saa・E2E の INDEXABLE）。本番の API の SAA_ORIGIN は、もとから https://saa.study-shiken.com
- [x] 手元：入口の lint とテスト（55）、SAA の lint・本番用の組み立て・テスト（14。ブラウザ用のファイルに正解・解説がないことを含む）
- [x] dev で E2E 15件が通過。本番に公開（CI run 47085908525）：https://saa.study-shiken.com が開く、robots.txt に sitemap、入口にカード
- [x] 解説記事・構造化データ（AWS-9）・お知らせ（2026-12-03）
- [ ] IndexNow・Search Console

## 2026-12-03 入口の組み直しと、CLF・SAA の SEO（開発者の依頼「アプリの入口を今の試験対策のラインナップで再構成」「SEO 対策も」「記事を3つ書いて」）
- [x] 入口：「クラウド・AI の資格」を「AWS 認定（クラウド・AI）」に。CLF → AIF → SAA の順に並べ、おすすめの順番（各カードへのリンク）・「基礎レベル」「アソシエイト」の印・比べる表「AWS 認定の3つの比べ方」・FAQ・説明文・アカウントの文言を直した
- [x] CLF・SAA（AWS-9）：記事 4本ずつ（概要・出題範囲・合格点・勉強の進め方）と記事の一覧、構造化データ（WebSite・Organization・FAQPage・Article・BreadcrumbList）、sitemap、共通のヘッダーに「解説記事」
- [x] 記事 3本：CLF の責任共有モデル・料金とサポートプラン（今の4プランだけ）、SAA の IAM ポリシーの読み方。入口のトップの記事の一覧に計11本
- [x] Lighthouse（スコア 98）の提案の整理：/_next/static/ を1年・immutable に（7つのサイトの public/_headers）。Rocket Loader・Argo・Polish・Zaraz は使わない（理由は会話の記録）
- [x] dev の E2E：入口 30・CLF 15・SAA 15 が通過
- [ ] IndexNow・Search Console への登録（CLF・SAA）

## 情報処理安全確保支援士（2026-12-03〜。docs/spec/15-sc.md）
- [x] SC-0 過去問の分析（午前Ⅱ 325問・午前Ⅰ 180問・午後 60問）とロードマップ。要確認事項 Q1〜Q8 は開発者の決定（すべておすすめ）
- [x] SC-1 範囲と型（2026-12-03）
  - 論点の一覧 `docs/research/sc/topics.md`：科目A-2 218論点（7分野・重み S/A/B/C・過去問の回数・新シラバス案での扱い）、科目B 50型（6題材）。RFC・NIST の番号は作るときに一次資料で確かめる（0-4）
  - 問題の形（15-sc.md 5-4）：科目A-2 の自作（sc-a2-0001）・過去問（sc-r07a-01。出典と PDF の照らし合わせの記録が必須）・科目B の1問1答・1問3答（sc-b-0001）。記号はア〜ク
  - `packages/sc-content`：試験の設定・型・形式チェック（content:check）・照合（content:compare）。単体テスト 33件。公開中の CLF・SAA のため cert-core は変えていない（組み込みは SC-4）
  - スキル `kamokub-sc-question-author`・`kamokub-sc-question-verify`
  - 見本 7問（バッチ sc-b00）：別の文脈の検証で 7問とも答えが一致。sc-b-0002 は「設問3 の正解だけ長い」の指摘で直し、sc-b00r で再検証し合格（設問1 はログを読まないと解けない。設問2・3 は一般知識でもほぼ解けるとの参考意見）。形式チェックに「正解だけ長い」の警告を足した
  - [ ] 合格の問題を reviewed にする（開発者の了承待ち）
- [ ] SC-2 科目A-2 の問題作り

## Cloudflare への移行（2026-12-02〜。docs/spec/14-cloudflare-migration.md。ブランチ cloudflare）
- [x] CF-0 計画書と、開発者の答え（Q1〜Q5）
- [x] CF-1 試作：入口と基本情報を OpenNext で Workers の形に。入口 E2E 30件すべて、基本情報 216件が通る（残り15件はディスクを読む処理。CF-6 で直す）。計画書の10章
- [x] CF-2 データベースと API の土台：`apps/api`（Hono・D1・`POST /v1/<操作>`・外から直接呼べない・Service Binding）、16の表の migrations、見本の操作（設定）と連続学習日数、手元の D1 での結合テスト 24件が通る。計画書の11章
- [x] CF-3 認証：Better Auth（登録・6けたの確認コード・ログイン・ログアウト・パスワードの再設定と変更・メールアドレスの変更・退会・管理者）、パスワードの決まりは Cognito と同じ、回数の制限・ほかのサイトからの要求を断る。初回ログインで Cognito から移す（Cognito の設定は変えずに、API の側で SRP を組む。Amplify と答え合わせ済み）。結合テスト 56件、手元の Workers でも通し確認。計画書の12章
  - 残り：本物の Cognito での SRP の確かめ（CF-8・9 で開発者の利用者で）、SES の鍵（CF-7。IAM なので確認を取る）、画面（CF-6）
- [x] コマンドを cf に（開発者の指示）：API は cloudflare.config.ts・Vite の拡張で組み立て、wrangler.jsonc を消した。手元と本番の値は mode で切りかえ。テストは Miniflare。cf dev で通し確認、cf deploy --dry-run で本番の値を確認。画面の Worker（OpenNext）は当面 wrangler.jsonc のまま。計画書の13章
- [x] CF-4 基本情報の API：問題・正解・セットを API に同梱（本番に出す問題だけ）、26の操作と、画面がモデルを直接読んでいた分の9つの操作を D1 に。2回目の提出は batch の条件で断る。結合テスト 258件。計画書の14章
- [x] CF-5 AWS 認定と入口の API：AWS AI・CLF・SAA の同梱ファイルを apps/api/src/content へ（今の Lambda もそこから読む）、17の操作を D1 に。結合テスト 337件。計画書の15章
- [x] CF-6 画面を新しい API へ：/api/v1・/api/auth を API の Worker へ取り次ぐ共通の部品、共通のログイン画面（Amplify UI をやめた）、基本情報・入口・AWS AI のつなぎ替え。E2E は基本情報 231・入口 29・AWS AI 34 がすべて通過（手元の API に対して）。計画書の16章
- [x] CF-7 定期実行・メール・秘密情報：Cron Trigger で X への今日の1問（切り替えまで止めておく）とシェアのカードの片付け、Lambda から X の部品を移した。結合テスト 349件。秘密の値と SES の鍵は、CF-8 で開発者が入れる（手順は計画書の17章）
- [x] CF-8 dev の環境：dev の D1・R2・5つの Worker（API・入口・基本情報・AWS AI）を作って出した。Workers でディスクを読む処理を直した（import と ASSETS）。dev の E2E は入口 30・AWS AI 35・基本情報 226 が通過。計画書の18章（CI はまだ）
- [x] CF-9 記録の移し替えの練習：本番の DynamoDB・Cognito を読むだけで書き出し、dev の D1 に入れた。件数・中身（全部の行・全部の項目）がすべて一致。dev の API は本番の Cognito でパスワードを確かめて移せる。計画書の19章（開発者が dev でログインして記録が出るかを確かめる）
- [x] CF-10 切り替え（2026-12-02）：本番の D1・R2・ゾーン・Worker を作り、記録を2回入れて一致を確かめ、6つの URL を Cloudflare の Worker につなぎ替えた。joho1・bio も Workers に。X の投稿を引き継ぎ、プライバシーポリシーを直し、AWS の要らないもの（Amplify のアプリ4つ・dev と sandbox のバックエンドなど）を消した。計画書の20章
- [ ] CF-11 片付けの残り：Route 53 のゾーン（2026-12-04 以降）、本番のバックエンドと Cognito（2027-03-02 以降）、amplify のコード・amplify.yml、CI、週1回の R2 への控え

## AWS 認定 AI Business Strategist（AIB-C01。2026-12-03。docs/spec/16-aws-aib.md）

- [x] 公式の情報（official-facts.md）と、公式のサンプル問題20問の傾向メモ（傾向だけ。問題は写さない）
- [x] 試験の設定（4分野 24・28・24・24%、85問・170分、模擬試験2回）と形式チェックに AIB を足す
- [x] 問題 210問（7人で作成 → 別の担当が答えを見ずに検証）。210問すべて reviewed（aib-0022 はサンプルと同じ型の論点のため一度外したが、2026-12-03 に開発者の了承で入れた）
- [x] サイト apps/aib（aib.study-shiken.com）・API・CI・入口のカードと比べる表・お知らせ
- [x] 解説記事 7本（概要・出題範囲・合格点・勉強方法・AIF との違い・責任ある AI・KPI と ROI）・構造化データ・sitemap・IndexNow の鍵
- [ ] dev の E2E → 本番 → IndexNow・Search Console（sitemap の送信は開発者の手作業）
- 要確認（開発者）：模擬試験の回数（今は2回）、標準版が出たら時間を 130分にするか、入口のおすすめの順番に AIB をどう入れるか

## すべてのサイトの表の体裁（2026-12-04）

- [x] 共通のルール packages/ui/src/table-layout.ts：短い列（選択肢・判定など）は折り返さず中央、記号のマスは上下も中央、名前の列は折り返さない。8サイトの約25か所に当てた（開発者の指示：表の文字の変な折り返しと、記号が中央にないのを直す）
- [x] dev の E2E：portal 30・aib 15・clf 15・saa 15 は通過。aif・fe・joho1・bio の失敗は、dev の入口の URL・noindex・取得の時間切れによるもので、表とは関係ない（本番向けの期待値のテスト）→ 本番に出した。8サイトとも 200
- [x] 誤ってコミットした組み立ての結果（apps/fe/.open-next 2/）を外し、.gitignore に「.open-next */」を足した（秘密情報は入っていないことを確かめた）
- [ ] 残り：入口の5列の比べる表の見出しで、カタカナの試験名が言葉の途中で折れる（「クラウドプラクテ／ィショナー」）。直すには見出しの文言か区切りの位置を変える必要がある（開発者に確認）
- [ ] 残り：dev に対する E2E のうち、本番の URL や検索の設定を前提にしたもの（aif・fe・joho1・bio の数件）を、dev でも通る形にするか

## ブランドとデザインの見直し（2026-12-05。開発者の依頼「プロが作ったようなアプリに。ロゴを入れるなど」。docs/design/brand.md）

- [x] 本番の主な画面を PC（1280px）とスマホ（iPhone 13）で撮って、問題点を洗い出した
- [x] 方針書 docs/design/brand.md（ブランド・ロゴ・色とコントラスト・文字と余白の段階・部品・サブブランドの出し方）
- [x] ロゴ：packages/ui/src/Logo.tsx（シンボル＋ロゴタイプ＋試験の名前）・logo-shape.ts（形の数値）。全サイトのヘッダー・フッター・SNS の画像の帯に入れた
- [x] アイコン：apps/fe/scripts/make-icons.mjs（sharp）で、全9アプリの favicon・icon・apple-icon・PWA のアイコンを作り直した（古い make-icons.sh・make-pwa-icons.mjs は消した）
- [x] 共通の見た目：brand.css（ヘッダーの帯・まとまりの見出し .section-title・ヒーロー・札・大きな数字）、header-styles.ts、SiteFooter.tsx。各サイトのトップを PageHeader variant="hero" に
- [x] 全アプリの型チェック・lint・単体テスト・next build。E2E（fe の主な5本・portal・aif・clf ほか）
- [x] 開発者の確認（2026-12-06）：ロゴは案A を整えたもので決定。試験ごとにアクセントの色を変える
- [x] 入口のマイページの見出し（今日のまとめ・試験ごとの状況）も .section-title にそろえた（2026-12-06）

## 試験ごとのアクセントの色・スマホの短い表示名（2026-12-06。開発者の決定。brand.md 8章）

- [x] 試験ごとのアクセントの色（brand-accent・brand-accent-ink。packages/ui/src/brand.css の --color-exam-*）。ヒーローのにじみ・見出しの縦線・ラベルの丸・札の ✓・ヘッダーの下の線（3px）に使う。主色の紺・ロゴのシンボル・付箋の色は全サイト共通のまま。入口はオレンジのまま
- [x] 入口の試験のカードの上の線を、各試験のアクセントの色に（apps/portal/src/app/page.tsx の EXAM_CARD_TOP）
- [x] スマホのヘッダーだけ、短い表示名（Logo の examNameShort。「/」で折り返してよい位置を示す）。PC・見出し・題名・検索の名前は変えない
- [x] 基本情報などのトップで、スマホのヘッダーとヒーローの間にすき間が出ないように（main:has(> .hero-panel) の上の余白を 0 に。本文の余白の値に頼らない形）
- [x] 全アプリの型チェック・lint・単体テスト・next build・E2E。スクリーンショットは scratchpad の design/after2


## スマホ・タブレットの見せ方と、表示の切り替え（2026-12-06。開発者の依頼「note のアプリの雰囲気に」。brand.md 10章）

- [x] スマホ・タブレット（1024px 未満）の見た目だけを変え、PC は今のまま。問題を解く画面・結果の画面（data-focus-screen の印）は、暗い表示にもタブバーにもしない
- [x] 下の浮いたタブバー（packages/ui/src/BottomTabBar.tsx。すりガラス、対応していないブラウザでは不透明。safe-area をよける）。ハンバーガーメニューは残す
- [x] 暗い表示（端末の設定に合わせる。トークンは packages/ui/src/mobile.css、文字はすべて AA 以上）
- [x] フッターの「表示：スマートフォン｜PC」「色：端末に合わせる・明るい・暗い」（packages/ui/src/DisplaySwitcher.tsx）。選んだものは localStorage だけに覚え、head のスクリプト（display-prefs.ts）で <html> のクラスにする（キャッシュされる HTML は利用者ごとに変えない）
- [x] Tailwind の sm・md・lg を「画面の幅」と「<html> のクラス」の両方で切り替わるようにし、mob・desk・dark を足した（packages/ui/src/view-mode.css の写しを各 globals.css に。sync-view-mode.mjs とテストで同じに保つ）
- [x] 共通の部品（MobileParts.tsx・icons.tsx）。サムネイルは画像を使わず、試験の色と記号・数字で作る
- [x] 全サイトのトップの回の一覧を横に流れるカードに。fe の記事は右に小さなサムネイルの行
- [x] マイページ（入口・fe・aif・cert の4サイト）：題の帯と歯車・丸い印・丸い枠のボタン・連続学習の行・行き先の一覧。入口は「試験ごとの状況」「次にやること」も横に流す。joho1・bio の記録のページも同じ形に
- [x] 入口のアカウントの設定：設定の行の形と「表示の設定」（id="display"）。スイッチは作らない
- [x] E2E：apps/clf/tests/e2e/display.spec.ts（切り替えると見た目が変わり、読み込み直しても覚えている）
- [x] 全アプリの型チェック・lint・単体テスト・next build・E2E。スクリーンショットは scratchpad の design/after3
- [ ] 要確認（開発者）：マイページなどに「続きから（◯問目から）」を出すか（解答中の回を一覧で返す API が新しく必要）、サイトをまたいで表示の設定を共有するか

## 絵柄と、ホームの「あなたの欄」（2026-12-06。開発者の依頼「カードが単調なのでイラストや模様を」「ホームをホームらしく」。brand.md 11章）

- [x] 試験ごとのモチーフと模様（packages/ui/src/ExamArt.tsx。自作の SVG、currentColor、aria-hidden）。サムネイル（Thumb の art・kind・seed）とヒーロー（PageHeader の art）に重ねた
- [x] ホームのヒーローのすぐ下に「あなたの欄」（packages/ui/src/HomeWelcome.tsx の骨組み・ゲスト・ログイン中の3つの形）。人ごとの部分はブラウザで API に聞き、トップのページはだれが見ても同じ HTML のまま
- [x] 入口・fe・aif・cert（CLF・SAA・AIB・SC）：ログインしていれば続きから・最近の結果・次にやること（入口はいま取り組んでいる試験）、していなければ「無料で登録」（/login?tab=signup）・「ログイン」・「登録せずに解く」
- [x] 情報Ⅰ・生物：アカウントがないので、ブラウザの記録で「続きから」と最近の結果、記録がなければはじめての人向けの案内
- [x] E2E：clf の home.spec.ts ほか、各サイトにゲストの形（とログインした形）のテスト
- [x] 要確認だった2点（解答中の回を一覧で返す API・fe の「登録しなくても解ける」の案内の重なり）は、開発者が「全て OK」（2026-12-06）。下の節で実装した
- [x] ログインしている人（情報Ⅰ・生物は記録のある人）には、あなたの欄をヒーローより上に出し、ヒーローを題名と一文だけに（`<html>` の home-member。brand.md 11-3）

## 解いている途中の回の一覧・ボタンの名前・登録なしの案内（2026-12-06。開発者の決定「全て OK。その通りに実装して」。brand.md 11-4）

- [x] API：本人の解答中の回を数だけで返す操作（apps/api/src/lib/in-progress.ts）。listInProgressSessions（基本情報）・listAifInProgress（AWS AI）・listCertInProgress（CLF・SAA・AIB・SC。exam を受け取る）
  - 返すもの：試験・セッションの id・回の id と名前・種類・答えた数／全部の数・最後に触った日時（updatedAt）・終了時刻・続きのリンク。新しい順・最大20件。選んだ答えの中身・正解・解説は返さない
  - 再開の API と同じ決まり：締め切りを過ぎたもの・提出したものは出さない。同じ回は、いちばん新しく始めた1つだけ。回がもうないものは出さない
  - 本人の分だけ（userIdOf からだけ。本文の userId・sessionId は使わない）。ゲストは 401
- [x] 入口：別の操作にせず getPortalOverview に inProgress を足した（ホームとマイページがもう1回ずつ呼んでいるので、問い合わせを増やさずに出せる。数え方は試験ごとの操作と同じ部品。リンクは各試験のサイトの絶対 URL）
- [x] 型：apps/fe/shared/in-progress.ts（InProgressItem・mergeInProgress）。画面の部品：packages/ui/src/InProgress.tsx（InProgressResume・InProgressCards・InProgressList）
- [x] 画面：各サイトのホームの「続きから」（1つめは大きく、2つめから3つは小さな行）、各試験のマイページの「解いている途中」、入口のホームとマイページの「解いている途中」（横に流れるカード）。「決めた回だけに聞く」しくみ（fetchResume・findInProgressSession をホームで使うこと）は置きかえた（回の開始画面の再開は今までどおり）
- [x] 単体テスト：apps/api/tests/in-progress.test.ts（401・本人だけ・本文に他人の id を書いても読めない・数だけ・締め切りと提出・同じ回・試験の取り違えなし・入口のまとめ）。tests/portal.test.ts の期待値に inProgress を足した
- [x] 情報Ⅰ・生物：「続きから：◯◯」を「次の回を解く：◯◯」に（途中の再開ではなく、次の回を最初から始めるボタンのため）。E2E の文言も
- [x] 「登録しなくても解ける」の案内を1か所に：基本情報はボタンのすぐ上の札（「登録なしで解ける」）だけ。AWS 認定・支援士・AWS AI・情報Ⅰ・生物は主なボタンの「（登録なし）」だけ（第1回だけが登録なしなので、札よりボタンの文字のほうが正しく伝わる）。あなたの欄（ゲストの形）の文は消し、リンクは「先に問題を解いてみる」に
- [x] E2E：clf・aif・fe・入口に、途中の回の表示のテスト（一覧の中身は page.route で差しかえ）。fe の smoke・aif の guest の文言を直した

## 支援士（SC）の SEO（2026-12-06。開発者の依頼「情報処理安全確保支援士の SEO も」）

- [x] 検索語の調査：docs/research/sc/seo-keywords-2026-12-06.md（ねらう語の表・上位のサイトの形）。外部記事の案と下書き：docs/research/sc/external-drafts-2026-12-06.md（投稿は開発者）
- [x] 記事を6本足した（apps/sc/src/app/articles）：sc-kamoku-b-multiple-choice・sc-a2-study-plan・sc-a2-crypto-auth・sc-a2-network・sc-a2-attacks-web・sc-a2-management-law。出典は src/lib/ipa-sources.ts（IPA・e-Gov に加えて RFC・NIST・CRYPTREC・デジタル庁・NOTICE）。既存の sc-a2-topics・sc-new-system-2027 から新しい記事へリンク
- [x] サイト内の基本：/mock・/practice・/sets/[id] にパンくずの構造化データ（BreadcrumbList）。/practice に分野ごとの解説記事、/mock に記事の案内。回の題名の空白が2つになっていたのを直した。記事の一覧の題名と説明を広げた。sitemap の一覧の更新日
- [x] リンク：入口の ARTICLE_LINKS に6本、基本情報の kamoku-b-security から支援士の記事へ
- [x] 確かめ：apps/sc の test・lint・型・next build、E2E（dev のサーバー。新しく tests/e2e/articles.spec.ts）、ビルドした HTML の JSON-LD がすべて読めること。入口の test・SEO の E2E、fe の lint・型
- [ ] 本番への反映と IndexNow（開発者）

## G-1 共通テスト（情報Ⅰ・生物）の記録の書き出し・読み込み（2026-12-06。docs/spec/17-growth.md の 4章）

- [x] 共通のしくみ：packages/single-core/src/backup.ts（buildBackup・parseBackup・mergeBackup・applyBackup・createBackupController、合わせ方の道具 mergeNewestFirst・mergeByNewer・singleAttemptsKey）。単体テスト backup.test.ts
  - ファイル：{ format: "study-shiken-backup", version: 1, site, exportedAt（日本の時刻）, data: { キー: 中身（JSON の値） } }。名前は study-shiken-<site>-記録-YYYY-MM-DD.json
  - 読み込み：1MB まで・JSON.parse は try・format／version／site・知らないキーは捨てる・中身は今の parse の関数で1件ずつ。入れられるものが0なら断る
- [x] サイトの設定：apps/joho1/src/lib/backup.ts・apps/bio/src/lib/backup.ts（3つのキー・合わせ方・入れたあとに起こす出来事）。単体テストも
  - 回の記録：回の id＋日時で重なりを除き、新しい順に100件まで。用語：語ごとに last が新しいほう（同じならファイル）。1問ずつ：解いた記録を足し合わせ、id＋日時＋正誤で重なりを除いて上限2000件（問題ごとに1件だけにすると正答率の元の記録が減るため）
  - 置きかえる：ファイルにあるキーだけを置きかえる（ファイルにないキーは今のまま）
- [x] 画面：packages/ui/src/BackupPanel.tsx（説明・保存するボタン・ファイルを選ぶ〈label＋input〉・中身の数と入れ方の選択・aria-live の知らせ）。情報Ⅰの /record・生物の /history のいちばん下（id="backup"）。ホームの「あなたの欄」に /record#backup・/history#backup への小さなリンク
- [x] 生物の回の記録に「変わった」の出来事（HISTORY_CHANGED）を足し、HistoryView が読み直すように。情報Ⅰの出来事の名前を export（RECORDS_CHANGED・WORD_PROGRESS_CHANGED）
- [x] 確かめ：joho1・bio の test・型・lint・next build、E2E（tests/e2e/backup.spec.ts：保存→消す→入れる・合わせても重ならない・置きかえる・壊れたファイルとほかのサイトのファイル・ホームのリンク）と既存の E2E
- [ ] 本番への反映（開発者）


## G-2 試験の地図のパッケージ packages/roadmap（試験・道・話題と recommendNext）（2026-12-06。docs/spec/17-growth.md の 5-2）

- [x] 新しいパッケージ `@study-shiken/roadmap`（純粋な TypeScript。React・Next.js に頼らない）
  - nodes.ts：分野 CATEGORIES（4つ。おすすめの順番 path も）と試験 NODES（公開中 8・予定 3〈応用情報・G検定・中小企業診断士。URL なし〉）。level（やさしい順の目安 1〜4）・status（live／planned）・tags（話題）。入口のカードの文言は badges・features・sub
  - edges.ts：道 10本（step-up 6・related 4）。例：情報Ⅰ→基本情報、基本情報→支援士・応用情報、CLF→SAA、AIF→SAA、CLF～AIF、AIF～AIB、AIF～G検定、支援士～SAA。理由は範囲の重なり・公式の区分だけで書いた
  - topics.ts：タグ 10個・話題の練習の回 TOPIC_LINKS 27本（setId は各アプリの sets.json に実在するもの。なるべくゲストでも解ける第1回）・試験の「〜とは？」の記事 OVERVIEW_ARTICLES 8本
  - recommend.ts：recommendNext（最大3つ。結果で目安に届いた → 次の試験・その記事・練習、届いていない → 同じ試験の練習と記事、記事 → タグに合う練習2つまで＋関係する試験、マイページ → 次の試験＋練習。planned は出さない・同じ href は1度・studied は後ろへ）
- [x] 入口：`apps/portal/src/lib/exams.ts` を roadmap から読む形に（export の名前と型はそのまま。分野の色〈Tailwind のクラス〉は入口に残す）。package.json の依存と next.config.ts の transpilePackages に足した。置きかえの前後で EXAMS・EXAM_CATEGORIES の中身が同じことを JSON で比べて確かめた
- [x] 確かめ：roadmap の test（21件：データの抜け・入口の並びと名前・recommendNext の決まり）と型チェック、入口の test・型・lint・next build・E2E（35件）
- [x] 画面に「次のステップ」を置く（G-4。下の G-4 の節）

## G-3 入口のトップの作り直し（2026-12-06。docs/spec/17-growth.md の 3章）

- [x] 「目的から選ぶ」の4枚のカードを、上に貼りつく分野の札の列に（`apps/portal/src/components/home/CategoryChips.tsx`）
  - 札は分野の短い名前（exams.ts の `short`。IT 国家試験｜AWS｜共通テスト。ビジネスは公開中の試験がまだないので出ない）。testid は前と同じ `goal-<id>`
  - 見出し「目的から選ぶ」（#home-goal。タブバーの「試験」の行き先のまま）と、分野ごとの目的・試験の名前は、札の上に1回だけ
  - ヘッダーは貼りつかないので、札の列は top: 0（＋iPhone の上の帯の分）。見出しは scroll-mt-20 で札に隠れない。特長まで来ると、札の列も上へ流れる
  - なめらかな移動は globals.css（トップのときだけ・prefers-reduced-motion のときは動かさない）。ページを移るときは `<html data-scroll-behavior="smooth">` で止める（Next.js 16）
  - 見えている分野の札に aria-current="location"。追いかけ方は `packages/ui/src/use-section-spy.ts`（新。BottomTabBar から取り出し、両方で使う。純粋な関数 pickSection に単体テスト5件）
- [x] 記事：試験ごとに「まず読む3本」（home-content.ts の `featured`。入門の記事＋検索されやすい話題）をサムネイルのカードで開いて出し、見出しの右に「すべて見る（n本）」（読み上げでは「◯◯の記事をすべて見る（n本）」）。残りは分野ごとの「ほかの記事」にたたむ（HTML には全部の記事のリンクが1つずつある）
- [x] 比べる表に `category` を足し、分野の中へ（基本情報と AWS AI → 情報処理技術者試験、AWS の4つ → AWS 認定）。そのため h2「試験を比べる」はなくなり、表の題名は分野の中の h3
- [x] page.tsx を部品に分けた（530行 → 237行。CategoryChips・CategorySection・ArticleShelf・ExamCard・CompareView・Fold）
- [x] 確かめ：入口の test（78件。home-content.test.ts を足した）・aif の test（packages/ui を含む 171件）・lint・型・next build（/ は静的のまま）・入口の E2E（39件。札・選ばれる札・なめらかな移動・まず読む3本・すべて見る・分野の中の比べる表・全記事のリンクを足した）・CLF の display.spec
- [x] スマホ（iPhone 13）のページの高さ：6302px → 8246px（まず読む記事を開いて出したため。比べる表・ほかの記事はたたんだまま）

## G-4 試験をまたぐ「次のステップ」を置く（2026-12-06。docs/spec/17-growth.md の 5-3・5-4）

- [x] 部品 `packages/ui/src/NextSteps.tsx`（新。exports に `./NextSteps`、依存に `@study-shiken/roadmap`）：見出し「次のステップ」、ExamArt のサムネイルつきのカード（PC は 2〜3列、スマホ・タブレットの見た目は横に流れる1列。InProgressCards と同じ形）。種類（ほかの試験・練習・記事）の札と理由。空なら何も出さない。今いるサイトの中のリンクは道（/sets/…）に直して next/link
- [x] roadmap：`recommendNext` に `exclude`（出さない href。null は無視）と `stepHref` を足した（画面にもう同じリンクがあるもの〈今の記事・今解いた回・次の回・苦手な分野の練習・API の次にやること〉を2度出さず、下の候補を繰り上げる）。tags・studied を readonly に。テスト 23件
- [x] 記事：8つのアプリの ArticlePage の「関連する記事」の上。全66本の記事に `tags`（roadmap の Tag）を付けた（ArticleMeta の `tags?`。ないときは試験の tags）。studied は使わない（記事は静的のまま。next build で ○ を確かめた）
- [x] 結果の画面（いちばん下）：fe ResultScreen（passed ＝ result.passed。練習は null で「届いていない」）・cert-ui ResultView（clf・saa・aib・sc。result.passed）・aif（正答率 70% 以上。得点の下の「1,000 点中 700 点」に合わせた AIF_PASS_RATE。採点の結果に合否の値がないため）・joho1・bio（合格の目安がないので passed は渡さない）。苦手な分野の案内はそのまま
- [x] 入口のマイページ（OverviewView）：いちばん最近解いた試験から先の道（PC は portal-roadmap、スマホの見た目は portal-roadmap-m）。ログインしている人だけ・データはブラウザで読んだ overview だけ
- [x] 各アプリの package.json・next.config.ts（transpilePackages）・cert-ui の依存に roadmap を足した。Tailwind は各アプリの `@source "../../../../packages/ui/src"` で読める
- [x] 確かめ：test（roadmap・aif〈packages/ui の next-steps.test.ts を含む〉・portal〈OverviewView.test に2件〉・fe・sc・clf・saa・aib・joho1・bio）・型・lint・next build（9アプリ）・E2E（入口 40件、CLF・SAA の guest に「結果の画面」「記事」の2件ずつ。ほかのアプリの関係する E2E）
- [ ] 本番への反映（開発者）
- [x] 決定（2026-12-06）：共通テスト（情報Ⅰ・生物）の結果の画面で、ほかの試験をすすめる「次のステップ」は作らない（開発者「不要」）。同じ試験の練習だけのまま

## G-5 差し込む枠（PromoSlot）と、最初の紹介（Amazon アソシエイト）（2026-12-06。docs/spec/17-growth.md の 6章）

- [x] 部品 `packages/ui/src/PromoSlot.tsx`（サーバー。候補のカードを全部作る）・`PromoRotator.tsx`（"use client"。開くたびに1つを選んで見せる）・`promo/pick.ts`（候補を集める promoCandidates・乱数で選ぶ pickIndex）・`promo/config.ts`（設定）。exports に `./PromoSlot`・`./promo/config`・`./promo/pick`
  - 6-1 の型に `goods`（勉強の道具）・`tags`（話題）・`affiliate`（"amazon"）を足した。placement は配列（1件を複数の場所に出せるように）
  - 選び方（開発者の指示）：試験に合うもの → 記事の話題（tags）に合うものがあれば、それだけ → ブラウザで乱数で1つ（開くたびに変わる）。HTML は静的のまま（記事は ○ のまま）
  - 画面のずれ（CLS）を出さない：候補を同じマスに重ね、見せないものは invisible・inert。JavaScript が動かないときは候補の先頭
  - 「PR」の札・`rel="sponsored noopener"`・新しいタブ（「（新しいタブで開きます）」）・カードの下に「Amazonのアソシエイトとして、スタディしけんは適格販売により収入を得ています。」。外の画像・スクリプトは読まない（表紙の代わりは Thumb の絵柄）
- [x] 置いた場所：8サイトの ArticlePage の「次のステップ」の後・「関連する記事」の前だけ。結果の画面・マイページには置いていない（場所の質問に開発者がまだ答えていないため）
- [x] 設定：本2冊（ネスペR4〈sc・fe、network〉・HTML&CSS、JavaScript のきほんのきほん〈fe・joho1、programming〉）、道具3つ（かしめペンチ〈sc・fe、network〉・Anker 充電器・ロジクール キーボード〈公開中の全試験〉）。リンクは amzn.to のまま。名前は短縮 URL の行き先（Amazon の商品ページ）で確かめた
- [x] プライバシーポリシー（入口。全サイト共通）：5章を「Cookie などの利用と、紹介のリンク（広告）」にし、「現在、広告の配信は行っていません。」を書き直した。改定日を 2026年12月6日に
- [x] docs：brand.md 12章「差し込む枠」、17-growth.md の G-5 の行と 6-2「最初の1件」
- [x] 確かめ：単体テスト（packages/ui/src/promo-slot.test.ts 11件。aif の vitest から流す）・9アプリの test・型・lint・next build、E2E（sc の articles.spec.ts・clf の guest.spec.ts に1件ずつ）
- [ ] 本番への反映（開発者）
- [x] 決定（2026-12-06）：A8.net（お名前.com のバナー）は使わない（開発者「お名前.comはなし」）。情報Ⅰ・生物には紹介を出さない（開発者「ここにはなしで」。NO_PROMO_EXAMS）

## G-6 共通テスト（情報Ⅰ・生物）の記録を、アカウントにも保存できるようにする（2026-12-06。開発者の承認「G-6は進めて」。docs/spec/17-growth.md の 4-5）

- [x] D1 の表：`apps/api/migrations/0003_kyotsu_record.sql`（KyotsuRecord：userId・site〈joho1／bio の CHECK〉・"key"・payload〈json_valid〉・updatedAt。主キー userId＋site＋key）。手元の D1 だけに流した（npm run db:migrate:local）。本番・dev には流していない → main・dev へ push すると CI（deploy.yml の「D1 の表を変える」）が API を出す前に流す
- [x] API：`POST /v1/getKyotsuRecords`・`POST /v1/saveKyotsuRecords`（`apps/api/src/routes/kyotsu.ts`・`src/lib/kyotsu.ts`）
  - ログインしていなければ 401。userId はログインの印からだけ（本文の userId は読まない）
  - site は joho1・bio だけ。キーは各サイトの backup-spec.ts の3つだけ（知らないキーが1つでもあれば 400 で何も保存しない）。1キー 256KB・合計 1MB（413）。本文の上限は、この操作だけ約 1.06M 文字（readBody に上限の引数を足した。ApiError に 413 を足した）
  - 中身は画面と同じ parse で整えてから保存。保存は「合わせる」（アカウントの記録と、届いた記録を、G-1 の合わせ方で合わせる。2台の端末から交互に保存しても消えない）。batch の upsert
- [x] 退会：USER_TABLES に KyotsuRecord を足した（tests/auth.test.ts の「退会」で、本人の分が消え、ほかの人の分が残ることを確かめる）
- [x] 決まりを画面と API で1つに：純粋な部分を分けた
  - `apps/joho1/src/lib/backup-spec.ts`・`apps/bio/src/lib/backup-spec.ts`（新。キーと合わせ方。import は "./"）。backup.ts は道具一式だけ（JOHO1_BACKUP・BIO_BACKUP・SINGLE_KEY は今までどおり出す）
  - `apps/bio/src/lib/history-data.ts`・`word-progress-data.ts`（新。localStorage に触らない部分。history.ts・word-progress.ts は export * でそのまま出す）
  - `packages/single-core/src/backup-browser.ts`（新。createBackupController を backup.ts から移し、exportRecords・inspectAccount を足した）。backup.ts に parseAccountRecords（アカウントの記録をファイルと同じ parseBackup で確かめる）を足した。exports に `./backup-browser`
- [x] 画面：`packages/ui/src/AccountSyncPanel.tsx`（新。exports に `./AccountSyncPanel`）。情報Ⅰの /record・生物の /history の BackupPanel の下（id="account"）
  - ゲスト：「アカウントに保存（任意）」の小さな案内と「ログイン・新規登録へ」（入口の /login?next=<このページ>#account）だけ。保存・読み込みのボタンは出ない
  - ログイン中：「アカウントに保存」「アカウントから読み込む」（中身の数を見せ、合わせる〈既定〉／置きかえる）・最後に保存した日時。自動では同期しない
  - 記録はブラウザで API から読む（HTML に入れない）。ログイン状態を確かめるまでは何も出さない
- [x] つなぎ：情報Ⅰ・生物に `src/app/api/[...path]/route.ts`（共通の proxyToApi）と、wrangler.jsonc の Service Binding `API`（本番 study-shiken-api・dev study-shiken-api-dev）を足した
- [x] CI（`.github/workflows/test.yml`）：`apps/joho1/src/lib/`・`apps/bio/src/lib/` が変わったら API もテストして出す（API がそこの backup-spec.ts を読むため）。API は手元で `cf build` できることも確かめた
- [x] 入口のログインの戻り先：`apps/portal/src/lib/safe-next.ts` に CROSS_SITE_ORIGINS（https://joho1.study-shiken.com・https://bio.study-shiken.com。オリジンがぴったり同じものだけ。手元の開発では localhost:3003・3004 も）。LoginScreen は別のサイトなら location.replace で移る
- [x] プライバシーポリシー（入口の /legal/privacy）：1章（取得する情報）・5章（localStorage の段落）・7章（退会で消す）に書き足した。改定日は 2026年12月6日のまま（同じ日の改定）。利用規約は変えていない
- [x] 確かめ：API の test（24ファイル・396件。kyotsu.test.ts 14件を足した）・型・lint、single-core の test（parseAccountRecords 2件）、joho1・bio・portal の test・型・lint・next build、E2E（joho1・bio の account-sync.spec.ts：ゲストは案内だけ／ログインして保存→消す→読み込む→元に戻る。入口の user.spec.ts：情報Ⅰのサイトへ戻る・一覧にないサイトへは戻らない。joho1・bio の E2E は全部流した）
- [ ] 本番への反映（開発者）。dev（workers.dev）ではサイトどうしで Cookie を共有できないので、入口でログインしても情報Ⅰ・生物ではゲストのまま（手元と本番で確かめる）

## M-1 結果の画面からの逆引き「この分野を記事で復習する」（2026-12-06。docs/spec/19-mini-quiz-backlinks.md の 2章。開発者の承認「全部おすすめで進めて」）

- [x] 選び方 `packages/roadmap/src/review.ts`（新。exports に `./review`）：`pickReviewGroups`（正答率 60%未満〈`WEAK_RATE_THRESHOLD`〉の分野を低い順に最大3つ。なければ満点でない分野のうちいちばん低い1つ。残りの枠はまちがえた問題の分野・論点。1分野2本まで・同じ記事は1回だけ・記事のない分野は出さない・exclude）、`tallyByKey`、`articlesForDomain`（relatedDomains に合う記事を、分野の数が少ない順に）。単体テスト `review.test.ts` 14件
- [x] 部品 `packages/ui/src/ReviewArticles.tsx`（新。exports に `./ReviewArticles`）：見出し「この分野を記事で復習する」、分野名・正答率（○/○問・点）・理由の札（正答率60%未満／いちばん低い分野／まちがえた問題がある分野）。正解・解説は受け取らない。空なら何も出さない
- [x] fe：`ResultScreen.tsx` の「次にやること」のすぐ下（細かい分野 subCategory ＋ `pickArticlesForSubCategory`）
- [x] sc・clf・saa・aib：`packages/cert-ui/src/pages/SetPage.tsx` の `SetBody` に `articles`（各アプリの ARTICLES）を足し、`articles: []` を `articlesForDomain` で埋めた。`ResultView.tsx` の「次にやること」の中に出す。「苦手な分野を復習する」は練習のリンクだけに
- [x] aif：`ResultView.tsx` に同じ欄。回のページの記事の選び方を `articlesForDomain` に（どの分野でも「出題範囲」の記事が先頭に来ていたため）
- [x] joho1：分野の記事 ＋ まちがえた問題の論点のページ（/topics/<ID>）。「得点の割合が低かったところを練習する」は分野の練習の一覧のリンクだけに。bio：章の記事。いちばん低い章の案内は練習・用語のリンク（記事が1本もないときだけ記事の一覧へ）
- [x] G-4 の「次のステップ」と同じ記事は、次のステップの側を外す（recommendNext の exclude）
- [x] 確かめ：roadmap の test（42件）、fe・sc・clf・saa・aib・aif・joho1・bio の test・型・lint・`npx next build`（8アプリ）。E2E（手元の開発サーバー・ゲスト）：新しく `review-articles.spec.ts` を fe・clf・aif に（PC 1280 と iPhone 13 の幅。記事のリンク・次のステップと重ならない・横にはみ出さない）。joho1・bio の結果の画面の E2E（weak-spots・result-weak-field）も通過。fe の test は1回めに `shared/portal-overview-logic.test.ts` が4件落ち、もう一度流すと全部通った（今回の変更とは関係のないファイル）
- [ ] 本番への反映（開発者）

## H-1・H-2・H-4 ゲージの注記の誤り・「対応」の札・ゲージの改良（2026-12-06。docs/spec/20-glossary-badge-gauge.md。開発者の承認「全部おすすめで進めて」）

- [x] H-1：入口のマイページの注記を試験ごとに正しく（SAA は「1,000点中 720点」。それまでは AWS の全試験に 700）。値は cert-core の ExamSpec の `scaledPassScore`（CLF 700・SAA 720・AIB 700）と `AIF_SCALED_PASS_SCORE`（700）。基本情報の行に IRT の注記。cert-ui のトップの合格スコアも `scaledPassScore` から。一次資料：AWS の試験ガイド4つ（2026-12-06）・IPA 試験要綱 Ver.5.6
- [x] H-2：`roadmap` の `coverage`（label・note・checkedOn・sources）を6試験に。`packages/ui/src/CoverageBadge.tsx`（exports に `./CoverageBadge`）。入口のカード（ExamCard）・fe・aif・cert-ui のトップ。roadmap.test.ts に5件（確認日から 92日を過ぎると失敗する → 出典を開き直して checkedOn を書きかえる）
- [x] H-4：ゲージを「模擬試験の最近3回の平均と幅」に（`apps/fe/shared/portal-overview-logic.ts` の `mockGauge`。API〈apps/api の getPortalOverview〉はそのまま新しい項目を返す）。入口のマイページ（PC の行）とホームの「あなたの欄」のカード（summaryText）
- [x] 確かめ：test（roadmap 42・cert-core 86・portal 88・fe 995・aif 187・clf 28・api 396）・型（portal・fe・aif・clf・api・roadmap・cert-core）・lint・`npx next build`（portal・fe・aif・clf）。E2E（手元の開発サーバー）：入口 全部（42件。札のテスト1件を足し、user.spec.ts のゲージの文を直した）、fe smoke・aif guest・clf guest/home（札のテストを足した。aif の「特長の札は3つ」のテストは4つめに札）。スクリーンショット（iPhone 13・PC 1280、明るい・暗い。横のはみ出し 0px）は作業用のフォルダに
- [ ] 本番への反映（開発者）。2027-03-08 ごろまでに札の出典を開き直す（92日のテスト）

## S-2 X の「今日の1問」の投稿のしくみを、ほかの試験に広げる（2026-12-06。docs/spec/18-sns-multi-exam.md の 4章。開発者の承認）

- [x] 21:00 の枠：API の定期実行に `"0 12 * * *"`（日本の 21:00）。曜日の割りふり（月 sc・火 clf・水 aif・木 saa・金 aib・土日なし）は `packages/cert-core/src/sns.ts`。`snsEveningPost`（`apps/api/src/scheduled/sns-daily-post.ts`）。朝 7:30 の基本情報は動きを変えていない（既存のテストがそのまま通る。DB の記録・X の部品は `postParts` に切り出して朝と夜で共有）
- [x] 予定がない日（no-item）は、夜の枠ではメールを送らない（予定は S-3 まで空のため。理由は計画書 4-1）。承認していない・確認済みでない・失敗は知らせる
- [x] 予定 `apps/{sc,clf,saa,aib,aif}/content/sns/queue.json`（空の配列）と、本文だけ・正解だけの生成ファイル（`npm run sns:build -w @study-shiken/cert-core`。新しいスクリプト `packages/cert-core/scripts/build-sns.ts`）。body・key の中身は変えていない
- [x] 答えのページ `/q/<ID>` と画像 `/q/<ID>/x-image` を5つのサイトに（共通の部品は `packages/cert-ui`。aif は cert-ui・cert-core を足した。Tailwind に探させるのは答えのページのファイルだけ）。練習・模擬試験の問題の ID は 404（Proxy・ページ・画像・採点）。採点はサーバー（Server Action）、配信の翌日から解説を載せる
- [x] ハッシュタグの決まり（計画書 4-4）。`sns:build` が予定の xText に入っているかを確かめる
- [x] 確かめ：test（cert-core 99・api 404・sc 39・clf 38・saa 41・aib 38・aif 188。新しく cert-core `sns.test.ts`・`build-sns.test.ts`、cert-ui `sns.test.ts`、api `scheduled.test.ts` に夜の枠の8件）・型・lint・`npx next build`（5アプリ）・`cf build`（api。夜の時刻が設定に入り、正解のファイルは入っていない）。E2E（手元の開発サーバー）：sc・aif に `sns-question.spec.ts`（配信の問題が開き、解く前の HTML に解説がない・解答で採点・練習の問題の ID はページも画像も 404・画像は PNG）。ブラウザ用のファイルに正解の文が入っていないことも確かめた
- [ ] 本番への反映（開発者）。S-1 の問題が reviewed になったら `sns:build` で作り直す。S-3 で予定を入れる

## 1問ずつの「未解答の問題の順番」（順番どおり／ランダム）（2026-12-06。開発者の依頼「おすすめ順や未解答の問題だけで、未解答の問題は順番通りかランダムかを選べるように」）

- [x] 出し方が「おすすめ順」か「未解答の問題だけ」のときだけ、選んだ出し方のすぐ下に「未解答の問題の順番：順番どおり（既定）／ランダム」を出す（共通の部品 `packages/ui/src/UnansweredOrderChoice.tsx`。exports に `./UnansweredOrderChoice`）。基本情報は出し方が PC で2列に並ぶので、並びの下に置く
- [x] ランダムでも並べかえるのは未解答のまとまりの中だけ（おすすめ順の「→ 間違えた → 正解した」は今のまま）。ほかの出し方では値を使わない（`canShuffleUnanswered`）。シャッフルは各パッケージに今ある `shuffle` を使う
  - 情報Ⅰ・生物：`packages/single-core/src/orders.ts` の `pickSingle(…, order, shuffleUnanswered, random)`・`parseShuffle`・`orderLabel(order, shuffle)`。並びは「開始する」で1回だけ決める
  - 支援士・CLF・SAA・AIB：`packages/cert-core/src/single.ts`、AWS AI：`packages/aif-core/src/single.ts`（`pickSingle(…, order, shuffleUnanswered, random)`・API 用の `parseShuffle`）。API（`apps/api` の getCertSingle・getAifSingle）は `shuffle`（true・false・省略）だけを受け付け、ほかは 400
  - 基本情報：`apps/fe/shared/single-mode.ts` の `applySingleOrder(…, order, shuffleUnanswered, random)`・`parseShuffle`、API の getQuestions も同じ確かめ
  - API から10問ずつ受け取るサイト（基本情報・AWS AI・cert-ui）は、受け取るたびに残りの未解答から選び直す（解いた問題は未解答から外れるので、同じ問題は出ない。今の「ランダム」と同じ考え方）
- [x] URL：`?order=unanswered&shuffle=1` などでランダムを選んでおける。`shuffle` は "1" のときだけランダム、ほかの値・なしは順番どおり（`parseShuffle`・`parseShuffleQuery`・fe の `parseSingleQuery`）。値は今の出し方と同じく画面の状態だけに持つ（どのサイトも出し方を端末に覚えていないため）
- [x] 確かめ：test（single-core 35・aif-core 76・cert-core 104・cert-ui 15・ui 96・fe 1000・aif 194・joho1 153・bio 124・clf 40・sc 40・api 405。新しいテストは、順番どおり・ランダム〈乱数を差し替え〉・おすすめ順でも間違えた／正解したの順は変わらない・ほかの出し方では効かない・URL と API の知らない値）・型（fe・aif・joho1・bio・sc・clf・saa・aib・api・cert-core）・lint（fe・aif・joho1・bio・clf・api）・`npx next build`（fe・aif・joho1・sc）。E2E（手元の開発サーバー）：joho1 の single.spec.ts に1件（選択が出る・出ない、?shuffle=1、ランダムで開始）。5件すべて通過
- [ ] 本番への反映（開発者）。ログインが要るサイト（fe・aif・cert-ui）の画面は、手元の E2E では見ていない（単体テストと API のテストで確かめた）

## 支援士（SC）の用語集と、解説から用語へのリンク（2026-12-06。開発者の依頼「解説で出てくる用語の詳細な解説ページを別で作成してリンクで見られるようにして下さい。用語集的な使い方ができるように。問題解説ではその用語にリンクを貼る」。docs/spec/15-sc.md 10章）

- [x] データのまとめ：`apps/sc/scripts/build-glossary.ts`（`npm run content:build-glossary`）→ `content/glossary-build/glossary.json`・`links.json`。決まり `src/lib/glossary-check.ts`、まとめ方 `src/lib/glossary-build.ts`。読みはカタカナも可にした（外来語の読みがカタカナで書かれていたため）
- [x] `/glossary`（分類ごとの一覧・ブラウザの中だけの絞り込み `src/components/glossary/GlossaryIndex.tsx`）と `/glossary/[slug]`（静的・DefinedTerm・BreadcrumbList・関係する用語・練習・出典）。proxy で知らない slug は 404。sitemap・フッター（cert-ui の `CertSite.footerLinks`）・記事の一覧から用語集へ
- [x] 解説のリンク：cert-ui に `lib/glossary-link.ts`（純粋な関数）・`components/GlossaryLinks.tsx`（コンテキスト）。`ExplanationView`・`AnswerSections`・`ResultView`・`SingleView` は、設定があるときだけリンク。sc の回のページ・1問ずつ（新しいタブ）・見直し（同じタブ）を囲む。cert-ui の exports に `./glossary-link`・`./components/GlossaryLinks`・`./components/ExplanationView`
- [x] 確かめ：test（sc 58〈新しく glossary.test.ts 10・cert-ui の glossary-link.test.ts 8〉・clf 48）・型（sc・clf・saa・aib）・lint（sc・cert-ui。前からの警告1件のみ）・`npx next build`（sc 243ページ・clf）。E2E（手元の開発サーバー）：`tests/e2e/glossary.spec.ts` 4件と guest・articles の 21件、すべて通過
- [x] 解説の写しの確かめ：用語の説明と問題の解説が60字以上続けて同じでないか（単体テスト）。20字で比べると77語が当たったが、略語の元の名前・法令の引用・URL などで、最長50字だった
- [x] 本番への反映：main の d00d222 で、2026-12-06 に CI（出す）が成功していた。2026-12-07 に開発者の「本番ok」を受けて本番を確かめた：/glossary は 200 で用語のリンク 177、知らない用語は 404、sitemap に /glossary が 178 件、用語のページに DefinedTerm。本番に対してゲストの E2E（glossary・guest・articles の25本）がすべて通過。IndexNow（--all。9サイトとも 200、sc は 223 件）。ログインが要る1問ずつ・見直しのページは、E2E では見ていない（ゲストの結果の画面と同じ部品）

## S-1 の続き：検証の指摘で配信問題を直す（2026-12-06〜07。docs/spec/18-sns-multi-exam.md。開発者の承認「全部おすすめで進めて」）

- [x] 検証で「要確認」になった問題と、作った側で見直して練習・模擬試験の問題や同じ試験の配信問題と重なっていたものを、場面と問い方を変えて書き直した（25問。status は draft のまま）
  - sc：0003（時計の条件で正解が割れる → サーバの受付の幅を問う文に）・0019
  - clf：0002（選択肢ウが信頼性の柱にも当たる）・0014・0016
  - saa：0014・0016・0017（0016・0017 は同じ試験の 0005・0006 と論点が重なっていた）
  - aib：0004・0007・0011・0012・0013・0017・0024（伝え方がうまくいかなかった結果から欠けていた説明を問う形に）・0025（人が確かめる範囲を誤りの影響の大きさで分ける形に。0027 の責任の分担・aib-0188 の監督の役割と重ならないように）
  - aif：0003（エンドポイントの費用の計算に。非同期・バッチの選択は練習問題に3問あるため）・0004・0005・0007・0021・0022（早期終了）・0025・0027（ログの守り方）・0028（取り消せない操作の前の人の承認）
- [x] 出典の URL がすべて開けることを確かめた。`sns:build`（5試験。`--check` で最新）。test（cert-core 104・aif 194・aib 47・sc 58・clf 48・saa 51）。まとめて流した1回目は aif・aib・sc・clf・saa で1件ずつ落ちたが、Dropbox の読み込みが遅い時間切れで、もう一度流すと全部通った
- [x] 直した25問と、指摘のあとに書き直していた3問（clf 0008・0010、saa 0001）を、正解を見ない別の検証役が解き直し、28問とも正解と一致・指摘なし（2026-12-27。結果は `apps/<試験>/content/sns/verify/<試験>-sns-recheck-20261227/`）。残りの112問も前の検証結果と照合し、140問すべて合格
- [x] S-3 の案：夜 21:00 の140件を `approved: false` で queue.json に入れた（2027-01-04〜07-16）。一覧は `docs/sns/evening-posts-2027-01.md`
- [x] 開発者の承認（2026-12-27「OKです」）。140問を reviewed、予定を approved: true にして `sns:build`、main に push して本番に出す。最初の夜の投稿は 2027-01-04（月）21:00
- [x] S-4：G検定・Python 実践試験・DVA を追加（2026-12-27 開発者の依頼）。各28問の配信の問題、答えのページ（/q/<ID>）と画像、土（G検定）・日（Python）の夜と水（DVA）の昼 12:00 の枠。84問とも、正解を見ない検証役の答えと一致（`apps/<試験>/content/sns/verify/<試験>-sns-0001-0028/`）
  - コードのある問題は画像の文字が小さかったので、短い選択肢を2列に並べて大きくした。空白でそろえた表（dva 0019・0025）は表の部品に直した
  - 投稿の予定は API に組み込まれるのに、`content/sns/` の変更では API が出ていなかった（140件を承認したときの反映で見つけた）。`test.yml` を直し、この変更と一緒に API を出す
  - 確かめ：test（cert-core・api 467・各アプリ）・型・lint・3試験の本番用ビルド・E2E（sns-question 各3本）が通過。解く前の84ページに正解・解説が入っていないこと
- [x] S-4 の文の承認（84件。`docs/sns/three-exams-2027-01.md`。2026-12-27 開発者の「承認、本番OK」）。reviewed・`approved: true` にして `sns:build`、お知らせを足し、main に push して本番に出す。最初は 2027-01-06（水）12:00 の DVA

## 直し：暗い表示で、解説の枠が白いままで文字が読めない（2026-12-07。開発者の報告「黒画面だと見えない」。支援士の用語のページの「くわしい解説」）

- [x] 原因：解説の枠の背景が `bg-[#f6f8fb]`（白に近い固定の色）で、暗い表示で背景を入れかえる一覧（`packages/ui/src/mobile.css`）から漏れていた。文字だけ明るい色に変わり、白い面に乗っていた。同じ漏れがプログラムの枠（`bg-slate-50`。cert-ui の CodeBlockView）にもあった
- [x] 直し：`mobile.css` の一覧に2つを足し、暗い表示では `--color-tint` にした。全アプリがこの CSS を読むので、支援士の用語のページ、支援士・CLF・SAA・AIB・AWS AI の解説（問題を解く画面・結果の画面は、もともと暗い表示にしない）にも効く
- [x] 確かめ：手元の開発サーバーで iPhone 13 の幅・端末が暗い設定にして、用語のページ7件・用語集の一覧・トップを調べた。調べ方は「背景が明るい面に明るい文字が乗っている要素」を探すスクリプト（作業用のフォルダ）。直す前の本番の /glossary/edr では見つかり、直したあとの手元では0件。スクリーンショットでも読めることを確かめた
- [x] 本番への反映（2026-12-07 開発者の「本番ok」）：dev（CI 成功・dev の /glossary/edr・xor で0件）→ main bb7b010（CI 成功）。本番の支援士の用語のページ3件・用語集の一覧・AWS AI と CLF のトップで0件、スクリーンショットで読めることを確かめた

## 変更：1問ずつ解く画面・1問のページでも、暗い表示を選べるように（2026-12-07。開発者の依頼「ここもダークを選べるように」。AIB の1問ずつの画面）

- [x] 新しい印 `data-dark-ok` を作った。`data-focus-screen` と一緒に付けた画面では、暗い表示の決まりが効く（`packages/ui/src/mobile.css`・`view-mode.css`。写しは sync-view-mode.mjs で全アプリへ）。タブバーを出さないのは今までどおり
- [x] 付けた画面：1問ずつ（cert-ui の SingleView＝CLF・SAA・AIB・支援士、AWS AI、高校生物、基本情報）、1問のページ（/q。基本情報・AWS AI・CLF・支援士）、基本情報の今日の1問・シェアのページ、高校生物の用語の暗記
- [x] 白いままの画面：模試を解く画面と、模試の結果の画面（本番の CBT に近い見た目のまま）
- [x] dev に出して CI 成功（06c9edf）。手元で AIB の1問ずつを暗い表示・スマホの幅で、問題・選んだ所・正解と解説まで撮って確かめた
- [x] 本番に出した（開発者の「本番ok」。main の CI 成功。本番の AIB・基本情報の CSS に新しい決まりが入っているのを確かめた）

## 確認：Bing の「レビューが必要なメタ robots タグ」（2026-12-07。fe.study-shiken.com/mypage）

- [x] /mypage の noindex は、わざと付けている（人ごとの記録のページで、検索から来た人の役に立たないため。src/lib/seo.ts の NOINDEX。ほかの8つのアプリのマイページも同じ）。sitemap.xml には載せていない。直さない

## 記事3本（SAA 2本・CLF 1本）と、記事のはみ出しの直し（2026-12-07。開発者の依頼「記事を3本書いて」→ サイトは「SAA と CLF」）

- [x] SAA：`saa-s3-storage-classes`（S3 のストレージクラスの選び方。分野4）・`saa-rds-multi-az-read-replica`（RDS のマルチ AZ とリードレプリカ・Aurora・Aurora Global Database。分野2・3）
- [x] CLF：`clf-cloudwatch-cloudtrail-config`（CloudWatch・CloudTrail・Config の違い。分野2 タスク 2.2）
- [x] 出典は 2026-12-07 に AWS の公式の文書（英語版）で確かめたことだけ（`aws-sources.ts` の SOURCES_CHECKED_1207）。確かめられなかった数字（フェイルオーバーの時間・エンジンごとのレプリカの上限など）は書いていない
- [x] 入口の記事の一覧（home-content.ts）に足した。articles.test・型・lint・dev で 200・sitemap・FAQ の構造化データを確かめた
- [x] 直し：記事の最後の本の紹介の枠が、スマホの幅で右へ 36〜79px はみ出していた（PromoRotator のグリッドを grid-cols-1 に。基本情報の記事も同じだった）。dev で全部 390px に収まった
- [ ] 本番に出す（開発者の「本番ok」のあと）

## 広告の見直し：棚の形と、結果の画面（2026-12-07。開発者の依頼「より効果的なアフィリエイト広告の出し方を考えて実装して。書籍や講座の」）

- [x] 中身は docs/spec/17-growth.md の 6-4。本 30冊に種類（テキスト・問題集・直前対策）と結果の画面の場所を付けた
- [x] 結果の画面：cert-ui の ResultView（CLF・SAA・AIB・支援士）・AWS AI の ResultView・基本情報の ResultScreen のいちばん下
- [x] 講座を入れる口（course・partner）を作った。講座のリンクはまだない
- [x] プライバシーポリシー 5章の書き足し（改定日 2026-12-07）。**本番の前に開発者に文を見せる**
- [x] テスト：promo-slot.test（22件）・portal の test・型・lint。dev の CI（全アプリの E2E）成功。dev で SAA の記事（テキスト・問題集）と、SAA の練習の結果の画面（目安に届かない → テキスト・問題集）を撮って確かめた
- [ ] 本番に出す（開発者の「本番ok」のあと）
- [ ] 講座のリンク（開発者の登録が要る）

## 広告：商品の画像を出せるようにした・ほかのプログラム（2026-12-07。開発者「Amazonアフィリエイト以外で使えそうなものがあれば」「商品の画像入れる」→ 画像は「Amazon の画像を出す」、ほかは「スタディング・ユーキャン・楽天アフィリエイト」）

- [x] `remoteImage`（決まった置き場所の画像だけ）・`PromoImage.tsx`（見せているカードだけ・lazy・no-referrer・読めなければ絵柄）・プライバシーポリシー5章の自動の切りかえ（`PROMO_USES_REMOTE_IMAGES`）。くわしくは docs/spec/17-growth.md 6-4
- [x] テスト：promo-slot.test（26件。置き場所の判定・見えない候補の画像は読まない・本番の設定と切りかえの印）
- [ ] 画像の URL：開発者が Creators API の資格情報（または楽天のアプリ ID・アフィリエイト ID）を用意したら、取ってくる仕組みを作る
- [ ] スタディング・ユーキャン・楽天アフィリエイトの登録（開発者）→ リンクを設定に足す

- [x] 2026-12-08 開発者「本番ok」→ 記事3本・はみ出しの直し・本の棚と結果の画面・画像の仕組みを本番に出した（main の CI 成功。記事3本の枠と、プライバシーポリシーの改定日・書き足しを本番で確認）

## 外部記事3本（2026-12-08。開発者「3本の記事を書いて投稿して」→ 出す先は「外部（Zenn・Qiita・note）」、試験は「おまかせ」→ 支援士。docs/research/sc/external-drafts-2026-12-06.md の案1〜3）

- [x] note「支援士の科目B は2027年度から選択式に。記述式の採点講評から見る「選択肢でも落とすところ」」を公開（https://note.com/calm_eagle3807/n/nbb409aa52d74 。300円〈開発者が決定〉。有料部分は自作のミニ問題10問・120分の配り方・8択の絞り方）
- [x] Qiita「支援士 午前Ⅱ の過去問 13回・325問を CSV にして、くり返し出る論点を Python で数えた」を下書きに保存（公開は開発者）
- [x] Zenn「SAML・OAuth 2.0・OpenID Connect を「何を、だれが発行して、だれに渡すか」で比べる」を下書きに保存（公開前のチェックと公開は開発者）
- 原稿：docs/note/note_sc-kamoku-b-choice.md・qiita_sc-a2-count.md・zenn_saml-oauth-oidc.md。問題文・正解は写していない。例題とミニ問題は記事のために新しく作った

## AIB：応用問題（本番レベルの長文の事例問題）40問（2026-12-09。開発者の依頼「実際にはもっと文章が長く、状況が複雑な事例が出るようです。応用問題として、本番レベルの問題を作成してデプロイして」→ 途中で「そのまま本番まで進めて」）

- [x] 計画：docs/spec/16-aws-aib.md の 6章（決めたこと・書き方・分担・検証の結果）。「AIビジネスアーキテクト」は AIB（AI Business Strategist）のことと読んだ
- [x] 問題：aib-0211〜0250（各分野 10問。バッチ aib-b22〜b25）。問題文 477〜677字・2〜4段落（関係者の食い違う意見・数値・条件2〜3個・判断に要らない情報）、選択肢 60〜80字。body に `applied: true`
- [x] 検証（答えを見ずに解く。作った担当とは別のエージェント）：1回め 40問一致。ただし検証役4人が「やや易しめ」→ 各問の誤りの選択肢を1つ（複数選択は1〜2つ）「それ自体は悪くない施策に見える誤り」に書きかえ（6-5）→ 2回め（aib-b22r〜b25r）も 40問一致・指摘なし → reviewed
- [x] 仕組み：回の種類 `applied`（cert-core の SetMode・`AIB.applied.total` ＝ 5問）。分野ごとに ID の順で5問ずつ「分野Nの応用問題 第1回・第2回」（aib-a1-01〜aib-a4-02 の8回）。応用問題は模擬試験・分野別の練習には入れない。今ある回（模擬試験2回・練習21回）は変わっていない
- [x] DB：表は変えていない。`CertAttempt.mode` は mock・practice しか入らない（CHECK）ので、応用問題は practice で書く（cert-core の `storedMode`）。どの回かは setId で分かる
- [x] 画面（cert-ui）：トップの出題モードに「応用問題」のタブ、`/practice` のいちばん下に「応用問題（本番レベルの長文）」の欄（`/practice#applied`）、回のページの見出し・説明・ボタン。応用問題のない試験（CLF・SAA・支援士）の画面は変わらない
- [x] 形式チェック：`applied` の問題は長さの目安を別に（問題文 400〜900字・選択肢 150字まで。短すぎも警告）
- [x] 確かめ：test（cert-core 110・cert-content 29・api 405・aib 47・clf 48・saa 51・sc 58・portal 88）・型（cert-core・cert-content・api・aib・clf・sc・portal）・lint。E2E は `apps/aib/tests/e2e/applied.spec.ts`（タブ・一覧8回・ゲストで第1回を解く・第2回はログインの案内）
- [x] 1問ずつのモードで「応用問題だけ」を選べる（開発者の依頼「1問ずつ解くモードで応用だけも選べるようにして」）：条件の画面に「問題の種類」（すべての問題／応用問題だけ。AIB だけに出る）、API `getCertSingle` の `applied`（サーバーでも確かめる。応用問題のない試験の true は 400）、同梱のファイルの応用問題に `applied` の印、`/practice#applied` から `/single?applied=1` のリンク。test：cert-core 112・cert-ui 25・api 407（AIB で応用問題だけ 40問・分野と出し方の組み合わせ・CLF は断る）。`npx next build`（aib）
- 手元の E2E は、開発サーバーが立ち上がらず流せなかった（25分待って止めた）。dev の CI の E2E で確かめる
- [x] dev：CI 成功（run 48300365290）。dev のサイトに E2E（applied.spec・guest.spec の11件）すべて通過。API の結合テストに「応用問題の回を提出すると記録が残る（表の mode は practice・見直し・解答中の一覧・マイページ）」を足した（api 408）
- [x] 本番：main の 8bc7540 で CI 成功（run 48302340330。開発者「そのまま本番まで進めて」）。本番で確かめた：/practice に応用問題の欄と8回・/sets/aib-a1-01 と aib-a4-02 が 200・解く前の HTML に正解と解説なし・sitemap に応用問題の回 8件・トップに応用問題のタブ。IndexNow（--all。9サイトとも 200、aib は 42件）。本番では E2E を流していない（テスト用の利用者がいないため。dev と同じビルド）。ログインして使う1問ずつの「応用問題だけ」の画面は、E2E では見ていない（API の結合テストと単体テストで確かめた）
- 要確認（16-aws-aib.md 6-4）：C 応用問題を模擬試験にも入れるか（今は入れない）／D 問題数（今は 40問）。2回めの検証役の感想は「本番の中くらい〜やや上（分野3・4）」「やや易〜標準（分野1）」。受験した人の感想で、長さ・難しさを見直す

## AIB：公式の試験ガイドとの照合と、13問の書き直し（2026-12-09）

- [x] 試験ガイド（8ページ）を読み直し、250問を1問ずつ公式のスキルに当てはめた：はっきり合う 230・ゆるく合う 20・範囲外 0（docs/spec/16-aws-aib.md 7章）
- [x] 製品の細かい知識・設定の手順・技術の手法に寄っていた 13問を、場面の判断で解ける形に書き直した（aib-0030・0035・0036・0038・0039・0047・0108・0131・0132・0149・0175・0191・0220）。別の担当の答えを見ない検証で 13問一致 → reviewed。回（sets.json）は変わらない
- [x] aib-0031・0033 の解説に、試験ガイドでの名前（Amazon Quick）の一言
- 残り（16-aws-aib.md 7-3 の E〜H）：分野の付け替え・薄いスキルへの追加・重なっている組・解説の言い回し
- [x] AIB の解説の日本語を全件チェック（開発者の指摘「半分だけ効く誤り、は日本語がおかしい」）：校正の担当 → 予備校講師の役の担当が 250問を読み直し、208問の言い回しを直した。作る側の分類の言葉（誤りの型の名前）を解説から消した。正解・出典・表の形は変えていない。内容に関わる点（16-aws-aib.md 7-4 の I〜M）は直さずに残した

- [x] 2026-12-11 全試験（基本情報・AWS AI・CLF・SAA・支援士・情報Ⅰ・生物・各試験の配信用）の解説を、役割のある担当で全件読み直した。出版社の校閲担当の役（誤字・ねじれ・不自然な言い回し）→ その科目の予備校講師の役（説明として分かるか）→ 内容の疑いは検証担当が問題を解き直して確かめた。直したのは解説の文だけで、正解・問題文は変えていない。正解そのものが怪しい問題は 0件。本番に出した（191a67f・8fc7841・3e3e2a5）
  - 作問側の判断が要るもの（問題文を変えないと直せない）：alg-0104 の選択肢エの値、aif-0101 の選択肢の古い名前（Amazon Q in QuickSight）、Bedrock Agents Classic の注記の形（17ファイル）、情報Ⅰ j1-0331〜0336・0338 の「Note の予想問題をもとに作成」の注記、saa-0239・0243 の AWS Transform MGN の改名の時期（確かめられなかった）

## G検定（JDLA Deep Learning for GENERAL。2026-12-12。docs/spec/21-g-kentei.md。開発者の依頼「G検定対策も入れたい。ロードマップを作成して」）

- [x] 計画（ロードマップ）：公式（JDLA）で試験の形を確認（オンライン 100分・145問程度、4択、シラバス G2024#6～ の10の大項目、配点・合格基準は非公開）。cert-core に試験 `gk` を足す作り、360問（模擬試験 145問×2回）、第1弾 160問を 2027-01-05 ごろ・全部を 3/5 の本番の前に公開する案。マイルストーン GK-0〜GK-10
- [x] GK-0：8章の要確認事項（Q1〜Q8）は、開発者の「おすすめで」ですべておすすめの案に決定（2026-12-12）
- [x] GK-1（範囲と型）：シラバス 第1.4版（2026-05-11）を読み、中項目 55・キーワード約 517 を docs/research/g-kentei/syllabus.md に、公式の例題の形の分析を example-forms.md にまとめた。分野ごとの数を中項目・キーワードの多さに合わせて見直した（合計 360問・模擬1回 145問は同じ。21-g-kentei.md 3-1）。cert-core に試験 `gk`（GK）、key に `syllabus`（中項目の ID）を足し、形式チェックに G検定の決まり（syllabus 必須・分野9/10 は factCheck 必須・出どころは e-Gov・go.jp・JDLA・原論文など）を足した。API・入口はまだ gk を出さない（GK-4 まで）。スキル2つに「G検定」の節を足した。見本5問（gk-0001〜0005、バッチ gk-b00・gk-b00r）は答えを見ない検証で5問とも一致（gk-0003 は指摘を直して解き直し合格）。status は draft のまま
  - 残り：meti.go.jp の「AI・データの利用に関する契約ガイドライン」の URL は機械では開けず、開発者のブラウザでの確認待ち。個人情報保護法の最新の版（施行 2026-11-02）の中身は、分野9の問題を作る前に確かめる
- [x] GK-2（第1弾 160問。2026-12-13）：gk-0006〜0165 をバッチ gk-b01〜b14 に作り、答えを見ない検証で全問一致。見本と合わせて 165問を reviewed にした（開発者の了承「165問すべて reviewed にして」）
  - 要確認だったもの：gk-0041（勾配ブースティングを外す根拠が弱い）は問題文と解説の C を直し、gk-b04r で解き直して合格。gk-0106（BERT。念のための記録）・gk-0115（PCM の表記。シラバスのキーワードではない）は直さずに reviewed
  - 市販の模擬問題集（290問）の形と傾向を docs/research/g-kentei/commercial-sample.md にまとめた（本文は写していない）。穴埋め・組み合わせが少ない（2%）ので、第2弾で増やす
  - 形式チェックの「今日の日付」を日本時間にした（UTC だと 0〜9時に確認日が未来の日付としてエラーになっていた。packages/cert-content/scripts/check-content.ts）
  - 確認：`content:check -- gk` エラーなし。gk はまだ API・画面に出していないので、lint・test・build への影響はない
- [x] GK-3（解説の読み直し・第1弾。2026-12-13）：165問の解説を、出版社の校閲担当（4人で分担）→ 予備校講師（4人で分担）→ 法律の検証担当の順に読み直した。指示は docs/review/gk-3-brief.md。直したのは解説の文だけ（45問の key）で、正解・問題文・status は変えていない
  - 校閲担当：誤字・ねじれ・言い回し・表記のゆれ（24問。gk-0048 の AIC の「当てはまりのよさに罰」の矛盾、gk-0135 の文化庁の整理の言いすぎ など）。計算の9問は計算し直して全部合っていた
  - 講師：誤りの選択肢の理由が「なぜ誤りか」を言えていないものに理由を足した・フレーム問題などの言い方をそろえた・計算の途中の式を足した（23問）
  - 法律の検証担当：AI事業者ガイドライン第1.2版（総務省、2026-03-31）・本編と別添、公取委「アルゴリズム/AIと競争政策」（2021-03）、文化庁「AIと著作権に関する考え方について」、e-Gov の今の条文（個人情報保護法 2026-11-02 施行の版・特許法・不正競争防止法・独占禁止法・民法）と照らし、答えが変わる誤りは 0件。gk-0134 の D に「委託の範囲を超えれば第三者提供（第27条第1項）」を足した。詳しく見られなかったもの：gk-0142・0145（JETRO の契約）、gk-0148（EU AI 規則の原文）、gk-0150、gk-0132（GDPR 第3条第2項）
  - そろえなかったもの（意味は変わらない）：表の理由の文末、point の「＝」の前後の空白、「入れ替え／入れかえ」（問題文の表記に合わせる）、explanation の太字のまわりの空白
  - 確認：`content:check -- gk` エラーなし
- [x] GK-4（画面・API・入口。2026-12-13。開発者の指示「続けて」）：apps/gk（G検定 模試、port 3009、noindex のまま）を apps/aib をもとに作り、API・入口の記録・CI に gk を足した。本番・dev には出していない
  - 回：`npm run sets:build -w @study-shiken/cert-core -- --exam gk` で reviewed の 165問から、模擬試験 第1回（145問・100分）と分野別の練習 14回（各分野の第1回＋分野3・5・6・10の第2回）を組んだ（apps/gk/content/sets/sets.json・apps/api/src/content/gk-pool.json）。apps/gk の package.json に `content:build-sets` の近道
  - 画面：apps/gk/src/lib/site.ts に名前・住所（gkentei.study-shiken.com）・非公式の表示（「このサイトは JDLA とは関係のない、個人の非公式な演習サイトです」を、トップの「試験のかたち」の欄とフッターに）・「このサイトの目安」の言い方（domainWeights・mockBasis「オンライン試験」）。よくある質問は JDLA の公式で確かめた事実だけ。記事（GK-5）・配信（GK-8）・構造化データはまだない。ヘッダーの「解説記事」は、記事を書くまで「準備中」のページ（/articles。noindex）
  - 色：packages/ui/src/brand.css に `--color-exam-gk`（山吹 #d4a017・文字用 #7d5c00。白との差 6.17）を仮に足した（docs/design/brand.md 8章）。ページの頭の絵の模様は、まだない（cert-ui の artMotifOf が undefined）
  - API：lib/cert.ts の POOLS に gk、env の GK_ORIGIN（手元 3009・dev https://study-shiken-gk-dev.<workers.dev の名前>・本番 https://gkentei.study-shiken.com。cloudflare.config.ts の Sites）、入口のマイページの記録（routes/portal.ts・apps/fe/shared の PortalExamId・InProgressExamId・DEFAULT_ORIGINS、certOverview の gk を null にしていた行を消した）。入口の短い名前「G検定」と合格の目安の注記（GK_PASS_NOTE）
  - 入口・roadmap：g-kentei は planned のまま（カードは出ない）。入口の一覧の id は "g-kentei"、記録の試験の ID は "gk" なので、入口の examEntry("gk") は見つからず、G検定の記録は入口の画面に出ない。公開（GK-6）で、つなぎ方（exams.ts の id か mypage-format.ts の読みかえ）と、分野の見出し「クラウド・AI の資格」（決定 Q8）を入れる
  - CI：test.yml の changes に gk（テストは流す）。deploy.yml の画面の job に HOLD_APPS（["gk"]）を足し、公開の判断と R2 の入れ物ができるまで出さない（公開のときに消す。deploy.yml のこの変更は、同じ作業ツリーで作業していた別のコミット 175475d3〈IndexNow の job〉に一緒に入った）。package-lock.json に apps/gk のワークスペースを登録（新しいライブラリはなし）
  - テスト：API の cert.test.ts に「G検定（gk）」の節（ゲストは 401・採点の前に正解と解説を返さない・4択・145問 100分・1問ずつ・試験の取り違え）、portal.test.ts に G検定だけ解いた人の1枚。apps/gk の Vitest（ゲストの出題と採点・ブラウザ用のファイルに解説がない・PWA）と E2E（ゲスト・非公式の表示・ログインして解く・マイページ・スマホ幅）
  - 開発者の手作業（公開〈GK-6〉の前）：Cloudflare で R2 の入れ物 study-shiken-gk-cache・study-shiken-gk-cache-dev を作る、gkentei.study-shiken.com の割り当て（wrangler.jsonc の routes。最初の本番の deploy で付く）、山吹の色の確認、deploy.yml の HOLD_APPS から gk を消す、site.ts の indexable を true に
- [x] GK-5（記事と SEO。2026-12-13。開発者の指示「記事を作成して下さい」）：apps/gk に解説記事6本と、AIB と同じ作りの SEO（記事の一覧・パンくず・構造化データ・sitemap）を足した。noindex のまま（site.ts の indexable は false）。本番・dev には出していない
  - 記事（/articles/…）：gk-overview（G検定とは：形式・受験料と割引・2027年の日程と申込の締め切り・合否の発表・合格率）、gk-syllabus（シラバス 第1.4版の10の大項目・中項目・キーワードの例。このサイトの模擬試験の分野ごとの数は「このサイトの目安」と明記）、gk-study-method（勉強の順番・145問を100分で解く時間の配り方・このサイトの使い方。合格を約束しない）、gk-math（評価指標・MAE/MSE/RMSE・平均/分散・期待値・ベイズ・確率分布・相関と距離・パラメータ数。式は文字だけ〈決定 Q6〉、例の数は記事のために作り手計算で確かめた）、gk-law-ethics（個人情報保護法・著作権法 第30条の4と文化庁の考え方・特許法・不正競争防止法・AI事業者ガイドライン 第1.2版・AI推進法。条番号と e-Gov の版を明記）、gk-vs-aif（AIF-C01 との比べ。aif・aib のサイトへのつなぎ）
  - 非公式の表示（決定 Q2）：記事の題名のすぐ下（ArticlePage）と記事の一覧の説明にも出す。JDLA のロゴは使っていない。公式の例題・市販の問題集・過去問の文は載せていない
  - 2026-12-13 に一次資料で確かめたこと（src/lib/sources.ts）：JDLA の「G検定とは」・特設サイト・第5回/第6回の開催結果（オンライン 100分・会場 120分・145問程度・多肢選択式、一般 13,200円・学生 5,500円、再受験の半額・AI For Everyone 修了者 30%引き〈オンラインだけ〉、2027年の日程と申込期間・合否の発表の時期、第5回 76.97%・第6回 77.92%、合格基準と配点はどのページにも書かれていない）。「G検定概要」の欄には古い「120分・160問程度」が残っていることも記事に書いた。e-Gov 法令検索の API で条文と版（個人情報保護法 2026-11-02 施行、著作権法・特許法 2026-06-24、不正競争防止法 2026-05-21、AI推進法 2025-09-01）。総務省のページで AI事業者ガイドラインの最新が第1.2版（令和8年3月31日）であること、本編の PDF。文化庁「AIと著作権に関する考え方について」の概要の PDF。AWS の AIF-C01 の認定のページと試験ガイド
  - 確かめられなかったので書かなかったもの：GDPR の条文、独占禁止法と AI の論点、経済産業省の「AI・データの利用に関する契約ガイドライン」の中身（機械では開けない）、G検定の合格の有効期限、試験中の電卓の可否、本番の画面で問題を見直せるか、個人識別符号の政令の中身
  - SEO：src/lib/articles.ts・seo.ts・sources.ts、src/components/（JsonLd・Breadcrumbs・article/ArticlePage）を AIB から写して直した。構造化データ（WebSite・Organization・FAQPage・Article・BreadcrumbList）は中身を用意し、部品 JsonLd が site.ts の indexable が false の間は何も出さない（公開の前は出さない今までの作りに合わせた。GK-6 で indexable を true にすれば出る）。sitemap.xml に記事の一覧と6本（robots.txt は公開の前は sitemap を知らせないまま）。トップに解説記事の欄。IndexNow・Search Console の対象（scripts/seo-notify.mjs の ORIGINS）には gk を足していない（noindex の間は知らせない。GK-6 で足す）
  - 「次のステップ」と PR の枠は道の図の ID "g-kentei"（planned）で呼んでいて、公開（GK-6）で live にするまでは何も出ない
  - テスト：Vitest に articles.test.ts（6本・説明の長さ・題名の幅・分野 1〜10・出典の住所が JDLA・e-Gov・省庁・AWS だけ）と seo.test.ts。E2E に articles.spec.ts（一覧・各記事の題名/非公式の表示/目次/出典/canonical/og:type、noindex と構造化データが indexable どおり、sitemap、375px ではみ出さない）。guest.spec.ts の「準備中」の確かめを、トップの記事の欄の確かめに直した
  - 確認：apps/gk の lint・test（52件）・build（記事6本が静的なページ）が通った。E2E は articles.spec.ts 10件・guest.spec.ts 8件・mobile.spec.ts 4件が通った（mobile の「はみ出さない」は1回目に /login の初回の組み立て待ちで時間切れ、2回目に通った）。user.spec.ts は今回流していない
  - 開発者に確かめてほしいこと：記事の文（21-g-kentei.md 6章の2）。GK-6 では、seo-notify.mjs の ORIGINS に gk を足す・ArticlePage の ROADMAP_EXAM（g-kentei）と道の図のつなぎを確かめる
  - 記事の校閲（2026-12-13）：出版社の校閲担当の役で6本を読み、5本の言い回し・表記のゆれ・ねじれを直した（57743463）。計算の例は計算し直して全部合っていた。残った疑いのうち、gk-syllabus のよくある質問の「多い分野」と gk-math の行列の答えを直した（53e05c39）
- [x] 本番に出した（2026-12-13。開発者の指示「本番へのデプロイも進めて」「本番に出して」）：R2 の入れ物 study-shiken-gk-cache・study-shiken-gk-cache-dev を `cf` で作り、deploy.yml の HOLD_APPS から gk を外した。dev（run 49108066993）→ 本番（run 49108761886）ともに成功。gkentei.study-shiken.com が開き（/・/articles・記事・/practice・/mock が 200）、noindex と非公式の表示が出ている。入口のカード・検索への公開（indexable・IndexNow）は GK-6 の判断のあと
- [x] GK-6（検索に載せる・入口のカード。2026-12-13。開発者の「これを進めて」）：apps/gk の site.ts の indexable と E2E の INDEXABLE を true に（noindex を外し、構造化データ・sitemap を出す）。packages/roadmap の g-kentei を live にして入口のカード（145問・100分・10分野・非公式の表示つきの札〈出典は JDLA〉）を出し、分野 cloud-ai の見出しを「クラウド・AI の資格」に（決定 Q8）。マイページで G検定が「記録が残る試験」として扱われるよう、入口の ID（g-kentei）を記録の ID（gk）に読みかえる examIdOfRoadmap を足した。scripts/seo-notify.mjs の ORIGINS に gk を足した（本番に出すと IndexNow・Search Console に知らせる）
  - テスト：roadmap 42件・portal 88件（型チェック・lint も）・gk 52件・cert-ui 25件・fe の portal-overview 22件・api の portal 19件が通った。入口の E2E の見出しの確かめを新しい見出しに直した

## 2026-12-13 基本情報 科目B 第18〜20回の問題（60問）と、擬似言語・Python の拡充（開発者の依頼「基本情報科目Bの問題を3セット追加して」「難易度は標準から応用で」「擬似言語とpythonの機能を拡充したい」）

- [x] 問題60問（alg-0273〜0320・sec-0069〜0080）を、6人の作成役でバッチ batch-20261213-01〜06 に作った（status は draft）。難易度は 2 と 3 だけ（各回 12 / 8、平均 2.4）。分類・正解の記号は作る前に割り当てた。セキュリティは長文の事例。配分と申し送りは docs/spec/06-question-pool.md 1-5。`content:check` エラーなし（400問）、`content:build-summaries` で分類の一覧を作り直した
  - 作業中の事故：作成役どうしで scratchpad の同じ名前のスクリプト（common.py など）を上書きし合い、sec-0069・0070 の key が一度壊れて書かれた（作成役が作り直した）。全員が自分の10問を読み直して、中身が割り当てどおりであることを確かめた。alg-0299・0300 を書き出したスクリプトは残っていない（直すときは JSON を直接）
- [x] 検証（開発者「検証OK」）：別の文脈の検証役6人が本文だけで解き、59問が合格。sec-0077 はあいまいさの指摘で問題文を2回直し、batch-20261213-07・08 で解き直して合格。60問とも verified
- [x] 第18〜20回を組んだ：`SET_RULES.mock.maxSets` を 17 → 20、`npm run content:build-sets`（第1〜17回・練習は変わらない）。set-builder.test.ts に第18〜20回のテスト（ID の順・難易度 0 / 12 / 8・無料でない）。記事3本の「全17回」→「全20回」
- [x] reviewed（2026-12-13 開発者「reviewedにしてOK」）：`npm run content:review` で60問を reviewed にした
  - **残り**：seed・本番への反映（開発者の指示を待つ）
- [x] 擬似言語のエンジン（shared/pseudo）：クラスの継承（`クラス: Dog（Animal を継承）`・`super(…)`・`super.名前(…)`・多態）と、問題で使われていたのに読めなかった書き方（「2 の n 乗」「a の全ての要素を出力する」「末尾に…を連結した文字列」「同じインスタンスを参照している」「Visitor型の配列」・全角かっこ・呼出しの戻り値のメンバへの代入・toInt / isDigit / substr）を足した。今までの書き方の結果は変えていない。テスト 76本を追加。継承の見本 class-inherit（食堂のメニュー）
  - 足さなかったもの：「空白を出力する」「改行を出力する」（出力の持ち方を変える話。alg-0252）、1つの code ブロックに別のクラスのメソッドが並ぶ alg-0249、問題ごとに意味が違う補助関数
- [x] 擬似言語 → Python（新規 shared/pseudo2py の translatePseudo、画面は src/app/playground/PseudoToPython.tsx）。訳した Python を python3 で動かした出力と runPseudo の出力を比べる往復テスト（python3 がない環境では飛ばす）。見本13件すべて訳せる
- [x] Python → 擬似言語で訳せる書き方を増やした（class と継承・内包表記・sum / max / min・in・条件式・enumerate など。shared/py2pseudo）。Python の見本 py-class、画面の「訳せる Python・訳せない Python」の一覧を更新
- [x] 問題のプログラムを動かす：解説のトレース表の下に「このプログラムを『擬似言語を動かす』で実行する」のリンク（RunProgramLink。結果・1問ずつ・今日のおすすめ）。localStorage で1回だけ受け渡す（src/lib/playground-import.ts）。空欄は「［a］」のまま。仕様は docs/spec/03-features.md 10章
  - 残り：docs/note/qiita_py2pseudo.md（外部の記事の下書き）の「class・内包表記は訳せません」は古い。E2E は今回流していない

## 2026-12-13 入口のトップの組み直し（開発者の依頼「入口のページが非常に見にくいので、UIの専門家と相談して下さい」→ 見直しの3案のうち「案Bで直して」）

- [x] 上の方の組み立てを見直した（docs/design/brand.md の 11-5）：大きなヒーローをやめて小さな見出し（h1 と短い一文 HOME_LEAD）にし、そのすぐ下に「試験を選ぶ」（新しい部品 src/components/home/ExamPicker.tsx。全部の試験の小さなカード。PC は分野ごとに5列で1段、スマホは横長の行）。ログインしていない人の登録の案内は一覧の下、ログインしている人の「おかえりなさい」は一覧の上（globals.css の portal-top。CSS の order で並べかえ）。「目的から選ぶ」と分野ごとの試験の名前の一覧はやめた（#home-goal は「試験を選ぶ」の見出しへ）
- [x] 記事：サムネイルをやめ、試験ごとに「まず読む」の1本めだけを文字のリンクで開いて出す（2本め・3本めは「ほかの記事」にたたむ。リンクはどれも HTML にちょうど1つ）。PC は2列
- [x] くわしいカード（ExamCard）：サムネイルをやめ、対応の札と目安の印を1行に。ボタンは「演習をはじめる」（secondary。読み上げは「◯◯の演習をはじめる」）。紺の面は「無料で登録」だけ。G検定のカードの上の線を G検定の色に（EXAM_CARD_TOP に g-kentei を足した）
- [x] 小さな直し：暗い表示の分野の色（cat-cloud #5cc3dd・cat-biz #e0a46a。AWS・G検定の印が 2.78:1 → 8.29:1）・分野の札「AWS」→「クラウド・AI」・TAGLINE に G検定（119字）・フッターの非公式の表記に JDLA・本文の幅をヘッダーと同じ max-w-5xl に・スマホで横に流れるカードの右の端をうすく（hscroll-hint）・あなたの欄：一覧にない試験は数える前に外す（空のます目が出ない）、列の数を「解いている途中」と同じ sm:2・lg:3 に、紺のボタンはいちばん最近の試験だけ、ヒーローにあった一文を欄の見出しの下へ
- [x] ページの長さ（ログインしていない人）：PC 6,693px → 5,564px、スマホ 8,255px → 7,413px。最初の試験のカードの位置：PC 1,010px → 267px、スマホ 1,265px → 307px（どちらも最初の画面に入った）
- [x] 確認：apps/portal の型チェック・lint・Vitest（88件）・build が通った。E2E は portal・mobile・home・seo・user・pwa・auth・account・dev-site を流し、43件が通過（2件は今までどおり飛ばし）。E2E の見出し・札・まず読むの本数の確かめを新しい形に直し、「試験を選ぶ」の一覧と、一覧にない試験で空のます目が出ないことの確かめを足した
  - packages/ui は変えていない（ほかのサイトのトップ〈ヒーロー・あなたの欄を上に出す決まり〉は今のまま）
  - **残り**：本番への反映（開発者の指示を待つ）。ログインした状態の見た目は E2E（位置・数）で確かめただけで、スクリーンショットは撮っていない

## 2026-12-14 入口のマイページ：受験日・学習日記・アイコンの画像（開発者の依頼「マイページで試験日の管理ができるようにして また勉強日記的なものがつけられるようにして」「マイページで自分のアイコンの画像を変えられるようにして」→ 決定：受験日は「試験ごとに登録」・日記は「入口にも出す」・アイコンは「写真を上げる」）

- [x] 受験日（2767470f）：表 ExamDate（migration 0005）・操作 updateExamDate・getPortalOverview の examDates。マイページで試験ごとに入れる・消す、「あと○日」を近い順に。ホームにいちばん近い受験日。基本情報の受験日は UserSettings.examDate と同じ値（どちらで変えても合う）
- [x] 学習日記（fcba3ef6）：基本情報のサイトの日記の部品を apps/portal/src/components/diary へ写した（**写しなので、直すときは両方**）。その日に解いた数は AnswerHistory・AifAnswerHistory・CertAnswerHistory を合わせて数える（基本情報のサイトの日記も同じ数え方になった）
- [x] アイコンの画像：表 UserAvatar（migration 0006。D1 に BLOB で保存）・操作 getMyAvatar・updateAvatar・deleteAvatar。ブラウザでまん中の正方形を 256×256 の WebP（だめなら JPEG）にして送る（撮影の場所などの情報は落ちる）。API は形式・150KB の上限・中身の先頭の印を確かめる。退会で消える（account.ts の USER_TABLES）
  - 仮の決定：R2 ではなく D1 に置いた（新しいバケットが要らない・退会でいっしょに消える）。見えるのは本人だけ
- [x] 確認：api の型チェック・lint・Vitest（exam-dates・portal・settings・account 37件、study-diary 40件、avatar 11件）、fe の Vitest（exam-dates 4件）・lint、portal の型チェック・lint、E2E home.spec 11件が通過
  - **残り**：ExamDate・UserAvatar は週ごとのバックアップの表（scheduled/backup.ts の BACKUP_TABLES）に入れていない。push・本番への反映は開発者の指示を待つ

## 2026-12-14 学習日記をすべての試験のサイトに（開発者の依頼「基本情報のサイトの日記、他の試験にも作って。マイページの日記と全て連動するように」）

- [x] 日記の部品を packages/ui/src/diary/ に1つにまとめた（apps/fe/src/components/diary と apps/portal/src/components/diary の写しは消した。**直すのは packages/ui の1か所だけ**）。書き出しは `@study-shiken/ui/diary/StudyDiarySection`
  - `exam` を渡すと、その日に解いた数をその試験の分だけにする（diary-api.ts の fetchStudyDiary で dailyForExam。しぼるのはここ1か所。apps/fe/src/lib/api.ts の fetchStudyDiary・saveStudyDiary は消した）
  - `exam` を渡さない入口は、合計と試験ごとの内わけ。試験の名前は入口から `examLabel` で渡す（mypage-format.ts の examShortLabel）
  - 置いた場所：基本情報（exam="fe"）・AWS AI（apps/aif の MyPageView。exam="aif"）・CLF・SAA・AIB・支援士・G検定（packages/cert-ui の MyPageView。exam はサイトの試験の ID。G検定は "gk"）
  - 日記（時間・気分・メモ）は1日1つで、同じ表 StudyDiary。どのサイトで書いても同じものが出る。だれの日記かは API がログインの cookie で決める
  - 各サイトの /api/[...path] は /api/v1/<操作> をそのまま取り次ぐので、足すものはなかった
  - 仮の決定：基本情報以外のサイトでは、ゲストに日記の欄を出さない（すぐ上に「ログインすると、マイページを使えます」の案内があり、同じ案内が2つ並ぶため）。成績を読めなかったときも日記は出す

## Python 3 エンジニア認定実践試験（2026-12-15。docs/spec/22-python-jissen.md。開発者の依頼「Python 3 エンジニア認定実践試験対策も新たに作成したい。まずは試験についても分析を行い、ロードマップを作成して」→「Q1〜Q8 はおすすめで進めて」）

- [x] PY-0 計画：試験の分析（docs/research/python-jissen/official-facts.md）とロードマップ（22-python-jissen.md）。Q1〜Q8 はすべておすすめに決定（`python-jissen.study-shiken.com`・ID `pyj`・250問・模擬4回・Python 3.14・CBT の道具を使う・第1弾 1/8 ごろ）
- [x] PY-1 範囲と型
  - 出題範囲の節の一覧：docs/research/python-jissen/syllabus.md と packages/cert-content/src/pyj-syllabus.ts（15分野・53節。「除く」の節と出題のない章は ID なし）。**分野の番号と主教材の章の番号は 7章から後でずれる**
  - 試験の設定 `PYJ`（cert-core の exam-spec.ts）：weight は章ごとの問題数 × 2.5。模擬試験 40問の割り振りが公式の数とぴったり同じことを exam-spec.test.ts で確かめる。`EXAM_IDS` に `pyj` を足した（services.ts の OUT_OF_SCOPE・apps/fe の古い Lambda の POOLS に空の項目）
  - 型：body の `codeChoices`（選択肢がコード）、key の `run`（実行の照合）・`noRun`
  - 形式チェック（check.ts）：節・全問の factCheck（docs.python.org など）・run か noRun・codeChoices。コードの言語を試験の設定の codeLangs で見るようにした
  - 実行の照合：`npm run content:run -w @study-shiken/cert-content`（scripts/run-python.ts。uv の Python 3.14 で、一時フォルダの中・10秒まで・ネットとほかのプログラムは止める）
  - スキル：kamokub-cert-question-author・-verify に Python 3 実践試験の節
  - 見本 5問（apps/pyj/content。バッチ pyj-b00。出力を選ぶ・空欄・エラーを選ぶ・説明を選ぶ）：形式チェックと実行の照合（10個のコード）が通過。状態は draft（検証は PY-2 の始めに、別のセッションで）
  - 道（packages/roadmap）：分野 `programming`「プログラミングの資格」と、予定の試験 `python-kiso`（基礎試験）・`pyj`（実践試験）を足した。公開中の試験がないのでトップには出ない。入口の分野の色は仮（navy）。API の「途中の回」と入口の1枚（certOverview）は、PY-4 まで pyj を出さない
  - 確認：cert-core の Vitest 116件・cert-content の Vitest 51件・roadmap の Vitest 42件、型チェック（cert-core・cert-content・roadmap・api・fe・portal・gk）が通過。cert-content の eslint も通過。api・portal・fe の変えたファイルの eslint も通過。cert-core・roadmap には eslint の設定がない
  - メモ：この日は、cert-content の Vitest と content:check が途中で止まることが時々あった（同じものを流し直すと1秒で終わる）。メモリが少ないときの手元の環境のことと見ている
  - **残り（PY-4）**：画面で `codeChoices` の選択肢を等幅で出す。`PublicQuestion` に入れたが、回を組むところ・画面はまだ対応していない
- [x] PY-2 第1弾の問題（2026-12-15）：165問（見本 5問＋b01〜b16 の 160問。各章 10問・3章 20問）がすべて reviewed
  - 第1弾を 120問から 160問に直した（章ごとの練習の回は、その章に 10問あるとできるため。22-python-jissen.md 3-2）
  - 作る担当と、正解を見ずに解く担当（別のセッション）で進めた。答えが合わなかった問題は 0問。要確認になったのは 12問：範囲の外に近い型ヒントの3問（0061・0062・0064。type 文の `__value__`・get_type_hints など 5.3 寄り）は作り直して再検証。フォルダの中身を並べる2問（0108・0113）は「空のフォルダの中で」を問題文に足した。uv python pin（0035）と時間帯（0083・0084）は解説を文書の事実に合わせた。残りは確かめる担当の読み違いや、実行で確かめた事実（0160 randbelow(0) の ValueError）
  - 照合の道具の例外の名前の読み方を直した（python-run.ts の errorNameOf）：例外の後ろの補足の行（3.11 から）と、説明が複数行で字下げされた行（mock の AssertionError）があっても読めるように。Vitest 7件
  - 確認：content:check pyj はエラーなし（53節）。content:run で 243個のコードがすべて合った（ネットを使う 14問は noRun で、公式ドキュメントで確かめた）
  - 検証の記録：apps/pyj/content/verify/pyj-b00〜b16（answers.json・report.md。ほかの試験と同じく、確かめに使った work/ はコミットしない）
  - **次（PY-3）**：校閲担当・予備校講師の役で全体を読み直す（言葉づかい・話題の重なり・難易度の偏り）
- [x] PY-3 解説の読み直し・第1弾（2026-12-15。開発者「PY-3 の読み直しを進めて」）：165問を，出版社の校閲担当（2人で分担）→ 予備校講師（2人で分担）の順に読み直した。指示は docs/review/pyj-3-brief.md。正解・選択肢・コード・level・status・run は変えていない
  - 校閲担当：20問（0074 の「濁点」→「半濁点」の誤り，0144 の point が正解とずれていた，表記のゆれ・ねじれ）。講師：28問（初めて出る用語に一言の説明：部分適用・POSIX のシェル・最長一致・ファイル記述子・ソルト など。「送り出す」→「送出」，「デフォルト値」→「既定値」にそろえた）
  - **太字の印と Python の `**` がぶつかる**ことが分かった（`**kw` の `**` が太字の印として読まれ，表示がくずれる。0001・0015・0018・0069・0147 など）。決まり：Python の `*`・`**` は必ずバッククォートの中に書く。形式チェックに boldProblems（`\*`・バッククォートの外の奇数個の `**`・閉じていないバッククォート）を足した（check.ts。Vitest 46件）。外に `**` が2つ出て太字になる形（0147 のもの）は機械では見分けられないので，作る・確かめるスキルの決まりで防ぐ
  - 問題文に「空のフォルダの中で」を足した：0098・0109（0108・0113 と同じ理由）。0061 の topic を「既定値」にそろえた
  - 確認：content:check pyj はエラー0・警告0。content:run で 243個のコードがすべて合った
  - **第2弾で見ること**（直さずに残した）：話題の重なり（0149 と 0151 の timeit がいちばん大きい。0124 と 0125 の tomllib，0056 と 0065，0058 と 0063，0037 と 0041，0096 と 0114 は軽い）。level の付け方（0064・0041 は advanced にしてはやさしい。0074・0140・0144・0148 は basic にしては細かい）。pyj-5.1 は1節に 10問（5章は節が1つだけのため）
  - **PY-4 で画面にすること**：解説のバッククォートの中を等幅のコードとして出し，その中の `**` を太字の印として読まない（今の splitBold はバッククォートをそのまま出す）
- [x] PY-4（画面・API・入口。2026-12-15。開発者の指示「PY-4 の画面を進めて」）：apps/pyj（Python 3 実践試験 模試、port 3010、noindex のまま）を apps/gk をもとに作り（記事まわりは GK-4 のときの形。学習日記など GK-4 のあとの共通の変更は入れた）、API・入口の記録・CI に pyj を足した。本番・dev には出していない
  - 回：`npm run sets:build -w @study-shiken/cert-core -- --exam pyj` で reviewed の 165問から、模擬試験 2回（pyj-mock-01・02。各40問・75分。上限は4回）と分野別の練習 16回（15分野の第1回＋分野3の第2回 pyj-p3-02）を組んだ（apps/pyj/content/sets/sets.json・apps/api/src/content/pyj-pool.json）。選択肢がコードの問題（codeChoices）は 132問
  - 画面：apps/pyj/src/lib/site.ts に名前・住所（python-jissen.study-shiken.com）・非公式の表示（「このサイトは Pythonエンジニア育成推進協会とは関係のない、個人の非公式な演習サイトです。」を、トップの「試験のかたち」の欄とフッターに。「Python」は PSF の商標であることも書き、ロゴは使わない）・「このサイトの目安」の言い方（章ごとの問題数）。よくある質問は official-facts.md の事実だけ（75分・40問・合格 70%・CBT・通年・受験料）。記事（PY-5）はまだない。ヘッダーの「解説記事」は「準備中」のページ（/articles。noindex）。CBT の道具（線を引く・メモ）を出す（ExamRunner の CBT_TOOL_EXAMS に pyj。決定 Q6）
  - **選択肢がコード（codeChoices）**：build-files.ts の PoolQuestion・API の toPublicQuestion・ゲストの toPublic に通し、画面（解答画面〈CBT の AnnotatedChoice とふつうのボタン〉・結果・見直し・1問ずつ）で、選択肢を等幅・折り返さず・その中だけ横スクロールの `<code>` で出す（packages/ui/src/choice-text.ts・packages/cert-ui の ChoiceText）。解答画面の格子の箱に min-w-0 を足した（長いコードで箱が広がり、スマホでページごと横にはみ出していたため。ほかの試験の見た目は変わらない）
  - **解説のバッククォート**：cert-core の explanation.ts に splitInline（文を「ふつう／太字／コード」に分ける。先にコードを取り出すので、コードの中の `**` は太字の印にしない）を足し、cert-ui の ExplanationView と用語のリンク（glossary-link.ts。コードの切れはリンクにしない）で使う。コードは等幅の `<code>` で出す。選択肢ごとの説明は、バッククォートを含む文だけ同じ形で出す（SC の説明には `**` を含む文が 97 あり、見た目を変えないため）。バッククォートのない文は splitBold と同じ切れ方になることを、同梱の全試験の解説で確かめた（explanation.test.ts）。clf・saa・aib・sc・gk の解説にはバッククォートが1つもないので、ほかの試験の見た目は変わらない（お知らせは公開前なので足していない）
  - 色：packages/ui/src/brand.css に `--color-exam-pyj`（飴色 #b5762f・文字用 #8a5418。文字用は白との差 6.25）を仮に足した（docs/design/brand.md。Python のロゴの青・黄には寄せない）
  - API：lib/cert.ts の POOLS に pyj、env の PYJ_ORIGIN（手元 3010・dev https://study-shiken-pyj-dev.<workers.dev の名前>・本番 https://python-jissen.study-shiken.com。cloudflare.config.ts の Sites）、入口のマイページの記録（routes/portal.ts・apps/fe/shared の PortalExamId・InProgressExamId・DEFAULT_ORIGINS・PORTAL_EXAM_IDS、certOverview の pyj を null にしていた行を消した）。入口の短い名前「Python 実践」と合格の目安の注記（PYJ_PASS_NOTE）。lib/in-progress.ts の「gk か pyj なら空」の行も消した（G検定の行は GK-4 の消し忘れで、G検定の「解いている途中」が出ていなかった）
  - 入口・roadmap：分野「プログラミングの資格」と道の pyj は planned のまま（カードは出ない）
  - CI：test.yml の changes に pyj（テストは流す）。deploy.yml の HOLD_APPS を ["pyj"] にし、公開の判断と R2 の入れ物ができるまで出さない。package-lock.json に apps/pyj のワークスペースを登録（新しいライブラリはなし。差分は apps/pyj の登録だけ）
  - テスト：API の cert.test.ts に「Python 3 実践試験（pyj）」の節（ゲストは 401・採点の前に正解と解説を返さない・4択・40問 75分〈第1回・第2回〉・1問ずつ・試験の取り違え・codeChoices が届く）、portal.test.ts に Python だけ解いた人の1枚、in-progress.test.ts に G検定・Python の途中の回。glossary-link.test.ts にコードの切れの2件。apps/pyj の Vitest（ゲストの出題と採点・codeChoices・ブラウザ用のファイルに解説がない・PWA）と E2E（ゲスト・非公式の表示・CBT の道具・ログインして解く・マイページ・スマホ幅で問題文のコード〈PYTHON のコード〉と選択肢のコードがはみ出さず等幅・結果の画面もはみ出さない）
  - 確認：cert-core 28件・cert-ui 27件・ui 125件・api（cert 57件・portal 20件・in-progress 10件）・fe/shared 36件・portal 77件・apps/pyj 39件（1件はビルドの .open-next がないので飛ばす）。apps/pyj・api・portal・sc・aif の tsc、apps/pyj・api・portal・cert-ui の eslint、apps/pyj の next build が通った。E2E は guest 8件・mobile 7件・user 4件が通った
  - 開発者の手作業（公開〈PY-6〉の前）：Cloudflare で R2 の入れ物 study-shiken-pyj-cache・study-shiken-pyj-cache-dev を作る、python-jissen.study-shiken.com の割り当て（wrangler.jsonc の routes。最初の本番の deploy で付く）、飴色の確認、deploy.yml の HOLD_APPS から pyj を消す、site.ts の indexable を true に
- [x] PY-5（記事と SEO。2026-12-15。開発者の指示「PY-5 の記事を進めて」）：apps/pyj に解説記事5本と、G検定（GK-5）と同じ作りの SEO（記事の一覧・パンくず・構造化データ・sitemap）を足した。noindex のまま（site.ts の indexable は false）。本番・dev には出していない
  - 記事（/articles/…）：pyj-overview（実践試験とは：75分・40問・合格ライン 正答率 70%〈700点〉・通年の CBT・受験料・申込はオデッセイ・持ち込み禁止・2026-12-01 からの主教材の改訂新版）、pyj-chapters（19章ごとの問題数・出題のない4章・「除く」の節の表・章ごとの学ぶポイント。節の名前は主教材の目次の名前だけ。回の数・練習の10問は「このサイトの目安」と明記）、pyj-study-method（勉強の順番・コードの出力を手で追う練習・uv で 3.14 を動かして確かめる・40問を75分で解く時間の配り方・このサイトの使い方。合格を約束しない）、pyj-python314（t-string〈PEP 750〉・型ヒントの評価の遅延と annotationlib〈PEP 649/749〉・Union の表示・except の丸かっこの省略〈PEP 758〉・finally の return の SyntaxWarning〈PEP 765〉・datetime/operator/re/unicodedata/pathlib/argparse/json/urllib/itertools/unittest の変更）、pyj-vs-kiso（基礎試験との比べ：60分/75分・受験料・主教材・問題の多い章・協会のスキルマップの受験ステップの例。入門試験〈2026-12-08 から〉にも1文）
  - 記事のコード：どれも記事のために書いたもの。cert-ui の CodeBlockView を使う部品 ArticleCode（ArticlePage.tsx）で等幅のかたまりにした。リポジトリの外（/tmp）で `uv run --python 3.14 python -I`（3.14.10）で動かし、出力をそのまま載せた（メモリの番地のように毎回変わる出力の例は使わない）
  - 非公式の表示（決定 Q2）：記事の題名のすぐ下（ArticlePage）と記事の一覧の説明にも出す。協会・Python のロゴは使っていない。公式の例題・市販の問題集・主教材の文やコードは載せていない
  - 2026-12-15 に一次資料で確かめたこと（src/lib/sources.ts）：協会の実践試験のページ（75分・40問・すべて選択問題・正答率 70%〈700点〉・通年・12,000円／学割 6,000円〈税別〉・申込はオデッセイコミュニケーションズ・全国の CBT テストセンター・筆記用具とメモ帳の持ち込み禁止・2026-12-01 から改訂新版に合わせた出題・章ごとの数と「除く」の節・900点以上は Python Super Engineer）、基礎試験のページ（60分・40問・正答率 70%・10,000円／学割 5,000円〈税別〉・主教材『Pythonチュートリアル』第4版・章ごとの数）、試験一覧・スキルマップ（「基礎試験⇒実践試験」は例）・教材のページ・入門試験のお知らせ。Python 3.14 の What's new（3.14.11 のドキュメント）と PEP 750・649・749・758・765
  - 確かめられなかったので書かなかったもの：合格率・受験者数（公開なし。「公開されていない」とだけ書いた）、再受験の決まり、結果がいつ分かるか、申込の画面の手順、本番の CBT の画面にメモの道具があるか、基礎試験の合格が実践試験の条件か（「書かれていない」とだけ書いた）、試験の対象の Python の版（試験のページに書かれていない）、どの 3.14 の変更が試験に出るか
  - 商標と規約（決定 Q2 の「公開の前に読む」）：協会の運営規約と PSF の Trademark Usage Policy を読み、docs/research/python-jissen/trademark-terms.md にまとめた。協会の規約に、会員でない人の名前の使い方・対策サイトの決まりはない。PSF は「言語を指すウェブサイトでの使用は許される」「商用の製品の名前は PSF に許可を求める」。**サイト名に「Python」を使う点（PR の枠があるので商用とみるか）と、非公式の表示に PSF を入れるかは開発者の判断**（名前・表示は変えていない）
  - SEO：src/lib/articles.ts・seo.ts・sources.ts、src/components/（JsonLd・Breadcrumbs・article/ArticlePage）を G検定から写して直した。構造化データ（WebSite・Organization・FAQPage・Article・BreadcrumbList）は中身を用意し、部品 JsonLd が indexable が false の間は何も出さない。sitemap.xml に記事の一覧と5本。トップに解説記事の欄。ヘッダーの「解説記事」の準備中のページを記事の一覧にした。IndexNow・Search Console の対象（scripts/seo-notify.mjs の ORIGINS）には pyj を足していない（PY-6 で足す）
  - 「次のステップ」と PR の枠は道の図の ID "pyj"（planned）で呼んでいて、公開（PY-6）で live にするまでは何も出ない
  - テスト：Vitest に articles.test.ts（5本・説明の長さ・題名の幅・分野 1〜15・話題 programming・出典の住所が pythonic-exam.com・docs.python.org〈3.14〉・peps.python.org・python.org だけ）と seo.test.ts。E2E に articles.spec.ts（一覧・各記事の題名/非公式の表示/目次/出典/canonical/og:type、noindex と構造化データが indexable どおり、記事のコードが等幅、sitemap、375px ではみ出さない）。guest.spec.ts の「準備中」の確かめを、トップの記事の欄の確かめに直した
  - 確認：apps/pyj の lint・test（58件。1件は .open-next がないので飛ばす）・build（記事5本が静的なページ）が通った。E2E は articles.spec.ts 10件・guest.spec.ts 8件・mobile.spec.ts 7件が通った。user.spec.ts は今回流していない
  - 開発者に確かめてほしいこと：記事の文（22-python-jissen.md 6章の2）、trademark-terms.md の「開発者に確かめてほしいこと」。PY-6 では、seo-notify.mjs の ORIGINS に pyj を足す・道の図の pyj を live にする
- [x] PY-6（検索に載せる・入口のカード。2026-12-15。開発者の「本番に出してOK」→「検索・入口のカードも出して」）：R2 の入れ物 study-shiken-pyj-cache・-dev を `cf` で作り、deploy.yml の HOLD_APPS から pyj を外した（57b52cc0。dev に出して成功 run 49553197953）。apps/pyj の site.ts の indexable と E2E の INDEXABLE を true に。packages/roadmap の pyj を live にして入口のカード（40問・75分・Python 3.14 で実行して確かめた・非公式の表示つきの札〈出典は協会の公式のページ〉）を出し、分野「プログラミングの資格」が入口に出るようにした（基礎試験 → 実践試験の順番は、基礎試験のサイトを作るまで書かない）。scripts/seo-notify.mjs の ORIGINS に pyj。お知らせに1件
  - テスト：roadmap 42件・portal の単体テスト 88件・portal の E2E（portal.spec.ts 13件。お知らせの日付を決め打ちしていて前から古くなっていた1件を、news.ts の先頭から作るように直した）・apps/pyj の Vitest 58件・E2E（articles・guest 18件）が通った
  - 開発者に確かめてほしいこと（docs/research/python-jissen/trademark-terms.md）：PSF の決まりでは「商用の製品の名前に Python を使うなら許可を求める」とあり、サイト名「Python 3 実践試験 模試」をどう見るか。非公式の表示に PSF も入れるか

## 2026-12-20 G検定・Python 3 実践試験の第2弾（開発者の依頼「各種試験の問題数を増やして下さい」。計画の GK-7・PY-7）

- [x] GK-7 第2弾の問題：195問（gk-0166〜0360、バッチ gk-b15〜b34）を作り、別の担当が正解を見ずに解いて確かめ、reviewed にした。全 360問・中項目 55/55・basic 182・advanced 178
  - 分野ごとに足した数：1 が10・2 が15・3 が20・4 が20・5 が30・6 が35・7 が10・8 が15・9 が20・10 が20（21-g-kentei.md 3-1 の表の数にそろった。分野1 だけ 21問）
  - 検証で直したもの：gk-0218（既存の gk-0108 と同じ定義の文だったので、n-gram を問う問題に作り直した）、gk-0261（「情報を保ったまま」→「なるべく保ったまま」）、gk-0275（選択肢 C が gk-0276 の問題文と同じ言い回しだったので、平均絶対誤差の誤りにかえた）。3問とも別の担当が再検証して合格
  - 出典：arXiv・DOI は検証の担当が API で開いて題名・年を照らした。法令（個人情報保護法・著作権法・特許法・不正競争防止法・独占禁止法）は e-Gov の今の条文で確かめた。読めなかった資料（営業秘密管理指針の PDF・特許庁の PDF・外務省の LAWS のページ）は、ほかの公的な資料で決め手を確かめた（verify/gk-b28〜b32・gk-b33 の report.md）
  - 回：`sets:build --exam gk` で模擬試験 2回（上限）・練習 34回（分野1：2・2：3・3：4・4：3・5：5・6：6・7：2・8：2・9：3・10：4）
  - 残した警告：gk-0214（正解の用語 Permutation Importance が長い。用語の名前なので変えない）
  - 次に見ること：gk-0201（4つのレベル）の出典（松尾豊『人工知能は人間を超えるか』）を factCheck に足すか。gk-0214 と gk-0121、gk-0218 と gk-0104 は選択肢の語が同じ組み合わせ（問う用語は違う）
- [x] PY-7 第2弾の問題：85問（pyj-0166〜0250、バッチ pyj-b17〜b25）を作り、別の担当が正解を見ずに解いて確かめ、reviewed にした。全 250問。答えの合わない問題は 0問
  - 分野ごとに足した数：3 が18・8 が19・6 が15・4 が8・13 が8・5 が3・2・9・10・11・12・14 が2・7・15 が1（模擬試験 4回に章ごとの数が足りるように、問題の多い章に多く足した）
  - content:run：新しい 126個のコードを Python 3.14 で動かし、すべて合った
  - 回：`sets:build --exam pyj` で模擬試験 4回（上限）・練習 21回
  - 検証の担当の気づき（直していない）：pyj-0233（os.path を節 10.1 に入れてよいか）、pyj-0249（環境変数 DEBUG が前からあると最後の出力が変わる）
- テスト：API の cert.test.ts の模擬試験の回の数（gk は2回、pyj は4回）、apps/gk・apps/pyj の e2e/exam.ts の MOCK_SETS と guest.spec.ts の題名を直した。apps/gk 53件・apps/pyj 58件・API（cert・portal）77件・gk と pyj の guest.spec.ts が通った
- お知らせ（apps/portal/src/lib/news.ts）に 2026-12-20 の1件

## 2026-12-20 情報Ⅰ J1-8（模擬試験 4回・小問 100問。開発者の依頼「各種試験の問題数を増やして下さい」）

- [x] 小問 60問（j1-0341〜0400）：重要度 31〜45 位と 46〜60 位の論点を2問ずつ。別の担当が正解を見ずに解いて確かめ、60問とも key と合った（verify/j1-8-shomon）。直したもの：j1-0385（「異なる2つの項目の組」に「A と B と B と A は同じ組と数える」を足し、答えが 10 に決まるように）、j1-0389 の解説（受信側のサーバが受け取りを断り、エラーのメールが返ること）、j1-0376 の出典の注（引用の「主従」「区別」は最高裁 昭和55年3月28日の判決と文化庁の説明から）
- [x] 模擬試験 第3・4回の大問 8題（第3回：j1-0109〜0112、第4回：j1-0209〜0212。第2問A・B、第3問、第4問）。別の担当が正解を見ずに解き、空欄 79個すべてで key と合った（verify/j1-8）。j1-0111 の解説の誤り（イ① で表示されるのは「9 番と 10 番」）と、ア② の説明の条件を直した。j1-0210 の確率の表は乱数の種 20261220 でそのまま出ることと、理論値に近いこと（χ²＝5.71、自由度8）を確かめた
- 68問とも reviewed にした（計画の J1-5 は「開発者の確認で reviewed に」。今回は開発者の依頼で増やすため、検証の合格で reviewed にした。開発者に見てほしい問題：j1-0363 フィッツの法則〈教材の本文では未確認〉、j1-0109・0209・0211〈論点の重要度は上位60の外〉）
- 回：`content:build-sets` で模擬試験 4回・論点の練習 72回（76回）。content:check はエラー0
- 残り：共通テスト用プログラム表記の実行エンジン（J1-2 の packages/joho1-core/src/notation/）がリポジトリになく、プログラムの問題は Python に書き写して確かめた。1つの解答群を2つの空欄で使う形（j1-0111 オ・カ、j1-0211 ア・イ／ウ・エ）は初めて。部品のコードでは正しく出るが、画面では見ていない
- テスト：apps/joho1 の Vitest 153件、guest.spec.ts 9件が通った
- お知らせに 2026-12-20 の1件

## 2026-12-20 G検定 第3弾（開発者の確認問題から60問。開発者の依頼「今作成した問題をstudy-shikenのアプリ内に組み込んで」→「Aで正式な問題として足して」）

- [x] 開発者が教材（FreeStudy の PDF）から作った確認問題 290問を、5人の担当が今の 360問と第1.4版のシラバスに照らして選び、63問を下書きにした（227問は既存と重なる・シラバスの外などで落とした。Xavier・He の初期化など）
- [x] 番号を gk-0361〜0423、バッチを gk-b35〜b41 にした。別の担当 3人が正解を見ずに解き、63問とも key と合った（verify/gk-b35〜b41）
- [x] 既存と重なりの強い 3問を消した：gk-0387（BPTT。gk-0088 と同じ）、gk-0392（形態素解析。gk-0108 と同じ）、gk-0420（EU AI 法の高リスク。gk-0342 と同じで、適用が 2027-12-02 に延びた件もあった）。番号は欠番のまま
- [x] gk-0415 の D と gk-0422 の C を直した（2問が互いの答えを教えてしまっていた）。60問とも reviewed。全 420問
- [x] 校閲の担当が 8問、予備校講師の担当が 22問の解説を直した（なぜ誤りかの補い・途中の式・覚えるこつ・gk-0417 は「2026年3月時点」）。gk-0415 D の主体を「日本政府」にした
- [x] 正解だけ長い・短い選択肢（gk-0363・0367・0377・0393・0410・0422）の長さをそろえた（開発者の依頼「選択肢の長さは調整して」。gk-0410 B から条文番号を外した）。別の担当が正解を見ずに解き直し、6問とも key と合った
- 回：`content:build-sets` で模擬試験 2回（変わらず）・練習 37回（gk-p6-07・gk-p8-03・gk-p10-05 を足した。前からの回は変わらない）
- 開発者に見てほしいこと：AI事業者ガイドラインは第1.2版（2026-03-31）が出ている（gk-0146 などは第1.1版で確かめたもの）。経産省の「AI・データの利用に関する契約ガイドライン」の PDF は機械で開けず、gk-0410 の出典はブラウザで確かめてほしい。gk-10-1 の問題が多め
- テスト：Node 26 で apps/gk 53件・API の cert.test.ts 57件が通った
- お知らせに 2026-12-20 の1件

## 2026-12-21 生物 BIO-8（章別の練習を増やした。開発者の依頼「各種試験の問題数を増やして下さい」）

- 第1章 bio-0131〜0150、第2〜6章 bio-N21〜N50 の計170問を作り、別の担当が正解を見ずに解いて確かめた（記録は apps/bio/content/verify/bio-ch1-b2〜ch6-b2）。合格の165問を reviewed にした。reviewed 312問・回 45個。
- 下書きのまま（先生の判断待ち）：bio-0437（2回目の移植。出典の記録なし）、bio-0444（バセドウ病は発展）、bio-0627（炭素の流れは発展）、bio-0639・0646（正解の文の出典が確認記録にない）。
- 公開済みの bio-0506 も、確認記録で未確認の植物（ベニシダ・ドクダミ）を正解にしている。直すかは開発者の判断。
- 回の組み方の不具合を直した（packages/bio-core/src/sets.ts）：途中の回を作らずに番号を飛ばすと、次に組み直したとき番号が重なっていた。番号は残した回の続きから数え、少なくても作らないのは最後の回だけにした。
- テスト：apps/bio の vitest 123 件・bio-core 52 件・画面テスト（bio・seo の一部）9 件が通った。dev への push はまだ。

## 2026-12-21 Claude Duet の問題の取り込み DI（G検定の前半。docs/spec/24-duet-import.md）

- 元データ：docs/import/duet-2026-12-21/（G検定1000・SAA500・CLF500・DVA500）。開発者の依頼「この問題も入れてね」→「おすすめどおり両方進めて」。
- 解説の部品に図（figure）を足した（cert-core の explanation.ts・cert-ui の ExplanationView・cert-content のチェック）。図は <img> で出し、地は白。
- G検定：1000問のうち 839問を gk-0424〜1262 として変換（重なり108・範囲外44・本が前提9 を外した）。図 587枚。27バッチ（gk-b42〜b68）を別の担当が正解を見ずに解き、784問を reviewed にした。全1204問・模擬試験2回・練習118回。
- 残り：G検定の要確認 55問の直しと再検証、SAA 212問・CLF 267問の検証の前の直しと検証、DVA のサイト作りと変換。

## 2026-12-21 DI（G検定の後半）：要確認55問の片づけ

- 要確認55問のうち 34問を直し、21問を外した（key に exclude と理由。答えの決め手が範囲外で、作り直すと今ある問題と重なるもの）。問題ごとの記録は apps/gk/content/verify/duet-import/fixes.md。
- gk-0782 は正解が2つに読めたので数値ごと作り直した（正解は B → C）。gk-1158 は独禁法の企業結合の規制（第10・15・16条）に合わせた。
- 直した34問を別の担当が正解を見ずに解き直し、34問とも key と合い、指摘もなかった（apps/gk/content/verify/duet-recheck/）。34問を reviewed にした。
- reviewed の題（topic）の「）」を直した：gk-0431〜0433・0483〜0486。
- 全1238問・模擬試験2回・練習118回。apps/gk の単体テスト 58件、API の cert のテスト 60件が通った。

## 2026-12-21 AWS デベロッパー アソシエイト（DVA-C03）のサイトの土台 DVA-0（docs/spec/25-aws-dva.md）

- 公式の試験ガイドを見て計画を書いた（65問・130分・720点・分野 30/26/22/22%）。dva-500.json の分け方（domain・task・skill）は公式と同じ。3つ選ぶ問題 13問と範囲外のサービスの問題は変換のときに直すか外す。
- apps/saa を写して apps/dva を作った（/dva・ポート 3011・色は仮の鈍色）。問題は 0問。0問でもビルド・テストが通るようにした。
- cert-core・cert-content・cert-ui・roadmap（planned）・portal・API（dva-pool.json）・CI に dva を足した。deploy.yml の `HOLD_APPS` で本番には出さない。
- テスト: cert-core 16件・cert-content 49件・roadmap 42件・API（cert 60件・portal 20件・in-progress 10件）・fe 36件・portal 33件・ui 12件・apps/dva 38件（6件は 0問のため飛ばし）が通った。apps/dva の型チェック・ESLint・next build も通った。

## 2026-12-21 DI（SAA・CLF）：Duet の問題の取り込み

- 変換：SAA は 500問のうち 212問を saa-0306〜0517（バッチ saa-b31〜b37）、CLF は 500問のうち 267問を clf-0306〜0572（clf-b31〜b38）として足した。ほかは今ある問題との重なり・範囲外で外した。記録は apps/<試験>/content/verify/duet-import/（report.md・decisions.json・id-map.json・fixes.md）。変換のスクリプトは packages/cert-content/scripts/import-duet-aws.py。
- 検証の前の直し：正解だけ長い・長い選択肢・長い問題文・SAA の「最優先の制約」がない問題を直し、警告を SAA 192件→6件、CLF 291件→3件にした。改名（Amazon Quick Sight・Aurora Serverless・SageMaker AI）もそろえた。
- 検証：別の担当が正解を見ずに全問を解き、答えはすべて key と合った。指摘のあった問題のうち、ほかとほぼ同じ SAA の4問（saa-0353・0407・0410・0495）は外し、9問（saa-0314・0375・0386・0397・0402・0424・0436、clf-0406・0571）は直して解き直し、合った。
- Lambda の関数のタイムアウトの上限は今の公式で通常30分（条件つきで90分）。「15分」と書いていた saa-0385・0458・0475・0506・0507・0515、clf-0487 を直した（答えは変わらない）。
- SAA は 513問・練習50回、CLF は 572問・練習55回になった（模擬試験はどちらも上限の3回のまま）。apps/saa 59件・apps/clf 57件・API の cert 60件のテストが通った。

## 2026-12-21 DI（DVA）：Duet の問題の取り込み

- dva-500.json のうち 451問を dva-0001〜0451（バッチ dva-b01〜b14）として変換した。外したのは 49問（範囲外 21・重なり 28）。3つ選ぶ問題 13問は正解を1つ外して2つ選ぶ形にした。図は SVG 358枚。記録は apps/dva/content/verify/duet-import/。変換は packages/cert-content/scripts/import-duet-aws.py（dva の処理を足した）。
- 検証の前に 243問の長さ・制約・改名を直した（警告 357件→7件）。cert-content のチェックで、DVA だけ factCheck に kiro.dev の URL を認めた（Kiro の問題は出典が Kiro の公式の文書しかないため）。
- 別の担当が正解を見ずに全問を解き、答えはすべて key と合った。指摘の dva-0232・0263 は直して解き直し、合った。dva-0261 は公式の文書で正解を確かめて factCheck を足した。451問すべて reviewed、模擬試験3回・練習44回。
- R2 の入れ物（study-shiken-dva-cache・study-shiken-dva-cache-dev）を cf で作った。deploy.yml を、HOLD_APPS のアプリも dev には出すように変えた（本番は止めたまま）。
- API の dva のテストを「回がない」前提から「模擬試験を解いて記録に残る」に書き直した。apps/dva 42件・API の dva 4件が通った。
- 開発者の「DVA を本番に出して」で公開した：deploy.yml の HOLD_APPS を空にし、site.ts の indexable・e2e の INDEXABLE を true、道（roadmap）の dva を live にして SAA の後ろに並べ（札・説明つき）、robots.ts と seo-notify.mjs に /dva を足した。お知らせを1件足した。roadmap 42件・portal 88件・API 81件・fe shared 981件・ui 152件のテストが通った。

## 2026-12-21 DVA-5：解説記事（SEO の対策）

- 開発者の「SEO対策で記事の執筆を進めて」で、記事が0本だった DVA に7本を書いた：dva-overview・dva-domains・dva-c02-c03・dva-study-method（試験の全体）と、dva-lambda・dva-dynamodb・dva-deployment（テーマ別。別の担当が書いた）。
- 事実は AWS の公式（試験ガイド・認定のページ・受験料のページ・Lambda／DynamoDB／CodeDeploy／SAM／Elastic Beanstalk のガイド）を 2026-12-21 に開いて確かめたものだけ。出典は src/lib/aws-sources.ts（試験）と aws-sources-services.ts（サービス）。問題プールは使っていない。
- しくみは SAA の写し：ArticlePage・Breadcrumbs・articles.ts・記事の一覧・sitemap・トップの「解説記事」・回の結果の画面の記事リンク。roadmap の topics.ts に dva の「〜とは？」の記事と練習の回（p1〜p3）を足した。E2E の「準備中」の確かめを、記事の一覧と「次のステップ」の確かめに置きかえた。
- apps/dva 54件・roadmap 42件のテストが通った。

## 2026-12-26 中小企業診断士：過去問の掲載を終了・記事を1本ずつの URL に

- 過去問（4,738問）と年度別ページをサイトから外した。`/sme/20xx` は `/sme` へ恒久転送。自作の練習問題3,500問はそのまま。
- 過去問を解いた記録は DB に残し、画面の集計からだけ外した（id が `k20xx-` の形）。
- 模擬試験は、自作の練習問題から25問（60分の科目）・40問（90分の科目）を出す形に変えた。
- 試験対策の記事を `/sme/articles/<slug>` の7本に分けた（構造化データ・目次・出典つき）。出題傾向は分野ごとの問題数の集計だけを使う（`sme-trend.json`）。
- トップの題名・説明・よくある質問を、今ある試験に合わせた。
- ログイン後の形が、画面の幅の変化で戻ってしまう不具合を直した（`setHomeMember` を使う）。

## 2026-12-27 中小企業診断士：古い画面が残って問題を読み込めない不具合

- スマホの Safari が 12/25 の公開版の `/sme` を手元に残していて、もうない `/sme/data/joho_02〜10.json` を読みに行き 404 になっていた（Workers の記録で確認）。原因は、Route Handler の応答に Next.js が付ける `stale-while-revalidate`（30日）。
- 同じ指定が残っていた `/sme/study` に `Cache-Control: no-cache` を付け、E2E で確かめるようにした。

## 2026-12-28 中小企業診断士：論点の記事14本（SEO の対策）

- 記事が7本だけで検索の入口が少なかったので、7科目×2本の論点の記事を足した。科目ごとのファイル（`apps/portal/src/app/sme/articles/[slug]/topics/<科目>.tsx`）に、題名と本文をいっしょに置く。足すと、一覧・sitemap・科目のページに自動で出る。
- 例題はすべて新しく作り、計算は Python・SQLite で検算した。法律・制度は e-Gov の条文と中小機構・国税庁の資料で確かめた（特許庁・中小企業庁のページは自動アクセスを断られたので、出典に入れていない）。書いた人とは別の担当が点検した。

## 2026-12-28 中小企業診断士：記事の最後に本の紹介（PR）

- 収益化の第1段階（開発者が承認）。`/sme/articles/<slug>` の最後に、2027年度版の本を4冊出す。Amazon の番号を検索でも確かめられたものだけ。残り6冊は確認待ち（`docs/research/promo/amazon-books-sme-2026-12-28.md`）。

## 直し：支援士の解説から用語集へのリンクが 404 になる（2026-12-29。開発者の報告）

- [x] 原因：サイトを study-shiken.com/sc/ の下へ移したとき（2026-12-21）、解説の用語のリンク（cert-ui の ExplanationView）がふつうの `<a>` で、住所の頭 `/sc` が付いていなかった。E2E も頭のない住所を正しいものとしていた
- [x] 同じ誤りを全アプリの `<a>` で調べ、cert-ui の ExamRunner の「ログインして解く」も見つけた（入口のログイン画面に飛び、元の回に戻れない）。どちらも `withBasePath` で直し、単体テストを足し、E2E の期待値を直した

## 2026-12-28 採点のあとの動画解説のしくみ（docs/spec/26-lesson-movies.md）

- 採点したあとの応答にだけ動画の情報を足し、解説のところに共通の部品（`packages/ui/src/LessonMovie.tsx`）で見せるようにした。全12試験が対象。診断士だけは、答え合わせのあとに1問ずつ聞きに行く（`/api/sme/movie`）。
- 配り方は R2 の独自ドメイン（`movie.study-shiken.com`）に決めた。対応表は `npm run content:build-lesson-movies`（apps/api）で作る。
- 対応表はまだ空なので、画面は変わらない。残り：バケットとドメインを作る（開発者の確認が要る）→ 動画を送る → iPhone で確かめる → お知らせを足して公開。

## 2026-12-30 動画解説の公開を始める：支援士の307問

- 開発者の了承を得て、R2 のバケット `study-shiken-movie` と `movie.study-shiken.com` を作り、支援士の動画614本（両方の声）を送って、対応表に載せた。ほかの試験は、できたところから順に足す。

## 2027-01-02 動画解説をほかの11試験にも公開（3,324問）

- 基本情報378・AIF 370・CLF 357・SAA 341・DVA 352・AIB 265・G検定361・Python 250・情報Ⅰ129・生物172・診断士349。支援士の307問と合わせて3,631問（全5,226問の約69%）。
- 公開の前に、対応表の全動画が開けること・台本の正解が問題データと同じことを確かめた。切れていた動画5本と古い版の11本を見つけ、13本は差し替え、3本（clf-0082・0092・0112）は作り直すまで外した（docs/spec/26-lesson-movies.md 6章）。
- 残り：台本と動画の続き（約1,500問）、iPhone の Safari での確認。

## 2027-01-02 診断士の採点をサーバー側に移す

- 正解・解説が採点の前にブラウザへ届いていたのを直し、ほかの11試験と同じ決まりにした（開発者の了承ずみ）。入口は `/api/sme/questions`（本文）と `/api/sme/grade`（採点・解説・動画）。前の `/api/sme`・`/api/sme/movie`・`/sme/data/` はなくした。作りは docs/spec/26-lesson-movies.md 4章。
- 住所を新しくしたのは、更新前の画面を開いたままの人に、正解の入っていないデータが届いて「不正解」と記録されるのを防ぐため（前の画面では「読み込めませんでした」になる）。
- 生物の図3枚（免疫の全体図・炎症・食物網）の、黒い背景や四隅を透明に直した。

## 2027-01-02 動画解説を106問追加（計3,737問）

- CLF 23・SAA 19・DVA 19・AIF 18・G検定19・生物8。途中で切れていて外していた clf-0082・0092・0112 も、作り直して載せた。
- 送る前に、台本の版・正解・動画が最後までそろっているか・作成時の点検記録を212本すべてで確かめた。

## 2027-01-02 動画解説を447問追加（計4,184問）

- CLF 99・SAA 80・DVA 79・G検定78・AIF 49・生物40・基本情報22。
- 送る前に、台本の版・正解・動画が最後までそろっているか・作成時の点検記録を、449問・898本すべてで確かめた。
- 実際の読み（作成時のカタカナの記録）を、間違えやすい語で調べ、gk-0391（「行って」を「いって」）と clf-0461（「開いて」を「ひらいて」）は外した。台本に読みを足したので、作り直してから載せる。
