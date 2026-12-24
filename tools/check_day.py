"""Nightly check: recompute IR readings from stored prices and compare with the sheet.
usage: python3 check_day.py PRICE_HISTORY.json IR_HISTORY.json READINGS.json [OLD_IR_HISTORY.json [OLD_PRICE_HISTORY.json [TRIMMED_DATE]]]
READINGS.json = list of IR Readings rows (header + 20) from the sheet.
OLD_IR_HISTORY.json supplies the one close that the commit trims from Price History."""
import json,sys,math
def load(p):
    d=json.load(open(p)); return json.loads(d[0]["text"])["values"] if isinstance(d,list) else d["values"]
PH,IH,RD=load(sys.argv[1]),load(sys.argv[2]),json.load(open(sys.argv[3]))
OLD=load(sys.argv[4]) if len(sys.argv)>4 else None
OLDPH=load(sys.argv[5]) if len(sys.argv)>5 else None
OLDDATE=sys.argv[6] if len(sys.argv)>6 else '2026-09-21'
F90=math.sqrt(90)/math.sqrt(365);F10=math.sqrt(10)/math.sqrt(365)
blk={};cur=None
for r in PH:
    if r and str(r[0]).startswith("==="): cur=r[0].split()[1]; blk[cur]=[]; continue
    if cur and len(r)>=3 and r[1]: blk[cur].append((r[1],float(r[2])))
oldpx={}
if OLD:
    od=OLD[0][1:]
    for row in OLD[49:69]: oldpx[row[0]]=(od[0],float(row[1]) if row[1] else None)
if OLDPH:
    c2=None
    for r in OLDPH:
        if r and str(r[0]).startswith('==='): c2=r[0].split()[1]; continue
        if c2 and len(r)>=3 and r[1]==OLDDATE and (c2 not in oldpx or oldpx[c2][1] is None): oldpx[c2]=(r[1],float(r[2]))
def zone(x): return 1 if x>=67 else 2 if x>=34 else 3 if x>0 else 4 if x>-34 else 5 if x>-67 else 6
def ir(dist): return max(-99,min(99,round(-dist*100/3)))
hdr=RD[0];ix={h:i for i,h in enumerate(hdr)}
bad=[];today=None
for row in RD[1:]:
    s=row[ix["Ticker"]];d=row[ix["Trade Date"]];p=float(row[ix["Current Price"]]);iv=float(row[ix["Annual IV %"]])
    today=today or d
    if d!=today: bad.append((s,"date",d))
    series=blk[s]
    dates=[x[0] for x in series]
    if len(set(dates))!=len(dates): bad.append((s,"duplicate dates"))
    if dates[-1]!=d: bad.append((s,"last stored date",dates[-1]))
    prior=series[:-1]
    if abs(series[-1][1]-p)>1e-9: bad.append((s,"stored close != reading",series[-1][1],p))
    if abs(prior[-1][1]-p)<1e-9: bad.append((s,"STALE? close equals prior close",p))
    closes=[c for _,c in prior]
    if len(closes)<65 and s in oldpx and oldpx[s][1] is not None: closes=[oldpx[s][1]]+closes
    n=len(closes);m65=sum(closes[-65:])/min(65,n);m10=sum(closes[-10:])/10
    sd90=m65*iv/100*F90;sd10=m10*iv/100*F10
    i90=ir((p-m65)/sd90);i10=ir((p-m10)/sd10)
    sh90=int(row[ix["90-Day IR"]]);sh10=int(row[ix["10-Day IR"]])
    z90=int(row[ix["90-Day Zone"]]);z10=int(row[ix["10-Day Zone"]])
    ok=(i90==sh90 and i10==sh10 and zone(sh90)==z90 and zone(sh10)==z10)
    print(f"{s:5s} n={n:2d} px={p:8.2f} iv={iv:4.0f} sheet 90/10 {sh90:4d}/{sh10:4d}  recomputed {i90:4d}/{i10:4d}  zones {z90}/{z10}  {'OK' if ok else 'DIFF'}")
    if not ok: bad.append((s,"recompute differs",(sh90,sh10),(i90,i10)))
print("DATE",today,"| PROBLEMS:",bad or "none")
