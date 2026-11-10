import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, report

import random
conds={"ア":lambda i,n:i>n,"イ":lambda i,n:i==n,"ウ":lambda i,n:i>=n,"エ":lambda i,n:i<n}
def find(data,x,cond):
    n=data.length; i=1
    data.append(x)
    while data[i]!=x: i+=1
    return 0 if cond(i,n) else i
def expect(lst,x):
    return lst.index(x)+1 if x in lst else 0
random.seed(1); ok=[];det={}
# 副作用の確認：呼出し元の配列の要素数が1増え，末尾に x が残る
d=Array([4,7,2]); find(d,5,conds["ア"]); assert d.to_list()==[4,7,2,5]
for sym,c in conds.items():
    good=True
    for _ in range(3000):
        lst=[random.randint(0,5) for _ in range(random.randint(0,6))]; x=random.randint(0,5)
        if find(Array(lst),x,c)!=expect(lst,x): good=False;break
    det[sym]="すべて一致" if good else f"不一致 {lst},{x}"
    if good: ok.append(sym)
report(ok,det)
