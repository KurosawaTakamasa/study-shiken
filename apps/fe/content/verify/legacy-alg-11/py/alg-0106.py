"""
alg-0106：ビット列による集合の表現
  整数 s の下から k 桁目のビットが1なら科目 k を履修している。
  関数 toList は s に含まれる科目番号を昇順に配列で返す。
  空欄 a（k 番目のビットだけが1のマスク）と，toList(22 ∧ 13) の戻り値 b の組合せを選ぶ。

確かめ方：
  空欄 a に各選択肢の式を入れて toList を実行し，
  (1) 0〜31 のすべての s で，定義どおりの科目一覧（下から k 桁目が1の k）になるか
  (2) toList(22 ∧ 13) の結果が選択肢の b と一致するか
  の両方を満たすものを正解とする。∧ は Python の &，<< は Python の << で表す。
"""
from pseudo import Array, report


def to_list(s, a):
    """a(k) が空欄 a の式"""
    result = Array()                          # 整数型の配列: result ← {}
    for k in range(1, 6):                     # for (k を 1 から 5 まで 1 ずつ増やす)
        if (s & a(k)) != 0:                   #   if ((s ∧ (a)) が 0 と等しくない)
            result.append(k)                  #     resultの末尾 に k を追加する
    return result                             # return result


def expected(s):
    """問題文の定義：2進数で下から k 桁目（k=1 が最下位）が1なら科目 k"""
    return [k for k in range(1, 6) if (s >> (k - 1)) & 1 == 1]


# 問題文の例：22 は科目2,3,5（定義の書き写しが正しいかの確認）
assert expected(22) == [2, 3, 5]
assert expected(13) == [1, 3, 4]   # 科目1,3,4 の生徒は 13（= 1 + 4 + 8）

OPTIONS = {
    "ア": (lambda k: 1 << (k - 1), [2, 3, 5]),
    "イ": (lambda k: 1 << (k - 1), [3]),
    "ウ": (lambda k: 1 << k, [2]),
    "エ": (lambda k: k << 1, [3]),
}
arg = 22 & 13
print("22 ∧ 13 =", arg)

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    bad = [s for s in range(32) if to_list(s, a).to_list() != expected(s)]
    a_ok = not bad
    got = to_list(arg, a).to_list()
    b_ok = got == b
    notes[mark] = (f"toList(22∧13={arg}) → {got}（選択肢 b {b}：{'一致' if b_ok else '不一致'}）、"
                   f"0〜31で定義と違う s の数 {len(bad)}" + (f"（例 s={bad[0]}: {to_list(bad[0], a).to_list()} 正しくは {expected(bad[0])}）" if bad else ""))
    if a_ok and b_ok:
        correct.append(mark)
report(correct, notes)
