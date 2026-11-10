"""
alg-0071：ビット演算の繰返し（受験者の立場で解いた検証）

■ 問題の要約
  関数 f(n) は n ← n ∧ (n − 1) を n が 0 になるまで繰り返し、繰り返した回数 cnt を返す。
  空欄 a：f(88) の戻り値、空欄 b：f が「n を2進数で表したときの何」を返すか。
■ 確かめ方
  f をそのまま Python に書き直して（∧ は Python の & ＝ビットごとの論理積）、
  f(88) を計算する。さらに 0〜1023 の全部の n で、各選択肢の b の意味
  （1 の個数・最も上位の 1 の位置・0 の個数・桁数）と f(n) が一致するかを調べる。
  a と b の両方が合う選択肢だけを「条件を満たす」とする。
"""
from pseudo import report


def f(n):                       # ○整数型: f(整数型: n)
    cnt = 0                     #   整数型: cnt ← 0
    while n != 0:               #   while (n が 0 と等しくない)
        n = n & (n - 1)         #     n ← n ∧ (n − 1)  （一番下の 1 を 0 にする）
        cnt = cnt + 1           #     cnt ← cnt + 1
    return cnt                  #   return cnt


# b の各意味を関数にする（n ≥ 0）。bin(n) は "0b1011000" のような文字列
def ones(n):          return bin(n)[2:].count("1")
def top_one_pos(n):   return n.bit_length()          # 最下位を1桁目とした最上位の1の位置（n=0 は 0）
def zeros(n):         return bin(n)[2:].count("0")
def digits(n):        return len(bin(n)[2:])

OPTIONS = {
    "ア": (3, ones, "1 の個数"),
    "イ": (3, top_one_pos, "最も上位にある 1 の位置"),
    "ウ": (4, zeros, "0 の個数"),
    "エ": (7, digits, "桁数"),
}

a_val = f(88)   # 88 = 1011000（2進）
print("88 の2進数:", bin(88)[2:], " f(88) =", a_val)

correct, notes = [], {}
for mark, (a, bfunc, label) in OPTIONS.items():
    a_ok = (a == a_val)
    mismatch = [n for n in range(0, 1024) if f(n) != bfunc(n)]
    b_ok = not mismatch
    detail = f"a={a}（f(88)={a_val} と{'一致' if a_ok else '不一致'}）、b={label}："
    detail += "0〜1023 の全部で一致" if b_ok else f"不一致の例 n={mismatch[0]} で f={f(mismatch[0])}, {label}={bfunc(mismatch[0])}（不一致 {len(mismatch)} 件）"
    notes[mark] = detail
    if a_ok and b_ok:
        correct.append(mark)
report(correct, notes)
