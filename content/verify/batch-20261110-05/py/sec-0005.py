"""sec-0005：多要素認証の要素。図1の2要素認証（異なる2種類の要素）に該当するものだけを全て挙げる。"""
from pseudo import report

MARKS = "アイウエオカ"
# 図1：知識＝パスワード・暗証番号・秘密の質問の答え，所持＝ICカード・スマートフォン（アプリのワンタイムパスワードも所持），生体＝指紋・顔・静脈
FACTOR = {"パスワード": "知識", "秘密の質問の答え": "知識", "暗証番号": "知識",
          "ワンタイムパスワード（本人のスマートフォンのアプリ）": "所持", "ICカード": "所持",
          "指紋": "生体", "顔": "生体", "静脈": "生体"}
# 表1 の各認証方式で使う要素
TABLE = {
    "一": ["パスワード", "秘密の質問の答え"],
    "二": ["パスワード", "ワンタイムパスワード（本人のスマートフォンのアプリ）"],
    "三": ["ICカード", "暗証番号"],
    "四": ["指紋", "顔"],
    "五": ["静脈", "ICカード"],
}

def is_2fa(items):
    # 図1：「これら三つのうち異なる2種類の要素を組み合わせて本人を確認する方式」
    return len({FACTOR[i] for i in items}) == 2

main = {k for k, v in TABLE.items() if is_2fa(v)}
OPTIONS = [set(s) for s in [["一", "二"], ["二", "三"], ["二", "三", "五"], ["二", "四", "五"], ["一", "三", "五"], ["二", "三", "四", "五"]]]
correct, notes = [], {}
for mark, opt in zip(MARKS, OPTIONS):
    ok = opt == main
    notes[mark] = f"選択肢 {sorted(opt)} / 該当 {sorted(main)}（各項番の要素 { {k: [FACTOR[i] for i in v] for k, v in TABLE.items()} }）→ {'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
