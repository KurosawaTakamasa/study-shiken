import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, report

# 図1の木（本文の文章で書き足した形）：A(B(D,E), C(-, F(G,-)))
class Node:
    def __init__(s, name, left=None, right=None): s.name, s.left, s.right = name, left, right
G=Node("G"); F=Node("F",G,None); C=Node("C",None,F); D=Node("D"); E=Node("E"); B=Node("B",D,E); A=Node("A",B,C)
cands={"ア":("max",15),"イ":("max",7),"ウ":("sum",15),"エ":("sum",7)}
ok=[]; det={}
for sym,(kind,cnt) in cands.items():
    calls=[0]
    def h(n):
        calls[0]+=1
        if n is None: return 0
        l,r=h(n.left),h(n.right)
        return max(l,r)+1 if kind=="max" else l+r+1
    v=h(A); det[sym]=f"戻り値 {v}, 呼出し {calls[0]} 回"
    if v==4 and calls[0]==cnt: ok.append(sym)
report(ok,det)
