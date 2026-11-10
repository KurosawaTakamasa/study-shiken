"""
sec-0027：ソフトウェアの配布経路を悪用する攻撃（受験者の立場で解いた検証用プログラム）

問題の要約：
  B社の配布用サーバが不正アクセスを受け、更新ファイルがマルウェア入りに差し替えられた。
  B社は更新ファイルにデジタル署名を付け、秘密鍵は配布用サーバとは別の場所で管理している。
  「改ざんされた更新ファイルの適用を防ぐ」最も適切な対策を選ぶ。

確かめ方：
  攻撃の状況（サーバ上のファイルそのものが差し替えられる／攻撃者は秘密鍵を持たない／
  新しいマルウェアは検知されないことがある／攻撃者はサイズを似せられる）をデータにし、
  各対策が「改ざんされたファイルを適用前に確実に止められるか」を判定関数で調べる。
"""
from pseudo import report

# 本文から読み取れる攻撃の条件
ATTACK = {
    "server_file_replaced": True,     # 「配布用サーバが不正アクセスを受け……差し替えられていた」
    "attacker_has_signing_key": False, # 「秘密鍵は配布用サーバとは別の場所で厳重に管理」
    "malware_may_be_unknown": True,    # 新しく作られたマルウェアは定義ファイルにないことがある（一般知識）
    "attacker_can_mimic_size": True,   # 攻撃者はファイルサイズを自由に調整できる（一般知識）
}

def blocks(option):
    """対策 option が、改ざんされた更新ファイルの適用を確実に防げるなら True"""
    if option == "HTTPS":
        # HTTPS は通信路の盗聴・改ざんを防ぐだけ。サーバ上で差し替え済みのファイルはそのまま届く
        return not ATTACK["server_file_replaced"]
    if option == "backup":
        # バックアップは事後の復旧のための対策で、適用そのものは防がない
        return False
    if option == "size":
        # サイズが近いかどうかは改ざんの有無を示さない
        return not ATTACK["attacker_can_mimic_size"]
    if option == "antivirus":
        # 未知のマルウェアは検知されずに適用されうる
        return not ATTACK["malware_may_be_unknown"]
    if option == "signature":
        # 攻撃者は秘密鍵を持たないので、差し替えたファイルに正しい署名を付けられない
        # → 署名の検証で失敗し、適用前に止められる
        return not ATTACK["attacker_has_signing_key"]
    raise ValueError(option)

OPTIONS = {"ア": "HTTPS", "イ": "backup", "ウ": "size", "エ": "antivirus", "オ": "signature"}
REASON = {
    "HTTPS": "サーバ上で差し替え済みのファイルは HTTPS でもそのまま届く",
    "backup": "復旧のための対策で、適用は防がない",
    "size": "攻撃者がサイズを似せられ、改ざんの検出にならない",
    "antivirus": "未知のマルウェアは検知されないことがある",
    "signature": "攻撃者は秘密鍵を持たず正しい署名を作れないため、検証で改ざんを検出できる",
}
correct, notes = [], {}
for mark, opt in OPTIONS.items():
    ok = blocks(opt)
    notes[mark] = ("防げる：" if ok else "防げない：") + REASON[opt]
    if ok:
        correct.append(mark)
report(correct, notes)
