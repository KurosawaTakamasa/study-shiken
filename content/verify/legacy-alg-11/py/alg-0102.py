"""
alg-0102：線形合同法による乱数列
  x ← 7 から始めて，x ← (5 × x + 3) mod 16 を4回くり返し，そのたびに x を出力する。
  出力される4つの値の並びを選ぶ。

確かめ方：
  擬似言語のプログラムをそのまま Python に書き直して実行し，出力の並びを
  解答群の4つ（ア〜エ）と1つずつ比べる。空欄はプログラムの中ではなく出力なので，
  全選択肢を「実際の出力と一致するか」で判定する。
  あわせて mod を Python の % ではなく pseudo.py の mod で計算したものと，
  mod を使わなかった場合（イの形）も計算して，誤りの選択肢がどこから来るかを示す。
"""
from pseudo import mod, report


def run(x0, count, use_mod=True):
    """擬似言語のプログラムを実行し，出力された値の list を返す"""
    out = []
    x = x0                                  # 整数型: x ← 7
    for i in range(1, count + 1):           # for (i を 1 から 4 まで 1 ずつ増やす)
        if use_mod:
            x = mod(5 * x + 3, 16)          #   x ← (5 × x + 3) mod 16
        else:
            x = 5 * x + 3                   #   （比較用：mod を忘れた場合）
        out.append(x)                       #   x の値を出力する
    return out                              # endfor


actual = run(7, 4)
print("実際の出力:", actual)
print("mod を忘れた場合:", run(7, 4, use_mod=False))
print("1回目だけ mod を取った場合:", [6] + run(6, 3, use_mod=False))
# 境界の確認：mod 16 なので値は必ず 0〜15 に入る（イのような 16 以上の値は出ない）
assert all(0 <= v <= 15 for v in run(7, 100))

OPTIONS = {
    "ア": [6, 1, 8, 11],
    "イ": [6, 33, 168, 843],
    "ウ": [7, 6, 1, 8],
    "エ": [6, 1, 8, 13],
}
correct, notes = [], {}
for mark, seq in OPTIONS.items():
    ok = seq == actual
    notes[mark] = f"選択肢 {seq} / 実際の出力 {actual} → {'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
notes["イ"] += "（1回目だけ mod を取り，2回目以降 mod を取らずに 5×x+3 を続けた値。実行の結果とは違う）"
notes["ウ"] += "（初期値7を出力してから更新した並び。プログラムは更新してから出力する）"
report(correct, notes)
