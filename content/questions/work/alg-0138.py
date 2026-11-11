"""
alg-0138（区切り文字「_」で区切った名前の変換）のトレース表を作るプログラム。
関数 toCamel を toCamel("_load_csv__file_2x_") として動かし、
繰返しの1回ごとに、i・c・行った処理・処理後の up・処理後の r を、トレース表の1行として JSON の配列で出力します。
あわせて、解答群のうち正解（イ）だけが戻り値と一致することを assert で確かめます（print はしない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def upper(c):
    """英小文字なら対応する英大文字、それ以外の文字はそのまま返す（問題文の関数 upper）"""
    return c.upper() if "a" <= c <= "z" else c


def to_camel(s, trace=False):
    r = ""
    up = False
    for i in range(1, len(s) + 1):
        c = s[i - 1]  # s の i 文字目の文字（1から数える）
        if c == "_":
            up = True
            act = "up ← true"
        elif up is True:
            r = r + upper(c)
            up = False
            act = "upper(c) を連結，up ← false"
        else:
            r = r + c
            act = "そのまま連結"
        if trace:
            emit([i, c, act, "true" if up else "false", f"\"{r}\""])
    return r


result = to_camel("_load_csv__file_2x_", trace=True)
assert result == "LoadCsvFile2x"

OPTIONS = {
    "ア": "loadCsvFile2x",
    "イ": "LoadCsvFile2x",
    "ウ": "LoadCsvFile2X",
    "エ": "LoadCsv_File2x",
    "オ": "LoadCsvFile2x_",
}
ok = [k for k, v in OPTIONS.items() if v == result]
assert ok == ["イ"], ok
