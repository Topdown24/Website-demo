/* Shared code: ranking, histogram, page shell. No outside libraries or links. */
(function(){
var VIEW='90', SORT={key:'ir',dir:-1}, D={};
var ZR=['IR 67 and above','IR 34 to 66','IR 1 to 33','IR 0 to -33','IR -34 to -66','IR -67 and below'];
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e}
function get(u){return fetch(u).then(function(r){if(!r.ok)throw new Error(u);return r.json()})}
function fmt(n){return n===null||n===undefined?null:(n>0?'+'+n:String(n))}
function md(s){var p=s.split('-');return (+p[1])+'/'+(+p[2])}
function scopeFor(sym){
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
  t.appendChild(hr);
  var rows=scope.map(function(i){return {i:i,r:rd(i.symbol)}});
  function val(x){var k=SORT.key;return k==='sym'?x.i.symbol:k==='name'?x.i.short:k==='ir'?x.r.ir:k==='zone'?x.r.z:x.r.m3}
  var ready=rows.filter(function(x){return x.r.ir!==null}),wait=rows.filter(function(x){return x.r.ir===null});
  ready.sort(function(a,b){var p=val(a),q=val(b);if(p===null)return 1;if(q===null)return -1;return (p<q?-1:p>q?1:0)*SORT.dir});
  ready.concat(wait).forEach(function(x){
    var tr=el('tr',x.i.symbol===cur?'cur':''),i=x.i,r=x.r;
    var td=el('td');td.appendChild(link(i.symbol));tr.appendChild(td);
    tr.appendChild(el('td','',i.short));
    tr.appendChild(el('td','n',r.ir===null?'building':fmt(r.ir)));
    var tz=el('td','n');if(r.z)tz.appendChild(zbadge(r.z));else tz.textContent='\u2014';tr.appendChild(tz);
    var t3=el('td','n',r.m3===null?'- - -':fmt(r.m3));if(r.m3===null)t3.className='n dash';tr.appendChild(t3);
    t.appendChild(tr);
  });
  host.appendChild(t);
}

function buildHistogram(host,scope,cur,view){
  host.innerHTML='';
  var g=el('div','hist'),cols=[[],[],[],[],[],[]],wait=[];
  scope.forEach(function(i){var L=D.latest.issues[i.symbol],ir=view==='90'?L.ir90:L.ir10,z=view==='90'?L.zone90:L.zone10;
    if(ir===null)wait.push(i.symbol);else cols[z-1].push({s:i.symbol,ir:ir})});
  cols.forEach(function(c,k){
    var col=el('div','hcol'),h=el('div','hh z'+(k+1),'Zone '+(k+1));h.appendChild(el('small','',ZR[k]));col.appendChild(h);
    var b=el('div','hb');c.sort(function(a,b){return b.ir-a.ir});
    c.forEach(function(x){b.appendChild(link(x.s,'chip'+(x.s===cur?' cur':'')))});
    col.appendChild(b);g.appendChild(col)});
  host.appendChild(g);
  if(wait.length){var p=el('div','pending','Building history: ');wait.forEach(function(s,n){if(n)p.appendChild(document.createTextNode(', '));p.appendChild(link(s))});host.appendChild(p)}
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

function pagebody(sym){
  var me=D.issues.filter(function(i){return i.symbol===sym})[0];
  document.title=me.short+' ('+sym+')';
  var host=document.getElementById('page');host.innerHTML='';
  var side=me.has_ranking;
  var head=el('div','pagehead');
  head.appendChild(el('h1','pagetitle',me.full+' ('+sym+')'));
  head.appendChild(el('p','sub',me.description));
  var info=el('div','info'),l=el('div','','Companion Securities: ');
  if(me.companions.length)me.companions.forEach(function(c,n){if(n)l.appendChild(document.createTextNode(', '));l.appendChild(link(c))});else l.appendChild(document.createTextNode('\u2014'));
  info.appendChild(l);info.appendChild(el('div','','Sponsor: '+(me.sponsor&&me.sponsor!=='n/a'?me.sponsor:'\u2014')));
  head.appendChild(info);
  if(!side&&me.why_no_members){var n=el('div','note');n.appendChild(el('strong','','Why no members? '));n.appendChild(document.createTextNode(me.why_no_members+'. With no member securities there is no rotation ranking for this issue.'));head.appendChild(n)}
  host.appendChild(head);
  var wrap=el('div',side?'cols':'');
  if(side){var s=el('div','panel');s.appendChild(el('h3','', 'Rotation Ranking'));var r=el('div');r.id='ranking';s.appendChild(r);wrap.appendChild(s)}
  var main=el('div');
  if(!side){var st=el('div','strip');st.id='strip';main.appendChild(st)}
  main.appendChild(el('div','note','Page layout under construction. Histogram, comment, statistics and charts will appear here.'));
  wrap.appendChild(main);host.appendChild(wrap);
}

Promise.all([get('data/issues.json'),get('data/latest.json')]).then(function(a){
  D.issues=a[0];D.latest=a[1];
  var sym=document.body.getAttribute('data-symbol');
  shell(sym);
  if(sym)pagebody(sym);
  var f=document.getElementById('asof');if(f)f.textContent='Based on the prior close ('+md(D.latest.as_of)+'); conditions can change at the open.';
  refresh();
}).catch(function(e){document.body.appendChild(el('p','foot','Data could not be loaded.'))});
})();
