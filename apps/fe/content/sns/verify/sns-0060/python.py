# sns-0060 の検証：隣り合う同じ値を打ち消すスタックの関数 f を
# f({1, 2, 2, 1, 3, 3, 4}) で呼び出したときの戻り値を、擬似言語どおりに実行して求める。
# 擬似言語の配列は要素番号 1 から、Python の list は 0 からなので、添字は 1 を引いて使う。
import json


def f(a):
    st = []
    n = 0
    for i in range(1, len(a) + 1):
        # and の左側が偽なら右側を評価しない（Python の and も同じ動き）
        if (n > 0) and (st[n - 1] == a[i - 1]):
            st.pop()          # stの末尾の要素を削除する
            n = n - 1
        else:
            st.append(a[i - 1])  # stの末尾 に a[i] を追加する
            n = n + 1
    return st


def fmt(arr):
    return "{" + ", ".join(str(x) for x in arr) + "}"


computed = fmt(f([1, 2, 2, 1, 3, 3, 4]))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["{1, 1, 4}", "{1, 2, 1, 3, 4}", "{1, 2, 3, 4}", "{4}"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
matched = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0060",
    "language": "python",
    "computed": computed,
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
