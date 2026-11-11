"""
alg-0159（二つのスタックによる取消しとやり直し）のトレース表を作るプログラム。
関数 applyOps の空欄 a に正解（redoStack を空にする）を入れて applyOps({4, 6, 0, 0, 3, −1, 0, −1, −1}) を動かし、
ops の要素を1つ処理するたびに、i・ops[i]・total・undoStack・redoStack を、トレース表の1行として JSON の配列で出力します。
あわせて、解答群の組合せのうち、正解（エ）だけが条件を満たすことを確かめます（その結果は print しない）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, PseudoIndexError


def show(stack):
    """スタックの中身を {4, 6} のような文字列にする（左が底、右が上）"""
    return "{" + ", ".join(str(v) for v in stack) + "}"


def apply_ops(ops, blank_a, emit=None):
    total = 0
    undo = Array([])
    redo = Array([])
    for i in range(1, ops.length + 1):
        if ops[i] > 0:
            total = total + ops[i]
            undo.append(ops[i])
            if blank_a == "redo-clear":
                redo = Array([])
            elif blank_a == "undo-clear":
                undo = Array([])
            elif blank_a == "redo-pop":
                redo.remove_last()
            elif blank_a == "none":
                pass
        elif ops[i] == 0 and undo.length > 0:
            v = undo[undo.length]
            undo.remove_last()
            total = total - v
            redo.append(v)
        elif ops[i] == -1 and redo.length > 0:
            v = redo[redo.length]
            redo.remove_last()
            total = total + v
            undo.append(v)
        if emit:
            emit([str(i), str(ops[i]).replace("-", "−"), str(total), show(undo), show(redo)])
    return total


OPS = [4, 6, 0, 0, 3, -1, 0, -1, -1]

apply_ops(Array(OPS), "redo-clear", emit=lambda row: print(json.dumps(row, ensure_ascii=False)))

# 解答群：a と b の組合せ。a は問題文の仕様（新しい加算をしたら，取り消した操作はやり直せない）で決まり，
# b は戻り値。a を入れて実行した戻り値が b と一致し，かつ a が仕様を満たすものだけが正解。
CHOICES = {
    "ア": ("redo-pop", 3),
    "イ": ("redo-clear", 0),
    "ウ": ("undo-clear", 3),
    "エ": ("redo-clear", 3),
    "オ": ("redo-clear", 13),
}


def spec_ok(blank_a):
    """仕様：加算のあとでは redoStack が空で，undoStack はそれまでの操作を残している"""
    return blank_a == "redo-clear"


def result(blank_a):
    try:
        return apply_ops(Array(OPS), blank_a)
    except PseudoIndexError:
        return "error"


ok = [c for c, (a, b) in CHOICES.items() if spec_ok(a) and result(a) == b]
assert ok == ["エ"], ok
assert result("none") == 13  # 空欄 a で redoStack を空にしないと 13 になる（オの b）
