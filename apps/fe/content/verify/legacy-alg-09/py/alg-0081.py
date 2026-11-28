"""
alg-0081：再帰関数 total の終了条件（空欄 a・b）
  total(n) は 1 から n までの和を返す。if (n が a と等しい) return b の a・b を選ぶ。
確かめ方：
  各選択肢で total を Python に書き直し、n = 1〜10 の結果を n(n+1)/2 と比べる。
  終了条件に届かず再帰が止まらない場合は、深さの上限を超えたら「誤り」とする。
"""
from pseudo import report

MAX_DEPTH = 200  # 再帰が止まらない選択肢を見つけるための上限


def make_total(a, b):
    """空欄 a・b に選択肢の値を入れた total を返す"""
    def total(n, depth=0):
        if depth > MAX_DEPTH:
            raise RecursionError("終了条件に届かず再帰が止まらない")
        if n == a:                       # if (n が a と等しい)
            return b                     #   return b
        # endif
        return n + total(n - 1, depth + 1)  # return n + total(n − 1)
    return total


OPTIONS = {"ア": (0, 1), "イ": (1, 0), "ウ": (1, 1), "エ": (2, 2)}
CASES = [(n, n * (n + 1) // 2) for n in range(1, 11)]  # 境界 n = 1 を含む

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    total = make_total(a, b)
    got, ok = [], True
    for n, want in CASES:
        try:
            r = total(n)
        except RecursionError as e:
            r = f"エラー({e})"
        got.append(r)
        if r != want:
            ok = False
    notes[mark] = f"a={a}, b={b}: n=1..10 の結果 {got}（期待 {[w for _, w in CASES]}）"
    if ok:
        correct.append(mark)
report(correct, notes)
