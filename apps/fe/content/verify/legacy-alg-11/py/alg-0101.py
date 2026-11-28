"""
alg-0101 の検証：値ごとの出現回数の集計（手続 tally）
------------------------------------------------------------
問題の要約：
  tally は words の値を keys に初めて現れた順に入れ，counts に出現回数を入れる。
  空欄 a は「新しい値を見つけたとき counts の末尾に追加する初期値」，
  空欄 b は tally({"red","blue","red","green","blue","red"}) の後の counts。
確かめ方：
  擬似言語を Array（要素番号は1から）で一行ずつ書き直し，空欄 a に各選択肢の値を入れて実行する。
  得られた counts が，その選択肢の b と一致するかを比べる。
  あわせて，「正しい集計」（Python の数え上げ）とも一致するかを，境界の入力でも確かめる。
"""
from collections import Counter
from pseudo import Array, report


def indexOf(keys, w):
    # 関数 indexOf：keys に w があればその要素番号（1から），なければ 0
    for j in range(1, keys.length + 1):
        if keys[j] == w:
            return j
    return 0


def tally(words, a):
    # 大域: 文字列型の配列: keys ← {} / 大域: 整数型の配列: counts ← {}
    # （「keys と counts が空の状態で」呼び出すので，ここで空にしてから始める）
    keys = Array([])
    counts = Array([])
    # for (i を 1 から wordsの要素数 まで 1 ずつ増やす)
    for i in range(1, words.length + 1):
        k = indexOf(keys, words[i])          # k ← indexOf(keys, words[i])
        if k == 0:                           # if (k が 0 と等しい)
            keys.append(words[i])            #   keysの末尾 に words[i] を追加する
            counts.append(a)                 #   countsの末尾 に a を追加する
        else:                                # else
            counts[k] = counts[k] + 1        #   counts[k] ← counts[k] + 1
    return keys, counts


OPTIONS = {"ア": (0, [2, 1, 0]), "イ": (0, [3, 2, 1]), "ウ": (1, [1, 1, 1]), "エ": (1, [3, 2, 1])}
EXAMPLE = ["red", "blue", "red", "green", "blue", "red"]
# 境界の入力：要素数1，同じ値だけ，すべて違う値，空
EXTRA = [["x"], ["a", "a", "a"], ["a", "b", "c"], []]

correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    try:
        _, counts = tally(Array(EXAMPLE), a)
        got = counts.to_list()
        ok_b = got == b
        # 正しい集計（最初に現れた順の出現回数）と比べる
        ok_extra = True
        for w in [EXAMPLE] + EXTRA:
            ks, cs = tally(Array(w), a)
            c = Counter(w)
            if cs.to_list() != [c[x] for x in ks.to_list()]:
                ok_extra = False
        ok = ok_b and ok_extra
        notes[mark] = f"a={a} で counts={got}（記述の b={b}，一致={ok_b}），境界の入力でも正しく数えるか={ok_extra}"
    except Exception as e:
        ok, notes[mark] = False, f"実行時エラー：{e}"
    if ok:
        correct.append(mark)
report(correct, notes)
