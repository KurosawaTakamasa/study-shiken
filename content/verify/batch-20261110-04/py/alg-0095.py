# alg-0095：スタック。test を実行し出力の並びを各選択肢と比べる。
from pseudo import Array, report

st = Array([])
out = []
def push(x): st.append(x)
def pop():
    v = st[st.length]
    st.remove_last()
    return v

push(1); push(2); out.append(pop()); push(3); push(4); out.append(pop()); out.append(pop()); push(5)
# 境界：空のスタックからの pop はエラー
st2 = st
st = Array([])
try:
    pop()
    empty_err = False
except Exception:
    empty_err = True
assert empty_err
st = st2
OPTIONS = {"ア": [2, 3, 4], "イ": [2, 4, 3], "ウ": [1, 3, 4], "エ": [4, 3, 2]}
correct, notes = [], {}
for m, seq in OPTIONS.items():
    ok = seq == out
    notes[m] = f"実行結果の出力 {out} と{'一致' if ok else '不一致'}"
    if ok:
        correct.append(m)
report(correct, notes)
