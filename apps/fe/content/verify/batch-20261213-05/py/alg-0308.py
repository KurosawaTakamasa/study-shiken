# alg-0308：同じ文字3個を消すスタック。crush("bccaabbbacaaaa") を実行し，素朴な方法（消せる3連続がなくなるまで消す）とも比べる。
from pseudo import Array, report

def crush(s):
    ch, num = Array([]), Array([])
    for i in range(1, len(s) + 1):
        c = s[i - 1]
        top = ch.length
        if top > 0 and ch[top] == c:
            num[top] = num[top] + 1
            if num[top] == 3:
                ch.remove_last()
                num.remove_last()
        else:
            ch.append(c)
            num.append(1)
    r = ""
    for i in range(1, ch.length + 1):
        for _ in range(num[i]):
            r += ch[i]
    return r

out = crush("bccaabbbacaaaa")
print("戻り値", out)
# 参考：前から1文字ずつ読みながら3個そろうたびに消す手順を，list で再現して同じになるか確かめる
def naive(s):
    st = []
    for c in s:
        st.append(c)
        if len(st) >= 3 and st[-1] == st[-2] == st[-3]:
            del st[-3:]
    return "".join(st)
print("参考（素朴な方法）", naive("bccaabbbacaaaa"))

OPTIONS = {"ア": "b", "イ": "ac", "ウ": "ba", "エ": "bccca", "オ": "bccaaaca"}
correct, notes = [], {}
for m, v in OPTIONS.items():
    ok = v == out
    notes[m] = f"\"{v}\"：実行結果 \"{out}\" と{'一致' if ok else '不一致'}"
    if ok:
        correct.append(m)
report(correct, notes)
