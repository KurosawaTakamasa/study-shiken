# sec-0048：利用者の文字列を公開用のフォルダのパスに連結する処理（"..") と，検査 X・Y・Z
from pseudo import report

FILES = {  # 表1
    "/srv/map/public/legend.png", "/srv/map/public/tiles/city.png", "/srv/map/public/tiles/old/city2020.png",
    "/srv/map/private/members.csv", "/srv/map/config/db.conf",
}
BASE = "/srv/map/public/"
INPUTS = {  # 表2
    "(一)": "tiles/city.png", "(二)": "../private/members.csv", "(三)": "tiles/../legend.png",
    "(四)": "tiles/../../config/db.conf", "(五)": "tiles/old/../../../private/members.csv", "(六)": "private/members.csv",
}

def resolve(path):
    # 図1：/ で区切った名前を順にたどる。".." は一つ上のフォルダへ
    parts = []
    for name in path.split("/"):
        if name == "":
            continue
        if name == "..":
            if parts: parts.pop()
        else:
            parts.append(name)
    return "/" + "/".join(parts)

def returned(s):  # 返されるファイルのパス（なければ None＝エラー）
    p = resolve(BASE + s)
    return p if p in FILES else None

outside = [k for k, s in INPUTS.items() if returned(s) and not returned(s).startswith(BASE)]
inside = [k for k, s in INPUTS.items() if returned(s) and returned(s).startswith(BASE)]
CHECKS = {
    "X": lambda s: s.startswith("../"),
    "Y": lambda s: ".." in s,
    "Z": lambda s: not resolve(BASE + s).startswith(BASE),
}
good = [n for n, rej in CHECKS.items()
        if all(rej(INPUTS[k]) for k in outside) and not any(rej(INPUTS[k]) for k in inside)]

OPTIONS = {
    "ア": ("(二)，(三)，(四)，(五)", "Y"), "イ": ("(二)，(四)", "Z"), "ウ": ("(二)，(四)，(五)", "X"),
    "エ": ("(二)，(四)，(五)", "Z"), "オ": ("(二)，(四)，(五)", "Y"), "カ": ("(二)，(四)，(五)，(六)", "Z"),
}
correct, notes = [], {}
for mark, (a, b) in OPTIONS.items():
    ok = a.split("，") == outside and [b] == good
    notes[mark] = f"外のファイルが返る={outside}（内側={inside}，(六)はファイルなし），条件を満たす検査={good}；選択肢 a={a} b={b} → {'一致' if ok else '不一致'}"
    if ok:
        correct.append(mark)
report(correct, notes)
