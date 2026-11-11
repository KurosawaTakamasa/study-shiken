"""
alg-0057（ハノイの塔）のトレース表を作るプログラム。
hanoi(3, "A", "C", "B") を動かし、出力する1行ごとに、
行の番号・その出力をした呼出し（n, from, to, via）・出力した文字列を、トレース表の1行ずつ JSON の配列で出力する。
（正解はア：全部で7行、5行目は「円盤1BからAへ」）
"""
import json

lines = []


def hanoi(n, frm, to, via):
    if n == 0:
        return
    hanoi(n - 1, frm, via, to)
    text = f"円盤{n}{frm}から{to}へ"
    lines.append(text)
    print(json.dumps([str(len(lines)), f"hanoi({n}, {frm}, {to}, {via})", text], ensure_ascii=False))
    hanoi(n - 1, via, to, frm)


hanoi(3, "A", "C", "B")
print("行数", len(lines))
