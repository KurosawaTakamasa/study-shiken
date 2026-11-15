# sns-0007 の検証（Python 担当）。
# 問題文の擬似言語のプログラムを1行ずつ Python に書き直して実際に実行し，
# 実行結果がどの選択肢と一致するかを調べて，JSON で出力する。正解は見ていない。
# 「n ÷ 2 の商」は整数の商（切り捨て）なので，Python では // を使う。
import json

QUESTION_ID = "sns-0007"
OPTIONS = ["3", "4", "5", "6"]


def f(n):
    cnt = 0
    while n > 0:
        if n % 2 == 1:
            cnt = cnt + 1
        n = n // 2  # n ÷ 2 の商
    return cnt


def run():
    # f(45)
    return f(45)
def to_text(value):
    """実行結果を，選択肢と同じ書き方の文字列に直す。
    配列（list）は "{1, 2, 3}" の形，整数は "11" の形にする。"""
    if isinstance(value, list):
        return "{" + ", ".join(str(v) for v in value) + "}"
    return str(value)


def main():
    computed = to_text(run())
    # 選択肢は順にア・イ・ウ・エ。すべての選択肢について，実行結果と一致するかを調べる。
    options = []
    for choice, text in zip(["ア", "イ", "ウ", "エ"], OPTIONS):
        options.append({"choice": choice, "text": text, "matches": text == computed})
    matched = [o["choice"] for o in options if o["matches"]]
    # 一致がちょうど1つのときだけ答えが決まる。0個や2個以上なら None（JSON では null）。
    answer = matched[0] if len(matched) == 1 else None
    notes = "" if answer is not None else "一致した選択肢が " + str(len(matched)) + " 個のため，答えが決まらない。"
    result = {
        "questionId": QUESTION_ID,
        "language": "python",
        "computed": computed,
        "answer": answer,
        "options": options,
        "notes": notes,
    }
    print(json.dumps(result, ensure_ascii=False))


main()
