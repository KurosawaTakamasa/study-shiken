"""
sec-0022：USBメモリの取扱い

■ 問題の要約
  図1の USB メモリの利用ルール（4項目）に対して，表1の利用状況(一)～(四)のうち
  ルールに違反しているものだけを全て挙げた組合せを選ぶ。

■ 確かめ方
  図1の各ルールを「利用状況 → 違反なら True」の関数にし，表1の各行を性質のデータに書き写す。
  違反した項番の集合を求め，解答群の各組合せと一致するかを比べる。
"""
from pseudo import report

# 表1を書き写したもの
STATUS = {
    # (一) 私物のUSBメモリを使って，社内のPCから自宅にデータを持ち帰った。
    "(一)": {"私物": True, "社外持出し": True, "記録簿": False, "社外から受領": False, "検査": None, "拾得物を接続": False},
    # (二) 支給のUSBメモリを，持出し記録簿に記入してから顧客先に持参した。
    "(二)": {"私物": False, "社外持出し": True, "記録簿": True, "社外から受領": False, "検査": None, "拾得物を接続": False},
    # (三) 駐車場で拾ったUSBメモリを，持ち主を調べるために自分のPCに接続した。
    "(三)": {"私物": False, "社外持出し": False, "記録簿": None, "社外から受領": False, "検査": None, "拾得物を接続": True},
    # (四) 取引先から受け取ったUSBメモリを，ウイルス検査用PCで検査してから自分のPCで使用した。
    "(四)": {"私物": False, "社外持出し": False, "記録簿": None, "社外から受領": True, "検査": True, "拾得物を接続": False},
}

# 図1のルール（違反なら True）
RULES = {
    "1. 私物のUSBメモリは使用しない": lambda s: s["私物"],
    # ルール2は「支給品を社外に持ち出す場合」。私物はルール1で既に違反なのでここでは支給品だけを見る
    "2. 支給品の持出しは記録簿に記入": lambda s: (not s["私物"]) and s["社外持出し"] and not s["記録簿"],
    "3. 社外から受け取ったものは検査してから使用": lambda s: s["社外から受領"] and not s["検査"],
    "4. 持ち主不明のものはPCに接続しない": lambda s: s["拾得物を接続"],
}

violations = set()
for no, s in STATUS.items():
    hit = [name for name, rule in RULES.items() if rule(s)]
    print(no, "違反：" + ("，".join(hit) if hit else "なし"))
    if hit:
        violations.add(no)

OPTIONS = {
    "ア": {"(一)"},
    "イ": {"(一)", "(二)", "(三)"},
    "ウ": {"(一)", "(三)"},
    "エ": {"(一)", "(四)"},
    "オ": {"(二)", "(三)", "(四)"},
    "カ": {"(三)", "(四)"},
}

correct, notes = [], {}
for mark, combo in OPTIONS.items():
    ok = combo == violations
    missing = sorted(violations - combo)
    extra = sorted(combo - violations)
    notes[mark] = "違反の集合と一致" if ok else f"不足 {missing}・余分 {extra}（違反は {sorted(violations)}）"
    if ok:
        correct.append(mark)
report(correct, notes)
