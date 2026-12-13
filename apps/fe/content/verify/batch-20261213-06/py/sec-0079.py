# sec-0079：next の値の検査（表1）とブラウザの移動先の決まり（図1）・A社サイトのページ（表2）
# 表3 の各値について，検査の結果 → 移動先のホスト → （/jump なら更に移動）をたどり，
# A社サイト以外のホストのページが表示されるかを判定する。
from pseudo import report

A_HOST = "www.a-sha.example"


def check(v):
    """表1：順番の小さい方から，最初に一致した規則の処理"""
    if "@" in v:
        return "拒否"
    if v.startswith("//"):
        return "拒否"
    if v.startswith("/"):
        return "許可"
    if v.startswith("https://www.a-sha.example"):
        return "許可"
    return "拒否"


def browse(v):
    """図1：移動先のホスト名と場所を返す"""
    if v.startswith("//"):
        v = "https:" + v
    if v.startswith("https://"):
        rest = v[len("https://"):]
        k = rest.find("/")
        auth, path = (rest, "/") if k < 0 else (rest[:k], rest[k:])
        host = auth.split("@")[-1] if "@" in auth else auth
        return host, path
    if v.startswith("/"):
        return A_HOST, v
    return A_HOST, "/"


def final_host(v):
    host, path = browse(v)
    if host == A_HOST and path.startswith("/jump?url="):   # 表2：url が https:// で始まれば検査せずに移動
        url = path[len("/jump?url="):]
        if url.startswith("https://"):
            return browse(url)[0]
    return host   # /info/ で始まる場所は，なければ A社サイトの「見つかりません」の画面


VALUES = {
    "(一)": "/info/https://kn-site.example/",
    "(二)": "//www.a-sha.example.kn-site.example/login",
    "(三)": "https://www.a-sha.example.kn-site.example/login",
    "(四)": "https://www.a-sha.example@kn-site.example/login",
    "(五)": "https://kn-site.example/?from=https://www.a-sha.example/",
    "(六)": "/jump?url=https://kn-site.example/login",
}
outside = set()
for k, v in VALUES.items():
    r = check(v)
    h = final_host(v) if r == "許可" else A_HOST   # 拒否ならトップページ
    print(k, r, h)
    if h != A_HOST:
        outside.add(k)

OPTIONS = {
    "ア": {"(三)"},
    "イ": {"(三)", "(六)"},
    "ウ": {"(一)", "(三)", "(六)"},
    "エ": {"(二)", "(三)", "(六)"},
    "オ": {"(三)", "(四)", "(六)"},
    "カ": {"(三)", "(五)", "(六)"},
}
correct, notes = [], {}
for mark, s in OPTIONS.items():
    ok = s == outside
    notes[mark] = ("一致" if ok else f"余分 {sorted(s - outside)}（拒否されるか A社サイトのページ）／不足 {sorted(outside - s)}")
    if ok:
        correct.append(mark)
report(correct, notes)
