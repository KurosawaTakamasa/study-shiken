"""
sec-0038：図1の手順（ホスト部→@の後ろ→完全一致か末尾が .fileshare.example）を関数にして表1のURLを判定する。
"""
from pseudo import report

URLS = {
    "(一)": "https://fileshare.example/s/7Kq2",
    "(二)": "https://fileshare.example.login-check.example/s/7Kq2",
    "(三)": "https://dl.fileshare.example/s/7Kq2",
    "(四)": "https://fileshare.example@203.0.113.9/s/7Kq2",
    "(五)": "https://myfileshare.example/s/7Kq2",
    "(六)": "https://203.0.113.9/fileshare.example/s/7Kq2",
}
DOMAIN = "fileshare.example"

def is_legit(url):
    rest = url[url.index("//") + 2:]                 # 手順1：「//」の直後から
    hostpart = rest.split("/", 1)[0]                 #        次の「/」の直前まで
    host = hostpart.split("@")[-1] if "@" in hostpart else hostpart  # 手順2
    return host == DOMAIN or host.endswith("." + DOMAIN)            # 手順3

legit = {k for k, u in URLS.items() if is_legit(u)}
OPTIONS = {
    "ア": {"(一)"},
    "イ": {"(一)", "(三)"},
    "ウ": {"(一)", "(三)", "(五)"},
    "エ": {"(一)", "(二)", "(三)"},
    "オ": {"(一)", "(三)", "(四)"},
    "カ": {"(一)", "(二)", "(三)", "(四)", "(五)"},
}
correct, notes = [], {}
for m, s in OPTIONS.items():
    ok = s == legit
    notes[m] = f"{sorted(s)}：{'一致' if ok else '判定結果 ' + str(sorted(legit)) + ' と不一致'}"
    if ok:
        correct.append(m)
print("正規と判断", sorted(legit))
report(correct, notes)
