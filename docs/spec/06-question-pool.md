# 06 問題プール

## 1. 構成

| 分野 | 既存（2026_ymg_fe から取り込み） | 新規作成 | 合計 |
| --- | --- | --- | --- |
| アルゴリズム・プログラミング（algorithm） | 108 | 52 | 160 |
| 情報セキュリティ（security） | 27 | 13 | 40 |
| 合計 | 135 | 65 | **200** |

- 模擬試験10セット（各 algorithm 16＋security 4）で、200問をちょうど1回ずつ使う。
- 難易度の目安：difficulty 1 が30%、2 が50%、3 が20%。既存問題は「基礎」が多いので、**新規65問は difficulty 2〜3 を多めに**して全体を近づける。
- subCategory も偏らないようにする。M8 の最初に、既存135問の subCategory と difficulty の分布表を作り、新規65問の配分（分野×難易度の表）を決めて開発者に確認する。

### 1-1. M8 の配分（2026-11-11 開発者の決定）

- 既存135問の分類（M8 の手順1）：アルゴリズム basic 5・control 14・array 24・string 8・search 7・sort 6・recursion 9・stack-queue 6・list 3・tree-graph 9・numeric 16・oop 1、セキュリティ management 8・threat 5・auth 7・crypto 1・network 1・incident 5。
- 既存の難易度を6問変更（作成役の指摘を開発者が承認）：alg-0014・0025・0093 を 1→2、alg-0102 を 2→1、alg-0091・0108 を 2→3。既存135問は 59 / 73 / 3（難易度1/2/3）。
- 新規65問は難易度2と3だけ（難易度1は既存で目標に届いているため）。足りない分類を中心にする。

| 分野 | 分類 | 新規 | 難易度2 | 難易度3 | 200問の合計 |
| --- | --- | --- | --- | --- | --- |
| algorithm | list | 9 | 3 | 6 | 12 |
| algorithm | sort | 7 | 3 | 4 | 13 |
| algorithm | tree-graph | 7 | 1 | 6 | 16 |
| algorithm | oop | 7 | 2 | 5 | 8 |
| algorithm | search | 6 | 2 | 4 | 13 |
| algorithm | stack-queue | 6 | 3 | 3 | 12 |
| algorithm | string | 5 | 3 | 2 | 13 |
| algorithm | recursion | 4 | 1 | 3 | 13 |
| algorithm | basic | 1 | 1 | 0 | 6 |
| security | crypto | 5 | 3 | 2 | 6 |
| security | network | 5 | 3 | 2 | 6 |
| security | threat | 2 | 1 | 1 | 7 |
| security | incident | 1 | 1 | 0 | 6 |
| 合計 | | 65 | 27 | 38 | 200（難易度 59 / 100 / 41） |

### 1-2. 模擬試験 第11回の追加（2026-11-18 開発者の決定）

- 問題プールを20問増やして220問にし、模擬試験の第11回を作る。**第1〜10回と練習30セットの中身は変えない**（すでに解いた人の記録と比べられなくなるため）。新しい20問だけで第11回を組む。
- 難易度3を多めにする。そのかわり、模擬試験の「難易度の平均のずれ」の許容幅を ±0.2 から **±0.4** に広げる（`shared/set-builder.ts` の `difficultyTolerance`）。
- 配分（20問。難易度1 / 2 / 3 ＝ 2 / 10 / 8、平均 2.3）：

| 分野 | 分類 | 問題数 | 難易度 | バッチ |
| --- | --- | --- | --- | --- |
| algorithm | oop | 3 | 2・3・3 | 01：alg-0161（2）・alg-0162（3）、02：1問（3） |
| algorithm | basic | 2 | 1・2 | 01：alg-0163（1）、02：1問（2） |
| algorithm | stack-queue | 2 | 2・3 | 01：alg-0164（3）、02：1問（2） |
| algorithm | array・list | 各1 | 3 | 01：alg-0165（array）・alg-0167（list） |
| algorithm | string・numeric | 各1 | 2 | 01：alg-0166（string）・alg-0168（numeric） |
| algorithm | control・sort | 各1 | 2 | 02 |
| algorithm | search・recursion・tree-graph | 各1 | 3 | 02 |
| security | crypto | 1 | 2 | 01：sec-0041 |
| security | auth | 1 | 1 | 01：sec-0042 |
| security | network・threat | 各1 | 2 | 02 |

- 進め方：バッチ `batch-20261118-01`（10問）→ バッチ2（10問）→ 検証・目視で reviewed → セットの組み方を変更（模擬試験の上限 10 → 11、既存のセットを残して第11回を足す）→ 本番への反映（開発者の指示を待つ）。
- 2026-11-18：バッチ1・2の正解が「ア」に偏っていた（20問中17問）ため、16問の解答群の並びを変えた（正解の位置：ア3・イ5・ウ4・エ3・オ3・カ2）。並べ替えたあとの再検証は、同じ問題で `batch-20261118-03`（バッチ1の10問）・`batch-20261118-04`（バッチ2の10問）として行う。

### 1-3. 模擬試験 第12〜16回の追加（2026-11-21 開発者の決定）

- 問題プールを100問（alg-0177〜0256 の80問・sec-0045〜0064 の20問）増やして320問にし、模擬試験の第12〜16回を作る。**第1〜11回と練習30セットの中身は変えない**（1-2 と同じ理由）。新しい100問だけで、20問ずつ5回を組む。
- 各問題は企画どおりの回に入れる。ID の順に アルゴリズム16問・セキュリティ4問 ずつ区切る（`shared/set-builder.ts` の appendMockSets）。

| 回 | アルゴリズム | セキュリティ | 難易度1 / 2 / 3 | 平均 |
| --- | --- | --- | --- | --- |
| 第12回 | alg-0177〜0192 | sec-0045〜0048 | 2 / 10 / 8 | 2.3 |
| 第13回 | alg-0193〜0208 | sec-0049〜0052 | 2 / 10 / 8 | 2.3 |
| 第14回 | alg-0209〜0224 | sec-0053〜0056 | 2 / 10 / 8 | 2.3 |
| 第15回 | alg-0225〜0240 | sec-0057〜0060 | 2 / 10 / 8 | 2.3 |
| 第16回 | alg-0241〜0256 | sec-0061〜0064 | 2 / 10 / 8 | 2.3 |

- 難易度の配分は第11回と同じ。模擬試験の許容幅は ±0.4 のまま（第1〜16回の全体の平均 2.06 に対して、第12〜16回のずれは 0.24）。
- 模擬試験の上限（`SET_RULES.mock.maxSets`）を 11 から 16 に上げた。無料かどうかの扱いは第11回と同じ（sets.json の isFree は false。2026-11-16 からはすべて無料で、isFree は使っていない）。ゲストが解ける範囲（`shared/guest-access.ts`。模擬試験は第1〜3回）は変えない。
- 問題の status は verified。セットを組む処理（`toPool`）は verified も使うので、セットは組める。ただし本番の DB への投入（`scripts/lib/seed-plan.ts`）は reviewed・published だけなので、**本番に入れる前に100問を reviewed にする必要がある**（開発者の目視のあと）。
- 画面・記事の「全11回」は「全16回」に直した（/mock の説明文は sets.json から数えるので自動で16回になる）。

## 2. 既存135問の取り込み（M0・M8）

1. M0：`scripts/import-legacy.ts` で `~/dev/2026_ymg_fe/data/` の問題ファイル（`sets.js` に書かれた順）を読み込み（`npm run content:import-legacy -- ~/dev/2026_ymg_fe/data`）、`content/questions/body/` と `key/` に1問1ファイルで書き出す。
   - 問題IDは `alg-0001`〜`alg-0108`、`sec-0001`〜`sec-0027`。
   - 元のセットと問題番号との対応表を `content/questions/legacy-map.json` に保存。
   - `source: "legacy"`、`status: "verified"`（学校用アプリの作成時に、別の言語で再現して正解を確認済みのため）。
   - `subCategory` は `unclassified`（未分類）にする（M8 で全問を分類したあと、2026-11-12 にこの値は廃止）。
   - 変換済みの `scripts/convert-legacy.mjs` と `src/data/` の JSON は、この取り込みに置き換えたら削除する。
   - すでに `content/questions/body/` に問題があるときは、上書きせずに止まる（M8 で付けた分類などを消さないため）。
   - 取り込みは一度きりの作業なので、M8 のあと（2026-11-12、開発者の決定）に `scripts/import-legacy.ts`・`scripts/lib/legacy-convert.ts`（とテスト）・`npm run content:import-legacy` を削除した。取り込み直すと、手で付けた分類やトレース表が消えるため。必要なら Git の履歴から戻せる。対応表 `legacy-map.json` は記録として残す。
2. M8：1問ずつ問題文とプログラムを読み、`subCategory` を付ける（M0 では仮の値）。あわせて、アルゴリズムの問題には `traceTable` を付ける（解説の中にトレース表がある問題は、それを元にする）。
3. M8：既存問題も新規問題と同じ AI 検証にかける（取り込み時のミスや、昔の確認漏れを見つけるため）。

## 3. 新規65問の作り方

スキル `kamokub-question-author` を使う。要点：

- IPA の公開問題・サンプル問題は傾向の参考にとどめ、似せない。既存135問ともテーマ・プログラムを重ねない。
- 10問ずつのバッチで作る。正解・解説は本文と別ファイル。バッチの一覧は `content/questions/batches/<バッチ名>.json` に `{ "name": "batch-20261108-01", "questionIds": [...] }` の形で書く（`scripts/lib/batch.ts`）。
- アルゴリズムは Python に書き直して動かし、正解とトレース表を確かめてから書く。
- 実在の企業名・人名・製品名は使わない。

## 4. AI による検証

| 段階 | 誰が | 何をする |
| --- | --- | --- |
| 1. 作成 | Claude Code（作成役のセッション） | 問題を作り、`status: "draft"` |
| 2. 解答 | Claude Code（**別の新しいセッション**、スキル `kamokub-question-verify`） | 本文だけを読み、Python で実行して解く。正解ファイルは読まない |
| 3. 照合 | `tools/verify/compare.py` | 検証役の解答と正解を照合し、`report.md` を作る |
| 4. 判定 | 照合スクリプト | 次のすべてを満たせば `status: "verified"`、それ以外は「要確認」：解答が一致、あいまいな点・誤字の指摘なし、confidence が high、（アルゴリズムは）検証役の Python が正常終了、（traceTable があれば）作成役の Python の出力とトレース表が一致 |
| 5. 修正 | 作成役のセッション | 要確認の問題を直して、2からやり直す。直せないものは `discarded` |
| 6. 目視 | 開発者 | バッチごとに抜き取りで確認（新規バッチは全問の解説をざっと、既存の問題は1バッチにつき2〜3問）。問題がなければ、**そのバッチの `verified` の問題をまとめて `reviewed` にする**（`npm run content:review <バッチ名>`）。問題が見つかったバッチは作成役に戻す |
| 7. 公開 | 投入スクリプト | `reviewed` の問題だけを本番の DB に入れ、`published` にする |

### `tools/verify/compare.py` の仕様

- 引数：`content/verify/<バッチ名>`。
- `answers.json` と、バッチに含まれる問題の `key/<問題ID>.json` の `answer` を比べる。
- `py/<問題ID>.py` を実行する（**全問に必須**。タイムアウト10秒。2026-11-10 開発者の指示で、セキュリティの問題も含め全問を Python で確かめる）。プログラムは最後に `tools/verify/pseudo.py` の `report()` で「条件を満たした選択肢」と「選択肢ごとの結果」を出す。照合は、この**実行の結果**で行う：条件を満たした選択肢がちょうど1つで正解と一致すること、解答群のすべての選択肢（誤りの選択肢を含む）の結果があること。
- 擬似言語のプログラムに配列がある問題は、`pseudo.py` の `Array`・`Array2D`（要素番号が1から始まり、範囲の外はエラー）を使っていること（Python の list のまま 0 から数えると番号がずれるため）。
- `traceTable` がある問題は、**作成役**が残した `content/questions/work/<問題ID>.py` を実行し、その出力（トレース表の各行を JSON の配列で `print` する決まり）と `traceTable.rows` が一致するかを確認する。トレース表の正しさは作成役の Python で、正解の正しさは検証役の独立した解答で確かめる、という分担。
- 結果を `report.md`（人が読む表）と `result.json`（機械用）に書き、上の「4. 判定」の条件をすべて満たした問題の `status` を `verified` に更新する。
- uv で動かす。`pyproject.toml` を `tools/verify/` に置き、リポジトリの直下から `uv run --project tools/verify tools/verify/compare.py content/verify/<バッチ名>` で実行する。

## 5. 形式チェック（`npm run content:check`）

`scripts/content-check.ts`：

- すべての body / key が型どおりか（zod などで実行時にも検証）
- body と key の ID が1対1で対応しているか
- `answer` が選択肢の数の範囲にあるか、`choiceNotes` が全選択肢分あるか
- 空欄 `{{a}}` が本文にあるのに解答群の見出しにない、などの不整合
- 分野・難易度ごとの問題数の表を表示（配分の確認用）

## 6. 公開リポジトリについての注意

既存の135問の正解は、公開設定の GitHub リポジトリ `2026_ymg_fe` にも載っている（教員用PDFを含む）。有料で販売する前に、開発者はこのリポジトリを**非公開にする**（00-overview.md の手作業一覧）。
