---
name: kamokub-question-verify
description: 科目B演習アプリで作った問題を、正解を見ずに解いて検証するときに使う。問題を作ったのとは別の、新しいセッションで使う。バッチ名を指定して「検証して」と言われたとき。
---

# kamokub-question-verify：問題を解いて検証する手順

あなたは**受験者の立場**で問題を解く検証役です。問題を作った人の意図は知りません。
仕様の詳細は `docs/spec/06-question-pool.md` の「AI による検証」にあります。

## 絶対に守ること

- **読んでよいのは** `content/questions/body/` の、指定されたバッチの問題だけ。
- **読んではいけない**：`content/questions/key/`、`content/questions/work/`、`content/questions/legacy-map.json`、2026_ymg_fe のリポジトリ（教員用PDFを含む）、過去の検証結果、Git の履歴やコミットメッセージ（正解が書かれている可能性があるため）。
- 正解ファイルの中身を推測するために、ファイル名・サイズ・更新日時を調べることもしない。
- このルールはツールの設定では止められず、**あなたが守ることでしか成り立たない**。検証の意味がなくなるので、うっかり開いてしまった場合は、そのバッチの検証をやめて開発者に報告する。

## 手順

1. `content/questions/batches/<バッチ名>.json` から問題IDの一覧を読む。
2. 1問ずつ、`body/<問題ID>.json` だけを読んで解く。**全問、必ず Python で実行して確かめる**（2026-11-10 開発者の指示）。
   書いた Python は `content/verify/<バッチ名>/py/<問題ID>.py` に保存し、
   `uv run --project tools/verify python content/verify/<バッチ名>/py/<問題ID>.py`（または `PYTHONPATH=tools/verify python3 …`）で実行する。

   **Python の決まり（照合スクリプトが確かめる）**
   - **すべての選択肢を、誤りの選択肢も含めて実行する。** 正解らしいものが見つかっても止めない。
     誤りの選択肢が「なぜ誤りか」（出力が違う・実行時エラーになる・条件を満たさない）を、実行の結果で示す。
   - **擬似言語の配列は、必ず `tools/verify/pseudo.py` の `Array`（一次元）・`Array2D`（二次元）で作る。**
     要素番号は1から始まり、0・負の数・要素数より大きい番号はその場でエラー（PseudoIndexError）になる。
     Python の list のまま 0 から数えると番号がずれ、誤りの選択肢が正しく見えることがあるため。
     「÷ の商」は `div`、「mod」は `mod` を使う（負の数で Python の `//`・`%` と結果が違う）。
     問題文が「要素番号（行番号・列番号）は 0 から始まる」と明記している配列だけは、`Array(..., base=0)`・
     `Array2D.of_size(..., base=0)` で作る（自分で別のクラスを書かない。照合スクリプトが Array / Array2D の使用を確かめるため）。
   - 問題文の例（「例えば〜を返す」など）と、自分で考えた境界の入力（要素数1、空、同じ値の並び、最大・最小など）の両方で試す。
   - プログラムの最後で、`report(条件を満たした選択肢の一覧, 選択肢ごとの結果のメモ)` を1回だけ呼ぶ。
     解答群のすべての記号について、メモを書く。
   - **アルゴリズムの問題**：擬似言語のプログラムを書き直し、空欄に各選択肢を当てはめて実行し、問題文の条件を満たすものを選ぶ。
   - **セキュリティの問題**：問題文中の情報（表・条件・手順）を Python のデータに書き写し、各選択肢が条件を満たすかを
     関数で判定して実行する（読んで判断しただけで済ませない）。根拠にした文や表の行を、メモとコメントに残す。

   見本（配列の逆順の問題）：

```python
from pseudo import Array, div, report

def reverse(data, a, b):   # 空欄 a・b に選択肢の式を入れた reverse
    n = data.length
    for i in range(1, a(n) + 1):          # for (i を 1 から a まで 1 ずつ増やす)
        tmp = data[i]
        data[i] = data[b(n, i)]
        data[b(n, i)] = tmp
    return data

OPTIONS = {
    "ア": (lambda n: n, lambda n, i: n - i),
    "イ": (lambda n: n, lambda n, i: n - i + 1),
    "ウ": (lambda n: div(n, 2), lambda n, i: n - i),
    "エ": (lambda n: div(n, 2), lambda n, i: n - i + 1),
}
CASES = [([1, 2, 3, 4, 5], [5, 4, 3, 2, 1]), ([1, 2, 3, 4], [4, 3, 2, 1]), ([7], [7])]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        got = [reverse(Array(x), a, b).to_list() for x, _ in CASES]
        ok = got == [y for _, y in CASES]
        notes[mark] = f"結果 {got}"
    except Exception as e:                # 範囲の外の番号などは「誤り」の根拠になる
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
```
3. 次のことも記録する。
   - 問題文のあいまいな点（答えが1つに決まらない、条件が足りない、表記ゆれ）
   - 複数の選択肢が正解になりうる、またはどれも正解にならない
   - 擬似言語の書き方が IPA の形式と違う
   - 誤字・脱字

   **ambiguities に書かないこと**（2026-11-10。既存135問の検証で、問題の不備ではないのに指摘が多く出たため）
   - 解答群の記号（ア・イ・ウ…）が本文の JSON にないこと。画面の部品が、並び順に記号を付ける。
   - 選択肢の数（4〜6個。IPA の科目B も問題によって違う）、解答群の形（list・grid・choices の表）、
     表示用の項目（`center` など）。
   - IPA の擬似言語の記述形式にある書き方：`// 注釈`、`/* 注釈 */`、`整数型配列の配列`、`a[i][j]`、
     「〇〇の末尾に x を追加する」「〇〇の末尾の要素を削除する」（pseudo.py の `append`・`remove_last`・`remove_first`）。
   - 誤りの選択肢が、問題文の例の入力だけでは「たまたま」正しい値になること。ほかの空欄の値や、問題文の
     関数の説明（「どの入力でも〜を返す」など）で正解が1つに決まるなら、不備ではない（よくある誤りから作った
     選択肢）。そのことは reasoning に書く。
   - 答えに影響しないことが確かめられた読み方の違い。ただし、読み方を変えて py で確かめたら答えが変わるものは、
     必ず書く。
4. 結果を `content/verify/<バッチ名>/answers.json` に書く。形式：

```json
[
  {
    "id": "alg-0012",
    "answer": "ウ",
    "confidence": "high",
    "method": "python",
    "reasoning": "空欄aに各選択肢を入れて実行。ウのときだけ出力が {1,2,5,5,6,8,9} になる。",
    "ambiguities": [],
    "typos": []
  }
]
```

   - `confidence` は `high` / `medium` / `low`。自信がなければ正直に `low` にする。
   - `method` は全問 `python`（実行して確かめた）。
   - 照合スクリプトは answers.json の自己申告ではなく、py を実行した `report()` の結果で判定する。
     実行の結果、条件を満たした選択肢がちょうど1つで、正解と一致しないと「要確認」になる。

5. 照合スクリプトを実行する。

```bash
uv run --project tools/verify tools/verify/compare.py content/verify/<バッチ名>
```

   照合スクリプトは正解ファイルを読み、一致・不一致を `report.md` に書きます。**あなたが正解ファイルを開くのではなく、スクリプトに照合させる**ことが大事です。

6. 開発者に `report.md` の要約（一致数、不一致の問題ID、あいまいと指摘した問題ID）を報告する。不一致の問題について、どちらが正しいかをこのセッションで議論しない（作成役のセッションで直す）。
