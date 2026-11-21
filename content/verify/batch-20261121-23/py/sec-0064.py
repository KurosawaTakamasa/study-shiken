# sec-0064：SBOM から、影響を受ける版の部品Jを直接・間接に使う製品を挙げる
from pseudo import report

# 図1：部品（名前, 版）→ 内部で使う部品
DEPS = {
    ("K", (1, 2)): [("J", (2, 3))],
    ("K", (1, 3)): [("J", (2, 4))],
    ("M", (4, 0)): [("J", (1, 9))],
    ("N", (2, 0)): [("K", (1, 2))],
}
# 図2：部品J の 版2.0 以上、版2.4 未満
def vulnerable(part):
    name, ver = part
    return name == "J" and (2, 0) <= ver < (2, 4)

# 表1
PRODUCTS = {
    "(一)": [("J", (2, 4)), ("S", (1, 0))],
    "(二)": [("N", (2, 0))],
    "(三)": [("J", (2, 0)), ("S", (1, 0))],
    "(四)": [("M", (4, 0))],
    "(五)": [("K", (1, 2)), ("J", (2, 4))],
    "(六)": [("K", (1, 3)), ("S", (1, 0))],
}

def all_parts(direct):   # 直接と間接の部品をすべて集める（深さ優先）
    seen, stack = set(), list(direct)
    while stack:
        p = stack.pop()
        if p not in seen:
            seen.add(p)
            stack.extend(DEPS.get(p, []))
    return seen

affected = [k for k, d in PRODUCTS.items() if any(vulnerable(p) for p in all_parts(d))]
OPTIONS = {
    "ア": ["(三)"],
    "イ": ["(三)", "(五)"],
    "ウ": ["(一)", "(二)", "(三)", "(五)", "(六)"],
    "エ": ["(二)", "(三)", "(五)"],
    "オ": ["(二)", "(五)"],
    "カ": ["(二)", "(三)", "(四)", "(五)"],
}
detail = {k: sorted(f"{n}{v[0]}.{v[1]}" for n, v in all_parts(d) if n == "J") for k, d in PRODUCTS.items()}
correct, notes = [], {}
for mark, sel in OPTIONS.items():
    ok = sel == affected
    notes[mark] = f"{sel}：実際に影響を受けるのは {affected}（各製品の部品J {detail}）"
    if ok:
        correct.append(mark)
report(correct, notes)
