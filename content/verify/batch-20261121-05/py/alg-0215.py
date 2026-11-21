# alg-0215：insert の空欄 a に各選択肢を入れて実行。どの開始位置・どの x でも性質を保ち、
# b が問題文の呼出しの結果と一致するものを選ぶ。
import itertools
from pseudo import Array, report


class ListElement:
    def __init__(self, x):
        self.val, self.next = x, None


def build(vals):
    """vals の順に環状につなぐ。要素の参照を Array で返す"""
    els = Array([ListElement(v) for v in vals])
    for k in range(1, els.length + 1):
        els[k].next = els[k + 1] if k < els.length else els[1]
    return els


def insert(start, x, a):
    p = start
    e = ListElement(x)
    found = False
    guard = 0
    while True:  # do ～ while
        guard += 1
        if guard > 1000:
            raise RuntimeError("終わらない繰返し")
        if p.val <= x and x <= p.next.val:
            found = True
        elif a(p, x):
            found = True
        else:
            p = p.next
        if not (found == False and p is not start):
            break
    e.next = p.next
    p.next = e


def walk(el, k):
    out = [el.val]
    for _ in range(k):
        el = el.next
        out.append(el.val)
    return out


def valid(el):
    """環状で、最小から昇順・最大の次が最小になっているか（下がる箇所が1か所以下）"""
    vals, p = [el.val], el.next
    while p is not el:
        vals.append(p.val)
        p = p.next
    drops = sum(1 for k in range(len(vals)) if vals[k] > vals[(k + 1) % len(vals)])
    return drops <= 1


A_A = lambda p, x: p.val > p.next.val and x >= p.val
A_B = lambda p, x: x >= p.val or x <= p.next.val
A_C = lambda p, x: p.val > p.next.val and (x >= p.val or x <= p.next.val)
OPTIONS = {
    "ア": (A_A, [5, 8, 1, 12, 15, 2]),
    "イ": (A_B, [5, 8, 1, 12, 15, 2]),
    "ウ": (A_C, [5, 8, 12, 15, 1, 2]),
    "エ": (A_C, [5, 8, 12, 15, 2, 1]),
    "オ": (A_C, [5, 8, 12, 15, 1, 1]),
}


def example(a):
    els = build([5, 8, 12, 15, 2])
    insert(els[2], 1, a)  # 値が 8 の要素を start
    return walk(els[1], 5)  # 値が 5 の要素から5回たどる


# 試す入力：昇順に並べた値（1〜4、要素数1〜4）を回転させたリスト、全ての start、x は 0〜5
CASES = []
for n in range(1, 5):
    for vals in itertools.combinations_with_replacement(range(1, 5), n):
        for rot in range(n):
            for s in range(1, n + 1):
                for x in range(0, 6):
                    CASES.append((list(vals[rot:] + vals[:rot]), s, x))


def check_all(a):
    for vals, s, x in CASES:
        els = build(vals)
        insert(els[s], x, a)
        if not valid(els[1]):
            return (vals, s, x)
    return None


correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        got = example(a)
        bad = check_all(a)
        ok = bad is None and got == b
        notes[mark] = f"例の結果 {got}／選択肢 b {b}、" + ("全入力で性質を保つ" if bad is None else f"性質が崩れる反例（値, start番号, x）{bad}")
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
