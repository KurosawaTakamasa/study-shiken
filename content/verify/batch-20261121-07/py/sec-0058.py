# sec-0058：外部サービスの利用の審査。図1の基準と表1を書き写して判定する。
from pseudo import report

# 図1：機密区分の定義（表1の「扱う情報」をこの定義に当てはめた結果）
#  (一) 既に公開した広告の画像 → 公開
#  (二) 社内の会議の録音 → 社外秘（例として明記）
#  (三) 顧客の氏名とメールアドレス → 秘（顧客の個人情報）
#  (四) 発表前の広告の原稿 → 社外秘（例として明記）
#  (五) 広告主から預かった発売前の商品の写真 → 秘
APPS = {
    "(一)": ("公開", True, "国外", True, False),
    "(二)": ("社外秘", True, "国内", False, True),
    "(三)": ("秘", True, "国内", False, True),
    "(四)": ("社外秘", True, "国外", True, True),
    "(五)": ("秘", True, "国内", True, False),
}


def allowed(level, enc, place, log, erase):
    if not enc:                                   # どの区分も暗号化が必要
        return False
    if level in ("社外秘", "秘") and not (place == "国内" and erase):
        return False
    if level == "秘" and not log:                 # 「秘」は利用の記録の取得も必要
        return False
    return True


ok_set = [k for k, v in APPS.items() if allowed(*v)]
OPTIONS = {
    "ア": ["(一)"],
    "イ": ["(一)", "(二)"],
    "ウ": ["(一)", "(二)", "(三)"],
    "エ": ["(一)", "(二)", "(四)"],
    "オ": ["(一)", "(二)", "(五)"],
    "カ": ["(一)", "(二)", "(三)", "(四)", "(五)"],
}
correct, notes = [], {}
for mark, s in OPTIONS.items():
    ok = s == ok_set
    notes[mark] = f"選択肢 {s}／基準で認められるもの {ok_set}：{'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
