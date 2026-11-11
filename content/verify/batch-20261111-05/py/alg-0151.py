# alg-0151 チェイン法：空欄 a（add の連結）と b（cmp の出力）
from pseudo import Array, mod, report

def run(a_kind, ops_add, ops_find):
    g = {"M": 5, "head": Array([0] * 5), "keys": Array([0] * 10), "nxt": Array([0] * 10), "used": 0, "cmp": 0}
    def add(k):
        h = mod(k, g["M"]) + 1
        g["used"] += 1
        g["keys"][g["used"]] = k
        if a_kind == "head":
            g["nxt"][g["used"]] = g["head"][h]     # nxt[used] ← head[h]
        else:
            g["nxt"][g["used"]] = 0                # nxt[used] ← 0
        g["head"][h] = g["used"]
    def find(k):
        h = mod(k, g["M"]) + 1
        p = g["head"][h]
        while p != 0:
            g["cmp"] += 1
            if g["keys"][p] == k:
                return p
            p = g["nxt"][p]
        return 0
    for k in ops_add:
        add(k)
    res = [find(k) for k in ops_find]
    return res, g["cmp"]

OPTIONS = {"ア": ("head", 4), "イ": ("head", 5), "ウ": ("head", 6), "エ": ("zero", 2), "オ": ("zero", 5)}
ADDS = [12, 7, 22, 3, 17, 8]
correct, notes = [], {}
for mark, (kind, b) in OPTIONS.items():
    try:
        # find が追加した全キーを見つけられるか（チェイン法として正しいか）
        res_all, _ = run(kind, ADDS, ADDS)
        found_all = all(p != 0 for p in res_all)
        res, cmp = run(kind, ADDS, [7, 13])
        ok = found_all and cmp == b
        notes[mark] = f"全キー探索で見つかる:{found_all}（位置 {res_all}） test の出力 cmp={cmp}（選択肢のb={b}） find(7),find(13)={res}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
