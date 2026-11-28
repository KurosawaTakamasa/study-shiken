# alg-0180：略記の展開。空欄 a に各式を入れて expand を実行し、例と "2[A3[B]C]" で確かめる。
from pseudo import Array, report

def repeat(t, n):
    return t * n

def expand(s, a):
    strSt = Array([]); numSt = Array([])
    cur = ""; num = 0
    for i in range(1, len(s) + 1):
        c = s[i - 1]                       # s の i 文字目（1から数える）
        if c.isdigit():
            num = int(c)
        elif c == "[":
            strSt.append(cur); numSt.append(num); cur = ""
        elif c == "]":
            prev = strSt[strSt.length]; strSt.remove_last()
            cnt = numSt[numSt.length]; numSt.remove_last()
            cur = a(prev, cur, cnt)
        else:
            cur = cur + c
    return cur

OPTIONS = {
    "ア": (lambda p, c, n: p + repeat(c, n), "ABBCABBCABBC"),
    "イ": (lambda p, c, n: repeat(c, n) + p, "ABBBCABBBC"),
    "ウ": (lambda p, c, n: repeat(c, n) + p, "BBBACBBBAC"),
    "エ": (lambda p, c, n: p + repeat(c, n), "ABBBCABBBC"),
    "オ": (lambda p, c, n: repeat(p, n) + c, "AAABC"),
    "カ": (lambda p, c, n: repeat(p + c, n), "ABABABCABABABC"),
}
EXAMPLES = [("A2[B]", "ABB"), ("2[AB]C", "ABABC"), ("3[A2[B]]", "ABBABBABB"), ("C", "C")]
correct, notes = [], {}
for m, (a, b) in OPTIONS.items():
    try:
        ex = [expand(s, a) for s, _ in EXAMPLES]
        ok_a = ex == [e for _, e in EXAMPLES]
        val = expand("2[A3[B]C]", a)
        ok = ok_a and val == b
        notes[m] = f"例の結果 {ex}（{'正' if ok_a else '誤'}）、expand(\"2[A3[B]C]\") = {val}、b の選択肢 {b}"
    except Exception as e:
        ok, notes[m] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(m)
report(correct, notes)
