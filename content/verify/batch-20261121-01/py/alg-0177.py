# alg-0177：整理券クラス。main を書き直して実行し、出力と各選択肢を比べる。
from pseudo import report

class G:
    nextNo = 1

class Ticket:
    def __init__(self):
        self.no = G.nextNo      # その時点の nextNo を格納してから
        G.nextNo += 1           # nextNo を 1 増やす

def main():
    G.nextNo = 1
    a = Ticket()
    b = Ticket()
    c = a                       # 参照の複写（同じインスタンス）
    Ticket()                    # 参照は捨てるが nextNo は進む
    a = Ticket()
    d = b
    b = Ticket()
    return [a.no, b.no, c.no, d.no, G.nextNo]

out = main()
OPTIONS = {"ア": [4, 5, 1, 2, 6], "イ": [3, 4, 1, 2, 5], "ウ": [4, 5, 4, 5, 6], "エ": [5, 7, 3, 6, 8]}
correct, notes = [], {}
for m, exp in OPTIONS.items():
    ok = exp == out
    notes[m] = f"選択肢 {exp}／実行結果 {out}：" + ("一致" if ok else "不一致")
    if ok:
        correct.append(m)
notes["イ"] += "（参照を捨てた Ticket() でも番号が進むことを忘れた誤り）"
notes["ウ"] += "（c ← a を別名ではなく後の a に追随すると考えた誤り）"
report(correct, notes)
