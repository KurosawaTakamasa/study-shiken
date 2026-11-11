# sec-0028：署名と暗号化を組み合わせた契約書の送付
# 鍵の所持と、鍵ペアの対応を Python のデータにして、図1の手順(1)〜(5)を各選択肢で実行する。
# 根拠：「各自の秘密鍵は本人だけが管理」「相手の公開鍵は事前に入手」
#       目的＝(i) 契約書の内容を第三者に知られない (ii) X氏から送られ改ざんされていないことをY氏が確認できる
from pseudo import report

PAIR = {"X秘": "X公", "X公": "X秘", "Y秘": "Y公", "Y公": "Y秘"}
OWN = {"X": {"X秘", "X公", "Y公"}, "Y": {"Y秘", "Y公", "X公"}, "第三者": {"X公", "Y公"}}
NAME = {"X氏の公開鍵": "X公", "X氏の秘密鍵": "X秘", "Y氏の公開鍵": "Y公", "Y氏の秘密鍵": "Y秘"}

def enc(key, data): return ("enc", key, data)
def dec(key, ct):
    # 公開鍵暗号：暗号化に使った鍵と対になる鍵でだけ復号できる
    if ct[0] == "enc" and PAIR[ct[1]] == key:
        return ct[2]
    return None

def run(a, b, c, d):
    a, b, c, d = NAME[a], NAME[b], NAME[c], NAME[d]
    probs = []
    if a not in OWN["X"]: probs.append("(1) X氏が a をもっていない")
    if b not in OWN["X"]: probs.append("(3) X氏が b をもっていない")
    if c not in OWN["Y"]: probs.append("(4) Y氏が c をもっていない")
    if d not in OWN["Y"]: probs.append("(5) Y氏が d をもっていない")
    if probs: return False, probs
    doc = "契約書"; h = ("hash", doc)
    sig = enc(a, h)
    K = "鍵K"; ct = ("sym", K, (doc, sig))
    wrapped = enc(b, K)
    k2 = dec(c, wrapped)
    if k2 != K: return False, ["(4) 鍵Kを復号できない"]
    doc2, sig2 = ct[2]
    if dec(d, sig2) != ("hash", doc2): return False, ["(5) 署名を復号してもハッシュ値と一致しない"]
    # 目的(i)：第三者が鍵Kを取り出せないこと
    if any(dec(k, wrapped) == K for k in OWN["第三者"]):
        return False, ["目的(i)違反：第三者が公開鍵で鍵Kを取り出せる"]
    # 目的(ii)：X氏以外（第三者・Y氏）が同じ検証に通る署名を作れないこと
    for who in ("第三者", "Y"):
        if any(dec(d, enc(k, h)) == h for k in OWN[who]):
            return False, [f"目的(ii)違反：{who}も検証に通る署名を作れる"]
    return True, ["手順が成り立ち、目的(i)(ii)を満たす"]

OPTIONS = {
    "ア": ("X氏の公開鍵", "Y氏の秘密鍵", "Y氏の公開鍵", "X氏の秘密鍵"),
    "イ": ("X氏の秘密鍵", "Y氏の公開鍵", "Y氏の秘密鍵", "X氏の公開鍵"),
    "ウ": ("X氏の秘密鍵", "X氏の公開鍵", "X氏の秘密鍵", "X氏の公開鍵"),
    "エ": ("X氏の秘密鍵", "Y氏の公開鍵", "Y氏の秘密鍵", "Y氏の公開鍵"),
    "オ": ("Y氏の公開鍵", "Y氏の公開鍵", "Y氏の秘密鍵", "Y氏の秘密鍵"),
}
correct, notes = [], {}
for m, o in OPTIONS.items():
    ok, why = run(*o)
    notes[m] = "、".join(why)
    print(m, ok, why)
    if ok: correct.append(m)
report(correct, notes)
