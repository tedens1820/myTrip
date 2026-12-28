/* myTrip Real Cost: share what a finished trip really cost, and copy a friend's trip as a plan.
   Loaded by index.html the first time it is needed. index.html hands over its helpers as E.
   A shared trip is one Firestore document, shares/{id}. Anyone with the link can read it; only its owner can change or delete it. */
window.realCost=E=>{
const{APP_VER,PAGE,LOC,U,KU,V,trS,hv,km,mins,dayName,isoD,pDate,DAYMS,numbering,distOf,isNative,openDlg,toast,save,esc,money,uid,fs,FS,FBKEY,cloudOn,osm,geoAll,whose,ask,dlg,replay,render,todayStr}=E;
const T=s=>trS(s)??s,$=(s,r=document)=>r.querySelector(s);
const APPURL='https://tedens1820.github.io/myTrip/';
/* what each expense category counts as here: [key, icon, name, colour, categories] */
const GR=[['gas','⛽','Gas','#2b7de9',['Fuel']],['stay','🛏️','Stay','#ff5a1f',['Stay']],['food','🍔','Food','#27a35a',['Food','Drinks']],['fun','🎟️','Fun','#9b59b6',['Tickets']],['around','🚕','Getting around','#e0a800',['Transport','Parking','Tolls']],['other','🧾','Other','#9aa3ad',['Shopping','Other']]];
const catOf=c=>(GR.find(g=>g[4].includes(c))||GR[5])[0];
const sum=o=>Object.values(o).reduce((a,v)=>a+v,0);
const nWord=(n,one,many)=>n===1?'1 '+one:n+' '+many;
const opts=t=>({cost:true,home:true,who:false,copy:true,skip:[],...((t.share&&t.share.o)||{})});
const linkOf=id=>APPURL+'#trip='+id;
const newId=()=>[...crypto.getRandomValues(new Uint8Array(20))].map(x=>'abcdefghijkmnpqrstuvwxyz23456789'[x%32]).join('');
const can=t=>!!t&&!t.live&&!t.gig&&t.exp.some(e=>hv(e,t)>0);

/* ---------- what gets shared ---------- */
const lat0=y=>Math.atan(Math.sinh(Math.PI*(1-2*y)))*180/Math.PI,r4=x=>+x.toFixed(4);
function thin(p,tol){if(p.length<3)return p;const keep=new Uint8Array(p.length);keep[0]=keep[p.length-1]=1;const st=[[0,p.length-1]];
  while(st.length){const[a,b]=st.pop(),k=Math.cos(p[a][0]*Math.PI/180),dx=(p[b][1]-p[a][1])*k,dy=p[b][0]-p[a][0],L=dx*dx+dy*dy;let m=0,mi=-1;
    for(let i=a+1;i<b;i++){const x=(p[i][1]-p[a][1])*k,y=p[i][0]-p[a][0],u=L?Math.max(0,Math.min(1,(x*dx+y*dy)/L)):0,d=Math.hypot(x-u*dx,y-u*dy);if(d>m){m=d;mi=i}}
    if(m>tol){keep[mi]=1;st.push([a,mi],[mi,b])}}
  return p.filter((_,i)=>keep[i])}
/* The replay already knows how to cut out the part near home, so the shared route is built from it. */
function build(t,o){const R=replay().build(t,{home:o.home,cost:true});if(!R)return null;
  let seg=R.vis.map(l=>({m:l.mode,p:l.p.map(q=>[lat0(q[1]),q[0]*360-180])}));
  for(let tol=.0004;;tol*=1.8){const s=seg.map(x=>({m:x.m,p:thin(x.p,tol)}));if(s.reduce((a,x)=>a+x.p.length,0)<=500||tol>1){seg=s;break}}
  seg=seg.map(x=>({m:x.m,p:x.p.map(q=>q.map(r4))}));
  const at=(node,q)=>{const ex=t.exp.filter(e=>e.stop===node.s.id&&hv(e,t)>0),cs=[...new Set(ex.map(e=>catOf(e.cat)))];
    return{id:node.s.id,n:String(node.s.name||'').slice(0,80),a:r4(q[0]),o:r4(q[1]),c:cs,s:ex.reduce((a,e)=>a+hv(e,t),0)}};
  const all=[];if(R.firstVis)all.push(at(R.firstVis,[lat0(R.vis[0].p[0][1]),R.vis[0].p[0][0]*360-180]));
  for(const l of R.vis)if(l.stop){const q=l.p[l.p.length-1];all.push(at(l.node,[lat0(q[1]),q[0]*360-180]))}
  const cost={};for(const e of t.exp){const v=hv(e,t);if(v>0){const k=catOf(e.cat);cost[k]=(cost[k]||0)+v}}
  for(const k in cost)cost[k]=+cost[k].toFixed(2);
  const dist=distOf(t).v*KU(),days=Math.round((pDate(t.end)-pDate(t.start))/DAYMS)+1,road=R.vis.reduce((a,l)=>a+(/^(flight|train|ship)$/.test(l.mode)?l.d:0),0)<R.dsum*.5;
  const f=seg[0].p[0],z=seg[seg.length-1].p.slice(-1)[0];let far=0;for(const s of seg)for(const q of s.p)far=Math.max(far,km(f,q));
  return{all,pay:{v:1,name:String(t.name).slice(0,80),by:String(E.S.dname||'').slice(0,40),when:t.start.slice(0,7),days,ppl:Math.max(1,t.people||1),cur:t.cur||'USD',
    km:o.home?Math.round(dist/5)*5:Math.round(dist),road,round:km(f,z)<Math.max(15,far*.3),copy:!!o.copy,from:'',to:'',near:!!o.home,
    fuels:o.cost?t.exp.filter(e=>e.cat==='Fuel').length:0,cost:o.cost?cost:null,who:o.who?(t.with||[]).slice(0,20):[],
    st:all.filter(s=>!o.skip.includes(s.id)).slice(0,60).map(({id,...s})=>({...s,s:o.cost?+s.s.toFixed(2):0,c:o.cost?s.c:[]})),seg}}}
async function town(p){try{const r=await osm(`reverse?lat=${p[0].toFixed(2)}&lon=${p[1].toFixed(2)}&zoom=10&addressdetails=1`),a=r.address||{};const c=a.city||a.town||a.village||a.county||'',s=a.country_code==='us'?a.state:a.country;return[c,s].filter((x,i,A)=>x&&A.indexOf(x)===i).join(', ')}catch(e){return''}}
const farOf=d=>{const f=d.seg[0].p[0];let b=null,m=-1;for(const s of d.st){const k=km(f,[s.a,s.o]);if(k>m){m=k;b=s}}return b};
async function named(pay){const f=pay.seg[0].p[0],b=farOf(pay);const[a,c]=await Promise.all([town(f),b?town([b.a,b.o]):'']);pay.from=a;pay.to=c;return pay}

/* ---------- the share screen on a finished trip ---------- */
let CUR=null;
function shareOpen(t){if(!can(t))return;CUR={t,busy:false};paint(true)}
function paint(first){const t=CUR.t,o=opts(CUR.o?{share:{o:CUR.o}}:t);CUR.o=o;const B=build(t,o);if(!B){toast('This trip has no route to share yet.');return}CUR.B=B;
  const p=B.pay,on=!!t.share,cur={cur:p.cur},tot=p.cost?sum(p.cost):0;
  const sw=(k,a,b)=>`<button type="button" class="rpsw" role="switch" aria-checked="${!!o[k]}" data-rc="sw" data-k="${k}"${CUR.busy?' disabled':''}><span><b>${a}</b><small>${b}</small></span><i></i></button>`;
  const html=`<div class="shead"><h2>Share the real cost</h2><p class="note"><span class="notr">${esc(t.name)}</span></p></div>
  <div class="pltot"><span class="note">Your friends will see</span><div class="plbig">${p.cost?money(tot,cur):fmt(p.km)}</div><span class="note">${[p.cost&&p.ppl>1?money(tot/p.ppl,cur)+' each':'',p.cost?fmt(p.km):'',nWord(p.days,'day','days')].filter(Boolean).join(' · ')}</span>${p.cost?bar(p.cost):''}</div>
  ${sw('cost','Show what it cost','Off shows only the route and stops')}${sw('home','Hide where I live','Leaves out the part of the route near your home')}${(t.with||[]).length?sw('who','Show who came','Adds their names'):''}${sw('copy','Let friends copy it','They get their own plan. Yours never changes.')}
  ${B.all.length?`<h3 style="margin-top:18px">Places they’ll see</h3><p class="note">Tap a place to leave out its name and pin. The route line stays.</p><div class="chips">${B.all.map(s=>{const off=o.skip.includes(s.id);return`<button type="button" class="chip${off?'':' on'}" data-rc="stop" data-id="${esc(s.id)}" aria-pressed="${!off}"${CUR.busy?' disabled':''}>${off?'':'✓ '}${s.n?`<span class="notr">${esc(s.n)}</span>`:'<span>Unnamed place</span>'}</button>`}).join('')}</div>`:''}
  ${on?`<div class="rcon"><b>✓ The link is on</b><span class="note notr rcurl">${esc(linkOf(t.share.id))}</span></div>`:''}
  <button type="button" class="pri big" style="margin-top:16px" data-rc="send"${CUR.busy?' disabled':''}>${CUR.busy?'One moment…':'🔗 Share link'}</button>
  <div class="row" style="margin-top:10px"><button type="button" data-rc="peek" style="flex:1"${CUR.busy?' disabled':''}>👀 See what friends see</button>${on?`<button type="button" data-rc="copyl" style="flex:1">Copy link</button>`:''}</div>
  ${on?`<button type="button" class="ghost" data-rc="off" style="color:#d4281c;width:100%;margin-top:8px"${CUR.busy?' disabled':''}>Turn off the link</button>`:''}
  <p class="note" style="margin-top:12px">Anyone with the link can open it. You can turn it off any time. Notes and receipts are never shared.</p>`;
  css();if(first)openDlg(PAGE+html);else{const y=dlg.scrollTop;dlg.querySelector('form').innerHTML=PAGE+html;dlg.scrollTop=y}}
const fmt=k=>Math.round(k/KU()).toLocaleString(LOC())+' '+U();
const bar=c=>`<div class="plbar">${GR.filter(g=>c[g[0]]>0).map(g=>`<i style="flex:${c[g[0]]};background:${g[3]}"></i>`).join('')}</div><div class="pllg">${GR.filter(g=>c[g[0]]>0).map(g=>`<span><i style="background:${g[3]}"></i>${g[2]}</span>`).join('')}</div>`;
async function upload(){const t=CUR.t,o=CUR.o,B=build(t,o);if(!cloudOn())throw new Error('NO_LOGIN');await named(B.pay);const id=(t.share&&t.share.id)||newId();
  await fs('PATCH','shares/'+id,{fields:{o:{stringValue:E.S.cloud.uid},t:{integerValue:String(Date.now())},d:{stringValue:JSON.stringify(B.pay)}}});
  // a sync may have swapped the trip object while we waited
  const now=E.S.trips.find(x=>x.id===t.id);if(!now){await kill(id);throw new Error('GONE')}now.share={id,o};CUR.t=now;save();return id}
const err=e=>({OFFLINE:'You’re offline. Connect to the internet and try again.',NO_LOGIN:'Sharing needs a myTrip account. Sign up in Settings first.',PERMISSION_DENIED:'Sharing isn’t switched on yet. Try again later.'}[e.message]||'Couldn’t update the link. Try again.');
async function busy(fn){if(CUR.busy)return;const c=CUR;c.busy=true;paint();try{return await fn()}catch(e){toast(err(e),5000);return null}finally{c.busy=false;if(CUR===c&&$('.rpsw[data-rc]'))paint()}}
async function change(){if(!CUR.t.share){paint();return}if(await busy(upload))toast('Link updated');else{CUR.o=opts(CUR.t);paint()}}
async function send(){const id=await busy(upload);if(!id)return;const url=linkOf(id),d={title:CUR.t.name,text:T('See what my trip really cost'),url};
  try{if(isNative()){await window.Capacitor.Plugins.Share.share({...d,dialogTitle:T('Share link')});return}
    if(navigator.share&&matchMedia('(pointer:coarse)').matches){await navigator.share(d);return}}catch(e){if(/cancel|abort/i.test(String(e&&(e.name+e.message))))return}
  copyLink(url)}
const copyLink=u=>navigator.clipboard.writeText(u).then(()=>toast('Link copied. Paste it in a message to your friends.'),()=>toast('Copy was blocked. Press and hold the link to copy it.'));
async function kill(id){try{await fs('DELETE','shares/'+id)}catch(e){if(e.message!=='PERMISSION_DENIED')throw e;
    // refused: fine if the link is already gone or was never this account's
    const r=await fetch(FS+'shares/'+id+'?key='+FBKEY).catch(()=>{throw new Error('OFFLINE')});if(r.status!==404&&r.ok&&((await r.json()).fields?.o?.stringValue===E.S.cloud?.uid))throw e}}
function off(){const t=CUR.t;ask('Turn off the link?','Friends who open it will no longer see this trip. Plans they already copied stay with them.','Turn off',()=>{
  kill(t.share.id).then(()=>{const n=E.S.trips.find(x=>x.id===t.id);if(n)delete n.share;delete t.share;save();toast('The link is off')},e=>toast(err(e),5000)).then(()=>setTimeout(()=>shareOpen(E.S.trips.find(x=>x.id===t.id)),50))})}
/* links of deleted trips: kept in a list until the cloud confirms they are gone */
async function flush(){if(!cloudOn())return;for(const id of [...(E.S.rcDel||[])]){try{await kill(id)}catch(e){return}E.S.rcDel=E.S.rcDel.filter(x=>x!==id);save()}}

/* ---------- reading someone's shared trip ---------- */
/* The page shows other people's data, so everything is checked and rebuilt here. */
function clean(j){const s=(x,n)=>typeof x==='string'?x.slice(0,n):'',n=(x,a,b)=>{x=+x;return isFinite(x)?Math.min(b,Math.max(a,x)):a},A=x=>Array.isArray(x)?x:[];
  if(!j||j.v!==1)return null;const ok=q=>Array.isArray(q)&&isFinite(q[0])&&isFinite(q[1])&&Math.abs(q[0])<=90&&Math.abs(q[1])<=720;
  const seg=A(j.seg).slice(0,400).map(g=>({m:s(g&&g.m,10),p:A(g&&g.p).filter(ok).slice(0,2000).map(q=>[+q[0],+q[1]])})).filter(g=>g.p.length>1);if(!seg.length)return null;
  let cost=null;if(j.cost&&typeof j.cost==='object'){cost={};for(const g of GR){const v=n(j.cost[g[0]],0,1e10);if(v>0)cost[g[0]]=v}if(!sum(cost))cost=null}
  return{v:1,name:s(j.name,80)||'Trip',by:s(j.by,40),when:/^\d{4}-\d\d$/.test(j.when)?j.when:'',days:Math.round(n(j.days,1,366)),ppl:Math.round(n(j.ppl,1,99)),cur:/^[A-Z]{3}$/.test(j.cur)?j.cur:'USD',km:n(j.km,0,1e6),road:!!j.road,round:!!j.round,copy:!!j.copy,near:!!j.near,
    from:s(j.from,80),to:s(j.to,80),fuels:Math.round(n(j.fuels,0,999)),cost,who:A(j.who).slice(0,20).map(x=>s(x,40)).filter(Boolean),
    st:A(j.st).slice(0,60).filter(x=>x&&ok([x.a,x.o])).map(x=>({n:s(x.n,80),a:+x.a,o:+x.o,c:A(x.c).filter(c=>GR.some(g=>g[0]===c)),s:n(x.s,0,1e10)})),seg}}
async function load(id){let r;try{r=await fetch(FS+'shares/'+encodeURIComponent(id)+'?key='+FBKEY,{cache:'no-store'})}catch(e){throw new Error('OFFLINE')}
  if(r.status===404)throw new Error('GONE');if(!r.ok)throw new Error('HTTP');const d=clean(JSON.parse((await r.json()).fields.d.stringValue));if(!d)throw new Error('GONE');return d}

/* The friend's view sits on top of everything, so it opens without an account. */
let VW=null,VMAP=null;
function css(){if($('#rccss'))return;const s=document.createElement('style');s.id='rccss';s.textContent=`
#rcv{position:fixed;inset:0;z-index:3500;background:var(--bg);overflow-y:auto;overscroll-behavior:contain}.toast{z-index:3600}
#rcv .rcb{position:sticky;top:0;z-index:950;background:var(--bg);display:flex;align-items:center;gap:8px;padding:8px 14px;padding-top:max(8px,env(safe-area-inset-top));border-bottom:1px solid var(--line)}
#rcv .rcb b{font:800 26px/1 Archivo,Inter,sans-serif;color:var(--acc);margin-inline-end:auto}#rcv .rcb .bk{border:0;background:none;color:var(--acc);font:700 30px/1 Inter,sans-serif;padding:0 8px 4px 0}[dir=rtl] #rcv .rcb .bk{transform:scaleX(-1)}
#rcv form{max-width:620px;margin:0 auto;padding:16px 18px calc(110px + env(safe-area-inset-bottom));position:relative}#rcv h2{font-size:26px}
#rcv .rcmap{height:300px;border-radius:14px;margin:14px 0;background:var(--card);isolation:isolate}
.rcrow{display:grid;grid-template-columns:30px 1fr auto;gap:8px;align-items:center;padding:9px 0;border-bottom:1px dashed var(--line)}.rcrow>span{font-size:20px}.rcrow b{font-weight:600}.rcrow small{display:block;color:var(--mut);font-size:14px}.rcrow>div:last-child{text-align:end}
#rcv .rcft{position:fixed;left:0;right:0;bottom:0;z-index:960;background:var(--bg);border-top:1px solid var(--line);padding:10px 18px calc(10px + env(safe-area-inset-bottom))}#rcv .rcft button{display:block;width:100%;max-width:584px;margin:0 auto}
.rcstep{display:flex;align-items:center;border:1px solid var(--line);border-radius:10px}.rcstep button{border:0;background:none;color:var(--acc);font-size:22px;width:48px;padding:0}.rcstep b{flex:1;text-align:center}
.rcon{margin-top:16px;background:var(--card);border-radius:12px;padding:10px 12px}.rcurl{display:block;overflow-wrap:anywhere;user-select:all;font-size:13px}`;document.head.append(s)}
function close(){VW=null;if(VMAP){VMAP.remove();VMAP=null}const v=$('#rcv');v&&v.remove();document.documentElement.style.overflow='';if(/^#trip=/.test(location.hash))history.replaceState(history.state,'',location.pathname+location.search)}
function shell(inner,back,foot,btn){css();let v=$('#rcv');if(!v){v=document.createElement('div');v.id='rcv';v.setAttribute('role','dialog');v.setAttribute('aria-modal','true');v.setAttribute('aria-label','Shared trip');document.body.append(v);document.documentElement.style.overflow='hidden'}
  if(VMAP){VMAP.remove();VMAP=null}
  v.innerHTML=`<div class="rcb">${back?'<button type="button" class="bk" data-rc="back" aria-label="Back">‹</button>':''}<b class="notr">myTrip</b>${btn?`<button type="button" data-rc="close">${btn}</button>`:''}</div><form>${inner}</form>${foot||''}`;v.scrollTop=0;$('form',v).onsubmit=e=>e.preventDefault();return v}
const homeBtn=()=>VW&&VW.peek?'Close':'Open myTrip';
async function view(id){VW={id};shell('<p class="note" style="margin-top:24px">Opening the trip…</p>',false,'',homeBtn());
  try{const d=await load(id);if(!VW||VW.id!==id)return;VW.d=d;paintView()}catch(e){if(!VW||VW.id!==id)return;
    shell(e.message==='GONE'?'<h2 style="margin-top:24px">This trip isn’t shared any more</h2><p class="note">The link was turned off, or part of it is missing. Ask your friend for a new one.</p>':'<h2 style="margin-top:24px">Couldn’t open the trip</h2><p class="note">Check your connection and try again.</p><button type="button" class="pri" data-rc="retry" style="margin-top:12px">Try again</button>',false,'',homeBtn())}}
async function peek(){const d=await busy(()=>named(build(CUR.t,CUR.o).pay));if(!d)return;VW={peek:true,d:clean(JSON.parse(JSON.stringify(d)))};paintView()}
const rowOf=(g,sub,amt,was)=>`<div class="rcrow"><span>${g[1]}</span><div><b>${g[2]}</b><small>${sub}</small></div><div><b>${amt}</b>${was?`<small>${was}</small>`:''}</div></div>`;
const names=(d,k)=>{const L=d.st.filter(s=>s.n&&s.c.includes(k)).sort((a,b)=>b.s-a.s).map(s=>s.n);const u=[...new Set(L)];return u.length?`<span class="notr">${esc(u.slice(0,2).join(', '))}</span>${u.length>2?' <span>+ '+(u.length-2)+'</span>':''}`:''};
const monthOf=w=>{const[y,m]=w.split('-').map(Number);return new Date(y,m-1,1).toLocaleDateString(LOC(),{month:'long',year:'numeric'})};
function paintView(){const d=VW.d,cur={cur:d.cur},tot=d.cost?sum(d.cost):0,nights=d.days-1;
  const sub={gas:[d.fuels?nWord(d.fuels,'fill-up','fill-ups'):'',fmt(d.km)].filter(Boolean).join(' · '),stay:nights&&d.cost&&d.cost.stay?(nights===1?'1 night':nights+' nights')+' · '+money(d.cost.stay/nights,cur)+' a night':'',food:names(d,'food')||(d.ppl>1?money((d.cost?.food||0)/d.ppl/d.days,cur)+' per person a day':''),fun:names(d,'fun')||'Tickets',around:'Parking, tolls and rides',other:'Shopping and the rest'};
  shell(`<h2 class="notr">${esc(d.name)}</h2><p class="note">${[d.by?`<span>Shared by</span> <span class="notr">${esc(d.by)}</span>`:'',d.when?esc(monthOf(d.when)):'',`<span>${nWord(d.days,'day','days')}</span>`,`<span>${nWord(d.ppl,'person','people')}</span>`].filter(Boolean).join(' · ')}</p>
  ${d.who.length?`<p style="margin:6px 0 0">👥 <span class="notr">${esc(d.who.join(', '))}</span></p>`:''}
  <div class="rcmap" id="rcmap"></div>${d.from?`<p class="note" style="margin-top:-6px"><span>${d.near?'Starts near':'Starts in'}</span> <span class="notr">${esc(d.from)}</span> · <span>${fmt(d.km)}</span></p>`:''}
  ${d.cost?`<div class="pltot"><span class="note">What it really cost</span><div class="plbig">${money(tot,cur)}</div>${d.ppl>1?`<span class="note">${money(tot/d.ppl,cur)} each</span>`:''}${bar(d.cost)}</div>${GR.filter(g=>d.cost[g[0]]>0).map(g=>rowOf(g,sub[g[0]],money(d.cost[g[0]],cur))).join('')}`:''}
  ${d.st.length?`<h3 style="margin-top:20px">Places</h3>${d.st.map((s,i)=>`<div class="exp"><span>${i+1}. ${s.n?`<span class="notr">${esc(s.n)}</span>`:'<span>Unnamed place</span>'}</span><b>${s.s?money(s.s,cur):''}</b></div>`).join('')}`:''}
  <p class="note" style="margin-top:14px">Recorded with myTrip, the app that keeps your route, stops and spending in one place.</p>`,false,d.copy?`<div class="rcft"><button type="button" class="pri big" data-rc="${VW.peek?'close':'mine'}">${VW.peek?'Back to sharing':'Copy this trip'}</button></div>`:'',homeBtn());
  mapIt(d)}
function mapIt(d){const el=$('#rcmap');if(!el||!window.L)return;VMAP=L.map(el,{scrollWheelZoom:false});L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap'}).addTo(VMAP);const b=[];
  for(const g of d.seg){L.polyline(g.p,{color:'#ff5a1f',weight:5,opacity:.95,dashArray:g.m==='flight'?'10 8':null}).addTo(VMAP);b.push(...g.p)}
  d.st.forEach((s,i)=>{b.push([s.a,s.o]);const m=L.marker([s.a,s.o],{icon:L.divIcon({className:'',html:`<div class="ppin" style="background:#2b7de9">${i+1}</div>`,iconSize:[24,24],iconAnchor:[12,12]})}).addTo(VMAP);if(s.n)m.bindTooltip(esc(s.n))});
  VMAP.fitBounds(b,{padding:[26,26],maxZoom:14})}

/* ---------- make it yours ---------- */
/* Prices come from the friend's trip; only the parts that really change are scaled:
   gas by distance and cars, stay by nights and rooms, food by people and days, the rest by people. */
const rooms=p=>Math.ceil(p/2),cars=p=>Math.ceil(p/5);
const onlyGas=s=>s.c.length===1&&s.c[0]==='gas'; // a fill-up on the friend's own road, no use from another start
function mine(d,m){m=m||{};const H=E.S.home,d1=isoD(new Date(Date.now()+14*DAYMS));
  VW.d=d;VW.m={ppl:d.ppl,nights:d.days-1,d1,skip:new Set(d.st.map((s,i)=>onlyGas(s)?i:-1).filter(i=>i>=0)),from:H?{lat:H.lat,lng:H.lng,label:H.label}:null,own:null,...m};paintMine();dist()}
const stopsOf=()=>VW.d.st.map((s,i)=>({...s,i})).filter(s=>!VW.m.skip.has(s.i));
async function road(P){let k=0;for(let i=1;i<P.length;i++)k+=km(P[i-1],P[i])*1.25;if(P.length<2)return 0;
  try{const L=P.length>25?P.filter((_,i)=>i===0||i===P.length-1||i%Math.ceil(P.length/24)===0):P;const r=await fetch('https://router.project-osrm.org/route/v1/driving/'+L.map(p=>r4(p[1])+','+r4(p[0])).join(';')+'?overview=false');const j=await r.json();if(j.code==='Ok'&&j.routes[0])return j.routes[0].distance/1000}catch(e){}return k}
/* distance from the new start through the same places, compared with the friend's own start */
async function dist(){const v=VW,m=v.m,d=v.d,my=m.q=(m.q||0)+1;if(!d.road||!m.from){m.km=null;m.old=null;return paintCost()}m.wait=true;paintCost();
  const f=d.seg[0].p[0],last=d.seg[d.seg.length-1].p.slice(-1)[0],tour=(a,L)=>[a,...L.map(s=>[s.a,s.o]),...(d.round?[a]:[])];
  const all=d.st.filter(s=>km(f,[s.a,s.o])>1),oldP=d.st.length?tour(f,all):[f,last],newP=d.st.length?tour([m.from.lat,m.from.lng],stopsOf().filter(s=>km(f,[s.a,s.o])>1)):[[m.from.lat,m.from.lng],last,...(d.round?[[m.from.lat,m.from.lng]]:[])];
  const[a,b]=await Promise.all([road(oldP),road(newP)]);if(VW!==v||my!==m.q)return;m.wait=false;
  const loc=Math.min(1.5,Math.max(1,a?d.km/a:1));m.old=Math.max(d.km,a);m.km=b*loc;paintCost()}
function calc(){const d=VW.d,m=VW.m,c=d.cost;if(!c)return null;const n0=d.days-1,days=m.nights+1,o={},sub={},P=m.ppl/d.ppl;
  for(const g of GR){const k=g[0],v=c[k];if(!(v>0))continue;
    if(k==='gas'){const r=d.road&&m.km!=null&&m.old?m.km/m.old:1;o[k]=v*r*cars(m.ppl)/cars(d.ppl);sub[k]=[d.road&&m.km!=null?fmt(m.km):fmt(d.km),cars(m.ppl)>1?cars(m.ppl)+' cars':''].filter(Boolean).join(' · ')}
    else if(k==='stay'){const r=rooms(m.ppl);o[k]=n0?v/n0/rooms(d.ppl)*m.nights*r:v*(m.nights?m.nights:0)*r/rooms(d.ppl);sub[k]=m.nights?[(m.nights===1?'1 night':m.nights+' nights'),r>1?r+' rooms':''].filter(Boolean).join(' · '):'Day trip'}
    else if(k==='food'){o[k]=v*P*days/d.days;sub[k]=nWord(m.ppl,'person','people')+' · '+nWord(days,'day','days')}
    else if(k==='around'&&d.road){o[k]=v*cars(m.ppl)/cars(d.ppl);sub[k]='Parking, tolls and rides'}
    else{o[k]=v*P;sub[k]=k==='around'?'Tickets and rides. Check prices from your start.':nWord(m.ppl,'person','people')}}
  return{c:o,sub,tot:sum(o)}}
function paintMine(){const d=VW.d,m=VW.m,step=(k,v,l)=>`<div><label>${l}</label><div class="rcstep"><button type="button" data-rc="step" data-k="${k}" data-n="-1" aria-label="Fewer">−</button><b>${v}</b><button type="button" data-rc="step" data-k="${k}" data-n="1" aria-label="More">+</button></div></div>`;
  shell(`<h2>Make it yours</h2><p class="note"><span>Copied from</span> <span class="notr">${esc(whose(d.by,d.name))}</span></p>
  <div class="two"><div><label for="f_from">Starting from</label><input id="f_from" name="from" value="${esc(m.from?m.from.label:'')}" placeholder="City, ZIP or place" autocomplete="off" enterkeyhint="done"></div><div><label for="rcD1">Leave</label><input id="rcD1" type="date" value="${esc(m.d1)}" min="${todayStr()}"></div></div>
  <div class="two">${step('ppl',m.ppl,'People')}${step('nights',m.nights,'Nights')}</div>
  <div id="rccost"></div>
  ${d.st.length?`<h3 style="margin-top:20px">Places</h3><p class="note">Tap ✕ to leave one out.</p><div class="pst" id="rcst"></div>`:''}`,true,`<div class="rcft"><button type="button" class="pri big" data-rc="keep">${m.pid?'Save changes':'Save to my plans'}</button></div>`,'');
  paintStops();const el=$('#f_from');el.addEventListener('change',()=>from(el.value));el.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();el.blur()}});
  $('#rcD1').addEventListener('change',e=>{if(e.target.value)m.d1=e.target.value})}
function paintStops(){const b=$('#rcst');if(b)b.innerHTML=stopsOf().map(s=>`<span class="pstop">${s.n?`<span class="notr">${esc(s.n)}</span>`:'<span>Unnamed place</span>'}<button type="button" class="ghost" data-rc="skip" data-i="${s.i}" aria-label="Skip this stop">✕</button></span>`).join('')}
function paintCost(){const box=$('#rccost');if(!box||!VW.m)return;const d=VW.d,m=VW.m,x=calc(),cur={cur:d.cur};
  if(!x){box.innerHTML='<p class="note" style="margin-top:14px">Your friend didn’t share what it cost.</p>';return}
  box.innerHTML=`<div class="pltot" style="margin-top:14px" aria-live="polite"><span class="note">${m.wait?'Working out your distance…':'Your cost, worked out from theirs'}</span><div class="plbig">${big(x.tot,cur)}</div>${m.ppl>1?`<span class="note">about ${big(x.tot/m.ppl,cur)} each</span>`:''}${bar(x.c)}</div>
  ${GR.filter(g=>d.cost[g[0]]>0).map(g=>rowOf(g,x.sub[g[0]],big(x.c[g[0]],cur),Math.round(x.c[g[0]])!==Math.round(d.cost[g[0]])?'was '+big(d.cost[g[0]],cur):'')).join('')}
  <p class="note" style="margin-top:8px">${!d.road?'Travel tickets depend on where you start, so check those yourself.':!m.from?'Add where you start from to update the gas.':d.cost.gas?'Based on what they paid. Prices may have changed since.':'Gas wasn’t recorded on this trip, so it isn’t in the total.'}</p>`}
const big=(v,c)=>{try{return new Intl.NumberFormat(LOC(),{style:'currency',currency:c.cur,maximumFractionDigits:0,minimumFractionDigits:0}).format(v)}catch(e){return String(Math.round(v))}};
async function from(q){const m=VW&&VW.m;if(!m)return;q=q.trim();if(!q){m.from=null;return dist()}if(m.from&&m.from.label===q)return;
  try{const g=(await geoAll(q))[0];if(!VW||VW.m!==m)return;if(!g){toast('Couldn’t find “'+q+'”. Try a city name.');return}pick({lat:g.lat,lng:g.lng,label:g.label||q})}catch(e){toast('Couldn’t look that up. Check your connection.')}}
function pick(g){const m=VW&&VW.m;if(!m)return;m.from={lat:g.lat,lng:g.lng,label:g.label};const el=$('#f_from');if(el)el.value=g.label;dist()}

/* ---------- saving the copy ---------- */
const PEND='myTrip.rcPlan';
function keep(){const d=VW.d,m=VW.m,x=calc();if(m.wait){toast('Working out your distance…');return}
  const d1=m.d1>=todayStr()?m.d1:todayStr(),d2=isoD(new Date(pDate(d1).getTime()+m.nights*DAYMS+36e5*3)),L=stopsOf(),days=m.nights+1;
  const {seg,...lite}=d;lite.seg=[{m:seg[0].m,p:[seg[0].p[0],seg[seg.length-1].p.slice(-1)[0]]}];
  const plan={id:m.pid||uid(),to:d.to||d.name,p:{round:d.round?1:0,from:m.from?m.from.label:'',to:d.to||d.name,fromLL:m.from?m.from.lat+','+m.from.lng:'',toLL:'',d1,d2,ad:m.ppl,kid:0,go:d.road?'drive':'fly',stay:'mid',food:'mix'},
    lo:x?Math.round(x.tot):0,hi:x?Math.round(x.tot):0,cur:d.cur,ppl:m.ppl,
    route:L.map((s,i,A)=>({n:s.n||T('Unnamed place'),q:s.a+','+s.o,lat:s.a,lng:s.o,d:1+Math.min(days-1,Math.floor(i*days/A.length))})),
    rc:{name:d.name,by:d.by,d:lite,m:{ppl:m.ppl,nights:m.nights,skip:[...m.skip],from:m.from}}};
  try{localStorage.setItem(PEND,JSON.stringify(plan))}catch(e){}close();
  if($('#lock')){toast('Sign up or sign in, and this plan will be waiting for you.',6000);return}take()}
/* also called after sign-in, for a plan copied before the person had an account */
function take(){let p=null;try{p=JSON.parse(localStorage.getItem(PEND))}catch(e){}if(!p||!p.rc)return;const S=E.S;S.plans=(S.plans||[]).filter(x=>x.id!==p.id);S.plans.push(p);save();try{localStorage.removeItem(PEND)}catch(e){}
  if(dlg.open)dlg.close();S.cur=null;render(true);scrollTo(0,0);toast('Plan saved to your home screen')}
function edit(x){const d=clean(x.rc.d);if(!d)return;VW={d};const m=x.rc.m||{};mine(d,{pid:x.id,d1:x.p.d1,ppl:m.ppl||d.ppl,nights:m.nights??d.days-1,skip:new Set(m.skip||[]),from:m.from||null})}

/* ---------- taps ---------- */
function back(){if(!$('#rcv'))return false;if(VW&&VW.m&&VW.id){delete VW.m;paintView()}else close();return true}
document.addEventListener('click',e=>{const b=e.target.closest('[data-rc]');if(!b||b.disabled)return;e.preventDefault();const a=b.dataset.rc;
  ({sw:()=>{CUR.o={...CUR.o,[b.dataset.k]:!CUR.o[b.dataset.k]};change()},stop:()=>{const s=new Set(CUR.o.skip),i=b.dataset.id;s.has(i)?s.delete(i):s.add(i);CUR.o={...CUR.o,skip:[...s]};change()},
    send,peek,copyl:()=>copyLink(linkOf(CUR.t.share.id)),off,close,back,retry:()=>view(VW.id),mine:()=>mine(VW.d),
    step:()=>{const m=VW.m,k=b.dataset.k,lo=k==='ppl'?1:0;m[k]=Math.min(k==='ppl'?20:60,Math.max(lo,m[k]+ +b.dataset.n));b.parentNode.querySelector('b').textContent=m[k];paintCost()},
    skip:()=>{VW.m.skip.add(+b.dataset.i);paintStops();dist()},keep}[a]||(()=>{}))()});
return{share:shareOpen,view,edit,take,flush,back,pick,build,clean}};
