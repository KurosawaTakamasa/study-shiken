# sec-0058：外部サービスの審査（図1の基準を表1に当てはめる）
from pseudo import report

# 図1の機密区分に従って、表1の「扱う情報」を区分に当てはめる
#  (一) 既に公開した広告の画像 → 公開（既に社外に公開した情報）
#  (二) 社内の会議の録音 → 社外秘（例に「社内の会議の…録音」と明記）
#  (三) 顧客の氏名とメールアドレス → 秘（顧客の個人情報）
#  (四) 発表前の広告の原稿 → 社外秘（例に明記）
#  (五) 広告主から預かった発売前の商品の写真 → 秘
ROWS = [
    ("(一)", "公開", True, "国外", True, False),
    ("(二)", "社外秘", True, "国内", False, True),
    ("(三)", "秘", True, "国内", False, True),
    ("(四)", "社外秘", True, "国外", True, True),
    ("(五)", "秘", True, "国内", True, False),
]


def allowed(level, enc, place, log, erase):
    if not enc:
        return False, "暗号化なし"
    if level in ("社外秘", "秘") and (place != "国内" or not erase):
        return False, "保存場所が国外又は消去されない"
    if level == "秘" and not log:
        return False, "利用の記録を取得できない"
    return True, "全条件を満たす"


ok_list = []
for no, *r in ROWS:
    a, why = allowed(*r)
    print(no, r, a, why)
    if a:
        ok_list.append(no)

OPTIONS = {
    "ア": ["(一)"],
    "イ": ["(一)", "(二)"],
    "ウ": ["(一)", "(二)", "(三)"],
    "エ": ["(一)", "(二)", "(四)"],
    "オ": ["(一)", "(二)", "(五)"],
    "カ": ["(一)", "(二)", "(三)", "(四)", "(五)"],
}
correct, notes = [], {}
for mark, exp in OPTIONS.items():
    ok = exp == ok_list
    notes[mark] = f"選択肢 {exp}；判定で認められるもの {ok_list}：{'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
