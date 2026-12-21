/* Shared code: ranking, histogram, page shell. No outside libraries or links. */
(function(){
var VIEW='90', SORT={key:'ir',dir:-1}, D={};
var ZR=['IR 67 and above','IR 34 to 66','IR 1 to 33','IR 0 to -33','IR -34 to -66','IR -67 and below'];
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e}
function get(u){return fetch(u).then(function(r){if(!r.ok)throw new Error(u);return r.json()})}
function fmt(n){return n===null||n===undefined?null:(n>0?'+'+n:String(n))}
function md(s){var p=s.split('-');return (+p[1])+'/'+(+p[2])}
function scopeFor(sym){
  if(D.scope)return D.scope;
  var all=D.issues.filter(function(i){return i.symbol});
  if(sym==='SPY'){var s=['SPY','XLK','XLF','XLV','XLE','XLI','XLY','XLP','XLU','XLB','XLRE','XLC'];return all.filter(function(i){return s.indexOf(i.symbol)>=0})}
  return all;
}
function rd(sym){var L=D.latest.issues[sym];return VIEW==='90'?{ir:L.ir90,z:L.zone90,m3:L.ir90_3mo}:{ir:L.ir10,z:L.zone10,m3:L.ir10_3mo}}
function link(sym,cls,txt){var a=el('a',cls,txt||sym);a.href=sym+'.html';return a}
function zbadge(z){var s=el('span','zdot z'+z,String(z));return s}

function buildRanking(host,scope,cur,withButtons){
  host.innerHTML='';
  if(withButtons){
    var b=el('div','btns');
    ['90','10'].forEach(function(v){var x=el('button',VIEW===v?'on':'',v+'-Day');x.onclick=function(){VIEW=v;SORT={key:'ir',dir:-1};refresh()};b.appendChild(x)});
    host.appendChild(b);
  }
  var t=el('table','rank'),hr=el('tr');
  var cols=[['sym','Symbol'],['name','Name'],['ir','IR','n'],['zone','Zone','n'],['m3','3Mo ('+md(D.latest.three_month_date)+')','n']];
  cols.forEach(function(c){var th=el('th',c[2]||'',c[1]);th.onclick=function(){SORT=(SORT.key===c[0])?{key:c[0],dir:-SORT.dir}:{key:c[0],dir:(c[0]==='sym'||c[0]==='name')?1:-1};refresh()};hr.appendChild(th)});
  var cg=el('colgroup');['82px','','52px','58px','92px'].forEach(function(w){var c=el('col');if(w)c.style.width=w;cg.appendChild(c)});t.appendChild(cg);t.appendChild(hr);
  var rows=scope.map(function(i){return {i:i,r:rd(i.symbol)}});
  function val(x){var k=SORT.key;return k==='sym'?x.i.symbol:k==='name'?x.i.short:k==='ir'?x.r.ir:k==='zone'?x.r.z:x.r.m3}
  var ready=rows.filter(function(x){return x.r.ir!==null}),wait=rows.filter(function(x){return x.r.ir===null});
  ready.sort(function(a,b){var p=val(a),q=val(b);if(p===null)return 1;if(q===null)return -1;return (p<q?-1:p>q?1:0)*SORT.dir});
  ready.concat(wait).forEach(function(x){
    var tr=el('tr',x.i.symbol===cur?'cur':''),i=x.i,r=x.r;
    var td=el('td');td.appendChild(link(i.symbol));tr.appendChild(td);
    var nm=el('td','nm',i.short);nm.title=i.short;tr.appendChild(nm);
    tr.appendChild(el('td','n',r.ir===null?'building':fmt(r.ir)));
    var tz=el('td','n');if(r.z)tz.appendChild(zbadge(r.z));else tz.textContent='\u2014';tr.appendChild(tz);
    var t3=el('td','n',r.m3===null?'- - -':fmt(r.m3));if(r.m3===null)t3.className='n dash';tr.appendChild(t3);
    t.appendChild(tr);
  });
  host.appendChild(t);
}

/* Histogram per Histogram_Specification_IR_Framework: 920-wide SVG, 6 zones x 4 slots, stacked 3-char symbols, bell curve, OOB panels. */
var ZCL=['#00cc55','#88cc44','#7a9aaa','#aa9a7a','#ddcc00','#e83535'];
function slotInfo(ir){
  if(ir>=91)return{z:0,s:0};if(ir>=83)return{z:0,s:1};if(ir>=75)return{z:0,s:2};if(ir>=67)return{z:0,s:3};
  if(ir>=59)return{z:1,s:0};if(ir>=52)return{z:1,s:1};if(ir>=43)return{z:1,s:2};if(ir>=34)return{z:1,s:3};
  if(ir>=26)return{z:2,s:0};if(ir>=18)return{z:2,s:1};if(ir>=9)return{z:2,s:2};if(ir>=1)return{z:2,s:3};
  if(ir>=-8)return{z:3,s:0};if(ir>=-17)return{z:3,s:1};if(ir>=-25)return{z:3,s:2};if(ir>=-33)return{z:3,s:3};
  if(ir>=-42)return{z:4,s:0};if(ir>=-51)return{z:4,s:1};if(ir>=-58)return{z:4,s:2};if(ir>=-66)return{z:4,s:3};
  if(ir>=-74)return{z:5,s:0};if(ir>=-82)return{z:5,s:1};if(ir>=-90)return{z:5,s:2};return{z:5,s:3};
}
function tipDiv(){var t=document.getElementById('histo-tip');if(!t){t=el('div');t.id='histo-tip';document.body.appendChild(t)}return t}
function esc(x){return String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')}
function buildHistogram(host,scope,cur,view){
  host.innerHTML='';
  var W=920,OW=28,BX=28,BW=864,ZW=144,SP=36,SH=13,BY=205,i,z;
  var slots=[],oobL=[],oobR=[],wait=[];for(i=0;i<24;i++)slots.push([]);
  scope.forEach(function(it){var L=D.latest.issues[it.symbol],ir=view==='90'?L.ir90:L.ir10;
    if(ir===null||ir===undefined){wait.push(it.symbol);return}
    var o={sym:it.symbol,name:it.short,ir:ir};
    if(ir>=99){o.z=1;oobL.push(o)}else if(ir<=-99){o.z=6;oobR.push(o)}
    else{var si=slotInfo(ir);o.z=si.z+1;slots[si.z*4+si.s].push(o)}});
  var mx=Math.max(1,oobL.length,oobR.length);slots.forEach(function(x){mx=Math.max(mx,x.length)});
  if(mx*SH+20>BY)BY=mx*SH+20;
  var H=BY+63,s='';
  s+='<defs><filter id="softglow"><feGaussianBlur stdDeviation="1.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
    +'<filter id="glow"><feGaussianBlur stdDeviation="2.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
  s+='<rect x="0" y="0" width="'+OW+'" height="'+BY+'" fill="'+ZCL[0]+'" fill-opacity=".07"/><rect x="'+(W-OW)+'" y="0" width="'+OW+'" height="'+BY+'" fill="'+ZCL[5]+'" fill-opacity=".07"/>';
  for(z=0;z<6;z++)s+='<rect x="'+(BX+z*ZW)+'" y="0" width="'+ZW+'" height="'+BY+'" fill="'+ZCL[z]+'" fill-opacity=".07"/>';
  s+='<line x1="'+BX+'" x2="'+BX+'" y1="0" y2="'+BY+'" stroke="rgba(255,255,255,.45)" stroke-width="1.5"/><line x1="'+(BX+BW)+'" x2="'+(BX+BW)+'" y1="0" y2="'+BY+'" stroke="rgba(255,255,255,.45)" stroke-width="1.5"/>';
  for(z=1;z<6;z++)s+='<line x1="'+(BX+z*ZW)+'" x2="'+(BX+z*ZW)+'" y1="0" y2="'+BY+'" stroke="rgba(255,255,255,.22)" stroke-width="1"/>';
  for(i=1;i<24;i++)if(i%4)s+='<line x1="'+(BX+i*SP)+'" x2="'+(BX+i*SP)+'" y1="8" y2="'+BY+'" stroke="rgba(255,255,255,.055)" stroke-width=".5" stroke-dasharray="3,6"/>';
  s+='<line x1="0" x2="'+W+'" y1="'+BY+'" y2="'+BY+'" stroke="rgba(255,255,255,.35)" stroke-width="1"/>';
  var BCX=BX+BW/2,d='',px;
  for(px=BX;px<=BX+BW;px+=2){var dx=px-BCX,yy=BY-(168*Math.exp(-dx*dx/(2*ZW*ZW))+16);d+=(px===BX?'M':'L')+px+' '+yy.toFixed(1)+' '}
  s+='<path d="'+d+'" fill="none" stroke="rgba(120,185,255,.14)" stroke-width="8"/>';
  s+='<path d="'+d+'" fill="none" stroke="rgba(155,210,255,.72)" stroke-width="1.6" stroke-dasharray="8,4" filter="url(#softglow)"/>';
  s+='<path d="'+d+'" fill="none" stroke="rgba(205,235,255,.38)" stroke-width=".8" stroke-dasharray="8,4"/>';
  function sym(o,x,y){var c=o.sym===cur?'#ffffff':ZCL[o.z-1];
    return '<a href="'+o.sym+'.html"><text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="\'Courier New\',monospace" font-size="9" font-weight="bold" fill="'+c+'" filter="url(#softglow)" style="cursor:pointer" data-tip="'+esc(o.sym+' \u2014 '+o.name+'  |  '+view+'-IR: '+fmt(o.ir)+'  |  Zone '+o.z)+'">'+esc(o.sym.slice(0,3))+'</text></a>'}
  function stack(list,x){list.sort(function(a,b){return a.sym<b.sym?-1:1});var n=list.length,out='';
    list.forEach(function(o,k){out+=sym(o,x,BY-(n-1-k)*SH-3)});return out}
  for(i=0;i<24;i++)s+=stack(slots[i],BX+(i+0.5)*SP);
  s+=stack(oobL,OW/2);s+=stack(oobR,W-OW/2);
  var rg=['+99 to +67','+66 to +34','+33 to +1','0 to \u221233','\u221234 to \u221266','\u221267 to \u221299'];
  for(z=0;z<6;z++){var cx=BX+z*ZW+ZW/2;
    s+='<text x="'+cx+'" y="'+(BY+18)+'" text-anchor="middle" font-family="\'Courier New\',monospace" font-size="8.5" fill="rgba(255,255,255,.48)">'+rg[z]+'</text>';
    s+='<text x="'+cx+'" y="'+(BY+31)+'" text-anchor="middle" font-family="\'Trebuchet MS\',sans-serif" font-size="10.5" font-weight="bold" fill="'+ZCL[z]+'">Zone '+(z+1)+'</text>'}
  [[OW/2,'Weak',oobL.length,'\u2265+99',ZCL[0]],[W-OW/2,'Str',oobR.length,'\u2264\u221299',ZCL[5]]].forEach(function(o){
    s+='<g font-family="\'Courier New\',monospace" font-size="7.5" text-anchor="middle" fill="'+o[4]+'"><text x="'+o[0]+'" y="'+(BY+18)+'">OOB</text><text x="'+o[0]+'" y="'+(BY+28)+'">'+o[1]+'</text><text x="'+o[0]+'" y="'+(BY+38)+'">['+o[2]+']</text><text x="'+o[0]+'" y="'+(BY+48)+'">'+o[3]+'</text></g>'});
  s+='<text x="'+(BX+4)+'" y="'+(H-5)+'" font-family="\'Trebuchet MS\',sans-serif" font-size="7.5" fill="rgba(0,212,160,.4)">\u2190 Weak / Oversold</text>';
  s+='<text x="'+(BX+BW-4)+'" y="'+(H-5)+'" text-anchor="end" font-family="\'Trebuchet MS\',sans-serif" font-size="7.5" fill="rgba(232,53,53,.4)">Overbought / Strong \u2192</text>';
  var box=el('div','histobox');
  box.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" width="100%" preserveAspectRatio="xMidYMid meet" style="display:block" role="img" aria-label="Implied Risk histogram">'+s+'</svg>';
  host.appendChild(box);
  var tip=tipDiv();
  box.addEventListener('mousemove',function(e){var t=e.target.getAttribute&&e.target.getAttribute('data-tip');if(!t){tip.style.display='none';return}
    tip.textContent=t;tip.style.display='block';tip.style.left=(e.clientX+14)+'px';tip.style.top=(e.clientY+14)+'px'});
  box.addEventListener('mouseleave',function(){tip.style.display='none'});
  if(wait.length){var p=el('div','pending','Building history: ');wait.forEach(function(x,n){if(n)p.appendChild(document.createTextNode(', '));p.appendChild(link(x))});host.appendChild(p)}
}

function strip(host,cur){host.innerHTML='';D.issues.forEach(function(i){host.appendChild(link(i.symbol,i.symbol===cur?'cur':''))})}

function shell(sym){
  var top=el('div','top'),home=el('a','','\u2190 Home');home.href='index.html';top.appendChild(home);
  var inp=el('input');inp.placeholder='Search symbol or name';inp.setAttribute('list','dl');
  var dl=el('datalist');dl.id='dl';D.issues.forEach(function(i){var o=el('option');o.value=i.symbol+' \u2014 '+i.short;dl.appendChild(o)});
  inp.onkeydown=function(e){if(e.key!=='Enter')return;var q=inp.value.trim().toLowerCase(),m=D.issues.filter(function(i){return q&&(i.symbol.toLowerCase()===q||(i.symbol+' \u2014 '+i.short).toLowerCase()===q||i.short.toLowerCase().indexOf(q)>=0||i.full.toLowerCase().indexOf(q)>=0)})[0];if(m)location.href=m.symbol+'.html'};
  top.appendChild(inp);top.appendChild(dl);document.body.insertBefore(top,document.body.firstChild);
}

function refresh(){
  var sym=document.body.getAttribute('data-symbol');
  var rk=document.getElementById('ranking'),hs=document.getElementById('histogram');
  if(!sym){ if(hs)buildHistogram(hs,scopeFor(null),null,'90'); if(rk)buildRanking(rk,scopeFor(null),null,true); return }
  var me=D.issues.filter(function(i){return i.symbol===sym})[0];
  if(rk&&me.has_ranking)buildRanking(rk,scopeFor(sym),sym,true);
  var st=document.getElementById('strip');if(st)strip(st,sym);
}

var NS='http://www.w3.org/2000/svg';
function sv(t,at,p){var e=document.createElementNS(NS,t);for(var k in at)e.setAttribute(k,at[k]);if(p)p.appendChild(e);return e}
function stx(p,x,y,txt,at){var e=sv('text',at||{},p);e.setAttribute('x',x);e.setAttribute('y',y);e.textContent=txt;return e}
function zoneOf(ir){return ir===null||ir===undefined?null:ir>=67?1:ir>=34?2:ir>0?3:ir>-34?4:ir>-67?5:6}
var ZC=['#00cc55','#88cc44','#7a9aaa','#aa9a7a','#ddcc00','#e83535'];
function zoneChart(host,sym){
  if(!hasData(D.hist.ir90[sym])){return nodata(host,'Building history. Zone readings begin once implied volatility entries start.')}
  var H=D.hist,n=30,d=H.dates.slice(-n),a=H.ir90[sym].slice(-n),b=H.ir10[sym].slice(-n);
  var W=600,Ht=230,L=52,R=10,T=10,B=28,pw=W-L-R,ph=Ht-T-B,slot=pw/n;
  var svg=sv('svg',{viewBox:'0 0 '+W+' '+Ht,width:'100%',role:'img','aria-label':'30-day zone chart for '+sym});
  for(var z=1;z<=6;z++){var y=T+ph*(z-1)/6+ph/12;stx(svg,L-6,y+4,'Zone '+z,{'text-anchor':'end','font-size':'11',fill:'#8d9ab5'});sv('line',{x1:L,x2:W-R,y1:T+ph*z/6,y2:T+ph*z/6,stroke:'#22304d','stroke-width':1},svg)}
  function yz(z){return T+ph*(z-0.5)/6}
  a.forEach(function(v,i){var z=zoneOf(v);if(!z)return;var top=T+ph*(z-1)/6+2;
    var r=sv('rect',{x:L+i*slot+1,y:top,width:Math.max(slot-2,1),height:ph/6-4,fill:ZC[z-1],opacity:.85},svg);
    var t=sv('title',{},r);t.textContent=md(d[i])+': 90-day IR '+fmt(v)+', Zone '+z});
  var pts=[];b.forEach(function(v,i){var z=zoneOf(v);if(z)pts.push([L+i*slot+slot/2,yz(z)])});
  if(pts.length)sv('polyline',{points:pts.map(function(p){return p.join(',')}).join(' '),fill:'none',stroke:'#fff','stroke-width':2},svg);
  pts.forEach(function(p){sv('circle',{cx:p[0],cy:p[1],r:2.5,fill:'#fff'},svg)});
  stx(svg,L,Ht-8,md(d[0]),{'font-size':'11',fill:'#8d9ab5'});stx(svg,W-R,Ht-8,md(d[d.length-1]),{'text-anchor':'end','font-size':'11',fill:'#8d9ab5'});
  host.appendChild(svg);
  var lg=el('div','legend');lg.appendChild(el('span','','Bars: 90-day zone'));lg.appendChild(el('span','','Line: 10-day zone'));host.appendChild(lg);
}
function hasData(arr){return arr&&arr.some(function(v){return v!==null&&v!==undefined})}
function nodata(host,msg){host.appendChild(el('div','building',msg))}
function lineChart(host,dates,series,fmtY,label){
  var W=600,Ht=230,L=52,R=10,T=10,B=28,pw=W-L-R,ph=Ht-T-B,all=[];
  series.forEach(function(s){s.v.forEach(function(v){if(v!==null&&v!==undefined)all.push(v)})});
  var lo=Math.min.apply(null,all),hi=Math.max.apply(null,all),pad=(hi-lo)*0.08||1;lo-=pad;hi+=pad;
  var n=dates.length;function X(i){return L+pw*i/(n-1)}function Y(v){return T+ph*(1-(v-lo)/(hi-lo))}
  var svg=sv('svg',{viewBox:'0 0 '+W+' '+Ht,width:'100%',role:'img','aria-label':label});
  for(var k=0;k<=4;k++){var v=lo+(hi-lo)*k/4,y=Y(v);sv('line',{x1:L,x2:W-R,y1:y,y2:y,stroke:'#22304d','stroke-width':1},svg);stx(svg,L-6,y+4,fmtY(v),{'text-anchor':'end','font-size':'11',fill:'#8d9ab5'})}
  series.forEach(function(s){var pts=[],last=-1;s.v.forEach(function(v,i){if(v!==null&&v!==undefined){pts.push(X(i)+','+Y(v));last=i}});
    if(pts.length>1)sv('polyline',{points:pts.join(' '),fill:'none',stroke:s.c,'stroke-width':2},svg);
    if(last>=0)sv('circle',{cx:X(last),cy:Y(s.v[last]),r:3.5,fill:'#fff'},svg)});
  stx(svg,L,Ht-8,md(dates[0]),{'font-size':'11',fill:'#8d9ab5'});stx(svg,W-R,Ht-8,md(dates[n-1]),{'text-anchor':'end','font-size':'11',fill:'#8d9ab5'});
  host.appendChild(svg);
}
function priceChart(host,sym){var H=D.hist;if(!hasData(H.price[sym]))return nodata(host,'Building history');lineChart(host,H.dates,[{v:H.price[sym],c:'#6fb1ff'}],function(v){return v.toFixed(2)},'Price chart for '+sym)}
function ivChart(host,sym){var H=D.hist;if(!hasData(H.iv[sym]))return nodata(host,'Building history');lineChart(host,H.dates,[{v:H.iv[sym],c:'#e5b83c'}],function(v){return Math.round(v)+'%'},'Implied volatility chart for '+sym)}
function irChart(host,sym){var H=D.hist;if(!hasData(H.ir90[sym])&&!hasData(H.ir10[sym]))return nodata(host,'Building history. IR readings begin once implied volatility entries start.');
  lineChart(host,H.dates,[{v:H.ir90[sym],c:'#6fb1ff'},{v:H.ir10[sym],c:'#fff'}],function(v){return Math.round(v)},'Implied Risk history for '+sym);
  var lg=el('div','legend');lg.appendChild(el('span','','Blue: 90-day IR'));lg.appendChild(el('span','','White: 10-day IR'));host.appendChild(lg)}
function usd(n){return n===null||n===undefined?'\u2014':'$'+Number(n).toFixed(2)}
function panel(title,cls){var p=el('div','panel '+(cls||''));if(title)p.appendChild(el('h3','',title));return p}

function ruler(host,Lt,sym){
  var m=Lt.mean65,sd=Lt.sd90,ir=Lt.ir90;if(m===null||sd===null)return false;
  var W=700,Ht=100,L=30,PW=W-2*L,y0=36;
  function X(v){return L+PW*(100-v)/200}
  function P(v){return m-0.03*v*sd}
  var svg=sv('svg',{viewBox:'0 0 '+W+' '+Ht,width:'100%',role:'img','aria-label':'Ruler showing where '+sym+' sits among the six zones'});
  var edges=[100,67,34,0,-34,-67,-100],dim='#8d9ab5';
  for(var z=0;z<6;z++){
    sv('line',{x1:X(edges[z]),x2:X(edges[z+1]),y1:y0,y2:y0,stroke:ZC[z],'stroke-width':3},svg);
    stx(svg,(X(edges[z])+X(edges[z+1]))/2,y0+15,'Zone '+(z+1),{'text-anchor':'middle','font-size':'10',fill:dim})}
  edges.forEach(function(v){var x=X(v);sv('line',{x1:x,x2:x,y1:y0-3,y2:y0+3,stroke:dim,'stroke-width':1},svg);
    stx(svg,x,y0+29,(v>0?'+':'')+v,{'text-anchor':'middle','font-size':'10',fill:dim});
    stx(svg,x,y0+41,usd(P(v)),{'text-anchor':'middle','font-size':'10',fill:dim})});
  if(ir!==null&&ir!==undefined){var mx=X(Math.max(-100,Math.min(100,ir)));
    sv('polygon',{points:(mx-6)+','+(y0-11)+' '+(mx+6)+','+(y0-11)+' '+mx+','+(y0-3),fill:'#fff'},svg);
    stx(svg,Math.min(Math.max(mx,90),W-90),y0-16,sym+' '+fmt(ir)+' \u00b7 '+usd(Lt.price),{'text-anchor':'middle','font-size':'13','font-weight':'700',fill:'#fff'})}
  host.appendChild(svg);
  var c=el('div','rulernote');
  c.appendChild(el('p','','Read left to right: a positive IR means the price is below its 65-day mean, a negative IR means it is above. The prices under each tick are where each zone begins.'));
  c.appendChild(el('p','','Implied volatility of '+(Lt.iv===null?'\u2014':Lt.iv+'%')+' converts to a 90-day standard deviation of '+usd(sd)+'. Three of them either side of the mean ('+usd(m)+') make the Expected 90-Day Trading Range, '+usd(Lt.range_low)+' to '+usd(Lt.range_high)+'.'));
  host.appendChild(c);return true;
}
function irLine(Lt){
  var d=el('div','irline');
  [['90-Day Implied Risk',Lt.ir90,Lt.zone90],['10-Day Implied Risk',Lt.ir10,Lt.zone10]].forEach(function(x){
    var b=el('div','iritem');b.appendChild(el('span','irl',x[0]+': '));b.appendChild(el('span','irv',x[1]===null?'\u2014':fmt(x[1])));
    if(x[2])b.appendChild(zbadge(x[2]));d.appendChild(b)});
  return d;
}
function statRow(Lt){var sr=el('div','statrow');
  [['Close',usd(Lt.price)],['Implied Volatility',Lt.iv===null?'\u2014':Lt.iv+'%']].forEach(function(x){var b=el('div','stat');b.appendChild(el('div','sl',x[0]));b.appendChild(el('div','sv',x[1]));sr.appendChild(b)});return sr}
function statsComment(me,Lt,sym,opt,noStats){
  var sp=panel(null);
  if(!noStats)sp.appendChild(statRow(Lt));
  var cm=el('div','cbox');cm.appendChild(el('div','cdate',md(D.latest.as_of)));cm.appendChild(el('div','ctext','Daily comment to come.'));sp.appendChild(cm);
  if(opt){var oc=el('div','cbox ocbox');oc.appendChild(el('div','cdate','Weekly option comment'));oc.appendChild(el('div','ctext','Weekly option comment to come.'));sp.appendChild(oc)}
  return sp;
}
function nonRanking(host,me,Lt,sym){
  var isIssue=me.type==='Issue';
  host.appendChild(irLine(Lt));
  host.appendChild(statRow(Lt));
  var hb=panel(null,'hblock');
  hb.appendChild(el('h2','title',me.full+' ('+sym+') \u2014 90-Day Implied Risk Histogram'));
  hb.appendChild(el('p','sub',isIssue?'A single issue has no member securities to rank, so its histogram shows only itself.':'With no member securities there is no rotation ranking for this issue, so its histogram shows only itself.'));
  var h=el('div');h.id='histogram';hb.appendChild(h);
  buildHistogram(h,[me],sym,'90');
  if(!ruler(hb,Lt,sym))hb.appendChild(el('p','fine','The ruler and the Expected 90-Day Trading Range appear once implied volatility entries begin.'));
  host.appendChild(hb);
  var sp=statsComment(me,Lt,sym,true,true);sp.className+=' wide';host.appendChild(sp);
  var g=el('div','chartgrid');
  var charts=isIssue?[['Implied Risk history',irChart],['Price \u2014 last 90 days',priceChart],['Implied volatility',ivChart]]
                    :[['Zone history \u2014 last 30 days',zoneChart],['Price \u2014 last 90 days',priceChart]];
  charts.forEach(function(c){var p=panel(c[0]);c[1](p,sym);g.appendChild(p)});
  host.appendChild(g);
  var bt=el('div','bottomnav');
  if(isIssue){var mo=el('div','memberof');mo.appendChild(el('strong','','Member of (among our 20): '));
    me.member_of.forEach(function(c,n){if(n)mo.appendChild(document.createTextNode(', '));mo.appendChild(link(c))});bt.appendChild(mo)}
  var st=el('div','strip');st.id='strip';bt.appendChild(st);strip(st,sym);
  host.appendChild(bt);
}

function sponsorPage(slug){
  var sp=D.sponsors.filter(function(x){return x.slug===slug})[0];
  D.scope=D.issues.filter(function(i){return i.sponsor===sp.match});
  document.title=sp.title;
  var host=document.getElementById('page');host.innerHTML='';
  var nav=el('div','sponsornav');
  D.sponsors.forEach(function(x){if(x.slug===slug)return;var a=el('a','',x.title.replace(' ETFs',''));a.href='sponsor-'+x.slug+'.html';nav.appendChild(a)});
  host.appendChild(nav);
  host.appendChild(el('h1','pagetitle',sp.title));
  var d=el('p','sub sponsordesc clamp',sp.description);host.appendChild(d);
  var more=el('button','morebtn','Read more');more.onclick=function(){var c=d.classList.toggle('clamp');more.textContent=c?'Read more':'Show less'};
  var mw=el('div','morewrap');mw.appendChild(more);host.appendChild(mw);
  host.appendChild(el('p','fine','Information gathered from company website.'));
  var hb=panel(null,'hblock');hb.appendChild(el('h2','title',sp.title+' \u2014 90-Day Histogram'));
  var h=el('div');h.id='histogram';hb.appendChild(h);host.appendChild(hb);
  var rp=panel(null);rp.appendChild(el('h2','title',sp.title+' \u2014 Rotation Ranking'));var r=el('div');r.id='ranking';rp.appendChild(r);host.appendChild(rp);
  var wm=D.scope.filter(function(i){return i.has_ranking}),wo=D.scope.filter(function(i){return !i.has_ranking});
  var g=el('div','chartgrid');
  [['With Members',wm],['Without Members',wo]].forEach(function(x){
    var p=panel(sp.title+' \u2014 '+x[0]);
    if(!x[1].length)p.appendChild(el('div','building','None in our system'));
    x[1].forEach(function(i){var row=el('div','sprow');row.appendChild(link(i.symbol));row.appendChild(el('span','',' '+i.short));p.appendChild(row)});
    g.appendChild(p)});
  host.appendChild(g);
  host.appendChild(el('p','fine','ETFs with members have pages with histograms and rankings. ETFs without members do not, because their holdings cannot be ranked.'));
}

function pagebody(sym){
  var me=D.issues.filter(function(i){return i.symbol===sym})[0],Lt=D.latest.issues[sym];
  document.title=me.short+' ('+sym+')';
  var host=document.getElementById('page');host.innerHTML='';
  var side=me.has_ranking;
  var head=el('div','pagehead');
  head.appendChild(el('h1','pagetitle',me.full+' ('+sym+')'));
  head.appendChild(el('p','sub',me.description));
  var info=el('div','info'),l=el('div','','Companion Securities: ');
  if(me.companions.length)me.companions.forEach(function(c,n){if(n)l.appendChild(document.createTextNode(', '));l.appendChild(link(c))});else l.appendChild(document.createTextNode('\u2014'));
  info.appendChild(l);
  var spd=el('div','','Sponsor: '),spm=D.sponsors.filter(function(x){return x.match===me.sponsor})[0];
  if(spm){var sa=el('a','',me.sponsor.replace(' (BlackRock)',''));sa.href='sponsor-'+spm.slug+'.html';spd.appendChild(sa)}else spd.appendChild(document.createTextNode(me.sponsor&&me.sponsor!=='n/a'?me.sponsor:'\u2014'));
  info.appendChild(spd);
  head.appendChild(info);
  if(!side&&me.why_no_members){var n=el('div','note');n.appendChild(el('strong','','Why no members? '));n.appendChild(document.createTextNode(me.why_no_members+'. With no member securities there is no rotation ranking for this issue.'));head.appendChild(n)}
  host.appendChild(head);
  if(!side){nonRanking(host,me,Lt,sym);return}
  host.appendChild(irLine(Lt));
  /* histogram block, full width */
  var hb=panel(null,'hblock');
  hb.appendChild(el('h2','title',me.full+' ('+sym+') \u2014 90-Day Implied Risk Histogram'));
  hb.appendChild(el('p','sub','Each issue sits in one of six zones according to its 90-day Implied Risk. The page issue is shown in white; click any symbol to open its page.'));
  if(Lt.range_low!==null){var rg=el('p','range');rg.appendChild(el('strong','','Expected 90-Day Trading Range: '));rg.appendChild(document.createTextNode(usd(Lt.range_low)+' \u2013 '+usd(Lt.range_high)));hb.appendChild(rg);
    hb.appendChild(el('p','fine','The 65-day mean of '+usd(Lt.mean65)+' plus and minus three standard deviations (IR +100 to -100).'))}
  var h=el('div');h.id='histogram';hb.appendChild(h);host.appendChild(hb);
  buildHistogram(h,scopeFor(sym),sym,'90');
  /* two columns */
  var wrap=el('div','cols');
  var left=panel(null);left.appendChild(el('h3','','Rotation Ranking'));var r=el('div');r.id='ranking';left.appendChild(r);wrap.appendChild(left);
  var right=el('div','rightcol');
  var sp=panel(null);
  var sr=el('div','statrow');
  [['Close',usd(Lt.price)],['Implied Volatility',Lt.iv===null?'\u2014':Lt.iv+'%']].forEach(function(x){var b=el('div','stat');b.appendChild(el('div','sl',x[0]));b.appendChild(el('div','sv',x[1]));sr.appendChild(b)});
  sp.appendChild(sr);
  var cm=el('div','cbox');cm.appendChild(el('div','cdate',md(D.latest.as_of)));cm.appendChild(el('div','ctext','Daily comment to come.'));sp.appendChild(cm);
  right.appendChild(sp);
  var zp=panel('Zone history \u2014 last 30 days');zoneChart(zp,sym);right.appendChild(zp);
  var pp=panel('Price \u2014 last 90 days');priceChart(pp,sym);right.appendChild(pp);
  wrap.appendChild(right);host.appendChild(wrap);
}

Promise.all([get('data/issues.json'),get('data/latest.json'),get('data/history.json'),get('data/sponsors.json')]).then(function(a){
  D.issues=a[0];D.latest=a[1];D.hist=a[2];D.sponsors=a[3];
  var sym=document.body.getAttribute('data-symbol'),spg=document.body.getAttribute('data-sponsor');
  shell(sym);
  if(sym)pagebody(sym);
  if(spg)sponsorPage(spg);
  var f=document.getElementById('asof');if(f)f.textContent='Based on the prior close ('+md(D.latest.as_of)+'); conditions can change at the open.';
  refresh();
}).catch(function(e){document.body.appendChild(el('p','foot','Data could not be loaded.'))});
})();
