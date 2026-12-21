import json,sys
sys.path.insert(0,'/home/claude/build')
from issues_src import ISSUES
out=sys.argv[1]
H=json.loads(json.load(open("/tmp/claude-tool-results/7ddd4d93-c2ed-5d38-9ccf-b47692cac23f/toolu_01W2M6uE7ftSH3JYS68tfnHM-5746ed19.json"))[0]["text"])["values"]
dates=H[0][1:]
def tbl(start):
    d={}
    for r in range(start+1,start+21):
        row=H[r]; sym=row[0]
        d[sym]=[(float(x) if x not in ("",None) else None) for x in row[1:]]+[None]*(len(dates)-len(row[1:]))
    return d
ir90,ir10,px,iv=tbl(0),tbl(24),tbl(48),tbl(72)
# fill price series for the four new slots from the Price History tab (exact date match only)
PH=json.loads(json.load(open("/tmp/claude-tool-results/7ddd4d93-c2ed-5d38-9ccf-b47692cac23f/toolu_01GbrjLcZ59tv9gduwh1HYJc-5d2fe2b3.json"))[0]["text"])["values"]
_cur=None;_blk={}
for r in PH:
    if r and str(r[0]).startswith("==="): _cur=r[0].split()[1]; _blk[_cur]={}; continue
    if _cur and len(r)>=3 and r[1]: _blk[_cur][r[1]]=float(r[2])
for _s in ("NVDA","GLD","TLT","FXI"):
    px[_s]=[(px[_s][i] if px[_s][i] is not None else _blk[_s].get(d)) for i,d in enumerate(dates)]
def zone(ir):
    if ir is None: return None
    return 1 if ir>=67 else 2 if ir>=34 else 3 if ir>0 else 4 if ir>-34 else 5 if ir>-67 else 6
# latest sheet values (IR Readings, 2026-12-21): mean65, 1SD(90)
R={"QQEW":(152.14,14.35),"QTEC":(293.93,40.87),"QQXT":(99.54,8.4),"SPY":(748.39,52.03),"XLK":(177.21,22.88),"XLF":(55.75,4.43),"XLV":(178.48,15.07),"XLE":(63.59,6.95),"XLI":(167.12,14.94),"XLY":(115.3,11.45),"XLP":(87.79,6.97),"XLU":(42.37,2.95),"XLB":(50.72,5.54),"XLRE":(42.91,3.62),"XLC":(108.45,11.31),"IBIT":(40.19,12.77),"NVDA":(187.01,43.65),"GLD":(362.79,45.04),"TLT":(80.31,4.39),"FXI":(32.9,3.1)}
MEMBER_OF={'NVDA':['SPY','XLK','QQEW','QTEC']}
issues=[];latest={}
for n,(sym,typ,short,full,desc,comp,spon,why) in enumerate(ISSUES,1):
    ranking = typ=="ETF"
    issues.append(dict(order=n,symbol=sym,type=typ,short=short,full=full,description=desc.strip(),
        companions=[c.strip() for c in comp.split(",") if c.strip()],sponsor=spon,why_no_members=why,has_ranking=ranking,member_of=MEMBER_OF.get(sym,[])))
    a=ir90[sym]; b=ir10[sym]
    cur90=a[-1]; cur10=b[-1]
    L=dict(date=dates[-1],price=px[sym][-1],iv=iv[sym][-1],
           ir90=None if cur90 is None else int(cur90), zone90=zone(cur90),
           ir10=None if cur10 is None else int(cur10), zone10=zone(cur10),
           ir90_3mo=None if a[0] is None else int(a[0]), ir10_3mo=None if b[0] is None else int(b[0]),
           mean65=None,sd90=None,range_low=None,range_high=None)
    if sym in R:
        m,s=R[sym]; L.update(mean65=m,sd90=s,range_low=round(m-3*s,2),range_high=round(m+3*s,2))
    latest[sym]=L
json.dump(issues,open(out+"/issues.json","w"),indent=1,ensure_ascii=False)
json.dump(dict(as_of=dates[-1],three_month_date=dates[0],issues=latest),open(out+"/latest.json","w"),indent=1)
hist=dict(dates=dates,ir90={s:[None if x is None else int(x) for x in v] for s,v in ir90.items()},
          ir10={s:[None if x is None else int(x) for x in v] for s,v in ir10.items()},
          price=px,iv=iv)
json.dump(hist,open(out+"/history.json","w"),separators=(",",":"))
print(len(issues),dates[0],dates[-1],{s:(L['ir90'],L['zone90'],L['ir90_3mo']) for s,L in latest.items()})
