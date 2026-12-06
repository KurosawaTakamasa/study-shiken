# 14 アプリ全体を AWS から Cloudflare へ移す計画（2026-12-02 作成）

> 開発者の指示（2026-12-02）：「このアプリ全体をクラウドフレアへ移行する。データベース、認証基盤含めて丸ごと移行して」。
> この文書は**計画**です。開発者が 8章の要確認事項に答え、計画を了承してから作り始めます。
> 切り替えの日までは、本番は今の AWS のまま動かします。AWS の資源を消すのは、切り替えのあとで、開発者の了承を得てからです（CLAUDE.md ルール5）。

---

## 1. 決まったこと（2026-12-02 開発者の回答）

| # | 決めたこと | 内容 |
| --- | --- | --- |
| D1 | 途中の作業 | AWS-7（CLF・SAA のサーバー側）はテストとコミットだけ（07a1b81）。AWS には出さない。採点・回の組み方などのロジック（packages/cert-core）は移行後もそのまま使う |
| D2 | 認証の移し方 | Cloudflare 側に認証を作る。**今の利用者は、初回ログインのときに Cognito でパスワードを1回確かめて、新しい認証へ移す**（利用者は何もしなくてよい）。一定の期間のあと Cognito を止める |
| D3 | 進め方 | この計画書を先に作り、了承を得てから作る |
| D4（Q1） | メール | **移す間は SES で送り続ける**。Cloudflare のメール送信が正式になってから替える（2026-12-02） |
| D5（Q2） | Cognito からの移行の期間 | **90日**。その後に移っていない人は、パスワードの再設定で入る（記録は残る） |
| D6（Q3） | 切り替えの時期 | **できしだいすぐ**。ただし、ネームサーバーの切り替えは開発者の手作業で、切り替えの直前に必ず確認を取る |
| D7（Q4） | 控え | D1 の Time Travel に加え、**毎週 R2 に書き出す** |
| D8（Q5） | 有料のころのコード（Stripe） | **今は書き直さない** |
| D9 | アカウント | Cloudflare のアカウントは開発者が作成済み（2026-12-02）。Claude Code に Cloudflare の拡張機能（cloudflare@cloudflare）を入れた |

---

## 2. 今の AWS の構成（2026-12-02 に読むだけの操作で確認）

| 部品 | 今使っているもの | 規模 |
| --- | --- | --- |
| 画面のアプリ | Next.js 16.4.6（App Router・Cache Components）。apps/fe・aif・portal・joho1・bio（公開中）、clf・saa（作成中） | Amplify Hosting のアプリ5つ（dev と main） |
| API | AppSync（Amplify Data）＋ Lambda | 関数 約36（apps/fe/amplify/functions。_lib を除く） |
| データベース | DynamoDB（Amplify のモデル22。本番の表は「…-r2cz65e7bzc6pcxcd2cawgcu2y-NONE」） | 本番の記録は**合わせて数 MB**（例：AnswerHistory 1,490件・AifAnswerHistory 1,436件・Attempt 103件・UserStats 18件。問題の表 Question・QuestionKey は各340件） |
| 認証 | Cognito ユーザープール（メール＋パスワード、確認コード、パスワードの再設定、admin のグループ）＋ ゲスト用の ID プール | 利用者 **約30人**（本番のプール。推定値） |
| メール | Amazon SES（noreply@study-shiken.com。確認コード・誤り報告の通知・投稿失敗の通知） | 少ない |
| 定期実行 | EventBridge Scheduler（毎朝 7:30 の X への自動投稿 snsDailyPost） | 1つ |
| 秘密情報 | Amplify の secret()（SSM）：X の鍵4つ・SHARE_TOKEN_SECRET・通知のメールアドレス2つ | 7つ |
| DNS | Route 53（study-shiken.com と各サブドメイン、SES の DKIM のレコード） | 1ゾーン |
| バックアップ | DynamoDB の PITR（本番のみ）、ShareCard の TTL（90日で自動削除） | |
| 動かしていないもの | Stripe（2026-11-16 に無料化。コードはブランチ paid-version） | |

ログインの要らないアプリ：joho1・bio は、記録をブラウザの中に持つ（`guest-records`・`history`）ので、サーバーの記録は使っていない。

---

## 3. 移す先（AWS → Cloudflare の対応）

| 今（AWS） | 移す先（Cloudflare） | 決め方・注意 |
| --- | --- | --- |
| Amplify Hosting（Next.js） | **Workers ＋ OpenNext の Cloudflare 用の変換**（`@opennextjs/cloudflare`）。アプリごとに Worker を1つ | 公式の説明では Next.js 16 のすべての版に対応。ただし **Cache Components（`cacheComponents`）に未解決の課題があった**（GitHub の課題 #1130）。**最初に試作で確かめる（CF-1）**。だめなら、その画面だけ `"use cache"` をやめる等の手当てを決める |
| AppSync ＋ Lambda 約36 | **API の Worker を1つ**（仮の名前 `study-shiken-api`。Hono などの小さな枠組み）。画面の Worker からは **Service Binding**（Worker どうしを、インターネットを通さずに直接つなぐしくみ）で呼ぶ | 今の「共通のバックエンド1つ」と同じ形にする。正解・解説は API の Worker の中だけに置き、ブラウザに先に送らない（ルール1は変えない）。Lambda の処理（採点・集計）は、DB の読み書きの部分だけを書き直し、ロジック（shared/・packages/*-core）はそのまま使う |
| DynamoDB | **D1**（Cloudflare の SQLite のデータベース）。本番用・dev 用・手元用（wrangler のローカル）の3つ | 表は SQL の表に作り直す（索引は SQL の INDEX）。1つの DB は 10GB まで（Workers の有料プラン）で、今は数 MB なので十分。読み書きは少量なので、有料プランの含まれる量の中に収まる見込み |
| 問題の表（Question・QuestionKey・ExamSet） | API の Worker に同梱する JSON（AWS AI・CLF・SAA と同じ形）か D1 | 案：基本情報も同梱にそろえる（投入の手順が要らなくなる）。Worker の大きさの上限に入るかを CF-1 で確かめる |
| Cognito | **Better Auth**（Workers と D1 で動く認証の道具）を API の Worker に組み込む | メール＋パスワード、確認コード（6けた）、パスワードの再設定、admin の役割。ログインの印（cookie）は `.study-shiken.com` に置き、サブドメインの間で共有する（今と同じ考え方）。パスワードの保存は Better Auth の方式（ハッシュ） |
| Cognito の ID プール（ゲスト） | なし（ゲスト用の API は「ログイン不要」の口にして、回数の制限〈Rate Limiting〉をかける） | ゲストが解ける範囲の確かめは、今と同じくサーバー側で行う（ルール2） |
| 初回ログインでの移行（D2） | ログインのとき、新しい認証にその人がいなければ、**Cognito の InitiateAuth（USER_PASSWORD_AUTH）でパスワードを確かめ**、合えば新しい認証にその人を作る | Cognito の「アプリのクライアント」で USER_PASSWORD_AUTH を許す設定が要る（**本番の設定の変更なので、実行前に確認を取る**）。利用者の ID は、今の Cognito の sub をそのまま新しい利用者の ID にする（記録の userId を書き換えずに済む） |
| SES | 案A：**Cloudflare Email Sending**（Workers から送るしくみ。**2026-12 時点でまだ試験提供〈ベータ〉**）／案B：移行の間だけ SES を API で呼ぶ／案C：外部のメール配信サービス | 要確認 Q1。確認コードが届かないとだれも登録できないので、いちばん大事なところ |
| EventBridge Scheduler | **Cron Triggers**（Worker を決まった時刻に動かすしくみ） | 毎朝 7:30（日本時間）＝ UTC 22:30 |
| SSM の秘密情報 | Worker の secret（`wrangler secret put`） | 値を入れるのは**開発者の手作業**（値をこちらは見ない・書かない） |
| Route 53 | **Cloudflare DNS**（ドメインのネームサーバーを Cloudflare に替える） | 替えるのは**開発者の手作業**。メールのレコード（DKIM・SPF・MX など）を漏れなく写す |
| PITR（バックアップ） | D1 の **Time Travel**（過去30日の好きな時点に戻せる。有料プラン） | 加えて、毎週の書き出しを残すか（要確認 Q4） |
| ShareCard の TTL | Cron で90日を過ぎた行を消す | |
| CloudWatch Logs | Workers Logs | 秘密情報・個人の情報をログに書かない決まりは同じ |
| sandbox（開発者ごとの AWS） | 手元：`wrangler dev`（ローカルの D1）。dev：Cloudflare の dev 用の Worker と D1 | 結合テストは、手元のローカル D1 に対して流せる（AWS に出さなくてよくなる） |
| Amplify の dev・main のブランチ | Workers Builds（GitHub とつなぐ）か GitHub Actions で、dev → dev 用、main → 本番 | 今の release3.sh（dev で E2E → main）と同じ流れを作り直す |

---

## 4. データベースの作り（D1）

- 今の22のモデルを、SQL の表に1つずつ写す（項目名はそのまま、JSON の項目〈answers・byDomain など〉は TEXT に JSON で入れる）。
- 主な索引：`userId`（＋`submittedAt`・`answeredAt`）、`attemptId`、Cert* は `(userId, exam)`。
- 利用者の表は Better Auth の表（user・session・account・verification）。`user.id` ＝ 今の Cognito の sub。
- 「本人の行だけ」の決まりは、SQL の `WHERE userId = ?` に、ログインの印から取り出した ID だけを入れて守る（画面から届いた ID は使わない。今の requireSub と同じ）。
- 2回目の提出を断る（今の TransactWrite の条件）は、D1 の `batch`（まとめて1回で実行。途中で失敗したら全部やめる）と `UPDATE … WHERE status = 'in_progress'` の結果の件数で守る。
- 表の作り方は、`migrations/` の SQL ファイル（`wrangler d1 migrations`）で管理する。

---

## 5. 移す順番（マイルストーン）

1回の作業は1マイルストーン以内。各マイルストーンの最後に lint・test・build（と E2E）、progress.md の更新、コミット。

| # | 名前 | やること | 完了の条件 | 開発者の手作業 |
| --- | --- | --- | --- | --- |
| CF-0 | 計画の確認 | この文書の確認、8章の答え | 1章に追記 | 決める。**Cloudflare のアカウントを作り、Workers の有料プラン（月 $5〜）にする**。API トークンを作って手元に置く（値はこちらに貼らない） |
| CF-1 | 試作（いちばん危ないところを先に） | 入口（portal）と基本情報（fe）を OpenNext で Workers にのせ、Cache Components・画像の生成（OG 画像）・サーバーアクションが動くかを、**workers.dev の仮の URL** で確かめる。Worker の大きさの上限も確かめる | 試作の結果の報告。だめなところと対処を決める | なし |
| CF-2 | データベースと API の土台 | D1 の表（migrations）、API の Worker の骨組み、Service Binding、手元の結合テストのしくみ | 手元で API の結合テストが流れる | なし |
| CF-3 | 認証 | Better Auth（登録・確認コード・ログイン・ログアウト・パスワードの再設定・メールアドレスの変更・退会・admin）、cookie の共有、初回ログインでの Cognito からの移行 | 手元で認証の結合テストが通る（移行は Cognito の sandbox のプールで確かめる） | メールの方法（Q1）の準備 |
| CF-4 | 基本情報の API | getSet・start/save/submit・1問ずつ・解き直し・マイページ・学習日記・評価・誤り報告・シェア・今日の1問 ほか | 今の結合テスト（tests/integration）を新しい API 向けに書き直して全部通る | なし |
| CF-5 | AWS 認定の API | AWS AI（aif-*）と CLF・SAA（cert-*）、入口のマイページ、退会 | 同上 | なし |
| CF-6 | 画面を新しい API へ | 5つのアプリ（＋clf・saa）の、Amplify の読み込み（generateClient・adapter-nextjs）を新しい API の呼び出しに替える | 手元の E2E がすべて通る（今の数：fe 59・aif 24・joho1 26・bio 21・portal 16） | なし |
| CF-7 | 定期実行・メール・秘密情報 | Cron（X への投稿・ShareCard の掃除）、メール、secret | dev で動く | **secret の値を入れる**（手順を渡す） |
| CF-8 | dev の環境 | dev 用の Worker と D1、GitHub とつないで dev に自動で出す。dev のサイトで E2E | dev の E2E がすべて通る | **dev のドメイン**（dev-fe.study-shiken.com など）を Cloudflare につなぐ。DNS を Cloudflare に移すのは CF-10 まで待てるので、それまでは workers.dev の URL で確かめる |
| CF-9 | 記録の移し替えの練習 | 本番の DynamoDB を**読むだけ**で書き出し → 変換 → dev の D1 に入れる → 件数と中身を照らし合わせる | 件数が全部合う。dev で、移した利用者の記録がマイページに出る | なし |
| CF-10 | 切り替え（**ここで止めて、開発者の指示を待つ**） | 手順書どおりに：お知らせ → 短い時間（目安30分）記録の書き込みを止める → 最後の書き出しと取り込み → DNS を Cloudflare に替える → 本番の E2E | 本番の E2E が通る。利用者が今までの記録でログインできる | **切り替えの日時を決める。ネームサーバーを替える**（ドメインの登録先で） |
| CF-11 | 片付け（**開発者の了承を得てから**） | 一定の期間（案：90日）後、まだ移っていない利用者への案内、Cognito を止める、AWS の資源（Amplify のアプリ・表・Lambda・SES など）を消す | 開発者の了承と、消した一覧の報告 | 了承する |

**作業中の CLF・SAA**：画面（AWS-8）は、CF-6 の形（新しい API）で作る。公開（AWS-11）は切り替えのあと。

---

## 6. 記録の移し替えと切り替えの手順（CF-9・CF-10 の考え方）

1. 本番の DynamoDB の表を Scan（読むだけ）で書き出す。書き出したファイルは個人の情報を含むので、手元の作業用の場所（Git に入れない）に置き、終わったら消す。
2. 項目を D1 の表の形に変換する（userId はそのまま）。Cognito の利用者の一覧（メールアドレス・確認済みか・admin か）も書き出し、Better Auth の user の表に「パスワードなし（初回ログインで移す）」として入れる。
3. 件数と、何件かの中身を照らし合わせる。
4. 切り替えの日は、AWS 側の書き込みを止めて（画面に「メンテナンス中」）、差分を取り直してから DNS を替える。DNS が行き渡るまでの間（数分〜数時間）は、AWS 側を読むだけで開けておく。
5. 切り替えのあと、AWS 側は一定の期間、消さずに止めておく（戻す必要が出たときのため）。

---

## 7. 費用とリスク

**費用の見込み（2026-12 の公開の情報。CF-0 で開発者が最新の料金を確かめる）**
- Workers の有料プラン：月 $5（Workers・KV・Durable Objects などを含む）。D1：読み書き・保存とも、含まれる量の中に収まる見込み。データの転送の料金はなし。
- メール：Cloudflare Email Sending は有料プランで月3,000通まで含む、という第三者の情報があるが、公式で未確認（Q1 で決める）。
- AWS：切り替えまでは今の料金が続く。移行の期間（案 90日）は Cognito だけ残る（30人規模なので無料の範囲の見込み）。

**リスクと対策**

| リスク | 対策 |
| --- | --- |
| OpenNext が Cache Components を正しく扱えない | CF-1 で最初に試す。だめなら、だれが見ても同じページは静的に作る・`"use cache"` の使い方を変える、などを開発者と決める |
| メールの送信が試験提供（ベータ）で止まる・届かない | Q1。確認コードのメールは、移行の前に dev で届くことを確かめる |
| 初回ログインの移行で、Cognito の設定を変える | USER_PASSWORD_AUTH を許すのは、本番のプールの設定の変更。実行の前に確認を取る。だめなら案：パスワードの再設定をしてもらう（30人規模なので案内もできる） |
| 本番の記録を失う | 書き出しは読むだけ。切り替えのあとも AWS は止めるだけで、一定の期間は消さない。D1 は Time Travel |
| SEO（検索の順位） | URL は変えない。サイトマップ・canonical・noindex の決まりも同じ。切り替えのあと IndexNow を送る |
| Worker の大きさの上限 | 問題の同梱のファイル（合わせて約4MB＋基本情報）が入るかを CF-1 で確かめる。入らなければ D1 か R2（Cloudflare の保存場所）に置く |

---

## 8. 要確認事項（開発者に決めてほしいこと）

| # | 質問 | おすすめ |
| --- | --- | --- |
| Q1 | メールの送り方：A Cloudflare Email Sending（ベータ）／B 移行の間だけ SES を使い続け、Email Sending が正式になってから替える／C 外部のメール配信サービス | **B**（いちばん大事な確認コードを、実績のある SES で送り続ける。完全に AWS をやめるのは少し遅れる） |
| Q2 | Cognito に残す期間（初回ログインでの移行を受け付ける期間）と、その後まだ移っていない人の扱い | **90日**。その後はパスワードの再設定で入ってもらう（記録は残る） |
| Q3 | 切り替えの時期 | CF-9 が終わってから、利用の少ない時間帯（例：平日の深夜） |
| Q4 | D1 の Time Travel（30日）に加えて、毎週の書き出しを別の場所（R2）に残すか | 残す（費用はほぼかからない） |
| Q5 | 有料にしていたころのコード（ブランチ paid-version の Stripe）も、Cloudflare 向けに書き直しておくか | 今はしない（また有料にするときに書き直す） |

---

## 9. 確かめた資料（2026-12-02）

- OpenNext の Cloudflare 用の説明：https://opennext.js.org/cloudflare （Next.js 16 に対応、proxy.ts は試験的）
- 同 GitHub の課題（Next.js 16.3 の対応状況。cacheComponents の課題 #1130 など）：https://github.com/opennextjs/opennextjs-cloudflare/issues/1300
- D1 の上限：https://developers.cloudflare.com/d1/platform/limits/ ／ 料金：https://developers.cloudflare.com/d1/platform/pricing/
- Workers の料金：https://developers.cloudflare.com/workers/about/pricing
- Email Sending（ベータ）：https://developers.cloudflare.com/email-service/ ・ https://developers.cloudflare.com/changelog/post/2026-04-16-email-sending-public-beta/
- Better Auth（D1 で使う）：https://better-auth.com/docs/guides/supabase-migration-guide.md （ほかの認証からの移し方の例）

---

## 10. CF-1（試作）の結果（2026-12-02。ブランチ cloudflare）

道具：`@opennextjs/cloudflare` 1.20.19・`wrangler` 4.170.0・Next.js 16.4.6。手元の Cloudflare の環境（`opennextjs-cloudflare preview`。workerd）で確かめた。Cloudflare にはまだ何も出していない。

| 項目 | 結果 | このあとの扱い |
| --- | --- | --- |
| vinext と OpenNext | vinext は PPR に対応していない・Cache Components は一部だけ（vinext 自身の説明）。OpenNext を使う | 決定 |
| 作り置きの保存場所 | 指定しないと、Cache Components のページがすべて止まった。**R2（`r2IncrementalCache`）を指定**したら動いた | 各アプリで R2 を使う（本番用の入れ物は CF-8 で作る） |
| 入口（portal） | **E2E 30件がすべて通った**（Cache Components あり・ログイン・マイページを含む） | |
| 基本情報（fe） | **E2E 216件が通り、15件が失敗**。失敗は、結果・マイページ・下見（preview）・シェア・今日の1問の画像 | 下の「ディスクを読む処理」を直せば通る見込み |
| ディスクを読む処理 | **Worker にはディスクがない**。`readFileSync`・`readFile` で、問題・正解・セット・フォントを、動いている最中に読む処理が失敗する（ビルドのときに作るページでは動く）。`og-image.tsx` のフォントは試作で「画像を作るときに読む」形に直した | **CF-8 で直した**（計画書の18章）。以前の案：CF-4〜6 で、**ビルドのときにプログラムへ取り込む形（import）か、API の Worker から読む形に変える**。対象：apps/fe の src/lib/questions.ts・question-keys.ts・sets.ts・og-image.tsx・share-image.tsx・sns-image.tsx ほか、ほかのアプリの同じ処理 |
| Cache Components | ページは表示されるが、記事などで React #419（流し込む部分をブラウザ側で作り直す）が出る。OpenNext の未解決の課題 #1369・直す作業 #1318（未取り込み） | **当面は使い続ける**（表示も動きも正しい）。ディスクの処理を直したあとに、残る #419 を確かめる。困る画面があれば、Cache Components を切る（`"use cache"` は全体で3か所だけなので、切る手間は小さい） |
| proxy.ts | 「Node.js のミドルウェアは試験的な対応」と注意が出る。E2E では動いている | 様子を見る |
| プログラムの大きさ | 基本情報 4.1MB・入口 2.4MB（圧縮後。有料プランの上限は 10MB） | 問題なし |

---

## 11. CF-2（データベースと API の土台）の結果（2026-12-02。ブランチ cloudflare）

作ったもの：`apps/api`（npm workspaces の名前は `api`。Worker の名前は `study-shiken-api`）。

| 項目 | 決めたこと・結果 |
| --- | --- |
| 表（D1） | `apps/api/migrations/0001_init.sql`。今のモデルから **16の表**（基本情報3・設定と連続日数と日記3・報告と評価とシェアと SNS 4・AWS AI 3・CLF と SAA 3）。表と項目の名前は今のモデルと同じ（CF-9 で名前を読みかえずに移せる）。真偽値は 0・1、JSON は TEXT（`json_valid` で確かめる）、決まった値は CHECK、1人1日・1人1問は UNIQUE。`wrangler d1 migrations apply --local` で 33の命令が通った |
| 写さなかったモデル | **Question・QuestionKey・ExamSet**：基本情報の問題も、AWS AI・CLF・SAA と同じく API の Worker に同梱する（CF-4）。**Entitlement・ProcessedStripeEvent・PassPurchase**：有料のころの表で今は使っていない（D8）。利用者の表は CF-3 で Better Auth の表として足す |
| API の形 | Hono。**`POST /v1/<操作の名前>`**（引数も結果も JSON）。操作の名前は今の AppSync と同じにして、CF-6 で画面の呼び出しを1対1で置きかえる。`GET /health` は動作の確認だけ |
| 外からの口 | `workers_dev: false`。インターネットからは直接呼べず、画面の Worker から **Service Binding（`env.API`）でだけ**呼ぶ。入口・基本情報の wrangler.jsonc に `API` のつなぎ目を足した。手元で2つの Worker を同時に動かし、つなぎ目越しに呼べることを確かめた |
| ログインの確認 | どのリクエストでも最初に「呼んだ人」を割り出し（`identify`）、ログインが必要な操作は `userIdOf(c)` で ID を取り出す（ログインしていなければ 401）。本人の ID はこれでしか取れない。割り出す関数は `createApp` に渡す形で、本番は今は「だれもログインしていない扱い」（CF-3 で Better Auth に替える）、テストは見出し `x-test-user` を使う（テストのファイルの中だけ） |
| エラー | 画面に見せてよいもの（入力の誤り・401 など）は `ApiError` で文言を返す。それ以外は中身（SQL・表の名前）を返さず 500。shared の確かめる関数（parseExamDate など）が投げた文言は `userInput()` で 400 に直す |
| 共通のロジック | `apps/fe/shared/` と `packages/*-core` を、今の Lambda と同じく相対の import でそのまま使う（wrangler がまとめる。まとめた大きさは 68KB・圧縮後 18KB） |
| 見本として移した操作 | `getMySettings`・`updateMySettings`・`updateFontScale`（設定）と、連続学習日数の読み書き（`src/lib/streak.ts`。DynamoDB の条件つき書き込みを、`INSERT … ON CONFLICT DO UPDATE … WHERE` と変わった行の数で置きかえた） |
| 結合テスト | `cd apps/api && npm run test`。wrangler の `getPlatformProxy` で手元に本物の D1（SQLite）を作り、migrations を流してから API を呼ぶ。**24件が通った（約2秒。AWS の sandbox が要らない）**。Workers 用の Vitest の拡張（`@cloudflare/vitest-pool-workers`）は Vitest 4 までの対応で、このリポジトリの Vitest 5 では使えないため、この形にした |

このあと：CF-3（Better Auth・初回ログインでの Cognito からの移行）。そのあと、CF-4・CF-5 の操作の移し替えを、この見本（`src/routes/settings.ts`・`tests/settings.test.ts`）の形で手分けして進める。

---

## 12. CF-3（認証）の結果（2026-12-02。ブランチ cloudflare）

道具：`better-auth` 1.7.29（D1 にそのまま対応）・`aws4fetch` 1.0.20（SES を呼ぶときの AWS の署名）。

| 項目 | 決めたこと・結果 |
| --- | --- |
| 表 | `migrations/0002_auth.sql`：user・session・account・verification・rateLimit。SQL は Better Auth 自身に作らせた（`npx tsx scripts/print-auth-schema.ts`）。「1人に同じ方法のログインは1つ」の UNIQUE を足した |
| できること | 登録 → 6けたの確認コード（10分・5回まちがえたら無効・表にはハッシュで保存）→ そのままログイン、ログイン・ログアウト、パスワードの再設定（確認コード。ほかの端末のログインを切る）、パスワードの変更、メールアドレスの変更（新しいアドレスに届く確認コード）、退会（`/v1/deleteAccount`）、管理者（user.role = "admin"。本文から書きかえられない） |
| 入口 | API の Worker の `/auth/*`（Better Auth）。画面の Worker が `/api/auth/*` をここへ取り次ぐ形にする（CF-6）。使わない入口（確認コードだけのログイン・リンクでのメールアドレスの変更・Better Auth の退会）は止めた |
| パスワードの決まり | **今の Cognito と同じ**（8文字以上・英大文字・英小文字・数字・記号。2026-12-02 に読むだけの操作で確認）。Better Auth は長さしか見ないので、残りはフックで確かめる |
| ログインの印 | cookie の名前は `study-shiken.session_token`。本番は `.study-shiken.com` で共有（`COOKIE_DOMAIN`）。期限30日（1日ごとに延長） |
| 安全のための設定 | ほかのサイトからの書き込みの要求を断る（`TRUSTED_ORIGINS`。テストでも働くよう明示）。回数の制限（ログインは1分に10回・確認コードの送信は1分に3回など。記録は D1。送り元は `cf-connecting-ip`）。統計の送信（テレメトリー）は切る |
| **Cognito から移す（D2）** | ログインの前に、パスワードの記録がない人だけ、**今の Cognito で確かめて**、合えば ID＝Cognito の sub で移す（admin のグループなら管理者）。2回目からは Cognito に問い合わせない。表の ID と sub が食い違うときは移さない。まだ移っていない人がパスワードを忘れても、確認コードの再設定で入れる |
| **Cognito の設定は変えない** | 今のアプリのクライアントは SRP（パスワードを送らずに確かめる方式）だけを許している（3つのプールとも）。設定を変えずに済むよう、**API の側で SRP の手順を組んだ**（`src/lib/cognito-srp.ts`）。ブラウザの Amplify の計算と、同じ入力で鍵・署名が一致することをテストで確かめた |
| メール | SES（v2 の SendEmail を署名つきの fetch で呼ぶ）。文面は今の Cognito のものを元にした。手元の開発だけ `MAIL_MODE=log`（送らずにログに出す。見本は `apps/api/dev.vars.example`） |
| 設定の値 | 本番の値（`AUTH_BASE_URL`・`TRUSTED_ORIGINS`・`COOKIE_DOMAIN`・`MAIL_MODE`）は wrangler.jsonc の vars。秘密（`BETTER_AUTH_SECRET`・SES の鍵）は wrangler secret（CF-7 で開発者が入れる）。Cognito のプールとクライアントの ID・移す期間の最後の日（`LEGACY_MIGRATION_UNTIL`）は切り替えの日が決まったら足す（それまでは移す処理は動かない） |
| テスト | 結合テスト **56件**（ログインの通し・Cognito から移す・SRP・退会・回数の制限・ほかのサイトからの要求）。手元の Workers の実行環境（wrangler dev）でも、登録 → 確認コード → ログイン → 本人の設定の保存 が通った（ログインは約0.07秒） |
| 大きさ | まとめた Worker は 1.9MB・圧縮後 363KB（上限 10MB） |

残っていること（このあとのマイルストーンで）：
- **本物の Cognito での SRP の確かめ**：パスワードを知っている本物の利用者が要る。dev の環境（CF-8・CF-9）で、開発者の利用者で1回ログインして確かめる
- **SES の鍵**：SES で送るだけの権限の IAM の利用者と鍵を作る（IAM の変更なので、CF-7 で確認を取ってから）
- 画面（ログイン・登録・パスワードの再設定・アカウントの設定）を Amplify の部品から、この API を呼ぶ形に作り直す（CF-6）

---

## 13. コマンドは cf に（2026-12-02 開発者の指示）

> 開発者の指示（2026-12-02）：「なおコマンドは今後 wrangler ではなく cf で」。

| 項目 | 決めたこと・結果 |
| --- | --- |
| API（apps/api） | `cf migrate` で **wrangler.jsonc を cloudflare.config.ts に移し、wrangler.jsonc は消した**。組み立ては Cloudflare の Vite の拡張（`@cloudflare/vite-plugin` 2.0 rc・`vite.config.ts`）。cf 1.0.0-rc.7 は、wrangler で組み立てる方式だと API のフォルダの node_modules しか探さず、このリポジトリ（道具を一番上にまとめて入れる npm workspaces）では wrangler を見つけられないため |
| 手元と本番の値 | `cloudflare.config.ts` の `defineConfig(({ mode }) => …)` で切りかえる。`cf dev` は development（localhost・メールはログに出す）、`cf deploy` は production。`.dev.vars` には秘密の値（`BETTER_AUTH_SECRET` など）だけを書く（cf は .dev.vars で秘密ではない値を上書きしないため） |
| よく使うコマンド | 手元で動かす `cd apps/api && npm run dev`（＝ `cf dev`）。手元の表を作る `npm run db:migrate:local`（＝ `cf d1 migrations apply <手元の仮の ID> --local`。cf は D1 の名前ではなく ID を求める）。出すときの下見 `cf deploy --dry-run`。秘密の値を入れる `cf workers secrets update <名前> --worker study-shiken-api`（開発者の手作業） |
| テスト | wrangler の getPlatformProxy（wrangler.jsonc を読む）をやめ、Miniflare で D1 を作る形にした。56件が通る |
| 確かめたこと | `cf dev` で 登録 → 確認コード → ログイン → 設定の保存 が通る。`cf deploy --dry-run` で本番の値（`https://study-shiken.com`・`MAIL_MODE=ses` など）になっていることを確かめた（まとめた Worker は 1.7MB・圧縮後 376KB） |
| 画面の Worker（portal・fe など） | **当面は wrangler.jsonc のまま**。OpenNext（Next.js を Workers で動かす道具）が中で wrangler を使い、wrangler.jsonc を読むため。cf で扱えるかは、CF-6・CF-8 で OpenNext の対応を確かめてから決める |
| 手元の D1 の ID | cloudflare.config.ts に手元だけの仮の ID を書いている。本番用・dev 用の D1 を作る CF-8 で本物の ID に替える |

---

## 14. CF-4（基本情報の API）の結果（2026-12-02。ブランチ cloudflare）

| 項目 | 決めたこと・結果 |
| --- | --- |
| 問題の置き場所 | 基本情報の問題・正解・セットを **API の Worker に同梱**（`apps/api/src/content/fe-pool.json`。340問・47セット）。作り直しは `cd apps/api && npm run content:build-fe-pool`。中身は今の投入と同じ `planSeed(…, "production")` で決める（**reviewed・published だけ**。ルール6）。作り直し忘れ・本番に出せない問題の混入・本文への正解の混入は、テスト `tests/fe-pool.test.ts` が知らせる |
| 読む部品 | `src/lib/fe-content.ts`（同梱から読む。今の `_lib/db.ts` と同じ名前の関数）・`src/lib/fe-records.ts`（本人のセッション・受験・解答の記録を D1 で読む。どれも `WHERE userId = ?` で本人だけ）・`src/lib/db.ts` の `insertRow`（条件つきで行を足す）・`src/lib/share-token.ts`（Lambda から移した。計算は同じなので、今の鍵を secret に入れれば今までのカードの ID がそのまま使える） |
| 2回目の提出を断る | DynamoDB の TransactWrite ＋ 条件の置きかえ。D1 の batch（1つのトランザクション）の中に「セッションが本人のもので解答中なら受験の結果を足す」→「その結果があれば問題ごとの記録を足す」→「提出済みにする」の順に並べ、足されたかを `meta.changes` で確かめる。「読んだあと、書く前に別の提出が済んだ」状態をわざと作るテストで、条件が効いていることを確かめた |
| 移した操作（26） | 解答：getSet・startSession・saveSession・submitAttempt・submitGuestAttempt。1問ずつ：getQuestions・submitSingle・getRetryQuestions・getDailyQuestion・submitDailyQuestion。マイページ：getReview・getMyStats。学習日記：getMyStudyDiary・saveStudyDiary。報告と評価：createReport・rateQuestion。シェア：createShareCard |
| 新しく足した操作 | 画面が今 AppSync のモデルを直接読み書きしているものの置きかえ：getUserSession・findInProgressSession・listMyAttempts・getMyStreak・listMyRatings・getShareCard（だれでも。表示の項目だけ・期限切れは null）、管理者だけの listReports・updateReportStatus・listRatings |
| 足した操作（2026-12-06） | 解いている途中の回の一覧（数だけ）：listInProgressSessions（基本情報）・listAifInProgress・listCertInProgress。入口は getPortalOverview の inProgress（apps/api/src/lib/in-progress.ts） |
| 今の Lambda との違い | エラーに状態番号を付けた（文言は同じ。見つからない 404・提出済み 409・入力の誤り 400・ゲストが使えない回や今日の問題でないもの 403・回数の制限 429）。JSON の項目は文字列ではなく JSON の値で受け取り・返す（文字列で届いても受け付ける。CF-6 までの互換）。1問ずつの「記録を足す」と「克服済みにする」を1つの batch にした |
| 新しい設定の値 | 秘密：`SHARE_TOKEN_SECRET`（今の Amplify と同じ値を入れる）・`ADMIN_NOTICE_EMAIL`（誤り報告のお知らせ先）。設定：`FE_ORIGIN`。管理者へのメールは、応答のあとに送る（`c.var.sendMailSafely`。送れなくても報告は成功） |
| テスト | 結合テスト **258件**（基本情報の操作ごとの6つのファイル。今の `apps/fe/tests/integration` の確かめを移し、正解が採点前に返らない・他人の記録を読めない／変えられない・同時の提出を足した）。6組に分け、組ごとに書く人と確かめる人を別にした |
| 大きさ | まとめた Worker は 3.7MB・**圧縮後 816KB**（上限 10MB） |

CF-6 で気をつけること：
- ゲストが解けない回は 403。画面は今、文言で見分けているので困らないが、401（ログインが切れた）とは分けて扱う
- getUserSession・getShareCard は、ない・他人のものを 200 の null で返す（今の画面の関数に合わせた）
- 学習日記の読み込みの操作の名前は `getMyStudyDiary`（今の AppSync と同じ名前）
- listMyRatings はゲストに 401。画面はゲストのときは呼ばない

CF-7・CF-9 で気をつけること：
- 期限を過ぎた ShareCard を消す定期実行（索引 shareCardsByTtl はある）
- 学習日記の id は `<userId>#<日付>` にそろえて移す（UNIQUE(userId, date) とぶつからないように）
- 管理画面の一覧（listReports・listRatings）はページ分けをしていない。件数が増えたら分ける

---

## 15. CF-5（AWS 認定と入口の API）の結果（2026-12-02。ブランチ cloudflare）

| 項目 | 決めたこと・結果 |
| --- | --- |
| 問題の置き場所 | AWS AI・CLF・SAA の同梱ファイル（`aif-pool.json`・`clf-pool.json`・`saa-pool.json`）を `apps/fe/amplify/functions/_lib` から **`apps/api/src/content`** へ移した。作るスクリプト（`apps/aif` の `content:build-sets`、`cert-core` の `sets:build`）の書き出し先も直した。**今の Lambda もそこから読む**形にしたので、AWS の動きは変わらない（移行が済んで amplify を消すとき、ファイルは残る） |
| 読む部品 | `src/lib/aif.ts`・`src/lib/cert.ts`（問題を探す関数は今と同じ。記録を読む関数は D1 に。CLF・SAA は `WHERE exam = ?` でも絞る） |
| 移した操作（17） | AWS AI：startAifSession・saveAifSession・submitAifAttempt・getAifResume・getAifReview・getAifSingle・submitAifSingle・getAifMyStats。CLF・SAA：同じ8つの Cert 版。入口：getPortalOverview |
| 今の Lambda との違い | 状態番号を付けた（CF-4 と同じ）。途中保存で answers を省くと 400（今は AppSync の必須の引数で断っていた。省いたまま通すと途中の解答が空で上書きされるため）。**saveCertSession・submitCertAttempt も exam を必ず受け取る**（セッションの試験と違えば 404。これを呼ぶ画面はまだない）。入口のリンクの URL は設定の値（`FE_ORIGIN`・`AIF_ORIGIN`・`CLF_ORIGIN`・`SAA_ORIGIN`）から |
| テスト | 結合テスト **337件**（AWS AI 22・CLF/SAA 41・入口 16 を足した）。2回目の提出・「読んだあと書く前に別の提出が済んだ」・他人の記録・試験の取り違え（基本情報↔AWS AI、CLF↔SAA）を確かめた |
| 大きさ | まとめた Worker は 7.0MB・**圧縮後 1.5MB**（有料プランの上限 10MB・無料 3MB） |

気をつけること：
- 65問の模擬試験の提出は、1つの batch に約67の文が入る。手元の D1 では通るが、本物の D1 でも dev（CF-8）で一度確かめる
- apps/api には ESLint の設定がまだない（CF-8 で CI を作るときに足す）

---

## 16. CF-6（画面を新しい API へ）の結果（2026-12-02。ブランチ cloudflare）

| 項目 | 決めたこと・結果 |
| --- | --- |
| 呼び方 | ブラウザは、いま開いているサイトの **`/api/v1/<操作>`・`/api/auth/<入口>`** を呼ぶ。各アプリの `src/app/api/[...path]/route.ts` が `packages/ui/src/api/proxy.ts` の `proxyToApi` で API の Worker へ取り次ぐ（Cloudflare の上は Service Binding の `env.API`、手元の開発は `API_ORIGIN`＝`http://localhost:8787`）。取り次ぐのはこの2つの道と、決まった見出しだけ |
| 共通の部品（packages/ui） | `api/client.ts`（`callApi`）・`api/auth-client.ts`（登録・確認コード・ログイン・再設定・パスワードとメールアドレスの変更・ログアウト。エラーは日本語）・`api/use-auth-status.ts`（ログイン状態。各アプリの `use-auth-status.ts` はこれの再エクスポート）・`api/server.ts`（サーバーから「だれでも同じ答え」の操作を呼ぶ）・**`AuthScreen.tsx`（共通のログイン画面。Amplify UI をやめた）**・`testing/local-user.ts`（E2E のテスト用の利用者） |
| つなぎ替えたアプリ | 基本情報（`api.ts`・シェアのカード・退会・ログイン）・入口（マイページ・アカウントの設定・ログイン）・AWS AI（`aif-backend.ts`・ログイン）。3つとも src の中の Amplify の読み込みは0件。Amplify の cookie を共有する部品（`auth-cookie.ts`）は消した（API の `COOKIE_DOMAIN` が受け持つ） |
| 安全 | ログインのあとの戻り先は `safeNextPath`（"//"・"\\"・タブや改行を含むものも断る。前より厳しい）。ログイン状態の確かめ（`/get-session`）は回数の制限から外した（読むだけ。学校のように1つの IP の後ろに大勢いても、ゲストに見えないように） |
| テスト | 単体：API 337・共通部品 44・基本情報 984・入口 55・AWS AI 136。**E2E：基本情報 231・入口 29・AWS AI 34 がすべて通過**（どれも1件は、もとから飛ばす「本番の形」の PWA）。手元の API（cf dev）に対して流す。playwright.config の webServer の先頭で API を起動する |
| E2E の利用者 | `ensureLocalUser` が API で登録し、動いている cf dev の中で SQL を流して「確認済み」にする（`localSql`。値は文字列で渡す決まり）。**`cf d1 raw --local` は使わない**（動いている cf dev と同じ SQLite を別のプロセスが開き、手元の D1 が壊れた） |
| 手元の環境 | **Dropbox の同期が、手元の D1 の SQLite を壊した**（WAL を競合コピーの名前に変える）。`apps/api/.cloudflare`・各アプリの `.wrangler`・`.open-next`・`.next`・`test-results` に、同期から外す印（`com.apple.fileprovider.ignore#P`）を付けた。cf dev のポートは 8787 に固定 |

残っていること：
- 新規登録・確認コード・パスワードの再設定の画面の流れは、E2E ではログインの道しか通していない（確認コードをテストから読めないため）。dev（CF-8）で、開発者が手で1回通す
- `amplify.yml` の入口・AWS AI の `ampx generate outputs` の行は、画面がもう amplify_outputs.json を読まないので要らない（本番の main は AWS のままなので、切り替え〈CF-10〉のときに Amplify の設定ごと片付ける）
- `apps/fe` の package.json の Amplify の依存・`amplify/`・`tests/integration` は、移行が済むまで残す（CF-11）
- プライバシーポリシーの AWS の記述（開発者が CF-10 で直す）
- AWS AI を Workers に載せるとき（CF-8）、`@opennextjs/cloudflare` を依存に足す

---

## 17. CF-7（定期実行・メール・秘密情報）の結果（2026-12-02。ブランチ cloudflare）

| 項目 | 決めたこと・結果 |
| --- | --- |
| 定期実行 | API の Worker の **Cron Trigger**（`cloudflare.config.ts` の `triggers`。時刻は UTC）。`"30 22 * * *"`＝日本の 7:30 に X へ「今日の1問」、`"0 18 * * *"`＝日本の 3:00 に期限を過ぎたシェアのカードを消す（DynamoDB の TTL の代わり）。振り分けは `src/scheduled/index.ts` |
| X への投稿 | 今の Lambda `snsDailyPost` を `src/scheduled/sns-daily-post.ts` に移した（手順は今と同じ `shared/sns.ts` の `runDailyPost`。X の署名 `oauth1.ts`・呼び出し `x-client.ts` も移した）。「これから投稿する」の記録は `INSERT … ON CONFLICT DO NOTHING` の足された行の数で取り合う（同時に2つ動いても投稿は1回）。**`SNS_POST_ENABLED` は切り替え（CF-10）の日まで `"false"`**（今の AWS も毎朝投稿しているので、二重にならないように） |
| メール | 定期実行の知らせも、ログインの確認コードと同じ送り方（`MAIL_MODE`。本番は SES） |
| 確かめたこと | 結合テスト **349件**（投稿・2回めは投稿しない・同時に2つ・失敗したら記録を消して知らせる・予定のない日・カードの片付け）。手元の cf dev で、2つの時刻の定期実行を呼んで動くことを確かめた |

### 開発者にお願いする手作業（dev・本番の Worker を作る CF-8 のときにまとめて）

秘密の値は、**値をコマンドの引数（`--text`）に書かずに**、聞かれたところに貼って入れます（シェルの履歴に残さないため）。
`cd apps/api && npx cf workers secrets update <名前> --worker study-shiken-api`（dev は CF-8 で決める dev の Worker の名前）

| 名前 | 値 |
| --- | --- |
| `BETTER_AUTH_SECRET` | 新しく作るでたらめな文字列（32文字以上。例：`openssl rand -base64 48` の結果）。dev と本番で別の値 |
| `SES_ACCESS_KEY_ID`・`SES_SECRET_ACCESS_KEY` | SES で送るだけの IAM の利用者の鍵（下） |
| `SHARE_TOKEN_SECRET` | **今の Amplify の secret と同じ値**（違うと、今までのシェアのリンクが開けなくなる） |
| `ADMIN_NOTICE_EMAIL` | 今の Amplify の secret と同じ（誤り報告・投稿の失敗の知らせ先） |
| `X_API_KEY`・`X_API_SECRET`・`X_ACCESS_TOKEN`・`X_ACCESS_TOKEN_SECRET` | 今の Amplify の secret と同じ（本番だけでよい） |

**SES の鍵（IAM の変更なので、作る前に確認を取る。CLAUDE.md ルール5）**：AWS のコンソールで IAM の利用者（例：`study-shiken-ses-sender`）を作り、許可は「`ses:SendEmail`・`ses:SendRawEmail` を、送信元のドメインの ID（`arn:aws:ses:ap-northeast-1:<アカウント>:identity/study-shiken.com`）にだけ」とするインラインのポリシー1つにする。**送信元のドメインに既定の設定セット（`my-first-configuration-set`）が付いているので、その設定セット（`arn:aws:ses:ap-northeast-1:<アカウント>:configuration-set/my-first-configuration-set`）も Resource に入れる**（入れないと AccessDeniedException。2026-12-02 に見つかった）。鍵は `bash apps/api/scripts/migrate/put-ses-key.sh` で本番と dev に入れる。アクセスキーを1つ作り、上の2つの secret に入れる。鍵はどこにも保存しない（なくしたら作り直す）。

---

## 18. CF-8（dev の環境）の結果（2026-12-02。ブランチ cloudflare）

| 項目 | 決めたこと・結果 |
| --- | --- |
| 作ったもの（dev） | D1 `study-shiken-dev`（表は migrations で作った）、R2 `study-shiken-{fe,portal,aif}-cache-dev`、Worker `study-shiken-api-dev`（外の URL なし・定期実行2つ）・`study-shiken-{portal,fe,aif}-dev`（workers.dev の URL）。本番の DNS・データには触っていない。R2 は開発者が管理画面で有効にした |
| 出し方 | API：`cd apps/api && DEV_WORKERS_DEV=<アカウントの workers.dev の名前> npm run deploy:dev`（＝ `cf deploy --mode dev`）。画面：`cd apps/<アプリ> && DEV_WORKERS_DEV=… npm run deploy:dev`（OpenNext。wrangler.jsonc の `env.dev`）。workers.dev の名前に個人の名前が入るので、**リポジトリには書かず環境変数で渡す** |
| dev の秘密の値 | ログインの印の鍵とシェアの鍵は、dev 用のでたらめな値をその場で作って入れた（だれも見ていない。値を書いたファイルはすぐ消した）。SES・X・管理者のメールアドレスは空。dev のメールは、SES の鍵を入れるまで送らずにログに出す（`cloudflare.config.ts` の `DEV_MAIL_MODE`） |
| Workers で動かすための直し | **動いている最中にディスクを読む処理**を直した：セットは JSON の import（基本情報は分類だけの `question-summaries.generated.json`。`npm run content:build-summaries`。`content:build-sets` でも作り直される）、AWS AI の問題は API と同じ `aif-pool.json` を import（server-only）、OG・シェア・X の画像のフォントは `public/og-fonts/` に置き、Workers では `env.ASSETS` から取り出す（取り込むと Worker が大きくなりすぎるため）。基本情報の正解・解説のファイルは、組み立ての結果に入らないよう追跡から外した |
| テスト | **dev の E2E：入口 30・AWS AI 35・基本情報 226（7件は dev では飛ばす /preview など）がすべて通過**（同時に流すとログインの回数の制限に当たるので、1つずつ流す。最後の通しで当たった2件は、単独で流し直して通過）。手元の E2E・単体テスト（基本情報 987・入口 55・AWS AI 136・API 349）・型・lint も通過 |
| E2E を dev に当てる | `E2E_BASE_URL=<dev の画面の URL> E2E_D1_ID=<dev の D1 の ID> npx playwright test --workers=1`。テスト用の利用者は dev の画面から登録し、dev の D1 に `cf d1 raw` で「確認済み」を入れる（`packages/ui/src/testing/local-user.ts`）。Cloudflare には `cf-connecting-ip` を付けて送らない（Error 1000 で断られる） |
| Worker の大きさ（圧縮後） | 基本情報 約3.6MB・AWS AI 約3.2MB・入口 約2.3MB・API 約1.6MB。**無料プランの上限 3MB を超えるものがあるので、有料プラン（10MB）が要る**（契約済み） |

残っていること・気をつけること：
- ~~ログインの回数の制限（同じ送り元から1分に10回）~~ → 2026-12-02 に開発者が **1分に60回** に決めた（`src/auth/index.ts` の `SIGN_IN_PER_MINUTE`。dev に出した）。新規登録は1分に30回（同じ日に 5 → 30。確認コードの送り直し・再設定は3回のまま）
- 作り置きの OG 画像を Workers の上で作り直す道は確かめていない（出し直せば新しくなる）。OpenNext の Node.js の Proxy（基本情報・AWS AI の proxy.ts）は「試験的」。OpenNext を上げたら、知らない回が 404 になるかを確かめる
- dev で、新規登録 → 確認コード → パスワードの再設定 を開発者が手で1回通す（確認コードは、SES の鍵を入れるまでは Worker のログに出る）
- CI（GitHub と連携して dev に自動で出す）は、まだ作っていない

---

## 19. CF-9（記録の移し替えの練習）の結果（2026-12-02。ブランチ cloudflare）

| 項目 | 決めたこと・結果 |
| --- | --- |
| 本番の見分け方 | 表の名前は `<モデル>-<API の ID>-NONE`。AppSync の API の目印（`amplify:branch-name`）で、本番（main）の ID を確かめた。Cognito は main の目印のついたプール（`ap-northeast-1_c5rBn0GwW`。アプリクライアントは SRP を許している）。sandbox・dev のプールと取り違えない |
| 書き出し | `cd apps/api && npm run migrate:export -- --api-id <本番の ID> --user-pool-id <本番のプール> --out <リポジトリの外のフォルダ>`。AWS には読む操作（Scan・ListUsers・ListUsersInGroup・ListTables）だけ。書き出し先がリポジトリの中なら断る。CLF・SAA の表（Cert*）は AWS にないので0件 |
| 変換 | `scripts/migrate/lib/transform.ts`（テスト `tests/migrate-transform.test.ts` 9件）。真偽値は 0・1、JSON は文字列、日時の穴は別の日時で埋める、学習日記の id は `<userId>#<日付>`。D1 にない項目は捨てて数える（今回0件）。利用者は Cognito の sub を id にして「パスワードなし」で入れる。UNCONFIRMED と、重なるメールアドレスは移さない |
| 読み込み | `npm run migrate:load -- --in <フォルダ> --d1-id <D1 の ID> [--reset] [--dry-run]`。記録は INSERT OR REPLACE、利用者は「同じ id なら書きかえ」（REPLACE だと、移った人のパスワードの記録が cascade で消えるため）。何回流しても重ならない。dev 以外の D1 には `--production` が要る |
| 照らし合わせ | 件数（表ごと・移した利用者）と、**全部の行・全部の項目の中身**を比べる |
| 結果（dev の D1） | 本番から書き出した ExamSession 17・Attempt 14・AnswerHistory 524・UserSettings 2・UserStats 5・Rating 1・ShareCard 29・SnsPostLog 18・AifAnswerHistory 81・利用者 7（ほかは0件）が、**件数・中身ともすべて一致**。2回めに流しても重ならないことも確かめた。持ち主のいない記録は0件 |
| dev のログイン | dev の API に、本番の Cognito の値（`COGNITO_USER_POOL_ID`・`COGNITO_CLIENT_ID`。秘密ではない）と `LEGACY_MIGRATION_UNTIL=2027-03-02` を入れた。Cognito にはパスワードの確かめを頼むだけで、設定も利用者も変えない。架空のアドレスでは「違います」（401）が返ることを確かめた |
| 個人の情報 | 書き出したファイルは作業用の場所（Git・Dropbox の外。持ち主だけが読める）に置き、練習が終わったら消す |

残っていること：
- **開発者が、自分の本番のメールアドレスとパスワードで dev の入口にログイン**し、Cognito から移ること（本物の SRP）と、基本情報・AWS AI のマイページに自分の記録が出ることを確かめる
- 切り替えの日（CF-10）は、AWS 側の書き込みを止めてから、本番の D1 に同じ手順（`--production`）で流す

---

## 20. CF-10（切り替え）の手順書（2026-12-02 に開発者の指示「切り替えを進めて」で開始）

**考え方：DNS の引っ越しと、サイトの切り替えを分ける。**
1. まず DNS の置き場所だけを Route 53 から Cloudflare に移す。Cloudflare のゾーンには Route 53 の記録をそのまま写してある（全31件。サイトは「DNS だけ」で今の CloudFront〈Amplify〉を指す）。**ネームサーバーを替えても、サイトもメールも今の AWS のまま動く。**
2. ゾーンが有効になったら、サイトを1つずつ Worker の独自ドメイン（Custom Domain）につなぎ替える。Cloudflare の中だけの変更なので、数秒で切り替わり、戻すのも記録を CloudFront に戻すだけ。

### 準備（利用者に影響しない）

| # | 作業 | 担当 | 状態 |
| --- | --- | --- | --- |
| P1 | 本番の D1 `study-shiken`（`03a1a2d5-…`）を作り、表を作る（migrations） | Claude | 済 |
| P2 | 本番・dev の R2（`study-shiken-{fe,portal,aif,joho1,bio}-cache`・joho1/bio の `-dev`） | Claude | 済 |
| P3 | Cloudflare に study-shiken.com のゾーン（保留の状態）を作り、Route 53 の記録を写す。Cloudflare のネームサーバーが AWS と同じ行き先を答えることを確かめた。DNSSEC は無効（そのまま替えてよい） | Claude | 済 |
| P4 | joho1・bio を Workers に載せる（dev で確かめる）。問題は `content:build-sets` が作るまとめのファイル（pool.json）を import、OG 画像のフォントは `public/og-fonts` と ASSETS。joho1 は知らない回などを proxy.ts で 404 に。dev の E2E は joho1 26・bio 21 が通過 | Claude | 済 |
| P5 | **（済）ネームサーバーを替える**：AWS のコンソール → Route 53 → 登録済みドメイン → study-shiken.com → ネームサーバーを編集 → `lucy.ns.cloudflare.com`・`rohin.ns.cloudflare.com` の2つだけにする | **開発者** | |
| P6 | **本番の API を出す**：`cd apps/api && npx tsx scripts/migrate/deploy-production.ts --first`（今の Amplify の secret を SSM から読み、ログインの印の鍵を作って、値を見せずに渡す。SES の鍵がなければ仮の値） | **開発者**（秘密の値をほかに見せないため） | 済 |
| P7 | **SES の鍵**（17章）を作り、`npx cf workers secrets update SES_ACCESS_KEY_ID --worker study-shiken-api`（`SES_SECRET_ACCESS_KEY` も）で入れる。値は `--text` で渡すので、ターミナルで `read -s V` で読んでから渡す | **開発者** | 済（1回めは中身が空で入り、2回めは設定セットの許可が足りなかった。直して、dev から送信できることを確かめた） |
| P8 | 本番の画面の Worker（入口・基本情報・AWS AI・joho1・bio）を出す（独自ドメインはまだつながない。切り替えまでは workers.dev の仮の URL で確かめる） | Claude（P6 のあと） | 済（5つとも、トップ・サイトマップ・OG 画像・本番の API〈回の読み込み〉を確かめた） |
| P9 | dev で、本番のメールアドレスとパスワードでログインし、記録が出るかを見る（CF-9） | **開発者** | ログインできた（本物の Cognito の SRP で確かめ、パスワードの記録が作られた。記録は解答 48・受験 3・AWS AI 81 が本人のもの） |
| P10 | プライバシーポリシーの AWS の記述を直す | Claude（開発者の指示） | 済（委託先を Cloudflare と AWS〈メールの送信〉に。Cognito は 2027-03-02 までの移行の確認だけ） |

### 切り替え（P5 のゾーンが有効〈active〉になり、P6〜P9 が済んだあと。目安30分）

1. 本番の記録を書き出して、本番の D1 に入れる：`npm run migrate:export -- --api-id 2ttpzhpgirdvxc6eczcg5kwpxy --user-pool-id ap-northeast-1_c5rBn0GwW --out <外のフォルダ>` → `npm run migrate:load -- --in <フォルダ> --d1-id 03a1a2d5-8f5b-495f-bb0f-541f3b11203f --production`（件数・中身の照らし合わせまで）
2. サイトを Worker につなぎ替える（study-shiken.com・www・fe・aif・joho1・bio）。それぞれ、写した CNAME を消して、Worker の独自ドメインを足す
3. もう一度 1 を流す（つなぎ替えの数分の間に AWS 側に書かれた記録を拾う。何回流しても重ならない）
4. X の投稿：開発者が AWS のコンソールで EventBridge Scheduler の毎朝の投稿のスケジュールを「無効」にする → `SNS_POST_ENABLED` を本番だけ `"true"` にして API を出し直す
5. 本番で確かめる：各サイトが開く・ログイン（Cognito から移る）・マイページの記録・模擬試験の提出・シェアの画像・sitemap
6. 戻し方：つないだ独自ドメインを外し、写しておいた CNAME（CloudFront）を足し直す。AWS は何も変えていないので、そのまま元に戻る

### 切り替えのあと
- 今のログイン（Amplify の cookie）は使えないので、利用者は1回ログインし直す（そのときに Cognito から移る）
- dev-*.study-shiken.com（Amplify の dev）は、CF-11 まで今のまま
- Amplify の main に push すると、Amplify も組み立て直す（害はない）。止めるのは CF-11

### 切り替えの結果（2026-12-02 の夜。開発者の指示「切り替えて下さい」）

| 項目 | 結果 |
| --- | --- |
| 記録 | 切り替えの前とあとに2回、本番の DynamoDB と Cognito を書き出して本番の D1 に入れた。2回とも件数・中身がすべて一致（つなぎ替えの間の新しい書き込みはなかった） |
| URL | study-shiken.com・www（入口の Worker が study-shiken.com へ 308 で転送）・fe・aif・joho1・bio を Worker の独自ドメインにつないだ。本番の workers.dev の仮の URL は閉じた（`workers_dev: false`） |
| 確かめ | 5サイトのトップ・ログイン画面・プライバシー・ログイン状態・回の読み込み・サイトマップ・OG 画像・404、X に投稿する問題の画像（Workers の上で作れる） |
| X の投稿 | AWS の本番のスケジュールを無効にしてから、本番の `SNS_POST_ENABLED` を `"true"` に。2026-12-03 の朝から Cloudflare が投稿する |
| つまずき | ① dev・本番の SES の鍵が空で入り、ログインが 500 に → 鍵がなくてもメール以外は動くように直し、`scripts/migrate/put-ses-key.sh` で入れ直した。② IAM の許可に SES の設定セットが足りなかった（17章を直した）。③ Amplify のアプリを消したら Route 53 のサイトの記録も消え、古いネームサーバーを覚えている人に CloudFront の 403 が出た → Route 53 にも Cloudflare を指す A・AAAA を入れた（ネームサーバーの TTL が2日なので、**Route 53 のゾーンは 2026-12-04 以降に消す**） |

### AWS の片付け（2026-12-02。開発者の指示「削除して下さい」）

| 消したもの | 残したもの（理由） |
| --- | --- |
| Amplify のアプリ：入口・AWS AI・情報Ⅰ・高校生物 | 基本情報の Amplify アプリの main と本番のバックエンド（Cognito を含む組。2027-03-02 まで。自動の組み立ては止めた。URL のつなぎは外した） |
| 基本情報のアプリの dev のブランチと dev のバックエンド、sandbox のバックエンド（Cognito・表・Lambda・S3 ごと） | SES・送信用の IAM の利用者・ドメインの登録（ずっと使う） |
| sandbox の秘密の値（SSM）9件、Cloudflare の DNS の古い記録15件（dev-* と証明書の確認用） | Route 53 のゾーン（2026-12-04 以降に消す） |
| | このサイトと関係のないもの（`2026_ymg_fe` のアプリ、ほかの S3、CDK の共通の準備） |

費用の見直し（2026-12-02。開発者が Cost Explorer の結果を見せ、消すものを選んだ）：入口の Amplify アプリが作った WAF（月 約5ドル。アプリを消したあとも残っていた）を消した。試験サイトとは別のもの（止めてあった EC2 3台とそのディスク、固定 IP 4つ、余ったディスク 8GB、RDS の控え）も、開発者が選んで消した。IAM Identity Center の KMS の鍵（AWS へのログインに使う）とドメインの登録は残す。

追加の片付け（2026-12-02。開発者の指示「AWS 上の不要なリソースを全て削除して」。ルートユーザーで確認）：
- 消えた資源のあとに残っていた CloudWatch Logs のロググループ 97個（消した Amplify アプリ・基本情報の dev と sandbox・有料プランのころの Lambda〈Stripe・パスの期限の通知〉のもの）を消した。今ある Lambda と基本情報の Amplify アプリのものは残した。
- 試験サイトとは別のもので、開発者が中身を見て選んだもの：S3 8つ（`ymg-video-ray2`・`ymg-video-screens-app`・`ymg-youtube-polly`・`myprofile2025-oyama`・`myprofile2026ymg`・`oharamyprofileymg2026`・`ymg-uchilog-sample`・`uchilog-deploy`）、CloudFront 2つ（スマホ画面アプリのもの、agct1116.net〈もとの S3 はすでになかった〉）とスマホ画面アプリの OAC、ロググループ `udemy-flowlogs`。
- 残したもの：基本情報の本番のバックエンド（2027-03-02 まで）、Route 53 のゾーン（2026-12-04 以降に消す）、SES・ses-sender・ドメインの登録、`2026_ymg_fe` のアプリと S3（`2026-fe-test`・`ymg-2026-fe-cbt-demo`）、CDK の共通の準備。

### SEO の確認と直し（2026-12-02）

| 問題 | 直し方 | 状態 |
| --- | --- | --- |
| dev のサイトが検索に載る（robots.txt が Allow、noindex なし） | `deploy:dev` が `NEXT_PUBLIC_SITE_ENV=dev` を入れ、そのときだけ robots.txt を `Disallow: /`（sitemap なし）に、`next.config.ts` の headers で全ページに `X-Robots-Tag: noindex, nofollow`（5アプリ）。本番の組み立ては変わらない。dev 用の E2E（`tests/e2e/dev-site.spec.ts`。aif 以外）と、本番向けの「noindex がない」確かめを dev では飛ばす印 | コード済み。dev の fe・bio に出した |
| 存在しない回などが 200（ソフト 404） | fe：`src/proxy.ts` で `/sets/<ID>`・`/q/<ID>`・`/share/<形の違う ID>` を、bio：新しい `src/proxy.ts` で `/sets/<ID>`・`/words/<slug>`・`/words/chapter/<番号>`（画像も）を、ページを作る前に 404 へ回す（aif・joho1 と同じ考え方。正解の入ったファイルは読まない）。単体テストと E2E を足した | コード済み |
| トップの応答が遅い（TTFB 0.6〜1.5秒） | 測ると、温まった Worker では約0.15秒、遅いのは Worker の起動（別の拠点・新しい isolate）のとき。OpenNext の regional cache（R2 の前に各拠点の Cache API）を portal・fe・joho1・bio の `open-next.config.ts` に入れた（置くものは R2 と同じ作り置きだけなので、人ごとのデータが混ざる危険は増えない）。`enableCacheInterception` は PPR（Cache Components）と使えないので入れない | コード済み。効果は未計測 |

**事故（2026-12-02）**：`wrangler.jsonc` の `env.dev` に `routes` がなく、本番の独自ドメインを引き継いでいたため、`deploy:dev` で **fe.study-shiken.com と bio.study-shiken.com が dev の Worker に付け替えられた**（dev の API・D1 につながり、robots が Disallow に）。portal・joho1・aif の dev には出していない。再発を防ぐため、portal・fe・joho1・bio の `env.dev` に `"routes": []` を足した（aif は担当外のため未対応。**aif の `deploy:dev` は、`"routes": []` を足すまで実行しないこと**）。本番の Worker にドメインを戻すには、各アプリで `npx wrangler triggers deploy`（今の本番の版のまま routes だけを出し直す）か、`npm run deploy`（新しい版を出す）が要る。

---

## 21. CI（GitHub Actions）（2026-12-02。ブランチ cloudflare）

Amplify の自動の組み立てを止めたので、その代わりに GitHub Actions でテストと出し方を自動にする。**ブランチ cloudflare を main・dev に取り込むまでは動かない**（取り込むかどうか・いつかは開発者が決める）。

### 作ったもの

| ファイル | いつ動くか | すること |
| --- | --- | --- |
| `.github/workflows/test.yml`（テスト） | pull request・main と dev 以外への push・deploy.yml から呼ばれたとき・手で | 変わったアプリだけ：API は 型チェック・lint・テスト、画面（入口・基本情報・AWS AI・情報Ⅰ・生物）は lint・テスト（基本情報・情報Ⅰ・生物は `content:check` も）。画面は matrix で並行 |
| `.github/workflows/deploy.yml`（出す） | **main に push → 本番**、**dev に push → dev**、手で（Actions のタブの Run workflow。全部を出す） | ① テスト（test.yml を呼ぶ）→ ② Environment（本番は `production`、dev は `dev`）に入る → ③ API：`cf d1 migrations apply <D1 の ID>` のあと `cf deploy --mode production`（dev は `--mode dev`）→ ④ 画面：matrix で並行。本番は `opennextjs-cloudflare build` と `deploy`、dev は各アプリの `npm run deploy:dev` |
| `apps/api/eslint.config.mjs` ほか | — | API に ESLint を足した（`npm run lint`。@eslint/js と typescript-eslint の recommended。日本語のコメント・文字列の中の全角の空白だけは許す）。今のコードで指摘0件 |

- **絞り込みの決まり**（test.yml の `changes`）：`package.json`・`package-lock.json`・`.node-version`・`.github/`・`packages/`・`apps/api/src/content/` が変わったら全部。`apps/api/` は API、`apps/fe/` は基本情報と API（API が `apps/fe/shared`・`content` を読むため）、`apps/<アプリ>/` はそのアプリ。`docs/` などだけなら何も流さない。push の比べる相手は「push する前の先頭」なので、**出すのに失敗したアプリは、次の push で変更がなければ出し直されない**。そのときは手で動かす（全部を出す）。
- **同時に出さない**：`concurrency` の group を `deploy-<ブランチ>` にした。出している途中のものは止めず、あとのものは待つ。
- **承認**：2026-12-02 の決定で、本番も承認なし（(3) の 4）。あとで承認を挟むなら、Environment の job（②）で1回だけ求める（API と画面の job ごとに求めると何回も押すことになるため）。
- 出す job では、パッケージの取り置き（cache）を使わない（取り置きに悪いものを混ぜられると本番に出るため。テストの job だけ使う）。
- 秘密の値は、それを使う手順（step）の env にだけ渡す。GitHub はログに出た秘密の値を `***` に置きかえる。
- CLF・SAA（`apps/clf`・`apps/saa`）ができたら、test.yml の `ALL_APPS` と、`case` の中の全部のアプリの並び、アプリごとの行（`apps/clf/*) add clf ;;`）に足す。deploy.yml は一覧を受け取るだけなので直さなくてよい。**出す前に、wrangler.jsonc の `env.dev` に `"routes": []` があることを確かめる**（20章の事故の再発防止。CI が dev に出すたびに本番のドメインを奪うことになる）。

### 開発者の手作業

#### (1) Cloudflare の API トークンを作る

管理画面 → 右上の人のアイコン → **My Profile → API Tokens → Create Token → Custom token（Get started）**。

| 種類      | 権限                          | 何に使うか                                                                          |
| ------- | --------------------------- | ------------------------------------------------------------------------------ |
| Account | **Workers Scripts：Edit**    | Worker を出す（API・画面）。独自ドメインのつなぎ（`routes` の `custom_domain`）も、この権限で動く（API の公式の説明） |
| Account | **D1：Edit**                 | `cf d1 migrations apply`（表の変更）                                                 |
| Account | **Workers R2 Storage：Edit** | OpenNext が作り置きのページを R2 に入れる                                                    |
| Account | **Account Settings：Read**   | cf・wrangler がアカウントの情報を読む                                                       |
| Zone    | **Workers Routes：Edit**     | wrangler が出すときに、ゾーンの Worker のルートを読み書きする                                        |
| Zone    | **Zone：Read**               | `study-shiken.com` のゾーンの ID を名前から引く                                            |

- **Account Resources**：Include → このサイトのアカウントだけ。**Zone Resources**：Include → Specific zone → `study-shiken.com` だけ。
- 「Edit Cloudflare Workers」のひな形（Workers Scripts・KV・R2・Tail・Workers Routes）から始めてもよいが、そのときは KV と Tail を外し、D1：Edit と Zone：Read を足す。
- Client IP Address Filtering は付けない（GitHub のランナーの IP は毎回変わる）。TTL（期限）は付けてよい（切れたら作り直して (2) を入れ直す）。
- 作ると、トークンが**1回だけ**表示される。どこにも保存せず、すぐ (2) で GitHub に入れる（なくしたら作り直す）。
- 権限が足りないと、出す job が `Authentication error [code: 10000]` などで止まる。そのときは、止まった命令と足りない権限を見て足す（User の権限〈User Details：Read・Memberships：Read〉を求められたら足す）。

#### (2) GitHub に入れる

GitHub のリポジトリ → **Settings → Secrets and variables → Actions**。

| 置き場所 | 名前 | 値 |
| --- | --- | --- |
| Secrets（Repository secrets） | `CLOUDFLARE_API_TOKEN` | (1) のトークン |
| Secrets（Repository secrets） | `CLOUDFLARE_ACCOUNT_ID` | Cloudflare の管理画面の Workers & Pages の右側、または URL の `dash.cloudflare.com/<ここ>/` |
| Variables（Repository variables） | `DEV_WORKERS_DEV` | 手元の deploy:dev で使っている値（`<アカウントの workers.dev の名前>`）。**リポジトリのファイルには書かない**（個人の名前が入るため） |

- Secrets は、入れたあとは GitHub でも中身を見られない。Variables は見られる（秘密ではない値の置き場所）。
- Secrets を Environment の中（Environment secrets）ではなく Repository に置くのは、承認を求める job（②）と出す job（③④）を分けたため（③④は Environment に入らないので、Environment secrets は読めない）。

#### (3) Environment を作る（承認を求めるなら）

**Settings → Environments → New environment**。

1. `production` を作る。**Required reviewers** に自分を入れる（main に push すると、テストのあと「承認を待つ」で止まり、Actions の画面の **Review deployments → Approve and deploy** で先に進む）。**Deployment branches and tags** を「Selected branches」にして `main` だけにする。
2. `dev` を作る（承認なし。Deployment branches を `dev` だけに）。作らなくても、初めて動いたときに GitHub が自動で作る。
3. **注意（GitHub の公式で確かめた。2026-12-02）**：このリポジトリは**非公開**。非公開のリポジトリでは、**Required reviewers は GitHub Enterprise でないと使えない**（Free・Pro・Team は公開のリポジトリだけ）。Deployment branches は Pro・Team 以上。Free のままなら、Environment は「出した記録」が残るだけで、承認なしで本番に出る。承認を求めたいときの道は次のどれか（開発者が決める）：
   - (a) そのまま（main に入れたら、テストが通れば本番に出る。main に入れること自体を「承認」とみなす）
   - (b) 本番だけ「手で動かしたときだけ出す」にする（deploy.yml の `on.push.branches` から `main` を外す。出すときは Actions のタブ → 出す → Run workflow で main を選ぶ）
   - (c) リポジトリを公開にする（問題の正解・解説のファイルが Git に入っていないかなどを先に確かめる必要がある）
4. **決定（2026-12-02 開発者）：(a) そのまま**。main に push したら、テストが通れば承認なしで本番に出す。Environment の `production` には Required reviewers を付けない（作るなら Deployment branches だけ。作らなくても初めて動いたときに GitHub が作る）。

#### (4) main・dev に取り込む

1. 先に (1)〜(3) を済ませる（済ませずに取り込むと、出す job が「トークンがない」で止まる。止まるだけで何も壊れない）。
2. ブランチ cloudflare を **dev** に取り込んで push → dev に出ることを確かめる（Actions のタブで、テスト → 出す先（dev）→ API → 画面 が緑になる。dev の URL を開く）。
3. cloudflare を **main** に取り込んで push → （承認を付けたなら承認して）本番に出ることを確かめる。
4. GitHub の **Settings → Branches** で、main に「テストが通らないと取り込めない」（Require status checks to pass）を付けると、壊れたものが main に入りにくくなる（任意。非公開のリポジトリでは Pro 以上が要る）。
5. 手元からの `npx cf deploy`・`opennextjs-cloudflare deploy` も今までどおり使える（CI と同時に出すと順番が前後するので、CI に任せたあとは手元から出さない）。

### 取り込みの記録（2026-12-03）

- 開発者が Secrets・Variables を入れた。初めは API トークンの権限が足りず、D1 の表の変更で `[7403]` で止まった → 開発者が (1) の表のとおりに直して通った。
- 基本情報の `next build` が、`tests/integration/`（AWS の古い結合テスト。Git に入れない `amplify_outputs.json` を読む）の型チェックで止まった → `apps/fe/tsconfig.json` の `exclude` に足した（2500329）。
- dev：run 47043811345 で成功。main：開発者の了承を得て cloudflare を早送りで取り込み、run 47045045226 で本番の API と画面5つを出した。本番の URL はすべて開く（www は study-shiken.com への 308）。

### 手元で確かめたこと（2026-12-02）

- actionlint 1.7.12：2つのワークフローとも指摘なし。
- 絞り込みのシェル：仮のリポジトリで、docs だけ・fe・portal と bio・api・`apps/api/src/content`・packages・ワークフロー・新しいブランチ・手で動かす、の場合に、意図どおりのアプリが選ばれることを確かめた。
- `npm ci`：package.json とロックファイルだけを写した場所で通った（約50秒。Amplify のパッケージが残っていても通る）。
- 各ジョブの命令（手元の作業ツリーで、1つずつ）：

| ジョブ | 命令 | 結果 |
| --- | --- | --- |
| API | `npm run typecheck`・`npm run lint`・`npm run test` | 通過（テスト 364件） |
| API を出す | `cf d1 migrations apply <本番の D1> --mode production --dry-run`、`cf deploy --mode production --dry-run`、`cf deploy --mode dev --dry-run`（DEV_WORKERS_DEV は仮の値） | 通過（本番は `SNS_POST_ENABLED="true"`・独自ドメインの値、dev は `"false"` になることを見た） |
| 画面 | 5アプリの `npm run lint`・`npm run test` | 通過（入口 55・基本情報 990・AWS AI 136・情報Ⅰ 128・生物 100） |
| 画面 | `content:check`（基本情報・情報Ⅰ・生物） | 通過 |
| 画面を出す | 入口で `opennextjs-cloudflare build` | 通過（`.open-next/worker.js` ができた。ほかのアプリは時間がかかるので試していない） |

- **本番にも dev にも出していない。push もしていない。**
- 気づいたこと：作業の途中で、別の担当が `apps/saa` を作りかけていて（`apps/clf` と同じ名前の package.json）、npm が「同じ名前のワークスペースが2つ」で止まった。CI でも、名前が重なったまま push すると、すべての job が npm の段階で止まる。なお、ロックファイルにはすでに `apps/clf`・`packages/cert-ui` が入っているが、この2つのフォルダがなくても `npm ci` は通ることを確かめた（そのぶんを飛ばして入れる）。
