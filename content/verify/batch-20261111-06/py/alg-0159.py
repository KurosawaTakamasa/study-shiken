# alg-0159：二つのスタックによる取消しとやり直し
# 空欄 a に各選択肢の文を入れて applyOps を実行し、例の戻り値が選択肢の b と一致するかを確かめる。
from pseudo import Array, report

def apply_ops(ops_list, a_kind):
    ops = Array(ops_list)
    total = 0
    st = {"undo": Array([]), "redo": Array([])}
    for i in range(1, ops.length + 1):
        if ops[i] > 0:
            total += ops[i]
            st["undo"].append(ops[i])
            # 空欄 a
            if a_kind == "redo_remove_last":
                st["redo"].remove_last()        # 要素がないとエラー
            elif a_kind == "redo_clear":
                st["redo"] = Array([])
            elif a_kind == "undo_clear":
                st["undo"] = Array([])
        elif ops[i] == 0 and st["undo"].length > 0:
            v = st["undo"][st["undo"].length]
            st["undo"].remove_last()
            total -= v
            st["redo"].append(v)
        elif ops[i] == -1 and st["redo"].length > 0:
            v = st["redo"][st["redo"].length]
            st["redo"].remove_last()
            total += v
            st["undo"].append(v)
    return total

# 仕様どおりの参照実装（Python の list で、表1と「加算をするとやり直せなくなる」の説明をそのまま書く）
def reference(ops):
    total, undo, redo = 0, [], []
    for x in ops:
        if x > 0:
            total += x; undo.append(x); redo = []
        elif x == 0 and undo:
            v = undo.pop(); total -= v; redo.append(v)
        elif x == -1 and redo:
            v = redo.pop(); total += v; undo.append(v)
    return total

EXAMPLE = [4, 6, 0, 0, 3, -1, 0, -1, -1]
BOUNDARY = [[5], [0, -1], [5, 0, -1], [5, 0, 7, -1], [1, 2, 0, 0, -1, -1, -1], [2, 0, 3, 0, 0, -1, -1], [3, 0, 0, -1, -1, 4, 0]]

OPTIONS = {
    "ア": ("redo_remove_last", 3),
    "イ": ("redo_clear", 0),
    "ウ": ("undo_clear", 3),
    "エ": ("redo_clear", 3),
    "オ": ("redo_clear", 13),
}
print("参照実装（仕様）の例の結果:", reference(EXAMPLE))
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        got = apply_ops(EXAMPLE, a)
        bnd = [(apply_ops(c, a), reference(c)) for c in BOUNDARY]
        bnd_ok = all(x == y for x, y in bnd)
        ok = got == b and bnd_ok and got == reference(EXAMPLE)
        notes[mark] = f"a={a}: 例の戻り値 {got}（b={b}）、境界の入力で仕様と一致={bnd_ok} {bnd}"
    except Exception as e:
        ok, notes[mark] = False, f"a={a}: 実行時エラー：{e}"
    if ok:
        correct.append(mark)
    print(mark, notes[mark])
report(correct, notes)
