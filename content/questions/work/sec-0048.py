"""
sec-0048（ファイル名の入力と保存先のパスの連結）の確かめ。
表1（サーバにあるファイル）・図1（パスの作り方と解釈の規則）・表2（調べた指定）・表3（検査の案）をデータにして，
「公開用のフォルダの外のファイルが返される指定」と「条件を満たす検査」を求め，
解答群のうち正解の組合せだけが一致することを assert で確かめます（トレース表がないので print はしません）。
"""
BASE = "/srv/map/public/"
FILES = {
    "/srv/map/public/legend.png",
    "/srv/map/public/tiles/city.png",
    "/srv/map/public/tiles/old/city2020.png",
    "/srv/map/private/members.csv",
    "/srv/map/config/db.conf",
}
INPUTS = {
    "(一)": "tiles/city.png",
    "(二)": "../private/members.csv",
    "(三)": "tiles/../legend.png",
    "(四)": "tiles/../../config/db.conf",
    "(五)": "tiles/old/../../../private/members.csv",
    "(六)": "private/members.csv",
}


def resolve(path):
    """図1の規則：'/' で区切った名前を先頭からたどり，'..' なら一つ上のフォルダに移る"""
    parts = []
    for name in path.split("/"):
        if name == "":
            continue
        if name == "..":
            if parts:
                parts.pop()
        else:
            parts.append(name)
    return "/" + "/".join(parts)


def returned(s):
    """指定 s で返されるファイルのパス（ファイルがなければ None＝エラー）"""
    p = resolve(BASE + s)
    return p if p in FILES else None


outside = [k for k, s in INPUTS.items() if returned(s) and not returned(s).startswith(BASE)]
inside = [k for k, s in INPUTS.items() if returned(s) and returned(s).startswith(BASE)]
assert outside == ["(二)", "(四)", "(五)"]
assert inside == ["(一)", "(三)"]

CHECKS = {
    "X": lambda s: s.startswith("../"),
    "Y": lambda s: ".." in s,
    "Z": lambda s: not resolve(BASE + s).startswith(BASE),
}


def meets(check):
    """外のファイルが返される指定を全て拒否し，中のファイルが返される指定を一つも拒否しない"""
    f = CHECKS[check]
    return all(f(INPUTS[k]) for k in outside) and not any(f(INPUTS[k]) for k in inside)


assert [c for c in CHECKS if meets(c)] == ["Z"]

CHOICES = {
    "ア": (["(二)", "(三)", "(四)", "(五)"], "Y"),
    "イ": (["(二)", "(四)"], "Z"),
    "ウ": (["(二)", "(四)", "(五)"], "X"),
    "エ": (["(二)", "(四)", "(五)"], "Z"),
    "オ": (["(二)", "(四)", "(五)"], "Y"),
    "カ": (["(二)", "(四)", "(五)", "(六)"], "Z"),
}
ok = [k for k, (a, b) in CHOICES.items() if a == outside and meets(b)]
assert ok == ["エ"], ok
