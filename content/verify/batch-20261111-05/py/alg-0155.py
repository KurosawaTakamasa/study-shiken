# alg-0155 スタックでスパン：空欄 a と b（戻り値）
import random
from pseudo import Array, report

def span(price, a):
    n = price.length
    result = Array([0] * n)
    st = Array([])
    for i in range(1, n + 1):
        while st.length > 0 and a(price, st, i):   # and は短絡評価
            st.remove_last()
        if st.length == 0:
            result[i] = i
        else:
            result[i] = i - st[st.length]
        st.append(i)
    return result.to_list()

def ref(lst):
    # 定義どおり：i 日目からさかのぼり、価格が price[i] 以下の日が続く日数
    res = []
    for i in range(len(lst)):
        c = 0
        j = i
        while j >= 0 and lst[j] <= lst[i]:
            c += 1; j -= 1
        res.append(c)
    return res

LT = lambda p, st, i: p[st[st.length]] < p[i]
LE = lambda p, st, i: p[st[st.length]] <= p[i]
OPTIONS = {"ア": (LT, [1, 1, 2, 1, 5, 1, 2]), "イ": (LT, [1, 1, 2, 3, 5, 1, 2]),
           "ウ": (LE, [1, 1, 2, 3, 5, 1, 2]), "エ": (LE, [1, 1, 2, 1, 5, 1, 2]),
           "オ": (LE, [1, 2, 3, 4, 5, 2, 3])}
EX = [30, 25, 28, 28, 32, 27, 29]
random.seed(5)
cases = [EX, [10, 9, 10], [5], [3, 3, 3], [1, 2, 3], [3, 2, 1]] + [[random.randint(1, 5) for _ in range(random.randint(1, 9))] for _ in range(300)]
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        bad = next((c for c in cases if span(Array(c), a) != ref(c)), None)
        v = span(Array(EX), a)
        ok = bad is None and v == b
        notes[mark] = f"定義どおりか:{'OK' if bad is None else 'NG ' + str(bad)} 例の戻り値={v}（選択肢のb={b}） 例 10,9,10 → {span(Array([10, 9, 10]), a)}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
