"""
alg-0042（ランレングス圧縮）の検証
問題の要約：関数 rle は，英大文字の文字列の「同じ文字が続く部分」を「文字＋個数」に置き換える。
            rle("AAABCCDDDD") の戻り値を選ぶ。
確かめ方：擬似言語を一行ずつ Python に書き直して実行し，戻り値と各選択肢の文字列を比べる。
          境界の入力（1文字、同じ文字だけ、全部ちがう文字）でも動きを確かめる。
"""
from pseudo import Array, report


def rle(s):
    # 擬似言語の「s の i 文字目」は1から数える。レビューで Array に入れ直し，番号のずれがあればエラーになるようにした
    s = Array(list(s))
    out = ""                       # 文字列型: out ← ""
    c = s[1]                   # 文字型: c ← s の 1 文字目の文字
    cnt = 1                        # 整数型: cnt ← 1
    for i in range(2, s.length + 1): # for (i を 2 から sの文字数 まで 1 ずつ増やす)
        if s[i] == c:          #   if (s の i 文字目の文字 が c と等しい)
            cnt = cnt + 1          #     cnt ← cnt + 1
        else:                      #   else
            out = out + c + str(cnt)  #  out ← out + c + str(cnt)
            c = s[i]           #     c ← s の i 文字目の文字
            cnt = 1                #     cnt ← 1
    out = out + c + str(cnt)       # out ← out + c + str(cnt)   /*** α ***/
    return out                     # return out


# 境界の入力での確認（ループの後の α の行で，最後のかたまりが出力されることを確かめる）
for s in ["A", "AAAA", "ABC", "AAABCCDDDD"]:
    print(s, "->", rle(s))

result = rle("AAABCCDDDD")
OPTIONS = {"ア": "A3B1C2D4", "イ": "3A1B2C4D", "ウ": "A3B1C2", "エ": "A3BC2D4"}
correct, notes = [], {}
for mark, text in OPTIONS.items():
    ok = (result == text)
    notes[mark] = f"選択肢 {text!r}，実行結果 {result!r} → {'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
notes["イ"] += "（文字と個数の順が逆）"
notes["ウ"] += "（α の行がないと最後の D4 が抜ける）"
notes["エ"] += "（個数1でも str(1) を連結するので B1 になる）"
report(correct, notes)
