"""
alg-0037：2分木の後順の走査

■ 問題の要約
  式 (a × b) + (c − d) の2分木を，配列 tree に「根は1，k の左の子は 2k，右の子は 2k+1」で格納する。
  tree ← {"+", "×", "−", "a", "b", "c", "d"}。手続 post(1) で出力される順を選ぶ。

■ 確かめ方
  post を Python に書き直して実行し，出力の並びと各選択肢を比べる。
  境界の入力として，要素数1の木と要素数3の木でも動かし，範囲外の番号を読まないことも確かめる
  （Array は範囲の外の番号でエラーになる）。
"""
from pseudo import Array, report


def run_post(values):
    tree = Array(values)          # 大域: 文字列型の配列: tree ← {...}
    out = []

    def post(k):                  # ○post(整数型: k)
        if k > tree.length:       #   if (k > treeの要素数)
            return                #     return
        post(2 * k)               #   post(2 × k)
        post(2 * k + 1)           #   post(2 × k + 1)
        out.append(tree[k])       #   tree[k] を出力する

    post(1)
    return out


out = run_post(["+", "×", "−", "a", "b", "c", "d"])
print("出力", out)
print("要素数1", run_post(["x"]), "要素数3", run_post(["+", "a", "b"]))

OPTIONS = {
    "ア": "+　×　a　b　−　c　d",
    "イ": "a　b　×　c　d　−　+",
    "ウ": "a　b　c　d　×　−　+",
    "エ": "a　×　b　+　c　−　d",
}
correct, notes = [], {}
for mark, text in OPTIONS.items():
    seq = text.split("　")
    ok = (seq == out)
    notes[mark] = f"{seq}：{'出力と一致' if ok else f'出力 {out} と違う'}"
    if ok:
        correct.append(mark)
report(correct, notes)
