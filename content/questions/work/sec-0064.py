"""
sec-0064（ソフトウェア部品の一覧（SBOM）による，脆弱性が公表された部品を含む製品の特定）の確かめ用プログラム。
図1の依存の関係をたどって各製品が使っている部品Jの版を求め，図2の範囲（版2.0 以上，版2.4 未満）に入る製品を挙げ，
解答群のうち正解の「エ」だけが一致することを assert で確かめます。誤りの選択肢が，それぞれの誤解から出る組合せであることも確かめます。
（トレース表はないので，何も print しません）
"""

DEPS = {
    ("K", (1, 2)): [("J", (2, 3))],
    ("K", (1, 3)): [("J", (2, 4))],
    ("M", (4, 0)): [("J", (1, 9))],
    ("N", (2, 0)): [("K", (1, 2))],
}
PRODUCTS = {
    "(一)": [("J", (2, 4)), ("S", (1, 0))],
    "(二)": [("N", (2, 0))],
    "(三)": [("J", (2, 0)), ("S", (1, 0))],
    "(四)": [("M", (4, 0))],
    "(五)": [("K", (1, 2)), ("J", (2, 4))],
    "(六)": [("K", (1, 3)), ("S", (1, 0))],
}


def parts(direct, depth=None):
    """直接使っている部品から，依存の関係を depth 段までたどった部品の集合（depth=None は最後まで）"""
    found = set(direct)
    frontier = list(direct)
    level = 0
    while frontier and (depth is None or level < depth):
        nxt = []
        for p in frontier:
            for q in DEPS.get(p, []):
                if q not in found:
                    found.add(q)
                    nxt.append(q)
        frontier = nxt
        level += 1
    return found


def affected(in_range, depth=None):
    names = [n for n, direct in PRODUCTS.items() if any(c == "J" and in_range(v) for c, v in parts(direct, depth))]
    return "，".join(names)


CORRECT = lambda v: (2, 0) <= v < (2, 4)
CHOICES = {
    "ア": "(三)",
    "イ": "(三)，(五)",
    "ウ": "(一)，(二)，(三)，(五)，(六)",
    "エ": "(二)，(三)，(五)",
    "オ": "(二)，(五)",
    "カ": "(二)，(三)，(四)，(五)",
}
answer = affected(CORRECT)
assert [k for k, v in CHOICES.items() if v == answer] == ["エ"]
assert affected(CORRECT, depth=0) == CHOICES["ア"]  # 直接使っている部品だけを見た
assert affected(CORRECT, depth=1) == CHOICES["イ"]  # 1段先までしか見ていない
assert affected(lambda v: v[0] == 2) == CHOICES["ウ"]  # 修正された版も含めた
assert affected(lambda v: (2, 0) < v < (2, 4)) == CHOICES["オ"]  # 「以上」を「より後」と取り違えた
assert affected(lambda v: v < (2, 4)) == CHOICES["カ"]  # 下限を見落とした
