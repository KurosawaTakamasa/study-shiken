"""
alg-0006：整数の各桁の反転
  関数 rev(n) は，n の下の桁から順に取り出して r に並べ直す。rev(1230) の戻り値を選ぶ。
確かめ方：
  擬似言語の rev を一行ずつ Python に書き直して rev(1230) を実行し，5つの選択肢すべてと比べる。
  境界として rev(0)（while に入らない），rev(7)（1桁），rev(1000)（末尾の0が消える）も実行する。
"""
from pseudo import div, mod, report

def rev(n):                        # ○整数型: rev(整数型: n)
    r = 0                          #   整数型: r ← 0
    while n > 0:                   #   while (n > 0)
        r = r * 10 + mod(n, 10)    #     r ← r × 10 + (n mod 10)
        n = div(n, 10)             #     n ← n ÷ 10 の商
                                   #   endwhile
    return r                       #   return r

for x in [0, 7, 1000, 123]:
    print(f"rev({x}) ->", rev(x))

value = rev(1230)
print("rev(1230) ->", value)   # 先頭の 0（もとの末尾の 0）は数としては消える

OPTIONS = {"ア": 123, "イ": 321, "ウ": 1230, "エ": 3210, "オ": 32}
correct, notes = [], {}
for mark, v in OPTIONS.items():
    ok = (v == value)
    notes[mark] = f"選択肢 {v} / 実行結果 {value} → {'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
