# sec-0050：廃棄する機器・媒体の消去方法。図のルールと表1を関数にし，表2の予定を判定する
from pseudo import report

# 表1：媒体の種類 → 機密区分 → 必要な消去方法（全て行う）
TABLE1 = {
    "磁気ディスク": {"機密": {"上書き消去", "物理的破壊"}, "社内": {"上書き消去"}},
    "SSD": {"機密": {"物理的破壊"}, "社内": {"上書き消去"}},
    "光ディスク": {"機密": {"細断"}, "社内": {"細断"}},
    "紙": {"機密": {"業者に委託して溶解"}, "社内": {"細断"}},
}

# 表2 を書き写したもの
# customer：顧客から預かった情報を一度でも記録したことがあるか（図：あれば現在の内容にかかわらず「機密」）
# methods：予定している消去方法（ファイルの削除・初期化は図により数えない）
# outsourced：社外の業者に委託する消去方法，cert：業者の証明書を受け取って保管するか
PLAN = {
    "(一)": dict(media="磁気ディスク", customer=False, methods={"上書き消去"}, outsourced=set(), cert=False),
    "(二)": dict(media="SSD", customer=True, methods={"上書き消去"}, outsourced=set(), cert=False),  # 削除・初期化済みでも「機密」
    "(三)": dict(media="紙", customer=True, methods={"業者に委託して溶解"}, outsourced={"業者に委託して溶解"}, cert=True),
    "(四)": dict(media="光ディスク", customer=True, methods={"細断"}, outsourced=set(), cert=False),  # 社内の細断機。表1は細断だけを求める
    "(五)": dict(media="磁気ディスク", customer=True, methods={"上書き消去", "物理的破壊"}, outsourced={"物理的破壊"}, cert=False),  # メールは証明書の代わりにならない
}


def violates(p):
    level = "機密" if p["customer"] else "社内"
    need = TABLE1[p["media"]][level]
    if not need <= p["methods"]:
        return True, f"区分 {level}，必要 {need}，予定 {p['methods']}：不足"
    if p["outsourced"] and not p["cert"]:
        return True, f"区分 {level}，委託 {p['outsourced']} の証明書なし"
    return False, f"区分 {level}，必要 {need} を満たす"


ng = []
why = {}
for no, p in PLAN.items():
    v, reason = violates(p)
    why[no] = reason
    if v:
        ng.append(no)

OPTIONS = {
    "ア": ["(二)"],
    "イ": ["(二)", "(五)"],
    "ウ": ["(二)", "(四)", "(五)"],
    "エ": ["(五)"],
    "オ": ["(一)", "(二)", "(五)"],
    "カ": ["(一)", "(四)", "(五)"],
}
correct, notes = [], {}
for mark, sel in OPTIONS.items():
    ok = sel == ng
    notes[mark] = f"選択肢 {sel} / ルールに合わないもの {ng}（{why}）" if ok else f"選択肢 {sel} / 正しくは {ng}"
    if ok:
        correct.append(mark)
report(correct, notes)
