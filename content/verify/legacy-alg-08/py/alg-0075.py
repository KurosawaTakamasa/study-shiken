"""
alg-0075 の検証：再帰呼出しと出力の順序

■ 問題の要約
  手続 p(n) は、n ≦ 0 なら何もせず戻り、そうでなければ
  p(n − 1) を呼ぶ → n を出力する → p(n − 2) を呼ぶ。
  p(4) と呼び出したときの出力の順を、解答群（ア〜エ）から選ぶ。

■ 確かめ方
  擬似言語を一行ずつ Python に書き直し、「出力する」を list への追加に置き換えて実行する。
  得られた並びと、各選択肢の並びを比べる。境界として p(0)・p(1)・p(2) の出力も表示する。
"""
from pseudo import report


def p(n, out):
    """手続 p。out は出力を記録する list（擬似言語の「出力する」の代わり）"""
    if n <= 0:          # if (n ≦ 0)
        return          #   return
    p(n - 1, out)       # p(n − 1)
    out.append(n)       # n を出力する
    p(n - 2, out)       # p(n − 2)


def run(n):
    out = []
    p(n, out)
    return out


OPTIONS = {
    "ア": [1, 2, 3, 1, 4, 1, 2],
    "イ": [4, 3, 2, 1, 1, 2, 1],
    "ウ": [1, 2, 3, 4],
    "エ": [1, 2, 1, 3, 1, 2, 4],
}

for n in range(0, 5):
    print(f"p({n}) の出力:", run(n))

got = run(4)
correct, notes = [], {}
for mark, seq in OPTIONS.items():
    ok = seq == got
    notes[mark] = f"選択肢 {seq} / 実行結果 {got} → {'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
