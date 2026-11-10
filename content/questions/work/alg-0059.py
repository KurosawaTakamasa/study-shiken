import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../tools/verify"))
from pseudo import Array, report

def mv(data,k,upper):
    res=Array()
    for i in range(1,upper(data,k)+1):
        s=0
        for j in range(0,k): s+=data[i+j]
        res.append(s/k)
    return res
ups={"len":lambda d,k:d.length,"len-k":lambda d,k:d.length-k,"len-k+1":lambda d,k:d.length-k+1}
ch={"ア":("len","6.0"),"イ":("len-k","6.0"),"ウ":("len-k+1","5.0"),"エ":("len-k+1","6.0")}
ok=[];det={}
for sym,(u,b) in ch.items():
    try:
        r=mv(Array([2,4,9,5,1,6]),3,ups[u]); det[sym]=repr(r)
        full=(r.length==4)
        if full and repr(float(r[2]))==b: ok.append(sym)
    except Exception as e: det[sym]="エラー "+type(e).__name__
report(ok,det)
