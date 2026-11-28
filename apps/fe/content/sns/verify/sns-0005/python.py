# sns-0005 の検証（Python 担当）。
# 問題文の擬似言語のプログラムを1行ずつ Python に書き直して実際に実行し，
# 実行結果がどの選択肢と一致するかを調べて，JSON で出力する。正解は見ていない。
# 擬似言語の配列は要素番号が1から始まるので，Python の list の先頭（番号0）に
# ダミーの None を入れて，番号をそろえている。
import json

QUESTION_ID = "sns-0005"
OPTIONS = ["0", "3", "4", "5"]


def f(a, limit):
    n = len(a) - 1  # aの要素数（ダミーの分を引く）
    s = 0
    for i in range(1, n + 1):  # i を 1 から aの要素数 まで 1 ずつ増やす
        s = s + a[i]
        if s > limit:
            return i
    return 0


def run():
    # f({4, 7, 2, 9, 5}, 13)
    return f([None, 4, 7, 2, 9, 5], 13)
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
