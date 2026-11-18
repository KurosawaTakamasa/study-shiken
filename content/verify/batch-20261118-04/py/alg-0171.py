# alg-0171：引込み線（スタック）を使った並べ替えの可否判定
from itertools import permutations
from pseudo import Array, report

def can_arrange(out, a):
    n = out.length
    st = Array([])
    k = 1
    for j in range(1, n + 1):
        st.append(j)
        while st.length > 0 and st[st.length] == a(out, j, k):
            st.remove_last()
            k = k + 1
    return st.length == 0

def spec(out):
    # 仕様どおりの判定を別の方法で：Y に出す順を1両ずつ見て，必要な車両まで入れてから出す
    st, nxt = [], 1
    for want in out:
        while nxt <= want:
            st.append(nxt); nxt += 1
        if not st or st[-1] != want:
            return False
        st.pop()
    return True

A = {"k": lambda out, j, k: k, "out[j]": lambda out, j, k: out[j], "out[k]": lambda out, j, k: out[k]}
ARR = {"(1)": [3, 2, 4, 1], "(2)": [3, 1, 2, 4], "(3)": [2, 4, 1, 3], "(4)": [1, 4, 3, 2]}
OPTIONS = {
    "ア": ("k", ["(1)", "(4)"]),
    "イ": ("k", ["(1)", "(2)", "(3)", "(4)"]),
    "ウ": ("out[j]", ["(1)", "(4)"]),
    "エ": ("out[j]", []),
    "オ": ("out[k]", ["(1)", "(3)", "(4)"]),
    "カ": ("out[k]", ["(1)", "(4)"]),
}
print("仕様による (1)〜(4)：", {name: spec(v) for name, v in ARR.items()})
# 境界：n=1〜5 のすべての並びで仕様と一致するか
ALL = [list(p) for n in range(1, 6) for p in permutations(range(1, n + 1))]

correct, notes = [], {}
for mark, (akey, bset) in OPTIONS.items():
    try:
        trues = [name for name, v in ARR.items() if can_arrange(Array(v), A[akey])]
        mism = [p for p in ALL if can_arrange(Array(p), A[akey]) != spec(p)]
        ok = trues == bset and not mism
        notes[mark] = f"a={akey}：true になるのは {trues}（記述 b は {bset}）／全順列で仕様と不一致 {len(mism)} 件"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
for m in notes: print(m, notes[m])
report(correct, notes)
