# sns-0008 の検証（Python 担当）。
# 問題文の擬似言語のプログラムを1行ずつ Python に書き直して実際に実行し，
# 実行結果がどの選択肢と一致するかを調べて，JSON で出力する。正解は見ていない。
# st は要素番号で読み書きしない（末尾への追加と末尾の削除だけ）ので，
# ダミーは入れず，Python の list をそのまま使う。
import json

QUESTION_ID = "sns-0008"
OPTIONS = ["{1, 2, 4, 5}", "{1, 4, 5}", "{2, 4, 5}", "{4, 5}"]


def f():
    st = []
    for i in range(1, 6):  # i を 1 から 5 まで 1 ずつ増やす
        if i % 3 == 0:
            st.pop()  # stの末尾の要素を削除する
        else:
            st.append(i)  # stの末尾 に i を追加する
    return st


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
