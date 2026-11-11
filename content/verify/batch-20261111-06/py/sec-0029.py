# sec-0029：パスワードのハッシュ値とソルト
# 表1・表2と矛盾しない「パスワードの割り当て」を総当たりで作り、(一)〜(五)が全ての割り当てで成り立つか（確実に分かるか）を調べる。
# H は「同じ入力→同じ出力、異なる入力→異なる出力」なので、H の値の等しさ＝入力の等しさとして扱う（H を恒等写像で代用）。
# 注記「先頭と末尾が同じハッシュ値は全て同じ、異なれば異なる値」から、ハッシュ値の等しさは表のとおり。
import itertools
from pseudo import report

OLD = {"m01": "5c1e…40a7", "m02": "9a07…d215", "m03": "5c1e…40a7", "m04": "e3b2…7c08"}
NEW = {"m05": ("3a91", "7f02…b9e3"), "m06": ("b6e4", "0d5c…12fa"), "m07": ("58c2", "a4d9…6e01"), "m08": ("b6e4", "0d5c…12fa")}
IDS = list(OLD) + list(NEW)
CAND = ["p", "q", "r", "s", "3a91p", "58c2p"]   # 小さな候補（連結による一致も起こりうるように、ソルト付きの文字列も入れる）

def stored(mid, pw):
    """H の入力（H は単射なので、入力そのものを H の値の代わりに使う）"""
    return pw if mid in OLD else NEW[mid][0] + pw

def shown(mid):
    return OLD[mid] if mid in OLD else NEW[mid][1]

worlds = []
for pws in itertools.product(CAND, repeat=len(IDS)):
    w = dict(zip(IDS, pws))
    if all((stored(x, w[x]) == stored(y, w[y])) == (shown(x) == shown(y)) for x, y in itertools.combinations(IDS, 2)):
        worlds.append(w)
print("矛盾しない割り当ての数:", len(worlds))

ST = {
    "一": lambda w: w["m01"] == w["m03"],
    "二": lambda w: w["m02"] != w["m04"],
    "三": lambda w: w["m05"] != w["m07"],
    "四": lambda w: w["m06"] == w["m08"],
    "五": lambda w: w["m01"] != w["m05"],
}
certain = {k for k, f in ST.items() if all(f(w) for w in worlds)}
for k, f in ST.items():
    cex = next((w for w in worlds if not f(w)), None)
    print(k, "確実" if k in certain else f"確実でない（反例 {cex}）")

OPTIONS = {
    "ア": {"一", "二"},
    "イ": {"一", "二", "三", "四"},
    "ウ": {"一", "三", "四"},
    "エ": {"一", "四"},
    "オ": {"一", "二", "四", "五"},
    "カ": {"一", "二", "四"},
}
correct, notes = [], {}
for m, s in OPTIONS.items():
    notes[m] = f"{sorted(s)}：確実に分かる集合 {sorted(certain)} と{'一致' if s == certain else '不一致'}"
    if s == certain: correct.append(m)
report(correct, notes)
