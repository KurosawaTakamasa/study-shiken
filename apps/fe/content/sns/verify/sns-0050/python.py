"""
sns-0050（大域変数を書き換える関数の呼出し）の検証。
擬似言語の add と main を1行ずつ Python に書き直し、main が出力する x，y，total の値を求めて、
すべての選択肢と比べる。total は大域変数なので、Python でも global で扱う。
"""
import json

total = 10
out = []


def add(n):
    global total
    total = total + n
    return total


def main():
    x = add(5)
    y = add(x)
    out.extend([x, y, total])


main()
computed = "，".join(str(a) for a in out)
choices = ["ア", "イ", "ウ", "エ"]
texts = ["15，25，10", "15，30，30", "15，25，25", "15，20，20"]
options = [{"choice": c, "text": t, "matches": t == computed} for c, t in zip(choices, texts)]
hits = [o["choice"] for o in options if o["matches"]]
print(json.dumps({
    "questionId": "sns-0050",
    "language": "python",
    "computed": computed,
    "answer": hits[0] if len(hits) == 1 else None,
    "options": options,
    "notes": "",
}, ensure_ascii=False))
