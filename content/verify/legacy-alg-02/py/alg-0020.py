"""
alg-0020：逆ポーランド記法の式の計算
  関数 calc に {"3", "4", "+", "2", "×", "7", "5", "−", "−"} を渡したときの
    a：戻り値
    b：配列 st の要素数の最大値
  の組合せを選ぶ問題。

確かめ方：
  擬似言語のプログラムを1行ずつ Python に書き直し（配列 st は pseudo.Array で要素番号1から）、
  st に追加するたびに要素数を記録して最大値を求める。得られた (a, b) を解答群と比べる。
  問題文の例 (3 + 4) × 2 = 14 や、数1つだけの式、引き算の順序（x − y）が分かる式でも試す。
"""
from pseudo import Array, report


def remove_last(st):
    """「stの末尾の要素を削除する」。pseudo.Array に削除がないので、末尾を除いた配列を作り直す"""
    items = st.to_list()
    if not items:
        raise IndexError("要素数0の配列から削除しようとした")
    return Array(items[:-1])


def calc(tokens):
    """擬似言語の calc を書き直したもの。(戻り値, st の要素数の最大値) を返す"""
    st = Array([])                                        # 整数型の配列: st ← {}
    max_len = 0
    for i in range(1, tokens.length + 1):                 # for (i を 1 から tokensの要素数 まで …)
        if tokens[i] == "+" or tokens[i] == "−" or tokens[i] == "×":
            y = st[st.length]                             #   y ← st[stの要素数]
            st = remove_last(st)                          #   stの末尾の要素を削除する
            x = st[st.length]                             #   x ← st[stの要素数]
            st = remove_last(st)                          #   stの末尾の要素を削除する
            if tokens[i] == "+":
                st.append(x + y)                          #   stの末尾 に x + y を追加する
            elif tokens[i] == "−":
                st.append(x - y)                          #   stの末尾 に x − y を追加する
            else:
                st.append(x * y)                          #   stの末尾 に x × y を追加する
        else:
            st.append(int(tokens[i]))                     #   stの末尾 に int(tokens[i]) を追加する
        max_len = max(max_len, st.length)
    return st[1], max_len                                 # return st[1]


# 問題文の例と、自分で考えた入力で、書き直しが正しいかを確かめる
for toks, want in (
    (["3", "4", "+", "2", "×"], 14),                      # (3 + 4) × 2
    (["8"], 8),                                           # 数1つだけ
    (["9", "2", "−"], 7),                                 # x − y の順（9 − 2）
    (["1", "2", "3", "4", "×", "×", "−"], 1 - 2 * 3 * 4),  # スタックが深くなる式
):
    got, m = calc(Array(toks))
    print(f"{toks} → {got}（st の最大要素数 {m}）")
    assert got == want

a, b = calc(Array(["3", "4", "+", "2", "×", "7", "5", "−", "−"]))
print(f"問題の式：戻り値 {a}、st の要素数の最大値 {b}")

OPTIONS = {"ア": (12, 2), "イ": (12, 3), "ウ": (-16, 3), "エ": (26, 3)}
correct, notes = [], {}
for mark, (oa, ob) in OPTIONS.items():
    if (oa, ob) == (a, b):
        correct.append(mark)
    notes[mark] = (f"a={oa}（実行結果 {a}：{'一致' if oa == a else '不一致'}）、"
                   f"b={ob}（実行結果 {b}：{'一致' if ob == b else '不一致'}）")
report(correct, notes)
