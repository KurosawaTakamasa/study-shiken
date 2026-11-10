r"""
alg-0028：2分木の高さ（再帰）の検証

問題の要約：
  関数 height(n) は n を根とする部分木の高さ（根から葉までの最長経路の節の個数。空の木は 0）を返す。
  空欄 a は return の式、空欄 b は図1の木の根 A で呼んだときの height の呼出し回数（最初の呼出しを含む）。

図1の木（SVG の座標と線から読み取った形）：
        A
      /   \
     B     C
    / \     \
   D   E     F
            /
           G
  （C から F への線は右下へ、F から G への線は左下へ伸びているので、F は C の右の子、G は F の左の子）
  問題文のとおり、高さは A-C-F-G の 4。

確かめ方：
  Node クラスを作って図1の木を組み立て、空欄 a に各選択肢の式を入れて実行し、
  戻り値が 4 になるか、呼出し回数が選択肢の b と一致するかを確かめる。
  境界の入力（空の木、節1個、一直線の木）で、高さの定義どおりかも確かめる。
"""
from pseudo import report


class Node:
    """2分木の節。left・right は子の参照。子がないときは None（擬似言語の「未定義」）"""
    def __init__(self, name, left=None, right=None):
        self.name, self.left, self.right = name, left, right


calls = 0


def make_height(expr):
    """空欄 a に expr(n, height) を入れた height を作る"""
    def height(n):
        global calls
        calls += 1
        # if (n が 未定義) / return 0 / endif
        if n is None:
            return 0
        # return a
        return expr(n, height)
    return height


EXPRS = {
    "ア": (lambda n, h: max(h(n.left), h(n.right)) + 1, 15),
    "イ": (lambda n, h: max(h(n.left), h(n.right)) + 1, 7),
    "ウ": (lambda n, h: h(n.left) + h(n.right) + 1, 15),
    "エ": (lambda n, h: h(n.left) + h(n.right) + 1, 7),
}

# 図1の木
G = Node("G")
F = Node("F", left=G)
C = Node("C", right=F)
D, E = Node("D"), Node("E")
B = Node("B", D, E)
A = Node("A", B, C)

# 境界の入力：(木, 定義どおりの高さ)
chain = Node("1", Node("2", None, Node("3")))
# 一直線の木は和の式でも 3 になってしまうので、左右に子がある節3個の木（高さ 2）も入れて区別する
BOUNDARY = [(None, 0), (Node("x"), 1), (chain, 3), (Node("r", Node("l"), Node("s")), 2)]

correct, notes = [], {}
for mark, (expr, b_val) in EXPRS.items():
    h = make_height(expr)
    calls = 0
    value = h(A)
    n_calls = calls
    boundary = []
    for t, want in BOUNDARY:
        boundary.append(h(t) == want)
    ok = value == 4 and n_calls == b_val and all(boundary)
    notes[mark] = (f"図1で戻り値 {value}（問題文は 4）、呼出し {n_calls} 回（選択肢の b は {b_val}）。"
                   f"境界の木（空・節1個・一直線3個・左右に子のある3個）で定義どおり：{boundary}")
    print(mark, notes[mark])
    if ok:
        correct.append(mark)
report(correct, notes)
