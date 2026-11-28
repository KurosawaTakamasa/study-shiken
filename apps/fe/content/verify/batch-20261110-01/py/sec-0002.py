"""sec-0002 の検証：図1の初動対応に反していない行動の組合せを選ぶ。

修正後の問題文の注記「表1の項番は，行動を行った順序を表すものではない。
Dさんは，メッセージに気付いた直後に，最初の行動として(三)を行った。」を反映。
→ (三) は最初の行動なので図1-1「直ちに」を満たし、ほかの行動が切り離しを遅らせたという読み方はできない。
"""
from pseudo import report

# 図1 のルールを、行動の属性に対する判定にする
#  1. 直ちにネットワークから切り離す
#  2. 電源を切らない・再起動しない
#  3. 直ちに情報システム部へ「電話で」報告
#  4. 指示があるまで PC のキーボード・マウスを操作しない
ACTIONS = {
    # 表1(一) 業務用スマホでメッセージを撮影 → PC を操作していない
    "(一)": dict(pc_operation=False, reboot=False, disconnect=False, report_channel=None, delays_disconnect_before=False),
    # 表1(二) PCを再起動 → 2 に反する（再起動は PC の操作でもある）
    "(二)": dict(pc_operation=True, reboot=True, disconnect=False, report_channel=None, delays_disconnect_before=False),
    # 表1(三) LANケーブルを抜いた → 1 そのもの（キーボード操作ではない）
    "(三)": dict(pc_operation=False, reboot=False, disconnect=True, report_channel=None, delays_disconnect_before=False),
    # 表1(四) PCの社内チャットで報告 → 3 の「電話で」に反し、4 のキーボード操作にも当たる
    "(四)": dict(pc_operation=True, reboot=False, disconnect=False, report_channel="pc_chat", delays_disconnect_before=False),
    # 表1(五) 共有フォルダをPCから確認 → 4 に反する
    "(五)": dict(pc_operation=True, reboot=False, disconnect=False, report_channel=None, delays_disconnect_before=False),
}

def violates(a, strict_immediacy=False):
    if a["reboot"]:                       # 図1-2
        return True
    if a["pc_operation"]:                 # 図1-4
        return True
    if a["report_channel"] not in (None, "phone"):  # 図1-3「電話で」
        return True
    # 別の読み方：切り離しより前に撮影したことを「直ちに」切り離さなかった違反とみなす
    if strict_immediacy and a["delays_disconnect_before"]:
        return True
    return False

OPTIONS = {"ア": ["(一)", "(三)"], "イ": ["(一)", "(三)", "(四)"], "ウ": ["(一)", "(二)", "(三)"],
           "エ": ["(三)"], "オ": ["(三)", "(四)"], "カ": ["(三)", "(五)"]}

def solve(strict):
    ok = sorted(k for k, a in ACTIONS.items() if not violates(a, strict))
    return ok, [m for m, s in OPTIONS.items() if sorted(s) == ok]

ok_main, correct = solve(False)
ok_alt, alt = solve(True)
print("標準の読み：反していない =", ok_main, "→", correct)
print("別の読み（切り離しより前の行動を「直ちに」違反とみなす）：", ok_alt, "→", alt)
# 注記で (三) が最初と決まったので、どの行動も切り離しより前にない → 別の読みでも答えは同じになるはず
assert alt == correct, "注記を入れても読み方で答えが変わる"
notes = {}
for m, s in OPTIONS.items():
    extra = [x for x in s if x not in ok_main]
    missing = [x for x in ok_main if x not in s]
    notes[m] = "条件を満たす" if not extra and not missing else f"違反を含む {extra} / 不足 {missing}"
notes["ア"] += "（(二)再起動・(四)PCのチャットで報告・(五)PC操作は違反）"
notes["エ"] += "（(一)の撮影はスマートフォンで行い PC を操作しておらず、注記により切り離しの後なので反していない）"
report(correct, notes)
