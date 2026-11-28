"""
alg-0009：うるう年の判定
  isLeap(y) の空欄 a（true を返す条件）と b（false を返す条件）の組合せを選ぶ。
  規則：4で割り切れればうるう年。ただし100で割り切れればうるう年でない。ただし400で割り切れればうるう年。
確かめ方：
  規則そのものを「正しい答え」の関数 rule として書き，空欄に各選択肢を入れた isLeap と
  西暦 1 年〜3000 年のすべてで比べる（問題文の例 2024, 2000, 2023, 1900 も含む）。
"""
from pseudo import mod, report

def rule(y):
    # 問題文の箱の3つの規則をそのまま書いたもの
    if mod(y, 400) == 0:
        return True
    if mod(y, 100) == 0:
        return False
    return mod(y, 4) == 0

def isLeap(y, a, b):               # ○論理型: isLeap(整数型: y)
    if a(y):                       #   if (a)
        return True                #     return true
    elif b(y):                     #   elseif (b)
        return False               #     return false
    elif mod(y, 4) == 0:           #   elseif (y mod 4 が 0 と等しい)
        return True                #     return true
    else:                          #   else
        return False               #     return false
                                   #   endif

m4 = lambda y: mod(y, 4) == 0
m100 = lambda y: mod(y, 100) == 0
m400 = lambda y: mod(y, 400) == 0
OPTIONS = {"ア": (m4, m100), "イ": (m100, m400), "ウ": (m400, m100), "エ": (m400, m4)}

# 問題文の例
EXAMPLES = {2024: True, 2000: True, 2023: False, 1900: False}
for y, exp in EXAMPLES.items():
    assert rule(y) == exp
YEARS = list(range(1, 3001))

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ex = {y: isLeap(y, a, b) for y in EXAMPLES}
    wrong = [y for y in YEARS if isLeap(y, a, b) != rule(y)]
    ok = not wrong and all(ex[y] == EXAMPLES[y] for y in EXAMPLES)
    notes[mark] = f"例の結果 {ex}；1〜3000年で規則と違う年 {len(wrong)} 個（先頭 {wrong[:4]}）"
    if ok:
        correct.append(mark)
report(correct, notes)
