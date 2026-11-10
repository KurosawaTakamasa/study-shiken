"""
alg-0095：配列 st をスタックとして使う push / pop
  手続 test を呼び出したときに出力される値の順を、解答群から選ぶ。
確かめ方：
  st を1から数える Array で作り、push は末尾への追加、pop は「st[stの要素数] を読んで末尾を削除」
  をそのまま書き直す。test を実行して出力を記録し、各選択肢の並びと比べる。
  境界として、空のスタックで pop すると st[0] を読むことになり、エラーになることも確かめる。
"""
from pseudo import Array, report

st = Array([])   # 大域: 整数型の配列: st ← {}   // 要素数0の配列
output = []


def push(x):
    """○push(整数型: x)"""
    st.append(x)                       # stの末尾 に x を追加する


def remove_last(arr):
    """「stの末尾の要素を削除する」。Array に削除の部品がないので、末尾を除いた並びで作り直す"""
    return Array(arr.to_list()[:-1])


def pop():
    """○整数型: pop()"""
    global st
    v = st[st.length]                  # 整数型: v ← st[stの要素数]
    st = remove_last(st)               # stの末尾の要素を削除する
    return v                           # return v


def test():
    """○test()"""
    push(1)
    push(2)
    output.append(pop())               # pop() の戻り値を出力する
    push(3)
    push(4)
    output.append(pop())
    output.append(pop())
    push(5)


test()
print("出力:", output, " 終了時の st:", st)

# 境界：空のスタックからの pop は範囲外（st[0]）でエラーになる
st = Array([])
try:
    pop()
    print("空の pop：エラーにならなかった")
except Exception as e:
    print("空の pop：", e)

OPTIONS = {"ア": [2, 3, 4], "イ": [2, 4, 3], "ウ": [1, 3, 4], "エ": [4, 3, 2]}
correct, notes = [], {}
for mark, seq in OPTIONS.items():
    ok = seq == output
    notes[mark] = f"{seq} → 実行結果 {output} と{'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
