"""
alg-0090：基数の変換（再帰）
  手続 conv(x, b) は x を b 進数で表したときの各桁を出力する。
  x ≧ b なら先に conv(x ÷ b の商, b) を呼び（上の桁を先に出す）、最後に x mod b を出力する。
  conv(45, 3) の出力の順を選ぶ。

確かめ方：
  プログラムを再帰のまま書き直して実行し、出力を各選択肢と比べる。
  境界の入力（x = 0、x < b、x = b、10進数での確認）でも、Python の組込みの変換と比べて正しいことを確かめる。
"""
from pseudo import div, mod, report


def conv(x, b, out):
    if x >= b:                       # if (x ≧ b)
        conv(div(x, b), b, out)      #   conv(x ÷ b の商, b)
    out.append(mod(x, b))            # x mod b の値を出力する


def run(x, b):
    out = []
    conv(x, b, out)
    return out


def digits(x, b):
    """比べるための正しい b 進数の各桁（上の桁から）"""
    if x == 0:
        return [0]
    ds = []
    while x > 0:
        ds.append(x % b)
        x //= b
    return ds[::-1]


for x, b in [(0, 2), (1, 2), (2, 2), (5, 2), (9, 10), (10, 10), (123, 10), (80, 3), (81, 3)]:
    assert run(x, b) == digits(x, b), (x, b)

result = run(45, 3)
print("conv(45, 3) の出力", result)

OPTIONS = {
    "ア": [0, 0, 2, 1],
    "イ": [2, 1, 0, 0],
    "ウ": [1, 2, 0],
    "エ": [1, 2, 0, 0],
}

correct, notes = [], {}
for mark, seq in OPTIONS.items():
    same = seq == result
    notes[mark] = f"実行結果 {result} と{'一致' if same else '不一致'}"
    if same:
        correct.append(mark)
    print(mark, notes[mark])

report(correct, notes)
