# alg-0058 2進数の文字列の加算：空欄（carry の更新）に各選択肢を入れて実行する
from itertools import product
from pseudo import div, mod, report

def add_binary(x, y, carry_expr):
    r = ""
    carry = 0
    for i in range(len(x), 0, -1):              # i を xの文字数 から 1 まで減らす
        s = int(x[i - 1]) + int(y[i - 1]) + carry  # i 文字目（1から数える）
        r = str(mod(s, 2)) + r
        carry = carry_expr(s)
    if carry == 1:
        r = "1" + r
    return r

OPTIONS = {
    "ア": lambda s: div(s, 2),
    "イ": lambda s: mod(s, 2),
    "ウ": lambda s: s - 1,
    "エ": lambda s: 1,
}
# 問題文の例と、全数（1〜4文字のすべての組）
cases = [("1011", "0110")]
for L in range(1, 5):
    for a in product("01", repeat=L):
        for b in product("01", repeat=L):
            cases.append(("".join(a), "".join(b)))

def expected(x, y):
    return bin(int(x, 2) + int(y, 2))[2:] if (int(x, 2) + int(y, 2)) > 0 else None

correct, notes = [], {}
for mark, f in OPTIONS.items():
    try:
        ex = add_binary("1011", "0110", f)
        bad = []
        for x, y in cases:
            got = add_binary(x, y, f)
            # 先頭の0を含む文字列も許して、値として比べる（"0"+"0"→"0" のような場合）
            if int(got, 2) != int(x, 2) + int(y, 2) or any(ch not in "01" for ch in got):
                bad.append((x, y, got))
        ok = ex == "10001" and not bad
        notes[mark] = f"例の結果 {ex!r}、全数で不一致 {len(bad)} 件 例：{bad[:2]}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
