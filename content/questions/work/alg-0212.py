"""
alg-0212（一本の通路で向かい合って進む搬送車がぶつかった後に残るもの：スタック）のトレース表を作るプログラム。
空欄 a，b に正解を入れた関数 remain を動かし，配列の要素を1つ処理するたびに，
i・c[i]・その要素で起きたこと・処理した後のスタック st の中身を，トレース表の1行として出力します。
あわせて，誤りの選択肢が，よくある誤り（同じ向きどうしもぶつかると考える，同じ重さで片方が残る，
離れていく向きの組をぶつける，一度ぶつかったら次とは比べないと考える）をしたときの結果であり，
正解とは一致しないことを assert で確かめます（print はしません）。
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array


def emit(row):
    print(json.dumps([str(v) for v in row], ensure_ascii=False))


def fmt(v):
    return str(v).replace("-", "−")


def arr(st):
    return "{" + ", ".join(fmt(v) for v in st) + "}"


# 空欄 a の候補（繰返しの条件のうち，向きについての部分）
COND = {
    "correct": lambda top, x: top > 0 and x < 0,  # (st[stの要素数] > 0) and (x < 0)
    "same": lambda top, x: x < 0,  # x < 0
    "diverge": lambda top, x: top * x < 0,  # st[stの要素数] × x < 0
}


def remain(values, cond="correct", b="delete", once=False, trace=False):
    """
    b="delete" は同じ重さのとき一番上も取り除く（正解），b="replace" は一番上を x で置き換える（片方が残る）。
    once=True は，一つ取り除いたら，その次の搬送車とは比べずに x を積む（while でなく if のように1回だけ比べる）と考えたときの動き。
    """
    c = Array(values)
    st = Array([])
    for i in range(1, c.length + 1):
        x = c[i]
        alive = True
        events = []
        guard = 0
        while alive and st.length > 0 and COND[cond](st[st.length], x):
            guard += 1
            assert guard < 100
            top = st[st.length]
            if abs(top) < abs(x):
                st.remove_last()
                events.append(f"{fmt(top)} を取り除く")
                if once:
                    break  # 1回比べたら繰返しを抜けて，x を積んでしまう
            else:
                if abs(top) == abs(x):
                    if b == "delete":
                        st.remove_last()
                        events.append(f"{fmt(top)} と {fmt(x)} を取り除く")
                    else:
                        st[st.length] = x
                        events.append(f"{fmt(top)} を {fmt(x)} で置き換える")
                else:
                    events.append(f"{fmt(x)} を取り除く")
                alive = False
        if alive:
            st.append(x)
            events.append(f"{fmt(x)} を積む")
        if trace:
            emit([i, fmt(x), "，".join(events), arr(st)])
    return arr(st)


C = [3, 6, -2, 4, -4, -7, -5, 5, -1, 2]
CORRECT = remain(C, trace=True)

RESULTS = {
    "ア": remain(C, cond="same"),
    "イ": remain(C, b="replace"),
    "ウ": remain(C, cond="diverge"),
    "エ": CORRECT,
    "オ": remain(C, once=True),
}
EXPECT = {
    "ア": "{−7, 5, 2}",  # 同じ向き（左向きどうし）もぶつかると考えた
    "イ": "{3, 6, −4, −7, −5, 5, 2}",  # 同じ重さのとき，一番上を x で置き換えて片方を残した
    "ウ": "{−7}",  # 離れていく向きの組（左向きの後に右向き）もぶつけた
    "エ": "{−7, −5, 5, 2}",  # 正解
    "オ": "{3, −7, −5, 5, 2}",  # 1回ぶつかったら，次の搬送車とは比べずに積んだ
}
assert RESULTS == EXPECT, RESULTS
assert [k for k, v in EXPECT.items() if v == CORRECT] == ["エ"]
assert len(set(EXPECT.values())) == len(EXPECT)
