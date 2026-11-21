# sec-0061：図1のしくみ（検査値の連鎖と保管場所 W）を，SHA-256 を H として Python で作り，
# (1) 1行だけ内容を書き換えたとき表1の一致・不一致の並びになるのはどの行か，
# (2) 表2の三つの書換えを実際に行い，監査で検知されるか，を実行して確かめる。
import hashlib
from pseudo import report

S = "A社の固定値"


def H(x):
    return hashlib.sha256(x.encode()).hexdigest()


def chain(contents):
    # 図1「行 i の検査値は H(行 i−1 の検査値‖行 i の内容)。行1は H(S‖行1の内容)」
    vals, prev = [], S
    for c in contents:
        prev = H(prev + c)
        vals.append(prev)
    return vals


def audit(contents, recorded, W):
    # 図1「監査では…計算し直した値を記録されている検査値と比べる。W の行番号の行も W の検査値と比べる」
    re = chain(contents)
    row_ok = [re[i] == recorded[i] for i in range(len(contents))]
    w_ok = all(re[no - 1] == v for no, v in W)
    return row_ok, w_ok


ROWS = ["伝票1041を登録（売上 120,000円）", "伝票1042を登録（仕入 48,000円）",
        "伝票1041を修正（売上 120,000円）", "伝票1043を登録（経費 6,500円）",
        "伝票1042を取消し", "伝票1044を登録（売上 75,000円）"]

# (1) 表1：行1・2 一致，行3〜6 不一致。検査値は書き換えられていない。
TABLE1 = [True, True, False, False, False, False]
rec = chain(ROWS)
W = [(6, rec[5])]
matching_rows = []
for r in range(6):
    mod_rows = ROWS[:]; mod_rows[r] += "（書換え）"
    row_ok, _ = audit(mod_rows, rec, W)
    if row_ok == TABLE1:
        matching_rows.append(r + 1)
changed = "行3" if matching_rows == [3] else f"行{matching_rows}"


# (2) 表2の書換え。W には行6までが追記済み（前日の終わり）として試す。
def scenario_1():
    c = ROWS[:]; c[1] += "改"
    return audit(c, chain(c), W)[0:2]          # 行2〜最後の検査値を全て付け直す


def scenario_2():
    c = ROWS[:]; c[5] += "改"
    r = rec[:]; r[5] = H(r[4] + c[5])          # 最後の行の検査値だけ付け直す
    return audit(c, r, W)


def scenario_3():
    # 当日：行7・8 を追加。W への追記前に行7を書き換え，行7〜8 の検査値を付け直す。その後 W に追記。
    c = ROWS + ["伝票1045を登録", "伝票1046を登録"]
    c[6] += "改"
    r = chain(c)
    w = W + [(8, r[7])]                         # 業務の終わりに追記（書換え後の値が入る）
    return audit(c, r, w)


undetected = []
for name, f in (("(一)", scenario_1), ("(二)", scenario_2), ("(三)", scenario_3)):
    row_ok, w_ok = f()
    if all(row_ok) and w_ok:
        undetected.append(name)
und = undetected[0] if len(undetected) == 1 else str(undetected)

OPTIONS = {"ア": ("行3", "(三)"), "イ": ("行3〜行6", "(三)"), "ウ": ("行3", "(二)"),
           "エ": ("行3〜行6", "(二)"), "オ": ("行3", "(一)"), "カ": ("行3〜行6", "(一)")}
got = (changed, und)
correct, notes = [], {}
for mark, exp in OPTIONS.items():
    ok = exp == got
    notes[mark] = f"選択肢 {exp}，実行結果：書き換えた行={changed}（表1と同じ並びになる1行の書換え {matching_rows}），検知できない書換え={undetected}"
    if ok:
        correct.append(mark)
report(correct, notes)
