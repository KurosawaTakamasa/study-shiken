# 02 データモデル

## 1. 問題の型（`shared/types/question.ts`）

現在の `src/types/question.ts`（既存データに合わせた型）を、M0 で次のように拡張して `shared/types/question.ts` に移す。
`src/types/question.ts` は `shared` から再エクスポートするだけにする。

### 1-1. 分類

| 項目 | 型 | 値 |
| --- | --- | --- |
| `category` | `"algorithm" \| "security"` | 画面表示は「アルゴリズム・プログラミング」「情報セキュリティ」 |
| `subCategory` | 下表の文字列 | 分野別の集計・絞り込みに使う |
| `difficulty` | `1 \| 2 \| 3` | 1＝基礎、2＝標準、3＝応用 |
| `theme` | `string` | 例：「回文の判定」 |

`subCategory` の値（案。M0 で定数として定義し、増やすときは仕様も直す）：

| category | subCategory |
| --- | --- |
| algorithm | `basic`（変数・代入・演算）、`control`（条件分岐・繰返し）、`array`（配列）、`string`（文字列処理）、`search`（探索）、`sort`（整列）、`recursion`（再帰）、`stack-queue`（スタック・キュー）、`list`（リスト）、`tree-graph`（木・グラフ）、`numeric`（数値計算・進数）、`oop`（クラス・オブジェクト） |
| security | `management`（セキュリティ管理・ルール）、`threat`（脅威と対策）、`auth`（認証・アクセス制御）、`crypto`（暗号・電子署名）、`network`（ネットワークのセキュリティ）、`incident`（インシデント対応） |

M0 の取り込みのときは仮の値 `unclassified`（未分類）を使っていたが、M8 で全問に上の値を付け終えたので、2026-11-12 に `unclassified` を型・形式チェック・投入スクリプトから消した。今は上の表の値だけを使え、分類のない問題は `content:check` でエラーになる。

既存データ（`field` / `level`）からの変換：`アルゴリズム→algorithm`、`情報セキュリティ→security`、`基礎→1`、`基礎～応用→2`、`応用→3`。`subCategory` は公開時の集計に使うので、M8 で1問ずつ問題文とプログラムを読んで付けた（M0 の変換時点では `unclassified`）。

### 1-2. 部品（ブロック）

既存データの `Block` / `ExplBlock`（lead, p, label, setsumon, code, cap, note, h, table, box, svg, ul, list, grid, choices）を使う（型の誤りは M0 で直す）。

### 1-3. 問題本文（QuestionBody）

```ts
type QuestionBody = {
  id: string;              // "alg-0001" / "sec-0001"
  source: "legacy" | "original"; // legacy＝既存リポジトリから取り込んだ問題、original＝新しく作った問題
  category: Category;
  subCategory: SubCategory;
  difficulty: 1 | 2 | 3;
  theme: string;
  blocks: Block[];
  optionCount: number;     // 選択肢の数（解答ボタンの数）。解答群ブロックから自動計算してよい
  status: "draft" | "verified" | "reviewed" | "published" | "discarded";
};
```

### 1-4. 正解・解説（QuestionKey）

```ts
type QuestionKey = {
  id: string;                        // QuestionBody.id と同じ
  answer: Choice;                    // "ア" 〜 "コ"
  aim: string;                       // 出題のねらい
  expl: ExplBlock[];                 // 解説
  choiceNotes: [Choice, string][];   // 全選択肢の解説
  traceTable?: {                     // アルゴリズムのトレース表（M11 で表示）
    caption: string;
    head: string[];                  // 例：["行", "i", "j", "c"]
    rows: string[][];
  };
};
```

## 2. DynamoDB のモデル（`amplify/data/resource.ts`）

### 2-1. 本人のデータの持ち方（全モデル共通）

- 本人のデータには `userId`（Cognito の `sub`、ただの文字列）を持たせ、認可は `allow.ownerDefinedIn("userId").identityClaim("sub")` で書く。
  - 理由：Amplify 標準の `owner` 項目は `"<sub>::<username>"` という形で保存されるため、Lambda が `sub` だけを書くと本人が読めなくなる。`userId` に `sub` をそのまま入れる形にそろえれば、Lambda も画面も同じ値を使える。
  - 本人に書き込みを許すモデルでも、`userId` を書き換えられないようにする（フィールド単位の認可で `userId` は読み取りのみ）。
- 1人1件のモデル（`Entitlement`、`UserSettings`、`UserStats`）は、`id` を `sub` そのものにする。

### 2-2. 一覧

| モデル | 主な項目 | 誰が読めるか | 誰が書けるか |
| --- | --- | --- | --- |
| `Question` | QuestionBody の全項目（blocks は JSON） | クライアントから直接は不可。Lambda 経由 | 投入スクリプトのみ |
| `QuestionKey` | QuestionKey の全項目 | クライアントから不可。採点系 Lambda のみ | 投入スクリプトのみ |
| `ExamSet` | `id`, `mode`（`mock` / `practice`）, `number`, `title`, `minutes`（標準の試験時間。練習は制限なしなので空）, `questionIds[]`, `isFree` | ゲスト・全ユーザー（一覧表示用。問題IDが見えても、本文・正解は権利のある人にしか返らないので問題ない） | 投入スクリプトのみ |
| `ExamSession` | `id`, `userId`, `setId`, `mode`, `startedAt`, `minutes`（選んだ試験時間。制限なしは `null`）, `deadline`（「制限なし」のときは `null`）, `answers`（JSON）, `flags`（JSON）, `current`（開いている問題の番号。再開用）, `status`（`in_progress` / `submitted`） | 本人 | **Lambda のみ**（`startSession` / `saveSession` / `submitAttempt`）。本人が `deadline` や `setId` を書き換えられないようにするため。GSI：`userId`（M6。退会で本人の分を探して消す。`examSessionsByUserId`） |
| `Attempt` | `id`, `userId`, `setId`, `mode`, `correctCount`, `total`, `score`, `durationSec`, `byCategory`（JSON）, `late`（締め切りを過ぎて届き、保存済みの解答で採点したか）, `submittedAt` | 本人 | Lambda のみ。GSI：`userId`＋`submittedAt`（M9。本人の受験を新しい順に読む。M6 の退会でも使う） |
| `AnswerHistory` | `userId`, `questionId`, `attemptId`, `mode`, `chosen`, `correct`, `timeSec`, `answeredAt`, `overcome` | 本人 | Lambda のみ。GSI：`attemptId`、`userId`＋`answeredAt` |
| `Entitlement` | `id`＝`sub`, `userId`, `stripeCustomerId`, `subscriptionId`, `subscriptionStatus`, `currentPeriodEnd`, `cancelAtPeriodEnd`, `passExpiresAt` | 本人 | Lambda のみ（`createCheckoutSession`、`stripeWebhook`、`deleteAccount`）。GSI：`stripeCustomerId`（Webhook で利用者を探すため） |
| `UserSettings` | `id`＝`sub`, `userId`, `examDate`, `fontScale` | 本人 | **Lambda のみ**（`updateMySettings`）。M9 で変更：本人が直接書ける認可ルールにすると、ほかの人の sub を `id` にした設定を先に作られ、その人が設定を作れなくなるおそれがあるため |
| `UserStats` | `id`＝`sub`, `userId`, `currentStreak`, `longestStreak`, `lastStudyDate`, `lastReportAt`, `reportDay`, `reportCount` | 本人 | Lambda のみ。`lastReportAt`・`reportDay`・`reportCount` は誤り報告の連続投稿の制限（M10。`createReport` が条件つきの書き込みで更新。同時に送られても制限を超えない） |
| `Report` | `id`, `userId`, `questionId`, `category`（`wrong_answer` / `unclear` / `typo` / `other`。GraphQL の enum に `-` が使えないため `_`。M10）, `comment`, `status`（`open` / `in_progress` / `done`）, `createdAt` | 本人（読む）、`admin` グループ（読む・変える） | 作成は Lambda `createReport`。`status` の変更は `admin` のみ（モデルの update の API を admin にだけ許す。create・delete の API は作らない。M10）。退会（`deleteAccount`）では消さずに `userId` を `"deleted"` に置き換える（05-operations.md 5章）。GSI：`userId`（M6。`reportsByUserId`） |
| `Rating` | `id`＝`${sub}#${questionId}`, `userId`, `questionId`, `score`（1〜5） | 本人、`admin` | Lambda `rateQuestion`（上書き）。GSI：`userId`（M6。退会で本人の分を探して消す。`ratingsByUserId`） |
| `StudyDiary` | `id`＝`${sub}#${date}`, `userId`, `date`（日本の日付 `YYYY-MM-DD`）, `minutes`（0〜1440。空可）, `mood`（`good` / `normal` / `hard`。空可）, `memo`（1000文字まで。空可） | 本人 | **Lambda のみ**（`saveStudyDiary`）。M15。1人1日1件（`id` に本人と日付を入れる）。本人が直接書ける認可ルールにすると、ほかの人の sub を入れた `id` を先に作られて、その人がその日の日記を書けなくなるおそれがあり、範囲の検査もサーバーで必ず通したいため（`UserSettings` と同じ理由）。GSI：`userId`＋`date`（`studyDiariesByUserIdAndDate`。1か月分を読む・退会で本人の分を探して消す） |
| `ShareCard` | `id`（推測できない値。受験ID〈ゲストはトークンの署名〉と秘密の鍵 `SHARE_TOKEN_SECRET` の HMAC。base64url の22文字。M12）, `mode`, `score`, `correctCount`, `total`, `streak`, `daysToExam`, `createdAt`, `ttl` | ゲスト含む全員。**`get` のみ**（`list` は許可しない） | Lambda `createShareCard` のみ（同じ結果は同じ `id` に上書き。2026-11-23 開発者の決定） |
| `ProcessedStripeEvent` | `eventId`, `processedAt`, `ttl` | なし | Webhook Lambda のみ |
| `PassPurchase` | `id`＝Checkout Session の ID, `userId`, `stripeCustomerId`, `paidAt`, `expiresBefore`, `expiresAfter` | なし | Webhook Lambda のみ（条件つき書き込み。3か月パックの二重延長を防ぐ。04-billing.md 4-2-1）。退会（`deleteAccount`）で本人の分を削除（購入の記録は Stripe 側に残る）。GSI：`userId`（M6。`passPurchasesByUserId`。`queryField(null)` で画面向けの検索 API は作らず、Lambda だけが使う） |
| `AifSession` | AWS AI プラクティショナー（MX-7 後半）。`id`, `userId`, `setId`（`aif-mock-01` など）, `startedAt`, `minutes`（練習は空）, `deadline`（練習は空）, `answers`（JSON。`{ 問題ID: ["A","C"] }`）, `status` | 本人 | **Lambda のみ**（`startAifSession` / `saveAifSession` / `submitAifAttempt`）。GSI：`userId`（`aifSessionsByUserId`。退会） |
| `AifAttempt` | AWS AI。`id`, `userId`, `setId`, `mode`（`mock` / `practice`）, `correctCount`, `total`, `rate`（正答率 0〜100）, `durationSec`, `byDomain`（JSON。分野別の正解数・問題数）, `late`, `submittedAt` | 本人 | Lambda のみ。GSI：`userId`＋`submittedAt`（`aifAttemptsByUserIdAndSubmittedAt`。マイページ・退会） |
| `AifAnswerHistory` | AWS AI。`id`, `userId`, `questionId`, `attemptId`（1問ずつのモードの記録にはない。2026-11-29）, `mode`（`mock` / `practice` / `single`）, `chosen`（`"A"` や `"A,C"`。未解答は項目なし）, `correct`, `answeredAt` | 本人 | Lambda のみ。GSI：`userId`＋`answeredAt`（`aifAnswerHistoriesByUserIdAndAnsweredAt`。退会）、`attemptId` |
| `SnsPostLog` | `id`＝`${platform}#${questionId}`, `platform`（`x` / `instagram`）, `questionId`, `postedAt`, `postId`, `type`（`question` / `answer`） | なし | SNS 投稿 Lambda `snsDailyPost` のみ（M1.5） |

- AWS AI の3つの表は、基本情報の表（`ExamSession`・`Attempt`・`AnswerHistory`）とは別にしている（2026-11-29 開発者の決定。基本情報のマイページなどの Lambda に手を入れずに済むため。docs/spec/10-multi-exam.md 9-7）。AWS AI の問題（問題文・正解・解説）と回の組は DB に入れず、Lambda に同梱する（`apps/fe/amplify/functions/_lib/aif-pool.json`。`apps/aif/scripts/build-sets.ts` が reviewed・published の問題だけで作る）。
- `ShareCard` には `userId` を保存しない（公開されるため）。
- 期限つきのデータ（`ShareCard` 90日、`ProcessedStripeEvent` 30日）は DynamoDB の TTL で自動削除する。
- ポイントインタイムリカバリ（PITR）は、**本番（main ブランチ）のすべてのテーブルだけ**で有効にする（M6。`amplify/backend.ts`。sandbox・dev では付けない。理由は 05-operations.md 4章）。
- 退会（`deleteAccount`）は、本人のデータのモデル（`ExamSession`・`Attempt`・`AnswerHistory`・`Entitlement`・`UserSettings`・`UserStats`・`Rating`・`PassPurchase`・`StudyDiary`〈M15〉・`AifSession`・`AifAttempt`・`AifAnswerHistory`〈MX-7 後半〉）を削除し、`Report` だけは `userId` を置き換えて残す。何件もありうるモデルは `userId` の GSI で探す（`grantReadWriteData` では GSI への Query が付かないので、各索引への `dynamodb:Query` を `backend.ts` で個別に許可。2026-11-10 開発者の了承）。

### 2-3. 「Lambda のみ」「投入スクリプトのみ」の実現方法

- クライアント向けの認可ルールを付けない（または読み取りだけにする）モデルにし、Lambda には `amplify/backend.ts` で `backend.data.resources.tables["モデル名"]` に対して `grantReadData` / `grantReadWriteData` を、**必要なテーブルだけ**付ける。テーブル名は Lambda の環境変数で渡す。
- `allow.resource(fn)` はスキーマ全体への権限になるので、細かく分けたいここでは使わない（カスタム操作のハンドラーとして登録するのは問題ない）。
- データのハンドラーで、かつテーブルを直接読み書きする関数は、`defineFunction` で `resourceGroupName: "data"` を指定する（CloudFormation の循環参照を防ぐため）。
- 投入スクリプト（`scripts/seed.ts`）がテーブル名を知れるように、`backend.addOutput` でテーブル名を `amplify_outputs.json` の `custom` に出力する。スクリプトは開発者の AWS CLI の認証情報（プロファイル `kamokub`）で DynamoDB に直接書き込む。

### 2-4. カスタム操作（Lambda で実装する API）

**原則：クライアントから問題IDの一覧を受け取って、その正解を返すことはしない。** 出題する問題はサーバーが `ExamSet` やセッションから決める。

> **2026-11-16 の変更**：有料プランをやめ、すべて無料にした。権利の確認（`shared/entitlement.ts`）は削除した。ゲストが解けるのは模擬試験の第1〜3回・練習の第1〜5回だけで（`shared/guest-access.ts` の `isGuestSet`）、`getSet`・`submitGuestAttempt` がそれ以外の回をゲストには断る。ログインユーザーはどの回も解ける。
> 1問ずつモード・解き直し・誤り報告と評価はログインユーザーなら使える。`getReview` は本人の受験ならすべて解説つき、`getMyStats` は全部の項目を返す（`premium` の項目はなくした）。
> `createCheckoutSession`・`createPortalSession` は削除した。下の表は、この変更に合わせて書き直している（有料プランがあったころの版はブランチ `paid-version`）。

| 名前 | 種類 | 誰が呼べるか | 内容 |
| --- | --- | --- | --- |
| `getSet(setId)` | query | ゲスト・ログインユーザー | セットの本文を返す。ゲストは模擬試験の第1〜3回・練習の第1〜5回だけ（`isGuestSet`。`isFree` は使わない） |
| `startSession(setId, minutes)` | mutation | ログインユーザー | セッションを作り、`deadline` をサーバーの時刻で決める |
| `saveSession(sessionId, answers, flags)` | mutation | 本人 | 途中保存。`status` が `in_progress` かつ締め切り（`deadline`＋猶予。2-7）までのみ |
| `submitAttempt(sessionId, answers?, flags?)` | mutation | 本人 | セッションの `setId` から問題を決めて採点し、結果・解説を返す。締め切り（2-7）を過ぎて届いた場合は、**拒否せず**、送られた解答は使わずに保存済みの解答で採点する。Attempt・AnswerHistory・UserStats を保存し、セッションを `submitted` にする（2回目は拒否） |
| `submitGuestAttempt(setId, answers)` | mutation | ゲスト（模擬試験の第1〜3回・練習の第1〜5回） | 採点して結果・解説を返す。保存はしない。シェア用の署名つきトークン（2-5）も返す |
| `getQuestions(filter)` | query | ログインユーザー | 1問ずつモード用。分野・細かい分野・難易度で絞り、未解答 → 前回まちがえた → 前回正解の順に、先頭の10問の本文を返す（問題の数と内訳も返す）。条件は決まった値だけ受け付ける |
| `submitSingle(questionId, chosen)` | mutation | ログインユーザー | 1問ずつモードの採点と解説。AnswerHistory・UserStats を保存 |
| `getRetryQuestions()` | query | ログインユーザー | 間違えた（`overcome` でない）問題の本文を、まちがえたのが古い順に10問返す。採点は `submitSingle`。正解すると、その問題のまちがいの記録をすべて `overcome = true` にする |
| `getDailyQuestion()` | query | ゲスト・ログインユーザー | 今日のおすすめ問題（画面での名前。2026-11-22）の本文。ログインした人は苦手分野から（2026-11-22 から全員。履歴が10問未満なら無料問題から）、ゲストは無料問題（2-6）から。採点は、無料問題ならゲストも `submitDailyQuestion`、それ以外は `submitSingle` |
| `submitDailyQuestion(questionId, chosen)` | mutation | ゲスト・ログインユーザー | 今日のおすすめ問題の、ゲストの採点と解説（記録は残さない）。サーバーが求め直した「今日か昨日の範囲の問題」以外の ID は、正解・解説を読む前に拒否（`DAILY_NOT_ACCEPTED_MESSAGE`。昨日の分は 0 時をまたいだ人のため）。ログインした人は記録を残すため `submitSingle` で採点する |
| `getReview(attemptId)` | query | 本人 | 過去の受験の解答・正解・解説（AnswerHistory の `attemptId` GSI で取得）。本人の受験なら、どれでも解説つき（2026-11-16 から。それまでは、無料会員は直近1回のみで、有料セットなら得点と正誤だけだった）。解説つきのときは、**今の正解で採点し直して**表示する（問題の正解を直したあとは、提出時の得点と違って見えることがある） |
| `getMyStats()` | query | ログインユーザー | M9 で追加。受験の履歴（新しい順）・模擬試験の得点の推移・細かい分野別と難易度別の正答率・間違えた問題（克服済みつき）。解答の記録だけでは問題の分類が分からないので、サーバーで問題の情報と合わせて集計する（2026-11-16 からは、だれにでも全部を返す） |
| `updateMySettings(examDate)` | mutation | ログインユーザー | M9 で追加。本人の受験日を保存（空なら削除）。`id` は必ずログイン情報の sub。日付は `shared/my-stats.ts` の `parseExamDate`（今日より前・2年より先・存在しない日付は断る） |
| `updateFontScale(fontScale)` | mutation | ログインユーザー | M5 で追加。本人の文字の大きさ（80〜150 の10刻み、null で削除）。中身は updateMySettings と同じ Lambda。受験日と別の API にしたのは、1つの API で両方を受け取ると、送らなかった引数も null として Lambda に届き、「消す」と区別できないため（2026-11-10 に sandbox で確認） |
| `createReport(questionId, category, comment?)` / `rateQuestion(questionId, score)` | mutation | ログインユーザー | 誤り報告・評価（M10）。報告は1分に1件・1日（日本の日付）10件まで、評価は制限なし（1問1件の上書きのため）。報告は保存のあと SES で `ADMIN_NOTICE_EMAIL` に通知（送れなくても報告は受け付ける） |
| `getMyStudyDiary(month)` | query | ログインユーザー | M15。本人の学習日記の1か月分（`month` は `YYYY-MM`。今月から、365日前を含む月まで）と、その月の日ごとの「解いた問題の数・正解の数」（`AnswerHistory` の `userId`＋`answeredAt` の索引を日本の日付の範囲で読んで求める。日記には写さない）。返り値は `{ month, entries: DiaryEntry[], daily: { date, answered, correct }[] }`（`shared/study-diary.ts`）。だれの分かは sub だけで決める |
| `saveStudyDiary(date, minutes, mood, memo)` | mutation | ログインユーザー | M15。本人のその日の日記を丸ごと置き換える（`id`＝`${sub}#${date}`）。検査は `shared/study-diary.ts` の `parseDiaryInput`（日付は今日〜365日前、時間は0〜1440の整数、気分は3つのどれか、メモは前後の空白を除いて1000文字まで）。範囲の外は何も保存せずにエラー。時間・気分・メモが全部空なら、その日の日記を消す。返り値は保存したあとの `DiaryEntry`（消したときは `null`） |
| `createShareCard(attemptId, token)` | mutation | ログインユーザー（`attemptId`。本人の受験だけ）・ゲスト（`token`＝署名つきトークン） | M12。どちらか1つを渡す。数値は**サーバーが保存済みの Attempt か、トークンの中身から**取る（クライアントが送った数値は使わない）。連続学習日数・受験日までの日数は、ログインした人だけ `UserStats`・`UserSettings` から入れる（途切れた連続日数・受験日の未設定・過ぎた受験日は空）。カードの `id` は受験ID（ゲストはトークンの署名）と秘密の鍵の HMAC で決め、**同じ結果なら同じカードを上書き**する（何回押してもカードは増えない）。そのため、はじめの案の「1人1時間10件まで」の回数の制限は置かない（2026-11-23 開発者の決定。回数を数える表が要らず、鍵を知らない人は受験ID からカードの ID を計算できない）。`ttl` は作った（上書きした）時から90日。返り値は `{ shareId, card }` |
| `startAifSession(setId)` | mutation | ログインユーザー | AWS AI（MX-7 後半）。セッションを作り、`deadline` をサーバーの時刻で決め、その回の問題文だけを返す（正解・解説は返さない）。どの回でも始められる（ゲストの範囲の決まりはログインしない人のため） |
| `saveAifSession(sessionId, answers)` | mutation | 本人 | AWS AI の途中保存。解答中で締め切り（`deadline`＋30秒）までのみ。出題していない問題・形の違う解答は捨てる |
| `submitAifAttempt(sessionId, answers?)` | mutation | 本人 | AWS AI の提出。セッションの `setId` から問題を決めて採点（複数選択は組がちょうど同じときだけ正解）。締め切りを過ぎて届いたら、送られた解答は使わず途中保存の解答で採点。`AifAttempt`・`AifAnswerHistory` と、セッションの `submitted` への書き換えを1つのトランザクションで保存（2回目は拒否）。そのあと `UserStats` の連続学習日数を更新（試験をまたいで1つ）。正解・解説を返す |
| `getAifResume(setId)` | query | ログインユーザー | AWS AI の続きから再開（2026-11-29）。その回の本人の解答中のセッションのうち、締め切り（`deadline`＋30秒）を過ぎていないいちばん新しいものの、途中の解答・終了時刻・問題文（正解なし）。なければ `null`。`AifSession` の userId の索引を使う |
| `getAifReview(attemptId)` | query | 本人 | AWS AI の過去の受験の見直し（2026-11-29）。本人の受験だけ（ほかの人の ID は「見つかりません」）。記録の解答を、今の正解で採点し直して、正解・解説と一緒に返す |
| `getAifSingle(domain?)` | query | ログインユーザー | AWS AI の1問ずつのモード（2026-11-29）。分野（1〜5。空ならすべて）の問題を、まだ解いていない → 前に間違えた → 前に正解した（古い順）の順に最大10問（問題文だけ）と、問題の数の内訳。順番は `packages/aif-core/src/single.ts` |
| `submitAifSingle(questionId, answer)` | mutation | ログインユーザー | AWS AI の1問ずつのモードの採点。決められた数を選んでいなければ断る。`AifAnswerHistory`（`mode: "single"`）と連続学習日数を保存し、正解・解説を返す |
| `getAifMyStats()` | query | ログインユーザー | AWS AI のマイページ。本人の受験の履歴（新しい順）・分野別の正答率（全受験の合計）・いちばん苦手な分野・回ごとの最高の正答率・連続学習日数（`packages/aif-core/src/my-stats.ts`） |
| `deleteAccount()` | mutation | ログインユーザー | M6 で追加。退会（05-operations.md 5章）。引数なし（消す相手はログイン情報の sub だけで決める。引数で userId を受け取ると他人を退会させる悪用ができるため）。本人のデータを削除（2026-11-16 までは、その前に Stripe の Customer に退会の印を付けて月額を即時解約していた）（`Report` は `userId` を `"deleted"` に置き換え）→ 最後に Cognito のユーザーを削除。冪等（途中で失敗しても、もう一度呼べば残りが進む）。戻り値は `{ deleted: true, deletedCounts, anonymizedReports }`（`shared/account-deletion.ts`） |

テスト必須：他人の `sessionId` / `attemptId` を指定しても何も返らない。締め切りを過ぎて送られた解答が採点に使われない。

### 2-5. ゲストの結果の扱い

- ゲストの結果（得点・正誤・解説）は `submitGuestAttempt` の戻り値をブラウザの `sessionStorage` に入れ、`/result/guest` で表示する（タブを閉じると消える。「ログインすると結果を保存できます」と案内）。
- シェア用に、得点などをサーバーの秘密鍵で署名したトークン（HMAC、有効期限1時間）を返す。`createShareCard` は署名と期限を確かめてからカードを作る。これで、作った数値の偽のカードを作れないようにする。
  - 実装（M12）：`amplify/functions/_lib/share-token.ts`。トークンは「中身（JSON を base64url にしたもの）.署名」。中身はセットID・モード・得点・正解数・問題数・期限・毎回違うランダムな値（同じ点数のゲストどうしが同じカードにならないように）。鍵は Amplify の `secret("SHARE_TOKEN_SECRET")`（`submitGuestAttempt` と `createShareCard` が同じ値を使う）。`submitGuestAttempt` の返り値に `shareToken` を足した。

### 2-6. 無料問題

- 「無料問題」＝無料の模擬試験（第1回）に含まれる20問。
- 無料の練習（第1〜3回）は、**無料問題の中からだけ**組む（有料の問題が無料セット経由で見えないようにするため）。
- 今日の1問（ゲスト・無料会員）でも、無料問題を使える。→ 2026-11-22 から、今日のおすすめ問題（ゲスト・記録が10問未満の人）の範囲は、ゲストが解ける模擬試験の第1〜3回の問題（03-features.md 6章）。
- SNS の配信には、無料問題ではなく**配信専用の問題**（`content/sns/`、ID は `sns-0001`〜）を使う（05-operations.md 6）。配信専用の問題は、問題プール・セットには入れない。

### 2-7. 解答の締め切り（時間切れの扱い）

時間切れの自動提出は、通信の遅れで `deadline` を少し過ぎてからサーバーに届く。`deadline` を過ぎた提出をすべて拒否すると、時間いっぱい解いた人の結果が失われてしまう。そこで次のようにする。

- `deadline` は `startSession` がサーバーの時刻で決める（`startedAt`＋`minutes`）。「制限なし」を選んだときは `null` にし、締め切りの確認をしない。
- **猶予**：`deadline` から30秒（`shared/session-time.ts` の定数 `SUBMIT_GRACE_SEC`）。**締め切り＝`deadline`＋猶予**。
- `saveSession`：締め切りまでは受け付ける。過ぎたら拒否する。
- `submitAttempt(sessionId, answers?, flags?)`：
  - 締め切りまでに届いた → 送られた解答で採点し、セッションにも保存する。
  - 締め切りを過ぎて届いた → **拒否はしない**。送られた解答は使わず、セッションに保存済みの解答で採点する（時間切れのあとに解答を書き換えられないようにするため）。結果画面に「時間を過ぎて届いたため、保存されていた解答で採点しました」と表示する。
  - すでに `submitted` なら拒否する（2回目の提出）。
- 画面を閉じている間に時間切れになったセッションは、再開しようとしたときに `submitAttempt` を解答なしで呼び、保存済みの解答で提出する。
- 自動提出の直前に途中保存（`saveSession`）が終わっていなくても、最後に保存された解答は残るため、失うのはその後に選んだ分だけになる。画面側は、解答を選ぶたびに途中保存する。
- `durationSec`（かかった時間）は、サーバーの時刻で「提出の時刻 − `startedAt`」を計算する。`deadline` があれば `minutes` 分を上限にする。
- 判定（締め切りを過ぎたか、どの解答で採点するか、かかった時間）は `shared/session-time.ts` の純粋な関数にし、単体テストを書く（`deadline` ちょうど、猶予ちょうど、猶予を過ぎたあと、`deadline` が `null`）。
- ゲスト（`submitGuestAttempt`）と M1 の Server Action では、時間の管理はブラウザ側で行う。無料セットで結果も保存しないため、サーバーでは締め切りを確認しない。

## 3. セットの構成ルール

| mode | 問題数 | 構成 | 制限時間 | セット数 | 無料 |
| --- | --- | --- | --- | --- | --- |
| `mock`（模擬試験） | 20 | algorithm 16（問1〜16）＋ security 4（問17〜20） | 100分 | 16 | 第1回のみ |
| `practice`（練習） | 5 | algorithm 4（問1〜4）＋ security 1（問5） | なし | 30 | 第1〜3回のみ |
| 1問ずつ | 1 | 分野・難易度を選ぶ | なし | 対象はプール全体 | なし（有料会員のみ） |

- セットは `scripts/build-sets.ts` で問題プールから組み、**固定**する（毎回ランダムにしない。成績を比べられるように）。
- 模擬試験16セットで、プール320問（algorithm 256、security 64）をちょうど1回ずつ使う。第1〜10回は200問のときに組んだもの、第11回は 2026-11-18 に足した20問だけで組んだもの（06-question-pool.md 1-2）、第12〜16回は 2026-11-21 に足した100問だけで組んだもの（06-question-pool.md 1-3）。
- 一度に2回以上を足すときは、まだ模擬試験に入っていない問題を ID の順に16問・4問ずつ区切って、前の回から順に入れる（2026-11-21 開発者の決定：各問題を企画どおりの回に）。新しい問題は1回分ずつ、難易度の配分と分類の散らばりをそろえて企画し、回の順に ID を振って作るため。スネーク配り（buildSets）で混ぜ直すと、その企画がくずれる。
- 問題を足したときは、今のセットを変えずに、まだどの模擬試験にも入っていない問題で次の回を後ろに足す（`npm run content:build-sets`。`shared/set-builder.ts` の appendMockSets）。すべてを組み直すのは、開発者が決めたときだけ（`-- --rebuild`）。すでに解いた人が、前回の得点と比べられなくならないようにするため。
- 模擬試験の難易度の平均は、全体の平均から ±0.4 まで（2026-11-18 に ±0.2 から変更。第11回は難易度3が多いため）。第1〜16回では全体の平均 2.06、第1〜10回 1.90〜1.95、第11〜16回 2.30（ずれは最大 0.24）。
- 無料の練習第1〜3回（15問）は、無料問題（模擬試験第1回の20問）からだけ組む。第4〜30回はプール全体から組む。
- 同じ練習セットの中で問題が重ならないこと、練習セット間の重なりもできるだけ少なくすること。
- 各セットの難易度の平均がそろうようにする。
- 1問ずつモードの対象は、プール全体（2026-11-08 開発者の決定。要確認事項 Q4）。練習の第4〜30回でプールの全問がどこかの練習セットに入るため、50問に絞っても「模擬試験の問題を先に見てしまう」ことは防げず、絞る理由がないため。
- 問題が200問に満たない間（M3〜M8）は、模擬試験は作れる数だけ作る（135問なら6セット）。
- これらのルールは `shared/set-builder.ts` のチェック関数で確かめ、テストする。
