---
name: kamokub-question-author
description: 科目B演習アプリの問題プールの問題や、SNS 配信専用の問題（content/sns/、ID は sns-0001〜）を追加・修正するときに使う。既存135問に足りない65問の新規作成、既存問題の分類（subCategory）付け、要確認になった問題の修正。作った問題を解いて確かめる作業には使わない（kamokub-question-verify を別のセッションで使う）。
---

# kamokub-question-author：問題を作る手順

仕様の詳細は `docs/spec/06-question-pool.md` にあります。必ず先に読んでください。

## 大原則

- **オリジナル問題だけを作る。** IPA の公開問題・サンプル問題は「出題の傾向」を知るための参考にとどめ、問題文・プログラム・数値・選択肢を似せない。
- プールには既存リポジトリ（2026_ymg_fe）から取り込んだ135問がある（`source: "legacy"`）。新しい問題は、これらと**テーマ・プログラムが重ならない**ように作る。作る前に既存問題の `theme` と `subCategory` を一覧する。
- 実在の企業名・人名・製品名は使わない（「A社」「B氏」など）。
- **正解と解説は、問題本文とは別のファイルに書く。** 検証役は本文だけを読んで解くため。

## SNS 配信専用の問題

- 置き場所は `content/sns/body/`・`content/sns/key/`、ID は `sns-0001` から。作り方・検証・バッチの単位は、問題プールと同じ。
- 問題ページで正解・解説を無料で公開し、SNS で画像にして配信する（docs/spec/05-operations.md 6）。画像は 1200×900 の1枚なので、次の範囲で作る（`npm run content:check` が確かめる。`shared/sns.ts` の `snsImageProblems`）。
  - 使える部品：文章（lead・p・setsumon・note）、プログラム（code）、解答群は list か grid。表・図・枠・choices は使えない
  - プログラムは合計14行まで、1行は半角50文字分まで。問題文は合計130文字まで。選択肢は6個まで
- 問題を足したら、`shared/sns-bodies.ts` と `src/lib/sns-keys.ts` の import と一覧に1行ずつ足す（足し忘れは `npm run test` で分かる）。
- 作った問題は `http://localhost:3000/q/<問題ID>/x-image` で画像を見て、文字が切れていないことを確かめる。
- 問題プール（`alg-`・`sec-`）や、ほかの配信専用の問題とテーマを重ねない。

## 1回の作業の単位

- **10問ずつ**作る（1バッチ）。バッチ名は `batch-YYYYMMDD-NN`。
- 作る前に、`docs/spec/06-question-pool.md` の配分表と、`content/questions/` にある既存問題の分野・難易度の数を数え、**足りない分野から**作る。
- 同じテーマ（例：二分探索）の問題が増えすぎないよう、既存の `theme` を一覧してから決める。

## ファイルの置き場所と形

```
content/questions/body/<問題ID>.json   … 問題本文（QuestionBody）
content/questions/key/<問題ID>.json    … 正解・解説（QuestionKey）
content/questions/batches/<バッチ名>.json … このバッチに含まれる問題IDの一覧
```

バッチファイルの形（`scripts/lib/batch.ts`）：`{ "name": "batch-20261108-01", "questionIds": ["alg-0109", …] }`

- 問題IDは `alg-0001` 〜、`sec-0001` 〜 の連番。既存問題の続き（`alg-0109`、`sec-0028` 〜）から振る。新規の問題は `source: "original"`。
- 形式は `shared/types/question.ts` の型（仕様 `02-data-model.md`）に従う。`status` は `"draft"` にする。
- 書き終えたら `npm run content:check`（型と形式のチェック）を実行して、エラーがないことを確かめる。

## 問題の書き方

### アルゴリズム・プログラミング

- 擬似言語は **IPA の擬似言語の記述形式** に合わせる（`○整数型: 関数名(...)`、`←`、`if / elseif / else / endif`、`while / endwhile`、`for (… を … から … まで 1 ずつ増やす) / endfor`、`and / or / not`、`≦ ≧ ≠`）。字下げは半角スペース2つ。
- 配列の要素番号は、問題ごとに「1から始まる」などと必ず明記する。
- 空欄は `{{a}}`、`{{b}}`、名前のない空欄は `{{}}`。
- **プログラムは実際に動く内容にする。** 自分で Python に書き直して動かし、正解と `traceTable`（変数の値の移り変わり）が合っていることを確かめてから書く。確かめに使った Python は `content/questions/work/<問題ID>.py` に残す（検証役には見せない）。この Python は、実行すると `traceTable.rows` と同じ内容を JSON の配列（各行が文字列の配列）で `print` するように書く（照合スクリプトがトレース表を確かめるため）。
- 選択肢は4〜6個。誤りの選択肢は「よくある間違い」（境界条件の取り違え、添字のずれ、条件の逆転など）から作る。

### 情報セキュリティ

- 架空の会社の状況（表・図・ルール）を示し、それに照らして判断させる「事例形式」にする。
- 正解の根拠が、問題文の中の情報だけで決まるようにする（受験者の常識や解釈で答えが変わらないように）。

### 解説（key ファイル）

- `aim`：出題のねらい（1〜2文）
- `expl`：解き方を段階的に。アルゴリズムはトレース表を必ず入れる
- `choiceNotes`：**すべての選択肢**について、なぜ正しい／なぜ誤りかを書く
- 句読点は「，」「。」

## 作り終えたら

1. `npm run content:check` が通ることを確認する。
   問題を足したり、分野・細かい分野・難易度を直したりしたときは、`npm run content:build-summaries` も実行する（Cloudflare の画面の Worker が読む分類の一覧。2026-12-02 の CF-8）。
2. バッチファイルを作り、開発者に「バッチ名・問題ID・分野・難易度・テーマ」の一覧を報告する。
3. 「**新しいセッション**で `kamokub-question-verify` を使い、このバッチを検証してください」と伝える。このセッションで続けて検証しない（作ったときの考えに引っぱられるため）。

## 要確認になった問題を直すとき

- `content/verify/<バッチ名>/report.md` の指摘を読み、原因（問題文のあいまいさ／正解の誤り／プログラムの誤り）を特定して直す。
- 直した問題は `status` を `"draft"` に戻し、新しいバッチとして再度検証に回す。直せないものは `status: "discarded"` にする。
