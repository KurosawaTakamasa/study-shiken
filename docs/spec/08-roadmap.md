# 08 実装の順番（マイルストーン）

1回の作業は1マイルストーン以内。各マイルストーンの最後に `lint`・`test`・`build` が通ること、`docs/progress.md` の更新、コミットを行う。
**M0〜M8（M0.5・M1.5 を含む）が最初の公開（MVP）**、M9〜M14 は公開後に追加する。M8（問題）は M1 以降ならいつでも並行して進めてよい。

## すでに終わっていること

- 環境構築（Mac、bash、fnm、Node.js v26、AWS CLI〈プロファイル `kamokub`〉、Stripe CLI、uv、VS Code）
- Next.js プロジェクト作成（`src/` 構成、Tailwind v4、Cache Components 有効）、GitHub の非公開リポジトリへの push
- `src/app/types/question.ts`（既存データに合わせた型。M0 で `shared/types/question.ts` に作り直す）
- `scripts/convert-legacy.mjs` と `src/data/{sets,keys}/*.json`（既存12セットを変換したもの。M0 で置き換えて削除する）
- 問題文の表示部品・`src/lib/questions.ts`・プレビュー画面・日本語向けの `layout.tsx` は**まだない**（M0.5 で作る）

---

## M0 土台づくり

**範囲**
- Vitest と Playwright の導入、`npm run test` / `npm run e2e` / `npm run content:check` の追加
- `shared/` を作り、型を `shared/types/question.ts` に移して 02-data-model.md の形に拡張（`src/types` は再エクスポート）
- `scripts/import-legacy.ts`：既存135問を `content/questions/{body,key}/` に1問1ファイルで取り込み、`legacy-map.json` を作る（06-question-pool.md）
- `scripts/content-check.ts`（形式チェック）と、バッチをまとめて `reviewed` にする `npm run content:review`
- 古い `scripts/convert-legacy.mjs`、`src/data/`、`src/app/types/` を削除
- `.gitignore` に `.env*`、`amplify_outputs.json`、`content/verify/**/py/__pycache__` を追加

**完了条件**
- 135問が取り込まれ、`content:check` がエラーなしで、分野・難易度の表を表示する
- `test`・`lint`・`build`・`e2e`（トップページが開けることの確認だけ）が通る

## M0.5 問題の表示

**範囲**
- 日本語向けの `layout.tsx`（`lang="ja"`、日本語フォント、アプリ名）と `globals.css`
- 問題文の表示部品 `src/components/question/{InlineText,BlockView,QuestionView}.tsx`（02-data-model.md 1-2 のすべての部品。学校用アプリ `2026_ymg_fe/index.html` の表示と同じにする）
- `src/lib/questions.ts`：`content/questions/body/` を読む関数（サーバー側だけで使う。key は読まない）
- プレビュー画面 `/preview`：全問の本文と、開発中の確認用に正解・解説も表示する。**本番では 404**

**完了条件**
- `/preview` で135問すべてが表示される（Playwright）。目視で学校用アプリと同じに見える
- `test`・`lint`・`build`・`e2e` が通る

## M1 CBT 演習（ローカルのデータで、学校用アプリの機能をすべて再現）

**範囲**（03-features.md の2章）
- セット一覧、開始画面、解答画面（問題一覧、解答ボタン、見直しチェック、前へ／次へ、文字サイズのスライダー、残り時間、時間切れの自動提出、終了確認、中断、途中保存と再開〈localStorage〉、ページ離脱の確認）
- 採点は Server Action（`"use server"`）で `content/questions/key/` を読んで行う。**正解・解説は提出後にだけ返す**
- `shared/grading.ts`（採点、1000点換算、合格ラインの判定、分野別集計）と単体テスト
- 結果画面 `/result/guest`（得点、合格ライン、IRT の注記、分野別、正誤一覧、全問解説、不正解だけの絞り込み、問題文と並べて表示）。M1 の間は採点結果を `sessionStorage` に入れて表示する
- Server Action が受け取るのは**セットIDと解答だけ**（問題IDの一覧は受け取らない）
- この段階のセットは、既存の12セット（legacy-map.json の元のまとまり）を仮に使う

**完了条件**
- Playwright：セットを選ぶ→時間を選んで開始→解答→チェック→終了確認→結果と解説、が通る
- 時間切れで自動提出される（テストでは時間を短くして確認）
- ブラウザを閉じて開き直すと、残り時間（閉じていた間も減る）と解答が戻る
- 提出前のページの HTML とネットワーク通信に、正解・解説が含まれていない
- スマホ幅（375px）で操作できる

## M1.5 SNS で1日1問の自動配信

**範囲**（05-operations.md 6）
- 配信専用の問題の置き場所（`content/sns/`）と、形式チェック（`content:check`）の対象への追加。型から `xPublish` を消す
- 配信の予定 `content/sns/queue.json` の形と、その形式チェック
- 公開の問題ページ `/q/[questionId]`（配信専用の問題だけ。解答→Server Action で採点→正解・解説→無料セットへの案内）
- 問題の画像（X 用・インスタグラム用）と OGP。日本語のフォントの同梱
- Amplify Gen 2 の最小のバックエンド：Lambda `snsDailyPost`、EventBridge Scheduler（毎日 7:30）、`SnsPostLog`、X・インスタグラムのキーの `secret()`
- 投稿の処理は、X・インスタグラムの API の呼び出しを差し替えられる形にして、単体テストでは本物の API を呼ばない

**開発者の手作業**：X・インスタグラムのアカウントと API の準備（`docs/sns/account-setup.md`）、AWS のログイン（`aws login`）、キーの登録、最初の配信専用の問題のレビューと `queue.json` の承認

**完了条件**
- `/q/sns-0001` で解答・採点・解説が動き、`/q/alg-0001` などは 404（Playwright）
- 採点前の `/q/[id]` の HTML に正解・解説が含まれない
- sandbox で `snsDailyPost` を手動で起動すると、テスト用のアカウント（または本番の配信用アカウント）に1件ずつ投稿され、`SnsPostLog` に記録される。同じ日にもう一度起動しても2回目は投稿されない
- `approved: false` の項目は投稿されない

## M2 バックエンドと認証

**範囲**
- 対応状況の確認（未対応なら報告して止まる）：`@aws-amplify/adapter-nextjs` と Amplify Hosting の Next.js 16 対応、Hosting のビルド環境・Lambda の Node.js のバージョン
- `amplify/auth`：メールとパスワード、確認コード、パスワード再設定。`admin` グループ
- `amplify/data`：02-data-model.md のモデルと認可ルール（`userId` による本人判定、テーブルごとの権限、テーブル名の出力）
- `shared/entitlement.ts`（権利判定）と単体テスト。Lambda で Entitlement を読んで判定する部分までここで作る。動作確認用に、sandbox の Entitlement を手で書き換えるスクリプト `scripts/dev-set-entitlement.ts`（sandbox 専用）
- `scripts/seed.ts`：`content/questions` を sandbox の DB に投入（本番投入は `reviewed`／`published` のみ、のチェックを入れる）
- Lambda `getSet`、`startSession`、`saveSession`、`submitAttempt`、`submitGuestAttempt`（M1 の Server Action を置き換える）。有料セットは権利を確認。締め切りの扱いは 02-data-model.md 2-7（`shared/session-time.ts` と単体テスト）
- ログイン画面（Amplify UI `Authenticator`、日本語）、ヘッダーのログイン状態とログアウト
- ログインユーザーの途中保存を `ExamSession` に、結果を `Attempt`・`AnswerHistory` に保存し、`/result/[attemptId]` で表示

**完了条件**
- `npx ampx sandbox` で、登録→確認コード→ログイン→ログアウトが動く
- ゲストで無料セットを解いて採点できる。ログインすると履歴が DB に残る
- 認可のテスト：他人の Attempt・ExamSession を読めない、クライアントから Question・QuestionKey を直接読めない、権利のない利用者が有料セットの本文・解説を取れない、締め切り（`deadline`＋猶予）を過ぎて送られた解答が採点に使われず保存済みの解答で採点される、2回目の提出が拒否される

## M3 3つの出題モード

**範囲**
- `shared/set-builder.ts`（構成チェック）と `scripts/build-sets.ts`（模擬試験10、練習30をプールから固定で作成、無料セットの指定）
- `/mock`、`/practice`、`/single`（`getQuestions`、`submitSingle`）
- 間違えた問題の解き直し（`getRetryQuestions`）と「克服済み」
- この時点ではプールが135問なので、模擬試験は作れる分だけ（M8 で200問になったら作り直す）

**完了条件**
- 構成ルール（16＋4、4＋1、無料の練習は無料問題だけ、重なり、難易度の平均）のテストが通る
- 1問ずつモードで分野・難易度の絞り込みが動く

## M4 課金

> 2026-11-16 に有料プランをやめ、M4 で作ったものは dev・main から外した（ブランチ `paid-version` に残している。04-billing.md の冒頭）。

**範囲**：04-billing.md のすべて（Stripe 設定スクリプト、Checkout〈埋め込みフォーム〉、Webhook〈Function URL を `backend.ts` で追加〉、Customer Portal、料金ページと `/pricing/success`、パック期限のお知らせ）。権利判定そのものは M2 で作成済み

**開発者の手作業**：Stripe のテストキーを `npx ampx sandbox secret set` で登録、SES で自分のメールアドレスを送信元として検証

**完了条件**
- テストモードで、月額の購入→有料セットが解ける→Portal で解約→期間末に無料に戻る（Stripe CLI の時計機能などで確認）
- 3か月パックの購入→90日の権利、期限内の追加購入で延長。同じ Checkout Session の通知が同時に2回届いても、1回分しか延びない
- Webhook の署名検証、冪等性、イベントの順番が入れ替わっても正しい状態になることのテスト
- 権利のない利用者が有料セットの本文・解説を取得できない

## M5 本番画面の仕上げ

**範囲**：トップページ、ヘッダー・フッター、セット一覧の前回得点、文字サイズの `UserSettings` 保存、解答画面を IPA の CBT 体験ページに近づける調整（開発者に画面写真を見せて確認）、全体のデザインの統一、アクセシビリティ（キーボード操作、色以外の区別）

**完了条件**：開発者が画面を確認して OK を出す

## M6 法務・退会・バックアップ

**範囲**：07-legal.md のページ（ひな形）、05-operations.md の退会（`deleteAccount`）と PITR

**完了条件**：退会で本人のデータと Cognito ユーザーが消える（テスト）。法務ページの `【要記入】` を開発者が埋める

## M7 ドメイン・メール・予算

**範囲**：05-operations.md の1〜3（送信元を独自ドメインのアドレスに切り替える）。予算アラートはこの順番を待たず、開発者が最初に設定しておく

**完了条件**：独自ドメインで https 表示、Stripe の URL 更新、SES からメールが届く（Cognito の URL は、Hosted UI を使わないため更新不要。2026-11-11 に確認して完了条件から外した。05-operations.md 2-1）

## M8 問題プールを200問にする

**範囲**：06-question-pool.md のすべて（既存問題の subCategory・traceTable 付け、新規65問の作成、AI 検証、目視確認、セットの作り直し）

**完了条件**：200問すべてが `reviewed`、模擬試験10セット・練習30セットが構成ルールどおり

### 公開前チェック（M0〜M8 のあと）

- [x] `2026_ymg_fe` リポジトリを非公開にした（開発者。2026-11-14）
- [x] 本番環境（main）にデプロイし、Stripe はテストモードのまま、無料で受験→登録→購入→有料セット受験→解約、を通しで確認（2026-11-11、M7）
- [x] 法務ページの内容を確定した（2026-11-14）
- [x] Stripe を本番モードに切り替え、本番の商品・価格・Webhook を作成した（開発者。2026-11-14 に本物のカードで購入・解約・返金を確認）
- [x] 予算アラートとコスト異常検出が有効（2026-11-10）
- [x] 就業規則の副業の扱いを確認した（開発者。2026-11-14）
- 2026-11-16：有料プランをやめ、すべて無料にした（開発者の決定）。上の Stripe の項目は、その前の記録

---

## 公開後に追加するもの

| マイルストーン | 内容 | 仕様 |
| --- | --- | --- |
| M9 | マイページ（履歴、得点推移〈600点ライン〉、苦手分野、間違えた問題、`getReview`）。**2026-11-09 に公開前へ前倒しして完了**（受験日カウントダウンも M11 から前倒し） | 03-features.md 4-2 |
| M10 | 誤り報告・評価、管理画面、管理者へのメール通知 | 03-features.md 5 |
| M11 | ~~受験日カウントダウン~~（M9 で作成済み）、連続学習日数、今日の1問（`getDailyQuestion`、`submitDailyQuestion`）、トレース表つき解説 | 03-features.md 4-3, 6 |
| M12 | SNS シェア（結果カード、`createShareCard`〈署名つきトークン〉、`/share/[shareId]` の OGP、X、Instagram 用の保存） | 03-features.md 7, 02-data-model.md 2-5 |
| M13 | ~~PWA~~（2026-11-23 開発者の決定で取りやめ。PC で操作する前提のため） | 03-features.md 8 |
| M14 | （M1.5 に移動） | — |
| M15 | 学習日記（2026-11-21 開発者の決定。ログインした人だけ、本人だけが読み書き。勉強した時間・その日に解いた問題の自動の記録・気分・メモ。マイページのカレンダーと、結果画面からのリンク） | 03-features.md 11, 02-data-model.md 2-2・2-4 |

それぞれ、仕様の各項目を完了条件とし、ロジック（連続日数、カウントダウンの日数計算など）は単体テストを書く。

## M15 学習日記（2026-11-21 開発者の決定）

**範囲**（03-features.md 11章、02-data-model.md 2-2・2-4）
- `shared/study-diary.ts`（入力の検査 `parseDiaryInput`・月の検査 `parseMonth`・日本の日付の範囲・日ごとの集計・カレンダーの並び）と単体テスト
- `amplify/data/resource.ts`：モデル `StudyDiary`（本人は読むだけ。書くのは Lambda だけ）と、カスタム操作 `getMyStudyDiary`（中の Lambda は `getStudyDiary`。モデルが自動で作る `getStudyDiary` と名前がぶつかるため）・`saveStudyDiary`
- Lambda `get-study-diary`（StudyDiary と AnswerHistory を読むだけ）・`save-study-diary`（StudyDiary だけを読み書き）。`backend.ts` の権限（必要なテーブルと索引だけ）
- 退会（`deleteAccount`）で日記も消す（`shared/account-deletion.ts` の `USER_ID_INDEX`、`delete-account/handler.ts` の `BY_INDEX`、`backend.ts`）。05-operations.md 5章に追記
- 画面：マイページの「学習日記」の欄（日記を書く・カレンダー）、ゲストへのログインの案内、結果画面の「日記に書く」のリンク

**完了条件**
- 単体テスト：日付の境目（日本の 0:00 ＝ UTC の 15:00）、時間 0・1440・1441・-1・小数、メモ 1000・1001文字（絵文字を含む）、気分の値、明日・今日・365日前・366日前、全部空なら消す、月の集計、カレンダーの並び
- 結合テスト（sandbox）：本人は保存・読み直し・書き直しができ（同じ日は1件のまま）、ほかの人・ゲストは読めず呼べない。範囲の外はサーバーで断られ、何も保存されない。画面から StudyDiary を直接作る・変える・消す API がない。1問解くと、その日の自動の記録が増える。退会で日記も消える
- E2E（sandbox）：ゲストにはログインの案内。ログインして今日の日記を書く → 再読み込みしても残る・カレンダーに印。過去の日を書き直せる。メモの `<b>` などは文字のまま表示される。結果画面の「日記に書く」からマイページのその日の日記へ。スマホ幅（375px）で横にはみ出さない
- `lint`・`test`・`build` が通る
