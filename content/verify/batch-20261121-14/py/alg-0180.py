# alg-0180：略記の展開。空欄 a に各式を入れて実行し、例 "A2[B]"→"ABB"、"2[AB]C"→"ABABC" と
# 入れ子の例でも正しいか、さらに expand("2[A3[B]C]") の結果が選択肢の b と一致するかを確かめる。
from pseudo import Array, report

def repeat(t, n):
    return t * n

def expand(s, fa):
    strSt = Array([]); numSt = Array([])
    cur = ""; num = 0
    for i in range(1, len(s) + 1):
        c = s[i - 1]
        if c.isdigit():
            num = int(c)
        elif c == "[":
            strSt.append(cur); numSt.append(num); cur = ""
        elif c == "]":
            prev = strSt[strSt.length]; strSt.remove_last()
            cnt = numSt[numSt.length]; numSt.remove_last()
            cur = fa(prev, cur, cnt)
        else:
            cur = cur + c
    return cur

A1 = lambda p, c, n: p + repeat(c, n)
A2 = lambda p, c, n: repeat(c, n) + p
A3 = lambda p, c, n: repeat(p, n) + c
A4 = lambda p, c, n: repeat(p + c, n)
OPTIONS = {"ア": (A1, "ABBCABBCABBC"), "イ": (A2, "ABBBCABBBC"), "ウ": (A2, "BBBACBBBAC"),
           "エ": (A1, "ABBBCABBBC"), "オ": (A3, "AAABC"), "カ": (A4, "ABABABCABABABC")}
CASES = [("A2[B]", "ABB"), ("2[AB]C", "ABABC"), ("X2[Y3[Z]]W", "XYZZZYZZZW"), ("ABC", "ABC"), ("9[A]", "A" * 9)]
correct, notes = [], {}
for mark, (fa, b) in OPTIONS.items():
    try:
        okcases = all(expand(s, fa) == e for s, e in CASES)
        res = expand("2[A3[B]C]", fa)
        ok = okcases and res == b
        notes[mark] = f"例と境界の入力 {'すべて正しい' if okcases else '誤りあり'}／expand(\"2[A3[B]C]\")={res}、選択肢の b={b} → {'一致' if ok else '不一致'}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok: correct.append(mark)
report(correct, notes)
