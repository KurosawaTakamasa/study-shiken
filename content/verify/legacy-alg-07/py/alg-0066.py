"""
alg-0066：s に 1, 2, 3, … を足していき，s > 20 になったら繰返しを終了する。
  終了した時点の i と s を「i,s」の形で出力したときの文字列を選ぶ。
確かめ方：プログラムをそのまま Python に書き直して実行し，出力の文字列と各選択肢を比べる。
  「繰返し処理を終了する」は break。break した時点の i がそのまま残る。
"""
from pseudo import report

s = 0                          # 整数型: s ← 0
i = None                       # 整数型: i
for i in range(1, 10 + 1):     # for (i を 1 から 10 まで 1 ずつ増やす)
    s = s + i                  #   s ← s + i
    if s > 20:                 #   if (s > 20)
        break                  #     繰返し処理を終了する
output = f"{i},{s}"            # i の値 と s の値 をこの順にコンマ区切りで出力する
print("出力:", output)

OPTIONS = {"ア": "6,15", "イ": "7,28", "ウ": "10,55", "エ": "5,15", "オ": "6,21"}
correct, notes = [], {}
for mark, text in OPTIONS.items():
    ok = text == output
    notes[mark] = f"選択肢 {text}／実行結果 {output} → {'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
