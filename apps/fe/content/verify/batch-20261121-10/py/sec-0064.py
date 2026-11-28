# sec-0064：SBOM による影響を受ける製品の特定
# 根拠：図1（部品の内部依存）、図2（J の 2.0 以上 2.4 未満が影響）、表1（製品の直接依存）
from pseudo import report

DEPS = {("K", "1.2"): [("J", "2.3")], ("K", "1.3"): [("J", "2.4")], ("M", "4.0"): [("J", "1.9")],
        ("N", "2.0"): [("K", "1.2")]}            # J・S は内部で他の部品を使わない
PRODUCTS = {
    "(一)": [("J", "2.4"), ("S", "1.0")], "(二)": [("N", "2.0")], "(三)": [("J", "2.0"), ("S", "1.0")],
    "(四)": [("M", "4.0")], "(五)": [("K", "1.2"), ("J", "2.4")], "(六)": [("K", "1.3"), ("S", "1.0")],
}
ver = lambda s: tuple(int(x) for x in s.split("."))
def vulnerable(p):
    return p[0] == "J" and ver("2.0") <= ver(p[1]) < ver("2.4")

def all_parts(direct):
    seen, stack = set(), list(direct)
    while stack:
        p = stack.pop()
        if p in seen:
            continue
        seen.add(p)
        stack.extend(DEPS.get(p, []))
    return seen

affected = sorted(k for k, d in PRODUCTS.items() if any(vulnerable(p) for p in all_parts(d)))
OPTIONS = {"ア": ["(三)"], "イ": ["(三)", "(五)"], "ウ": ["(一)", "(二)", "(三)", "(五)", "(六)"],
           "エ": ["(二)", "(三)", "(五)"], "オ": ["(二)", "(五)"], "カ": ["(二)", "(三)", "(四)", "(五)"]}
detail = {k: sorted(f"{a}{b}" for a, b in all_parts(d) if a == "J") for k, d in PRODUCTS.items()}
correct, notes = [], {}
for mark, sel in OPTIONS.items():
    ok = sorted(sel) == affected
    notes[mark] = f"選択 {sel}／影響を受ける製品 {affected}（各製品の J の版 {detail}）"
    if ok:
        correct.append(mark)
report(correct, notes)
