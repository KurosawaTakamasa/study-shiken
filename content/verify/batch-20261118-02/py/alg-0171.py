# alg-0171：引込み線（スタック）による並べ替えの判定
from pseudo import Array, report
from itertools import permutations

def can_arrange(out, a_expr):
    n = out.length
    st = Array([])
    k = 1
    for j in range(1, n + 1):
        st.append(j)
        # 短絡評価：k が n を超えたときに out[k] を読むと範囲外になる点に注意
        while st.length > 0 and st[st.length] == a_expr(out, k, j):
            st.remove_last()
            k += 1
    return st.length == 0

def truth(out):  # 総当たりで本当に実現できるかを調べる（模擬）
    n = len(out); st = []; k = 0
    for j in range(1, n + 1):
        st.append(j)
        while st and k < n and st[-1] == out[k]:
            st.pop(); k += 1
    return not st

SEQS = {"(1)": [3, 2, 4, 1], "(2)": [3, 1, 2, 4], "(3)": [2, 4, 1, 3], "(4)": [1, 4, 3, 2]}
A = {"out[k]": lambda o, k, j: o[k], "out[j]": lambda o, k, j: o[j], "k": lambda o, k, j: k}
OPTIONS = {"ア": ("out[k]", ["(1)", "(4)"]), "イ": ("out[k]", ["(1)", "(3)", "(4)"]),
           "ウ": ("out[j]", ["(1)", "(4)"]), "エ": ("out[j]", []),
           "オ": ("k", ["(1)", "(4)"]), "カ": ("k", ["(1)", "(2)", "(3)", "(4)"])}
print("模擬での正しい判定:", [s for s, v in SEQS.items() if truth(v)])

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        trues = [s for s, v in SEQS.items() if can_arrange(Array(v), A[a])]
        # 関数として正しいか：n=1〜5 の全順列で模擬と一致するか
        func_ok = all(can_arrange(Array(list(p)), A[a]) == truth(list(p))
                      for n in range(1, 6) for p in permutations(range(1, n + 1)))
        ok = func_ok and trues == b
        notes[mark] = f"a={a}：true になるもの {trues}、全順列で正しい判定={func_ok}、b={b}"
    except Exception as e:
        ok, notes[mark] = False, f"a={a}：実行時エラー {e}"
    if ok:
        correct.append(mark)
report(correct, notes)
