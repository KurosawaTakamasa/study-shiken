---
name: kamokub-cert-question-author
description: AWS 認定 クラウドプラクティショナー（CLF-C02）・ソリューションアーキテクト アソシエイト（SAA-C03）の問題（apps/clf・apps/saa の content、ID は clf-0001〜・saa-0001〜）と、G検定の問題（apps/gk の content、ID は gk-0001〜。「G検定」の節）・Python 3 エンジニア認定実践試験の問題（apps/pyj の content、ID は pyj-0001〜。いちばん下の節）を作る・直すときに使う。10問ずつのバッチで draft を作り、形式チェックを通すまで。作った問題を解いて確かめる作業には使わない（kamokub-cert-question-verify を別のセッションで使う）。基本情報（kamokub-question-author）と AWS AI（apps/aif）の問題には使わない。
---

# kamokub-cert-question-author：AWS 認定（CLF・SAA）の問題を作る手順

計画は `docs/spec/13-aws-clf-saa.md`（特に 1章の開発者の決定・2章の範囲・2-8 の表・5章の作り方）。**作る前に必ず読む。**

## 最初に読むもの（毎バッチ）

1. `docs/spec/13-aws-clf-saa.md` の 1章（開発者の決定）・2-3〜2-8・5-2〜5-6
2. 傾向メモ（**自分の言葉でまとめたもの。これだけを使う**）
   - CLF：`docs/research/aws-trends/clf-c02-trends-2026-12-01.md`（とくに **第8節** 長さ・状況設定の定石・問いの型・合図の言葉）
   - SAA：`docs/research/aws-trends/saa-c03-trends-2026-12-01.md`（とくに **第11節** 長さ・状況設定の定石・合図の言葉・誤りの選択肢の4つの作り方。あわせて CLF のメモ）
3. 2-8 の表（提供終了・新規受付なし）を **公式で見直す**。バッチの最初に、保守・終了予定・提供終了の一覧（2-0 の表の URL）を開き、表とずれていたら表と `packages/cert-content/src/services.ts` を直してから作る。
4. 試験の改訂の発表（2-1 の手順）：作っている間は月に1回、Coming soon と認定のページを見る。新しい版が出ていれば作業を止めて報告する（開発者の決定：新しい版に合わせる）。

## 絶対に守ること

- **他者の問題を写さない。** 開発者から渡された市販の模擬試験は「傾向の分析だけ」に使う（開発者の指示）。元の資料は開かない・探さない。問題文・選択肢・解説・**場面の組み合わせ**（どんな会社が、どんな構成で、何に困っているか）を、市販の問題集・他社のサイト・AWS の本番の問題から借りない。場面は自分で作る。
- **公式の試験ガイドの範囲内だけ。** 範囲外のサービス（2-4・2-6・2-7 の下の行）は正解にしない。誤りの選択肢に使うときも、範囲内の知識だけで誤りと分かるようにする。
- **2-8 の表のサービスを正解にしない。** 「出題しない」ものは問題文にも選択肢にも書かない。誤りの選択肢に使うときも、「今は使えないから誤り」を根拠にしない（範囲内のほかの理由で誤りと分かるように）。試験ガイドの一覧に残っていても同じ（例：SAA の Snow Family・Elastic Transcoder、CLF の Migration Hub・Application Discovery Service・WorkSpaces Secure Browser）。
  - サポートプランは **今のプラン**（ベーシック・Business Support+・Enterprise Support・Unified Operations）だけ。Developer・Business・Enterprise On-Ramp は出さない。
  - Amazon Q は作るときに提供状況を確かめ、使えるものだけ（Q Business・Q Developer の IDE プラグインは正解にしない）。VMware Cloud on AWS は確かめられるまで出さない。
  - S3 を CloudFront からだけ読ませる → OAC（OAI は正解にしない）。EFS の突発的なアクセス → バーストスループットを正解にしない。オフラインのデータ移行は今使えるもの（DataSync など）で作る。
- **数値・提供状況・既定の動きは、作るたびに公式の文書で確かめる。** 耐久性・取り出し時間・割引率・上限・SLA・料金・「作成後に変えられるか」など。確かめた日と URL を key の `factCheck` に残す（`docs.aws.amazon.com`・`aws.amazon.com` などの公式だけ。まとめ記事や問題集は出典にしない）。**確かめられないことは、その知識に頼らない問題にする。**
- **実在の会社名・人名を使わない**（「ある会社」「A社」など）。ドメインや IP アドレスは例示用のもの（`example.com`、`203.0.113.0/24`・`198.51.100.0/24`・`192.0.2.0/24`）を使う。
- **造語の選択肢を使わない**（実在するサービス・機能だけ）。「すべて選ぶ」は使わない。複数選択は「2つ選ぶ」まで。否定形（正しくないもの）はごく少数。
- **1問1論点。問題文の条件だけで正解が1つに決まる**ように書く。条件しだいで答えが変わる問題にしない。

## 書き方の定石

### CLF（傾向メモ 第8節）
- 問題文は **1〜3文・50〜150字**：「ある会社は／あなたは」＋やりたいこと → 要件1つ（コスト最適・運用の手間を最小・高可用性・低レイテンシー・監査）→ 問い。
- 選択肢は **サービス名か40字までの文**。択一は4つ、複数選択は5つ。
- 問いの型：名前と役割 約5割・対比 約2割・概念（クラウドの利点・Well-Architected・CAF・責任共有）約2割・料金とサポートの事実 約1割・複数選択 約1割。
- 合図の言葉（例：誰がいつ API を → CloudTrail、見積もり → Pricing Calculator、監査報告書 → Artifact、中断してよい → スポット）を1つ入れて答えを決める。
- CAF の6つの観点・Well-Architected の6本の柱と設計原則・責任共有モデル（サービスの種類ごと）・サポートプラン（今のプラン）を必ず扱う。

### SAA（傾向メモ 第11節）
- 問題文は **2〜5文・150〜300字（400字を超えない）**。この順に並べる：**主語と業種 → 今の構成 → 出来事・困りごと → 要件と最優先の制約 → 問い**。
- **最優先の制約を必ず書く**（運用の手間を最小に・最もコスト効率よく・ダウンタイムなし・最小権限・RPO/RTO の数値・既存の構成を大きく変えない・インターネットを通さない）。問いの1文でもう一度言う。
- 選択肢は **構成の文で40〜90字、長さをそろえる**（正解だけ長くしない）。誤りの選択肢は4つの作り方で：**① 正解と1点だけ違う ② 動くが過剰 ③ 要件の一部しか満たさない ④ 役割の取り違え**。提供終了の古い方法を誤りの種類にしない。
- **読み取りの問題**（ポリシーの JSON・CloudFormation の一部・CIDR・計算）は body の `code` に入れる（`{ "lang": "json" | "yaml" | "text", "text": "…", "caption": "…" }`。15行前後まで）。各模擬試験の回に JSON のポリシーを読む問題を1〜2問。
- 新しめの題材（AI サービス・データ連携・コンテナ・Identity Center）と、2-7 の「題材に足す」を必ず入れる。
- 3〜4割は基本の型、5割は状況＋制約の構成選択、1割強は読み取り（難易度：basic 35%・advanced 65%）。

### 共通
- 句読点は問題文・選択肢・解説とも「，」「。」（「、」は形式チェックでエラー・警告になる）。
- サービス名は試験ガイドの表記（「Amazon SageMaker AI」など）。問題文で初めて出るときは正式な名前。
  - 例外：試験ガイドのあとで名前が変わったものは今の公式の名前にし、解説で「試験ガイドでは〇〇の名前で出てくる」と一言そえる。Quick は 2026-11 に「AWS Quick」「AWS Quick Sight」へ改名（試験ガイドでは Amazon Quick Sight・Amazon Quick）。Cost and Usage Report は今の名前の「AWS Data Exports の CUR 2.0」を使う。
- 解説（key）は AWS AI と同じ形：`explanation`（1つの文章）、`expl`（部品の並び：`p`・`h`・`ul`・`table`・`point`・`flow`・`nest`・`code`。表は「選択肢・判定・理由」で全選択肢を並べる）、`choiceNotes`（**すべての選択肢**について1文）。正解の理由は CLF 2〜3文・SAA 3〜5文。長い補足は書かない（記事に回す）。

## ファイルの置き場所と形

```
apps/clf/content/questions/body/clf-0001.json   … 問題文（画面に送ってよいもの）
apps/clf/content/questions/key/clf-0001.json    … 正解・解説・factCheck（サーバーだけが読む）
apps/clf/content/batches/clf-b01.json           … バッチ { "name": "clf-b01", "questionIds": [...] }
（SAA は apps/saa/… に同じ形。saa-0001・saa-b01）
```

- 型は `packages/cert-core/src/types.ts`（`QuestionBody`・`QuestionKey`・`CodeBlock`・`FactCheck`）。見本は `clf-0001`〜`clf-0005`・`saa-0001`〜`saa-0005`（バッチ `clf-b00`・`saa-b00`）。
- body：`id`・`exam`（"clf"/"saa"）・`domain`（1〜4）・`topic`・`level`（basic/advanced）・`status`（**"draft"**）・`question`・`code`（任意）・`choices`・`answerCount`（1 か 2。2 なら問題文の最後を「（2つ選択）」にし、選択肢は5つ）。**正解のヒントになる項目（メモなど）を body に書かない**（形式チェックが止める）。
- key：`id`・`answer`（["B"] や ["A","D"]）・`explanation`・`expl`・`choiceNotes`・`factCheck: { "checkedOn": "YYYY-MM-DD", "sources": ["https://docs.aws.amazon.com/..."] }`。
- ID は続きの番号から振る。作る前に `apps/<試験>/content/questions/body/` の `topic` を一覧し、テーマを重ねない。

## 1回の作業の単位（10問ずつのバッチ）

1. 配分（5-2・5-3）と、今ある問題の分野×難易度の表（形式チェックが出す）を比べ、**足りない分野・難易度から**作る。作る順番は「模擬試験 第1回の65問 → 第2・3回分 → 残り」。1バッチは同じ分野・近いテーマでまとめる。
2. 10問を draft で書く。数値・提供状況を使ったら、その場で公式の文書を開いて確かめ、`factCheck` に URL を書く。
3. 形式チェックを通す（リポジトリのいちばん上で）：
   ```bash
   npm run content:check -w @study-shiken/cert-content -- clf clf-b01
   ```
   エラーは必ず直す。警告（長さの目安・最優先の制約・正解だけ長い・確認が古い）は、理由がなければ直す。
4. バッチのファイルを作り、開発者に「バッチ名・ID・分野・難易度・テーマ」の一覧を報告する。
5. 「**新しいセッション**で `kamokub-cert-question-verify` を使い、このバッチを検証してください」と伝える。このセッションで続けて検証しない（作ったときの考えに引っぱられるため）。

大量に作るとき（ワークフローで並行）は、各担当のプロンプトに **「他者の問題を写さない」「2-8 の表」「範囲外は出さない」「factCheck」「傾向メモの節の番号」** を必ず書き、決定は出どころ（13-aws-clf-saa.md 1章・開発者の指示）ごと書く。

## 要確認になった問題を直すとき

- `apps/<試験>/content/verify/<バッチ名>/report.md` と `answers.json` の指摘を読み、原因（条件不足で正解が2つ／正解の誤り／範囲外・提供終了／似すぎ／誤字）を直す。事実を確かめ直したら `factCheck.checkedOn` を更新する。
- 直した問題は `status` を `"draft"` のままにし、新しいバッチ（例：`clf-b01r`）として再度検証に回す。直せないものは開発者に報告する（勝手に消さない）。

## G検定（gk。2026-12-12 に足した）

G検定（JDLA Deep Learning for GENERAL）の問題も、この手順（10問ずつのバッチ・draft・形式チェック・別のセッションで検証）で作る。上の AWS の決まりのうち、**2-8 の表・範囲外のサービス・サービス名の表記・CLF/SAA の定石は使わない**。かわりに次を使う。

- **計画**：`docs/spec/21-g-kentei.md`（1章の決定、**3-1 の分野ごとの数、3-2 の守ること**、3-3 の形式、3-4 の分担）。作る前に必ず読む。
- **範囲**：`docs/research/g-kentei/syllabus.md`（シラバス 2024 第1.4版の 10大項目・55中項目・キーワード）。**シラバスの範囲内だけ**で作り、key に中項目の ID を `"syllabus": "gk-5-3"` の形で必ず書く（形式チェックが分野と照らす）。削除されたキーワード（syllabus.md 0章）を正解の決め手にしない。
- **形**：`docs/research/g-kentei/example-forms.md`（公式の例題の形だけの分析）。**例題の問題文・選択肢を写さない・似せない**。公式の例題・市販の問題集・他社のサイトを開いて問題を借りない。
  - 4択・1つ選ぶだけ（A〜D。`answerCount: 1`。複数選択は作らない）。
  - 問題文は 1〜3文・200字まで。問いは「最も適切なものはどれですか。」「最も不適切なものはどれですか。」。
  - 穴埋めは「次の文の空欄（　）に入る用語として，最も適切なものはどれですか。」＋改行＋空欄が1つの文。組み合わせは（あ）〜（え）。
  - 「最も不適切」は全体の 15% ほど，法律・倫理（分野9・10）を中心に。計算は分野8 を中心に，**式は本文の文字だけ**で書く（「x の2乗」「1/6」など。図・画像の要る問題は作らない）。
  - 正解の位置（A〜D）はバッチの中で均等に近くする。
- **事実の確かめ方**（21-g-kentei.md 2章・3-2）：
  - 分野9・10（法律・倫理）は **factCheck が必ず要る**。法令は e-Gov 法令検索（`https://laws.e-gov.go.jp/law/<法令ID>`。syllabus.md 11章の表），ガイドラインは所管の省庁など（`*.go.jp`）で，作る直前に最新の版を確かめる。施行前の改正は出題しないか，施行日を問題文に書く。
  - 技術の分野（1〜8）は，人名・年・モデルの名前・数値を使ったら factCheck を書く（原論文の arXiv・DOI・学会の論文集，JDLA）。形式チェックが認める出どころは `packages/cert-content/src/check.ts` の `GK_SOURCE_HOSTS`。
  - 定義・しくみ・リスクの考え方を問い，**モデルの性能の数字や最新の製品名は問わない**（7章）。
- 実在の会社名・個人名を事例の当事者にしない（技術史の人物名は使ってよい）。
- **ファイルの場所**：
  ```
  apps/gk/content/questions/body/gk-0001.json   … 問題文（exam は "gk"・domain は 1〜10）
  apps/gk/content/questions/key/gk-0001.json    … 正解・解説・syllabus・factCheck
  apps/gk/content/batches/gk-b01.json           … バッチ
  ```
  見本は `gk-0001`〜`gk-0005`（バッチ `gk-b00`。穴埋め・場面・用語の見分け・計算・最も不適切の形を1つずつ）。
- 形式チェック：`npm run content:check -w @study-shiken/cert-content -- gk gk-b01`。中項目ごとの数も出るので，問題のない中項目から作る。

## Python 3 エンジニア認定実践試験（pyj。2026-12-15 に足した）

Python 3 実践試験の問題も、この手順（10問ずつのバッチ・draft・形式チェック・別のセッションで検証）で作る。AWS の決まり（2-8 の表・サービス名・定石）は使わない。かわりに次を使う。

- **計画**：`docs/spec/22-python-jissen.md`（冒頭の決定、**3-1 の章ごとの数、3-2 の守ること**、3-3 の形式、3-4 の分担）。作る前に必ず読む。
- **範囲**：`docs/research/python-jissen/syllabus.md` の節の表だけ。key に節の ID を `"syllabus": "pyj-3.4"` の形で必ず書く。**「除く」の節（mypy・dateutil・bisect・pprint・click・PyYAML・openpyxl・Pillow・Requests・HTTPX・pytest・traceback・cryptography）と、出題のない章（7・12・15・19章）は作らない**。
  - **分野の番号と章の番号は 7章から後でずれる**（8章 → 分野7、9章 → 分野8 … 18章 → 分野15）。body の domain は syllabus.md の「分野」の列の番号。
- **主教材（市販の本）を開かない・写さない。** 中身は **Python 3.14 の公式ドキュメント**（docs.python.org/3.14）・PEP・pip / uv / Ruff の公式の文書から作る。公式の例題（試験のページの4問）も開かない（形は syllabus.md の「例題の形」の表だけ）。
- **形**（syllabus.md の「例題の形」）：
  - 4択・1つ選ぶだけ（A〜D）。問題文は 250字まで。
  - 中心は ①コードの出力を選ぶ ②【1】の空欄に入るコードを選ぶ ③エラーになるもの・ならないものを選ぶ ④正しい説明を選ぶ。①〜③で全体の半分ほど。
  - 本文のコードは `"code": { "lang": "python", "text": "…" }`。空欄は本文のコードの中に `【1】` と書く。15行までを目安に，ふつうは 3〜10行。
  - **選択肢がコードなら body に `"codeChoices": true`** を書き，選択肢は1行のコードにする（80字まで）。説明の選択肢は文にする（このときは書かない）。
  - 実行のたびに変わる出力（時刻・乱数・set の順番・メモリの番地・id()）を答えにしない。
  - 正解の位置（A〜D）はバッチの中で均等に近くする。
- **実行して確かめる（必須）**：
  - コードのある問題（`code` か `codeChoices` がある問題）は，key に `"run"` を書く。`[{ "label": "A", "code": "完全なコード", "stdout": "期待する出力" }]` または `"error": "TypeError"`（例外の名前）。空欄の問題は，**4つの選択肢それぞれを埋めたコード**を label つきで書く（正解だけでなく誤りの選択肢が本当に誤りかも機械で確かめるため）。出力を選ぶ問題は，本文のコードを1つ（label なし）。
  - ネットにつなぐコード（urllib.request など）・ほかのプログラムを起動するコードは動かせないので，`"noRun": "理由"` を書き，公式ドキュメントだけで確かめる。
  - ファイルを作るコードは，相対パス（実行する一時フォルダの中）だけを使う。
  - 作ったら **`npm run content:run -w @study-shiken/cert-content -- pyj-b01`** を通す（前もって `uv python install 3.14`）。期待と違えば，問題と解説を直す（run の期待だけを書き換えて合わせない）。
- **factCheck は全問に必ず書く**（docs.python.org/3.14 の該当の節の URL と確かめた日。PEP 8 は peps.python.org）。形式チェックが認める出どころは `check.ts` の `PYJ_SOURCE_HOSTS`。
- 解説の expl にコードを入れるときは `{ "t": "code", "lang": "python", "text": "…" }`。
- **ファイルの場所**：
  ```
  apps/pyj/content/questions/body/pyj-0001.json   … 問題文（exam は "pyj"・domain は 1〜15）
  apps/pyj/content/questions/key/pyj-0001.json    … 正解・解説・syllabus・factCheck・run
  apps/pyj/content/batches/pyj-b01.json           … バッチ
  ```
  見本は `pyj-0001`〜`pyj-0005`（バッチ `pyj-b00`。出力を選ぶ・空欄を埋める・エラーを選ぶ・説明を選ぶの形）。
- 形式チェック：`npm run content:check -w @study-shiken/cert-content -- pyj pyj-b01`。節ごとの数も出るので，問題のない節から作る。
