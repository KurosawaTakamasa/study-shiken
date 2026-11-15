"""
sns-0060 の検証：関数 f を f({1, 2, 2, 1, 3, 3, 4}) として呼び出したときの戻り値を求める。
擬似言語の配列（要素番号は1から）を、Python の list（0 から）に置き換えるので、
st[n] は st[n - 1]、a[i] は a[i - 1] として読む。
"""
import json


def f(a):
    st = []
    i = None
    n = 0
    for i in range(1, len(a) + 1):
        # and は左が偽なら右を計算しない（Python の and も同じ）
        if n > 0 and st[n - 1] == a[i - 1]:
            st.pop()  # stの末尾の要素を削除する
            n = n - 1
        else:
            st.append(a[i - 1])  # stの末尾 に a[i] を追加する
            n = n + 1
    return st


def fmt(arr):
    return "{" + ", ".join(str(v) for v in arr) + "}"


computed = fmt(f([1, 2, 2, 1, 3, 3, 4]))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["{1, 1, 4}", "{1, 2, 1, 3, 4}", "{1, 2, 3, 4}", "{4}"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
matched = [o["choice"] for o in options if o["matches"]]
result = {
    "questionId": "sns-0060",
    "language": "python",
    "computed": computed,
    "answer": matched[0] if len(matched) == 1 else None,
    "options": options,
    "notes": "",
}
print(json.dumps(result, ensure_ascii=False))
