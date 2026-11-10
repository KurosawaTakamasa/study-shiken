"""
sec-0002：マルウェア感染時の初動対応（図1）に沿った行動だけを選ぶ問題

確かめ方：
  図1の4つの手順を「守るべき決まり」としてデータにし、表1の各行動に
  「どの手順に反するか」を判定する関数を当てはめる。反する手順が1つもない行動を
  「図1に沿った行動」とし、その集合と解答群の各組合せがぴったり一致するかを比べる。
"""
from pseudo import report

# 図1（問題文の box をそのまま書き写す）
RULES = {
    1: "感染が疑われるPCを直ちにネットワークから切り離す",
    2: "PCの電源は切らず，再起動もしない",
    3: "直ちに情報システム部に電話で報告（発見日時・資産番号・画面の内容を含める）",
    4: "指示があるまで，PCのキーボード及びマウスを操作しない",
}

# 表1の各行動を、判定に使う性質（属性）に書き直す
ACTIONS = {
    "一": dict(text="画面のメッセージを業務用スマホで撮影", reboot=False, operates_pc=False,
               report_by=None, disconnect=False),   # PCに触れずに画面の内容を記録（手順3の報告に役立つ）
    "二": dict(text="PCを再起動", reboot=True, operates_pc=True, report_by=None, disconnect=False),
    "三": dict(text="LANケーブルを抜いた", reboot=False, operates_pc=False, report_by=None, disconnect=True),
    "四": dict(text="PCの社内チャットで報告", reboot=False, operates_pc=True, report_by="chat_on_pc",
               disconnect=False),
    "五": dict(text="共有フォルダをPCから確認", reboot=False, operates_pc=True, report_by=None, disconnect=False),
}


def violations(a):
    """行動 a が反する図1の手順番号の一覧を返す"""
    v = []
    if a["reboot"]:
        v.append(2)                 # 手順2：再起動しない
    if a["operates_pc"]:
        v.append(4)                 # 手順4：キーボード・マウスを操作しない
    if a["report_by"] is not None and a["report_by"] != "phone":
        v.append(3)                 # 手順3：報告は電話で
    return v


conforming = {k for k, a in ACTIONS.items() if not violations(a)}

OPTIONS = {
    "ア": {"一", "三"}, "イ": {"一", "三", "四"}, "ウ": {"一", "二", "三"},
    "エ": {"三"}, "オ": {"三", "四"}, "カ": {"三", "五"},
}

correct, notes = [], {}
detail = {k: violations(a) for k, a in ACTIONS.items()}
print("各行動が反する手順：", detail)
for mark, s in OPTIONS.items():
    ok = s == conforming
    extra = s - conforming
    missing = conforming - s
    notes[mark] = (f"{sorted(s)}：" + ("沿った行動の集合と一致" if ok else
                   f"違反を含む {sorted(extra)}（反する手順 {[detail[x] for x in extra]}）／不足 {sorted(missing)}"))
    if ok:
        correct.append(mark)
report(correct, notes)
