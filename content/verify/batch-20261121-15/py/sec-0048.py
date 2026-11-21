# sec-0048：パストラバーサル。図1の解釈で各指定のパスを求め、表3の検査 X・Y・Z を判定する。
from pseudo import report

MARKS = ["ア", "イ", "ウ", "エ", "オ", "カ"]
FILES = {"/srv/map/public/legend.png", "/srv/map/public/tiles/city.png", "/srv/map/public/tiles/old/city2020.png",
         "/srv/map/private/members.csv", "/srv/map/config/db.conf"}
BASE = "/srv/map/public/"
SPECS = {"(一)": "tiles/city.png", "(二)": "../private/members.csv", "(三)": "tiles/../legend.png",
         "(四)": "tiles/../../config/db.conf", "(五)": "tiles/old/../../../private/members.csv", "(六)": "private/members.csv"}

def resolve(path):   # 図1の2つ目の点："/" で区切って先頭からたどり、".." で一つ上に移る
    out = []
    for name in path.split("/"):
        if name == "":
            continue
        if name == "..":
            if out: out.pop()
        else:
            out.append(name)
    return "/" + "/".join(out)

def served(spec):    # 返される内容のファイル（なければ None＝エラー）
    p = resolve(BASE + spec)
    return p if p in FILES else None

outside = [k for k, s in SPECS.items() if served(s) and not served(s).startswith(BASE)]
inside = [k for k, s in SPECS.items() if served(s) and served(s).startswith(BASE)]
CHECKS = {"X": lambda s: s.startswith("../"), "Y": lambda s: ".." in s,
          "Z": lambda s: not resolve(BASE + s).startswith(BASE)}
good_checks = [c for c, f in CHECKS.items()
               if all(f(SPECS[k]) for k in outside) and not any(f(SPECS[k]) for k in inside)]

ROWS = [("(二)，(三)，(四)，(五)", "Y"), ("(二)，(四)", "Z"), ("(二)，(四)，(五)", "X"),
        ("(二)，(四)，(五)", "Z"), ("(二)，(四)，(五)", "Y"), ("(二)，(四)，(五)，(六)", "Z")]
correct, notes = [], {}
for mark, (a, b) in zip(MARKS, ROWS):
    ok = a.split("，") == outside and [b] == good_checks
    notes[mark] = f"外のファイルが返る指定 {outside}、中のファイルが返る指定 {inside}、条件を満たす検査 {good_checks}／解答群 a={a}, b={b}"
    if ok:
        correct.append(mark)
# 根拠：(三) は tiles/../legend.png＝公開用のフォルダの中なので、Y はこれも拒否してしまう。X は (四)(五) を拒否できない。(六) は /srv/map/public/private/members.csv で、ファイルがなくエラー。
report(correct, notes)
