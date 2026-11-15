# sns-0033 の検証：手続 proc を proc({5, 8, 2, 6}) で呼び出したときに出力される値を求める。
# st はスタック（末尾に追加・末尾を削除）、q はキュー（末尾に追加・先頭を削除）として使う。
# 擬似言語の配列は要素番号が 1 から始まるので、st[stの要素数] は Python の st[len(st) - 1]、q[1] は q[0] にあたる。
import json

outputs = []


def proc(st):
    q = []
    while len(st) > 0:
        q.append(st[len(st) - 1])  # qの末尾 に st[stの要素数] を追加する
        st.pop()                    # stの末尾の要素を削除する
    for i in range(1, 2 + 1):
        st.append(q[0])             # stの末尾 に q[1] を追加する
        q.pop(0)                    # qの先頭の要素を削除する
    outputs.append(st[len(st) - 1])  # st[stの要素数] を出力する


proc([5, 8, 2, 6])
computed = " ".join(str(v) for v in outputs)
texts = [("ア", "2"), ("イ", "5"), ("ウ", "6"), ("エ", "8")]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in texts]
hits = [o for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0033",
    "language": "python",
    "computed": computed,
    "answer": hits[0]["choice"] if len(hits) == 1 else None,
    "options": options,
    "notes": "" if len(hits) == 1 else "当てはまる選択肢が1つに決まらない",
}, ensure_ascii=False))
