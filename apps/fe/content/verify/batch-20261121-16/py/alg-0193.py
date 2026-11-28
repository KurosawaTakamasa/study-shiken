# alg-0193：引数で受け取ったインスタンスの変更と，仮引数への新しいインスタンスの代入
# Python の変数も「参照」を持つので，擬似言語の参照の写し（参照の値渡し）をそのまま再現できる。
# 誤りの選択肢が「参照渡し」「別インスタンス扱い」などの読み違いに当たることも，別の読み方で実行して示す。
from pseudo import report

class Label:
    def __init__(self, d, w):
        self.dest, self.weight = d, w

def fix(x, y):
    x.weight = x.weight + 2
    y = Label(y.dest + 1, y.weight + 5)   # 仮引数 y に新しい参照。呼び出し側の q は変わらない
    y.weight = y.weight + 1
    x.dest = y.dest
    y = x                                 # 以後 y は p と同じインスタンス
    y.weight = y.weight * 2

def main():
    p = Label(7, 10)
    q = Label(4, 30)
    fix(p, q)
    return (p.dest, p.weight, q.dest, q.weight)

got = main()
OPTIONS = {"ア": (5, 24, 4, 30), "イ": (5, 24, 5, 24), "ウ": (5, 12, 5, 24), "エ": (5, 12, 4, 30), "オ": (7, 10, 4, 30)}
correct, notes = [], {}
for m, v in OPTIONS.items():
    ok = v == got
    notes[m] = f"選択肢 {v}／実行結果 {got}：{'一致' if ok else '不一致'}"
    if ok:
        correct.append(m)
report(correct, notes)
