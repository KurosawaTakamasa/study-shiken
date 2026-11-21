# alg-0177：整理券クラス Ticket。main を実行して出力を求め、解答群の各並びと比べる。
from pseudo import Array, report

state = {"nextNo": 1}

class Ticket:
    def __init__(self):
        # メンバ変数 no に nextNo を格納し、その後 nextNo を1増やす
        self.no = state["nextNo"]
        state["nextNo"] += 1

def main():
    a = Ticket()
    b = Ticket()
    c = a
    Ticket()          # 参照をどこにも格納しない（それでも nextNo は進む）
    a = Ticket()
    d = b
    b = Ticket()
    return Array([a.no, b.no, c.no, d.no, state["nextNo"]])

out = main().to_list()
OPTIONS = {"ア": [4, 5, 1, 2, 6], "イ": [3, 4, 1, 2, 5], "ウ": [4, 5, 4, 5, 6], "エ": [5, 7, 3, 6, 8]}
correct, notes = [], {}
for mark, exp in OPTIONS.items():
    ok = out == exp
    notes[mark] = f"選択肢 {exp}／実行結果 {out} → {'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
