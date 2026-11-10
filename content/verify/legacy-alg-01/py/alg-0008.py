"""
alg-0008：スタックを使った括弧の対応チェック
  関数 check は "(" ")" "[" "]" だけの文字列の括弧の対応が正しければ true を返す。
  空欄 a（最後の return の式）と，check("[()]()") を呼んだときの stack の要素数の最大値 b の組合せを選ぶ。

確かめ方：
  擬似言語を pseudo.Array（要素番号1から）で書き直し，空欄 a に各候補を入れて，
  問題文の例（"([])" "()[]" は true，"([)]" "(()" は false）と境界の入力（空文字列，"(" だけ等）で試す。
  さらに check("[()]()") を実行して stack の要素数の最大値を測り，b と比べる。
"""
from pseudo import Array, report


def pair(c):
    # 関数 pair：")" → "("，"]" → "["
    return {")": "(", "]": "["}[c]


def remove_last(stack):
    # stackの末尾の要素を削除する（Array に削除の操作がないので，末尾を除いた配列を作り直す）
    items = stack.to_list()
    items.pop()
    return Array(items)


def check(s, a):
    # ○論理型: check(文字列型: s)
    stack = Array([])                         # 文字型の配列: stack ← {}
    max_len = 0                               # （確認用）stack の要素数の最大値
    for i in range(1, len(s) + 1):            # for (i を 1 から sの文字数 まで 1 ずつ増やす)
        c = s[i - 1]                          #   c ← s の i 文字目の文字（Python の文字列は0からなので -1）
        if c == "(" or c == "[":              #   if ((c が "(" と等しい) or (c が "[" と等しい))
            stack.append(c)                   #     stackの末尾 に c を追加する
            max_len = max(max_len, stack.length)
        else:                                 #   else
            if stack.length == 0:             #     if (stackの要素数 が 0 と等しい)
                return False, max_len         #       return false
            if stack[stack.length] != pair(c):  #   if (stack[stackの要素数] が pair(c) と等しくない)
                return False, max_len         #       return false
            stack = remove_last(stack)        #     stackの末尾の要素を削除する
    return a(stack), max_len                  # return 空欄 a


A = {
    "true": lambda st: True,
    "stackの要素数 が 0 と等しい": lambda st: st.length == 0,
}

CASES = [
    ("([])", True), ("()[]", True), ("([)]", False), ("(()", False),   # 問題文の例
    ("", True), ("(", False), (")", False), ("[[", False), ("[()]()", True),
]

a_ok = {}
for name, a in A.items():
    got = [check(s, a)[0] for s, _ in CASES]
    a_ok[name] = got == [e for _, e in CASES]
    print(f"a = {name}: {got} → {'すべて期待どおり' if a_ok[name] else '期待と違う入力あり'}")

_, b_value = check("[()]()", A["stackの要素数 が 0 と等しい"])
_, b_value_true = check("[()]()", A["true"])
print('check("[()]()") の stack の要素数の最大値：', b_value, b_value_true)

OPTIONS = {
    "ア": ("true", 2), "イ": ("true", 3),
    "ウ": ("stackの要素数 が 0 と等しい", 2), "エ": ("stackの要素数 が 0 と等しい", 3),
}
correct, notes = [], {}
for mark, (a_name, b) in OPTIONS.items():
    ok = a_ok[a_name] and b == b_value
    notes[mark] = (f"a={a_name}：例と境界の入力で{'期待どおり' if a_ok[a_name] else '\"(()\" などで true を返し誤り'}，"
                   f"b={b}：実測の最大値 {b_value} と{'一致' if b == b_value else '一致しない'}")
    if ok:
        correct.append(mark)
report(correct, notes)
