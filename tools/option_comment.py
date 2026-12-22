"""Assemble the weekly NVDA option comment from the Option Comments Library.
usage: python3 option_comment.py LIBRARY.json IR90 IR10_TODAY IR10_PREV [LAST_DIRECTION]
Rules (William, 12/22): half-zone from NVDA 90-day IR; set (1-3) from the IR band in column O;
direction = day-over-day change of the 10-day IR (higher today = On the Way Down, lower = Up,
unchanged = keep last direction); parts are joined Opening, Tip(F), Strategy(E), Others, Close."""
import json,sys,re
def load(p):
    d=json.load(open(p)); return json.loads(d[0]["text"])["values"] if isinstance(d,list) and d and isinstance(d[0],dict) else d
def half_zone(ir):
    ir=int(ir)
    if ir>=67: z=1; top=(ir<=82)
    elif ir>=34: z=2; top=(ir<=49)
    elif ir>0: z=3; top=(ir<=15)
    elif ir>-34: z=4; top=(ir<=-16)
    elif ir>-67: z=5; top=(ir<=-50)
    else: z=6; top=(ir<=-83)
    # Zone 4 bottom half is 0..-15 (nearest neutral), Zone 3 top half is +1..+15 (nearest neutral)
    return z,("Top" if top else "Bottom")
def zone_of(ir):
    return half_zone(ir)[0]
def band(txt):
    a=[int(x) for x in re.findall(r"[+-]?\d+",txt.replace("\u2212","-"))]
    return min(a),max(a)
def build(lib,ir90,ir10,ir10_prev,last_dir="On the Way Up"):
    z,h=half_zone(ir90)
    d="On the Way Down" if ir10>ir10_prev else "On the Way Up" if ir10<ir10_prev else last_dir
    name=f"Zone {z} {h} Half"
    rows=[r for r in lib[1:] if r[0]==name and r[1]==d]
    pick=None
    for r in rows:
        lo,hi=band(r[14])
        if lo<=int(ir90)<=hi: pick=r
    note=""
    if pick is None: raise SystemExit(f"no band row for {name} {d} IR {ir90}")
    if not (pick[3] and pick[4]):  # set not written yet: fall back to the lowest written set
        for r in sorted(rows,key=lambda x:int(x[2])):
            if r[3] and r[4]: note=f"set {pick[2]} empty, used set {r[2]}"; pick=r; break
    parts=[pick[3],pick[5],pick[4],pick[6],pick[7]]  # Opening, Tip (F), Strategy (E), Others, Close
    text=" ".join(re.sub(r"\s+"," ",p).strip() for p in parts if p and p.strip())
    text=text.replace("[Z]",str(z)).replace("..",".").replace(" ,",",")
    n=len(text.split())
    status="OK" if 65<=n<=75 else ("short" if n<65 else "long")
    if not pick[5]: status="needs tip"
    return dict(half_zone=name,direction=d,set=int(pick[2]),words=n,status=status,note=note,text=text)
if __name__=="__main__":
    lib=load(sys.argv[1]);a=sys.argv
    r=build(lib,int(a[2]),int(a[3]),int(a[4]),a[5] if len(a)>5 else "On the Way Up")
    print(json.dumps(r,indent=1,ensure_ascii=False))
