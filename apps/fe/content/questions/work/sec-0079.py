"""
sec-0079（ログインの後に指定の URL へ移す機能を悪用した偽サイトへの誘導と，移動先を検査する規則の表に照らした，
通ってしまう URL の判断）の確かめ用プログラム。
表1（検査の規則），図1（ブラウザが移動先を決める決まり），表2（A社のサイトのページ）をプログラムにし，
表3の next の値のそれぞれについて「検査を通るか」「最後に表示されるページのホストはどこか」を求めて，
A社以外のホストのページが表示されるものが，解答群のうち正解の「イ」だけと一致することを assert で確かめます。
誤りの選択肢が，それぞれの読み落とし（/jump のページを見落とす，パスの中の URL を移動先と考える，
規則2・規則1が先に一致することを見落とす，規則4を「含む」と読む）から出る答えであることも確かめます。
（トレース表はないので，何も print しません）
"""

SITE = "www.a-sha.example"

# 表3：試された next の値
NEXT = {
    "(一)": "/info/https://kn-site.example/",
    "(二)": "//www.a-sha.example.kn-site.example/login",
    "(三)": "https://www.a-sha.example.kn-site.example/login",
    "(四)": "https://www.a-sha.example@kn-site.example/login",
    "(五)": "https://kn-site.example/?from=https://www.a-sha.example/",
    "(六)": "/jump?url=https://kn-site.example/login",
}


def check(value, skip_rule1=False, skip_rule2=False, rule4_contains=False):
    """表1の規則を上から順に調べ，最初に一致した規則の処理（True＝許可）を返す"""
    if "@" in value and not skip_rule1:  # 規則1
        return False
    if value.startswith("//") and not skip_rule2:  # 規則2
        return False
    if value.startswith("/"):  # 規則3
        return True
    if rule4_contains:  # 読み落とし：「で始まる」を「を含む」と読んだ
        if "https://www.a-sha.example" in value:
            return True
    elif value.startswith("https://www.a-sha.example"):  # 規則4
        return True
    return False  # 規則5


def resolve(value):
    """図1の決まりで，値が指す（ホスト名，パスと問合せ文字列）を返す"""
    if value.startswith("https://"):
        rest = value[len("https://"):]
    elif value.startswith("//"):
        rest = value[2:]
    elif value.startswith("/"):
        return SITE, value
    else:
        raise AssertionError("図1にない書き方：" + value)
    slash = rest.find("/")
    target = rest if slash < 0 else rest[:slash]  # 接続先の部分
    path = "/" if slash < 0 else rest[slash:]
    if "@" in target:
        target = target[target.rindex("@") + 1:]  # "@" より後ろがホスト名
    return target, path


def final_host(value, ignore_jump=False, url_in_path=False):
    """検査を通った値について，最後に表示されるページのホスト名を返す"""
    host, path = resolve(value)
    if host != SITE:
        return host
    # A社のサイトの中のページ（表2）
    if path.startswith("/jump?url=") and not ignore_jump:
        url = path[len("/jump?url="):]
        if url.startswith("https://"):
            return resolve(url)[0]  # 検査せずに移動する
        return SITE  # トップページを表示する
    if url_in_path and "https://" in path:  # 読み落とし：パスの中の URL を移動先と考えた
        return resolve(path[path.index("https://"):])[0]
    return SITE  # 会員のページ，お知らせ，「ページが見つかりません」は，どれも A社のサイトの中


def outside(check_opts=None, host_opts=None):
    """A社以外のホストのページが表示される項番を並べた文字列を返す"""
    check_opts = check_opts or {}
    host_opts = host_opts or {}
    hit = []
    for no, value in NEXT.items():
        if check(value, **check_opts) and final_host(value, **host_opts) != SITE:
            hit.append(no)
    return "，".join(hit)


CHOICES = {
    "ア": "(三)",
    "イ": "(三)，(六)",
    "ウ": "(一)，(三)，(六)",
    "エ": "(二)，(三)，(六)",
    "オ": "(三)，(四)，(六)",
    "カ": "(三)，(五)，(六)",
}
answer = outside()
assert [k for k, v in CHOICES.items() if v == answer] == ["イ"]
assert outside(host_opts={"ignore_jump": True}) == CHOICES["ア"]  # /jump のページから外へ出ることを見落とした
assert outside(host_opts={"url_in_path": True}) == CHOICES["ウ"]  # パスの中に書いた URL を移動先と考えた
assert outside(check_opts={"skip_rule2": True}) == CHOICES["エ"]  # 規則2が規則3より先に一致することを見落とした
assert outside(check_opts={"skip_rule1": True}) == CHOICES["オ"]  # 規則1が規則4より先に一致することを見落とした
assert outside(check_opts={"rule4_contains": True}) == CHOICES["カ"]  # 規則4の「で始まる」を「を含む」と読んだ

# 解説に書く内容の確かめ
assert [check(v) for v in NEXT.values()] == [True, False, True, False, False, True]
assert resolve(NEXT["(三)"])[0] == "www.a-sha.example.kn-site.example"
assert resolve(NEXT["(四)"])[0] == "kn-site.example"
assert resolve(NEXT["(二)"])[0] == "www.a-sha.example.kn-site.example"
assert resolve(NEXT["(五)"])[0] == "kn-site.example"
