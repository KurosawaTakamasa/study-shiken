# alg-0110：配列で表したリストと空き要素の再利用。a・b に各選択肢を入れて、問題文の呼出し列と境界の列を実行する。
from pseudo import Array, report

def run(a, b, ops):
    g = {"val": Array([0]*5), "nxt": Array([2, 3, 4, 5, 0]), "head": 0, "free": 1}
    val, nxt = g["val"], g["nxt"]
    out = []
    for op in ops:
        if op[0] == "add":
            if g["free"] == 0: raise RuntimeError("空き要素がないのに add")
            k = g["free"]
            g["free"] = a(g, k)
            val[k] = op[1]; nxt[k] = g["head"]; g["head"] = k
        else:
            if g["head"] == 0: raise RuntimeError("空のリストに removeHead")
            k = g["head"]
            g["head"] = nxt[k]
            nxt[k] = b(g, k)
            g["free"] = k
            out.append(val[k])
    # リストをたどる
    lst, k, seen = [], g["head"], 0
    while k != 0:
        lst.append(val[k]); k = nxt[k]; seen += 1
        if seen > 10: raise RuntimeError("リストが循環")
    fl, k, seen = [], g["free"], 0
    while k != 0:
        fl.append(k); k = nxt[k]; seen += 1
        if seen > 10: raise RuntimeError("空き要素の並びが循環")
    return lst, g["head"], g["free"], fl, out

def ref(ops):
    # 期待値：リストと空き要素の集合を素直に管理した参照実装（値だけ比べる）
    lst, nfree = [], 5
    out = []
    for op in ops:
        if op[0] == "add": lst.insert(0, op[1]); nfree -= 1
        else: out.append(lst.pop(0)); nfree += 1
    return lst, nfree, out

OPTIONS = {
    "ア": (lambda g, k: g["head"], lambda g, k: g["free"]),
    "イ": (lambda g, k: g["nxt"][k], lambda g, k: g["head"]),
    "ウ": (lambda g, k: g["nxt"][k], lambda g, k: 0),
    "エ": (lambda g, k: g["nxt"][k], lambda g, k: g["free"]),
}
EX = [("add",5),("add",7),("add",9),("rm",),("rm",),("add",4),("add",6)]
CASES = [EX,
         [("add",i) for i in range(1,6)] + [("rm",)]*5 + [("add",i) for i in range(11,16)],
         [("add",1),("rm",),("add",2),("rm",),("add",3),("add",4),("add",5),("add",6),("add",7)],
         [("add",1),("add",2),("rm",),("rm",),("add",3),("add",4),("add",5),("add",6),("add",7),("rm",),("rm",)]]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        res = [run(a, b, c) for c in CASES]
        ok = all((r[0], len(r[3]), r[4]) == ref(c) for r, c in zip(res, CASES))
        ex = res[0]
        ok = ok and ex[0] == [6, 4, 5] and ex[1] == 3 and ex[2] == 4
        notes[mark] = f"例：リスト{ex[0]} head={ex[1]} free={ex[2]}；全ケース一致={ok}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{type(e).__name__} {e}"
    if ok: correct.append(mark)
report(correct, notes)
