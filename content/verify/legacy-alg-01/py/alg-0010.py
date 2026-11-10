"""
alg-0010：10進数から2進数への変換（toBinary）
  while の中で s に何を連結するか（空欄）を選ぶ問題。
確かめ方：
  4つの選択肢を空欄に入れた toBinary を、問題文の例 6 → "110" と、
  1、2、7、8、10、255、256、1023 などの入力で実行し、Python の format(n, "b") と比べる。
  str は「0 又は 1 だけを受け取る」関数なので、それ以外を渡したら誤りとしてエラーにする。
"""
from pseudo import div, mod, report


def pstr(x):
    """問題文の関数 str：整数 0 又は 1 を受け取り "0" 又は "1" を返す。ほかの値は想定外なのでエラー"""
    if x not in (0, 1):
        raise ValueError(f"str に 0・1 以外の値 {x} を渡している")
    return "0" if x == 0 else "1"


def to_binary(n, blank):
    s = ""                       # 文字列型: s ← ""
    while n > 0:                 # while (n > 0)
        s = blank(s, n)          #   s ← 空欄
        n = div(n, 2)            #   n ← n ÷ 2 の商
    return s                     # return s


OPTIONS = {
    "ア": lambda s, n: s + pstr(mod(n, 2)),
    "イ": lambda s, n: pstr(mod(n, 2)) + s,
    "ウ": lambda s, n: s + pstr(div(n, 2)),
    "エ": lambda s, n: pstr(div(n, 2)) + s,
}
CASES = [6, 1, 2, 3, 7, 8, 10, 13, 255, 256, 1023]

correct, notes = [], {}
for mark, blank in OPTIONS.items():
    got = []
    try:
        for n in CASES:
            got.append(to_binary(n, blank))
        bad = [(n, g) for n, g in zip(CASES, got) if g != format(n, "b")]
        ok = not bad
        notes[mark] = "すべて正しい2進数（6 → \"110\"）" if ok else f"誤り：例 {bad[0][0]} → \"{bad[0][1]}\"（正しくは \"{format(bad[0][0], 'b')}\"）"
    except Exception as e:
        ok = False
        notes[mark] = f"実行時エラー（n={CASES[len(got)]}、途中まで {got}）：{e}"
    print(mark, notes[mark])
    if ok:
        correct.append(mark)

# （レビューで追加）str の「0 又は 1 だけ」という決まりを外して、ふつうの数→文字列の変換にしても
# ウ・エが「たまたま」正しくならないかを確かめる。決まりのせいだけで落ちているのではないことを示すため。
for mark in ("ウ", "エ"):
    loose = (lambda s, n: s + str(div(n, 2))) if mark == "ウ" else (lambda s, n: str(div(n, 2)) + s)
    got = [to_binary(n, loose) for n in CASES]
    bad = [(n, g) for n, g in zip(CASES, got) if g != format(n, "b")]
    notes[mark] += f"／str の決まりを外しても {len(bad)} 件で誤り（例 {bad[0][0]} → \"{bad[0][1]}\"）"
    print(mark, notes[mark])
report(correct, notes)
