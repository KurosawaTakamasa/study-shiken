# sec-0061：図1の検査値のしくみを本物のハッシュ関数（SHA-256）で再現し、
#  (1) どの1行を書き換えたら表1の「一致・不一致」の並びになるか
#  (2) 表2の書換え(一)(二)(三)が、監査（各行の検査値との比較＋Wとの比較）で検知されるか
# を実行して確かめる。
import hashlib
from pseudo import report

S = "A社の固定値S"
def H(x): return hashlib.sha256(x.encode()).hexdigest()

def chain(contents):            # 図1：行1は H(S‖行1)、行i は H(行i−1の検査値‖行i)
    vals, prev = [], S
    for c in contents:
        prev = H(prev + c); vals.append(prev)
    return vals

def audit(contents, recorded, W):   # 図1「監査」：計算し直した値と記録の検査値・Wを比べる
    re = chain(contents)
    row_ok = [r == c for r, c in zip(re, recorded)]
    w_ok = all(re[n - 1] == v for n, v in W)
    return row_ok, w_ok

ORIG = ["伝票1041を登録（売上 120,000円）", "伝票1042を登録（仕入 48,000円）", "伝票1041を修正（売上 102,000円）",
        "伝票1043を登録（経費 6,500円）", "伝票1042を取消し", "伝票1044を登録（売上 75,000円）"]
# 表1：行1・行2は一致、行3〜行6は不一致
TABLE1 = [True, True, False, False, False, False]

# (1) 行 r の内容だけを書き換え、検査値は書き換えない（問題文の調査結果）
found_rows = []
for r in range(1, 7):
    rec = chain(ORIG); W = [(6, rec[5])]
    c = list(ORIG); c[r - 1] += "（改ざん）"
    row_ok, _ = audit(c, rec, W)
    if row_ok == TABLE1: found_rows.append(r)
# 「行3〜行6の4行を書き換えた」と読んだ場合も表1の並びになるか（1行だけの条件に反するので候補にならない）
rec = chain(ORIG); c = [x if i < 2 else x + "（改ざん）" for i, x in enumerate(ORIG)]
multi_pattern = audit(c, rec, [(6, rec[5])])[0] == TABLE1

# (2) 表2の書換え
def case1():   # Wへ追記した直後に行2を書換え、行2〜最後の検査値を付け直す
    c = list(ORIG); rec = chain(c); W = [(6, rec[5])]
    c[1] += "（改ざん）"; rec = chain(c)
    row_ok, w_ok = audit(c, rec, W); return all(row_ok) and w_ok   # True なら検知できない
def case2():   # Wへ追記した直後に最後の行を書換え、その行の検査値だけ付け直す
    c = list(ORIG); rec = chain(c); W = [(6, rec[5])]
    c[5] += "（改ざん）"; rec = rec[:5] + [H(rec[4] + c[5])]
    row_ok, w_ok = audit(c, rec, W); return all(row_ok) and w_ok
def case3():   # その日（行5・行6を追加した日とする）のWへの追記の前に行5を書換え、行5〜最後を付け直す
    c = list(ORIG); W = [(4, chain(c)[3])]          # 前日までに行4が W にある
    c[4] += "（改ざん）"; rec = chain(c)
    W.append((6, rec[5]))                           # 業務の終わりに、書き換え後の値が W に入る
    row_ok, w_ok = audit(c, rec, W); return all(row_ok) and w_ok
undetected = [name for name, f in (("(一)", case1), ("(二)", case2), ("(三)", case3)) if f()]

OPTIONS = {"ア": ("行3", "(一)"), "イ": ("行3", "(二)"), "ウ": ("行3", "(三)"),
           "エ": ("行3〜行6", "(一)"), "オ": ("行3〜行6", "(二)"), "カ": ("行3〜行6", "(三)")}
row_ans = "行3" if found_rows == [3] else None
correct, notes = [], {}
for mark, (row, way) in OPTIONS.items():
    ok = row == row_ans and undetected == [way]
    notes[mark] = (f"書き換えた行の候補 {found_rows}（1行だけの書換えで表1になる行）；検知できない書換え {undetected}"
                   f"；選択肢 ({row}, {way})：" + ("一致" if ok else "不一致")
                   + ("。行3〜行6の不一致は行3の書換えが連鎖して計算し直した値に及んだもの" if row != "行3" else ""))
    if ok: correct.append(mark)
print("行3〜行6を全部書き換えても表1と同じ並びになるか:", multi_pattern)
report(correct, notes)
