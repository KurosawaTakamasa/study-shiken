# sec-0061：検査値を前の行とつないだ操作の記録（ハッシュチェーン）
# 図1のしくみを Python に書き写し、(1) 表1の結果になる「1行だけの書換え」がどの行か、
# (2) 表2の(一)(二)(三)の書換えが監査で検知されるか、を実際に計算して確かめる。
# H は SHA-256 で代用する（図1：同じハッシュ値になる異なる入力は事実上見つからない）。
import hashlib
from pseudo import report

S = "A社の固定値S"                       # 図1：行1の検査値は H(S‖行1の内容)


def H(x: str) -> str:
    return hashlib.sha256(x.encode()).hexdigest()


def chain(contents):
    """図1：行1から順に検査値を計算する（行 i は H(行 i−1 の検査値‖行 i の内容)）"""
    vals, prev = [], S
    for c in contents:
        prev = H(prev + c)
        vals.append(prev)
    return vals


def audit(contents, recorded, W):
    """図1の監査：計算し直した値と記録の検査値を比べ、Wの行番号の行は Wの値とも比べる。
    返す値：(行ごとの一致(True/False)の一覧, 検知したか)"""
    re = chain(contents)
    match = [r == c for r, c in zip(re, recorded)]
    w_ok = all(n <= len(re) and re[n - 1] == v for n, v in W)
    return match, (not all(match)) or (not w_ok)


# 表1の行の内容（元の内容は分からないので、行3〜行6の元の内容を仮に置く）
original = ["伝票1041を登録（売上 120,000円）", "伝票1042を登録（仕入 48,000円）",
            "伝票1041を修正（売上 120,000円）", "伝票1043を登録（経費 6,500円）",
            "伝票1042を取消し", "伝票1044を登録（売上 75,000円）"]
rec = chain(original)                        # 書換え前に正しく付けられた検査値
W = [(6, rec[5])]                            # 前日の業務の終わりに Wへ追記：行番号6

# 表1の監査結果のパターン：行1・2は一致、行3〜6は不一致
TABLE1 = [True, True, False, False, False, False]

# (1) 「ある1行の内容だけ」を書き換え、検査値は書き換えない場合に、表1のパターンになる行を探す
rows_giving_table1 = []
for k in range(6):
    tampered = list(original)
    tampered[k] = tampered[k] + "（書換え）"
    match, _ = audit(tampered, rec, W)
    if match == TABLE1:
        rows_giving_table1.append(k + 1)
print("表1のパターンになる書換え行：", rows_giving_table1)
# 比較：行3〜行6の4行をそれぞれ書き換えても同じパターンになる（＝表1だけでは「行3」と決まり、
# 「1行だけ」の前提で行4〜6の不一致は連鎖によるものと分かる）
t = list(original)
for k in range(2, 6):
    t[k] += "（書換え）"
print("行3〜6を全部書き換えた場合：", audit(t, rec, W)[0])


# (2) 表2の書換えを再現して、監査で検知されるかを確かめる
def method1():
    """(一) Wへの追記直後に行2を書き換え、行2〜最後の行の検査値を全て付け直す"""
    c = list(original)
    c[1] += "（書換え）"
    return audit(c, chain(c), W)[1]


def method2():
    """(二) Wへの追記直後に最後の行（行6）を書き換え、その行の検査値だけ付け直す"""
    c = list(original)
    c[5] += "（書換え）"
    r = list(rec)
    r[5] = chain(c)[5]
    return audit(c, r, W)[1]


def method3():
    """(三) 当日の業務の終わり（Wへ追記する前）に、その日に追加された行を書き換えて付け直す。
    前日までに W=[(6,...)] があり、当日に行7・行8が追加され、行7を書き換えたとする。"""
    c = list(original) + ["伝票1045を登録（売上 30,000円）", "伝票1046を登録（仕入 9,000円）"]
    c[6] += "（書換え）"
    r = chain(c)                             # 行7〜行8の検査値を付け直す（行1〜6は変わらない）
    W_after = W + [(8, r[7])]                # 業務の終わりに、書換え後の行8の値が Wへ追記される
    return audit(c, r, W_after)[1]


detected = {"(一)": method1(), "(二)": method2(), "(三)": method3()}
print("検知されたか：", detected)
undetectable = [k for k, v in detected.items() if not v]

OPTIONS = {
    "ア": ([3], "(三)"), "イ": ([3, 4, 5, 6], "(三)"),
    "ウ": ([3], "(二)"), "エ": ([3, 4, 5, 6], "(二)"),
    "オ": ([3], "(一)"), "カ": ([3, 4, 5, 6], "(一)"),
}
correct, notes = [], {}
for mark, (rows, method) in OPTIONS.items():
    row_ok = rows == rows_giving_table1
    m_ok = undetectable == [method]
    notes[mark] = (f"行{rows}：{'一致' if row_ok else '1行だけの書換えで表1になるのは行' + str(rows_giving_table1)}／"
                   f"{method}：{'検知できない' if not detected[method] else '検知される'}")
    if row_ok and m_ok:
        correct.append(mark)
report(correct, notes)
