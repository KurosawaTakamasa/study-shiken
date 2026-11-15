# sns-0002 の検証（Python 担当）。
# 問題文の擬似言語のプログラムを1行ずつ Python に書き直して実際に実行し，
# 実行結果がどの選択肢と一致するかを調べて，JSON で出力する。正解は見ていない。
# × は + より先に計算する（Python の * も + より先なので，そのまま書ける）。
import json

QUESTION_ID = "sns-0002"
OPTIONS = ["20", "23", "50", "70"]


def f():
    x = 2
    y = 5
    z = 9
    x = y
    y = z
    z = x
    return x + y * z


def run():
    # f()
    return f()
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
