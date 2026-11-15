# sns-0160 の検証：関数 f を f({3, 1, 2, 4}) で呼び出したときの戻り値を求める。
# 擬似言語の配列は要素番号 1 からなので，Python では [番号 - 1] で読む。
import json


def f(b):
    s = []
    j = 1
    for i in range(1, len(b) + 1):
        s.append(i)  # sの末尾 に i を追加する
        # and は左が偽なら右を計算しない（Python の and も同じ）
        while len(s) > 0 and s[len(s) - 1] == b[j - 1]:
            s.pop()  # sの末尾の要素を削除する
            j = j + 1
    return len(s)


computed = str(f([3, 1, 2, 4]))
choices = ["ア", "イ", "ウ", "エ"]
texts = ["0", "1", "2", "3"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({"questionId": "sns-0160", "language": "python", "computed": computed,
                  "answer": hits[0] if len(hits) == 1 else None, "options": options, "notes": ""},
                 ensure_ascii=False))
