# alg-0042（ランレングス圧縮）のトレース表を作る確かめのプログラム。
# rle("AAABCCDDDD") を動かし、開始時・繰返しの1回ごと・繰返しの後の行で、
# i・i 文字目・c・cnt・out を1行の JSON の配列で print する。
import json


def row(i: str, ch: str, c: str, cnt: int, out: str) -> None:
    print(json.dumps([i, ch, c, str(cnt), '"' + out + '"'], ensure_ascii=False))


def rle(s: str) -> str:
    out = ""
    c = s[0]  # s の 1 文字目（Python の文字列は0から）
    cnt = 1
    row("開始", "－", c, cnt, out)
    for i in range(2, len(s) + 1):
        ch = s[i - 1]  # s の i 文字目（Python の文字列は0からなので1引く）
        if ch == c:
            cnt += 1
        else:
            out = out + c + str(cnt)
            c = ch
            cnt = 1
        row(str(i), ch, c, cnt, out)
    out = out + c + str(cnt)
    row("繰返しの後", "－", c, cnt, out)
    return out


assert rle("AAABCCDDDD") == "A3B1C2D4"  # 正解ア
