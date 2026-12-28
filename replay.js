/* myTrip Trip Replay: turns a finished trip into a short vertical video.
   Loaded by index.html the first time someone opens a replay. index.html hands over its helpers as E. */
window.tripReplay=E=>{
const{APP_VER,PAGE,PARTC,LOC,U,trS,hv,km,hm,mins,dur,dayName,numbering,distOf,isNative,openDlg,toast,save}=E;
const RP={W:1080,H:1920,FPS:30,tiles:new Map(),cur:null,blob:null,busy:false,run:0};
const RP_ICON={Fuel:'⛽',Food:'🍽️',Drinks:'☕',Parking:'🅿️',Tolls:'🛣️',Transport:'🚕',Stay:'🛏️',Tickets:'🎟️',Shopping:'🛍️',Other:'🧾'};
const RP_MODE={car:'🚗',flight:'✈️',train:'🚆',bus:'🚌',ship:'🚢',walk:'🚶',bike:'🚲',other:'📍'};
const RP_CATC=['#ff5a1f','#2b7de9','#16a34a','#9b51e0'];
const rpT=s=>trS(s)??s;
const rpCl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),rpSs=x=>{x=rpCl(x);return x*x*(3-2*x)},rpMix=(a,b,k)=>a+(b-a)*k;
const rpOut=x=>1-(1-rpCl(x))**3,rpBack=x=>{x=rpCl(x);const s=1.9;return 1+(s+1)*(x-1)**3+s*(x-1)**2};
const rpX=l=>(l+180)/360,rpY=l=>{l=rpCl(l,-85,85);return(1-Math.asinh(Math.tan(l*Math.PI/180))/Math.PI)/2};
const rpMs=w=>new Date(w).getTime();
const rpOpt=()=>({cost:true,home:true,who:false,...(E.S.rp||{})});

/* ---------- from a trip to a timed route ---------- */
/* Where the person lives, as far as the trip shows: [lat,lng] spots to keep out of the video. */
function rpHomes(t,nodes){const out=[],a=nodes[0],b=nodes[nodes.length-1],H=E.S.home&&[E.S.home.lat,E.S.home.lng];
  const named=n=>n.s&&/\bhome\b/i.test(n.s.name||'');const near=n=>H&&km(H,n.p)<40;
  if(!H||near(a)||named(a))out.push(a.p);
  if(near(b)||named(b)||km(a.p,b.p)<2)out.push(b.p);
  nodes.forEach(n=>{if(named(n))out.push(n.p)});
  return out.filter((p,i)=>out.findIndex(q=>km(p,q)<.2)===i)}
function rpZones(t,nodes,all){return rpHomes(t,nodes).map((p,i)=>{let far=0;for(const q of all)far=Math.max(far,km(p,q));const r=Math.min(5,far*.3);
  // the circle is shifted a little, so its middle doesn't point at the house
  let h=i*7919;for(const c of String(t.id))h=(h*31+c.charCodeAt(0))%100003;const a=h/100003*2*Math.PI,d=r*.35;
  return{c:[p[0]+d*Math.cos(a)/111.2,p[1]+d*Math.sin(a)/(111.2*Math.max(.1,Math.cos(p[0]*Math.PI/180)))],r}})}
function rpNodes(t){const num=numbering(t);
  const nodes=t.stops.filter(s=>num[s.id]&&isFinite(s.lat)&&isFinite(s.lng)).map(s=>({s,n:num[s.id],p:[s.lat,s.lng],a:s.ts||rpMs(s.s),b:Math.max(s.te||rpMs(s.e||s.s),s.ts||rpMs(s.s))})).sort((x,y)=>x.a-y.a);
  const path=(t.path||[]).filter(q=>isFinite(q[0])&&isFinite(q[1])).slice().sort((x,y)=>x[2]-y[2]);
  if(path.length){const f=path[0],l=path[path.length-1];
    if(!nodes.length||(f[2]<nodes[0].a&&km(f,nodes[0].p)>.3))nodes.unshift({p:[f[0],f[1]],a:f[2],b:f[2]});
    const e=nodes[nodes.length-1];if(l[2]>e.b&&km(l,e.p)>.3)nodes.push({p:[l[0],l[1]],a:l[2],b:l[2]})}
  return{nodes,path}}
function rpCan(t){if(!t||t.live||t.gig)return false;const{nodes,path}=rpNodes(t);if(nodes.length<2)return false;const p=nodes[0].p;return nodes.some(n=>km(p,n.p)>.4)||path.some(q=>km(p,q)>.4)}
function rpBuild(t,o){const{nodes,path}=rpNodes(t);
  const zones=o.home?rpZones(t,nodes,nodes.map(n=>n.p).concat(path)):[],inZ=p=>zones.some(z=>km(z.c,p)<z.r);
  const day0=t.start,dayOf=n=>n.s?n.s.s.slice(0,10):ymdMs(n.a);
  const dn=d=>Math.max(0,Math.round((Date.parse(d+'T00:00Z')-Date.parse(day0+'T00:00Z'))/864e5));
  const cap=Math.max(12,Math.round(4000/nodes.length));let legs=[],shift=0,lastX=null;
  for(let i=1;i<nodes.length;i++){const A=nodes[i-1],B=nodes[i];let seg=path.filter(q=>q[2]>A.b&&q[2]<B.a);
    const modes={};for(const q of seg){const m=q[4]||t.mode||'car';modes[m]=(modes[m]||0)+1}
    const mode=Object.entries(modes).sort((x,y)=>y[1]-x[1])[0]?.[0]||(B.s&&path.find(q=>q[2]>=B.a)?.[4])||t.mode||'car';
    let ll=[A.p,...seg.map(q=>[q[0],q[1]]),B.p],d=0;for(let k=1;k<ll.length;k++)d+=km(ll[k-1],ll[k]);
    // a bare straight line would point right at a hidden home, so aim it at the shifted circle instead
    if(seg.length<5){const mask=p=>{const z=zones.find(z=>km(z.c,p)<z.r);return z?z.c:p};ll=ll.map(mask)}
    const gap=Math.max(.015,d/cap),q=[ll[0]];for(let k=1;k<ll.length-1;k++)if(km(q[q.length-1],ll[k])>gap)q.push(ll[k]);q.push(ll[ll.length-1]);ll=q;
    if(zones.length){const w=[];for(let k=0;k<ll.length;k++){const inn=inZ(ll[k]);
        if(k&&inn!==inZ(ll[k-1])){let a=ll[k-1],b=ll[k];const ia=inZ(a);for(let j=0;j<22;j++){const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];inZ(m)===ia?a=m:b=m}w.push(ia?b:a)}
        if(!inn)w.push(ll[k])}
      ll=w}
    if(ll.length<2){legs.push({p:null,node:B,A,d,mode,day:dn(dayOf(B))});continue}
    const p=ll.map(c=>{let x=rpX(c[1])+shift;if(lastX!=null){while(x-lastX>.5){x--;shift--}while(lastX-x>.5){x++;shift++}}lastX=x;return[x,rpY(c[0])]});
    const s=[0];for(let k=1;k<p.length;k++)s.push(s[k-1]+Math.hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1]));
    legs.push({p,s,node:B,A,d,mode,dash:mode==='flight'||(!seg.length&&d>150),day:dn(dayOf(B))})}
  const vis=legs.filter(l=>l.p&&l.s[l.s.length-1]>0);if(!vis.length)return null;
  const spend=n=>n.s?t.exp.filter(e=>e.stop===n.s.id).reduce((a,e)=>a+hv(e,t),0):0;
  const first=nodes[0],firstVis=first.s&&!inZ(first.p)?first:null;
  const total=t.exp.reduce((a,e)=>a+hv(e,t),0),dist=distOf(t).v;
  // stops that get a card: the ones that mattered most, if there are many
  const cand=vis.filter(l=>l.node.s&&!inZ(l.node.p));cand.forEach(l=>{l.stop=true;l.sp=spend(l.node)});
  const card=new Set(cand.slice().sort((a,b)=>b.sp-a.sp||(b.node.b-b.node.a)-(a.node.b-a.node.a)).slice(0,10));
  const P=.42,mid=rpCl(vis.length*.95+card.size*P,3.5,9.9)-card.size*P,ws=vis.map(l=>(l.d+1)**.35),W=ws.reduce((a,b)=>a+b,0);
  let T=1.3;vis.forEach((l,i)=>{l.t0=T;l.du=mid*ws[i]/W;T+=l.du;l.t1=T;l.card=card.has(l);if(l.card)T+=P});
  const END=vis[vis.length-1].card?T-P+.35:T,D=END+3.85;
  const ptsX=vis.flatMap(l=>l.p.map(q=>q[0])),ptsY=vis.flatMap(l=>l.p.map(q=>q[1]));let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const x of ptsX){x0=Math.min(x0,x);x1=Math.max(x1,x)}for(const y of ptsY){y0=Math.min(y0,y);y1=Math.max(y1,y)}
  const fit=(w,h,mx)=>rpCl(Math.min(Math.log2(w/256/Math.max(x1-x0,1e-9)),Math.log2(h/256/Math.max(y1-y0,1e-9))),1.6,mx);
  const R={t,o,vis,END,D,firstVis,total,dist,card:[...vis.filter(l=>l.card)],mid:[(x0+x1)/2,(y0+y1)/2],zi:fit(880,1050,13),ze:fit(820,600,13),days:dn(t.end)+1,places:Object.keys(numbering(t)).length};
  R.cost=o.cost&&total>0;R.sp=cand.filter(l=>l.sp>0);R.rest=total-R.sp.reduce((a,l)=>a+l.sp,0);
  R.cum=[];let c=0;const dsum=vis.reduce((a,l)=>a+l.d,0)||1;vis.forEach(l=>{R.cum.push(c);c+=l.d/dsum});R.dsum=dsum;
  // camera: follow the route, with a zoom that suits each leg
  const n=Math.ceil(D*60)+1,zl=vis.map(l=>{let a=1e9,b=-1e9,e=1e9,f=-1e9;for(const q of l.p){a=Math.min(a,q[0]);b=Math.max(b,q[0]);e=Math.min(e,q[1]);f=Math.max(f,q[1])}return rpCl(Math.log2(1000/256/Math.max((b-a)*1.5,f-e,1e-9)),2.2,13.3)});
  const zr=[],car=[];for(let i=0;i<n;i++){const s=i/60;let k=0;while(k<vis.length-1&&s>=vis[k+1].t0)k++;zr.push(zl[k]);car.push(rpAt(vis[k],rpSs((s-vis[k].t0)/vis[k].du)))}
  const zm=zr.map((_,i)=>{let m=99;for(let k=Math.max(0,i-21);k<=Math.min(n-1,i+21);k++)m=Math.min(m,zr[k]);return m});
  const gauss=(f,sg)=>{const w=[];for(let k=-3*sg;k<=3*sg;k++)w.push(Math.exp(-k*k/(2*sg*sg)));const sum=w.reduce((a,b)=>a+b,0);return i=>{let v=0;w.forEach((q,k)=>{v+=q*f(rpCl(i+k-3*sg,0,n-1))});return v/sum}};
  const gz=gauss(i=>zm[i],14),gx=gauss(i=>car[i][0],8),gy=gauss(i=>car[i][1],8);R.cam=[];
  for(let i=0;i<n;i++){const s=i/60,a=rpSs((s-.4)/1.1),b=rpSs((s-END+.2)/1.2);
    R.cam.push([rpMix(rpMix(R.mid[0],gx(i),a),R.mid[0],b),rpMix(rpMix(R.mid[1],gy(i),a),R.mid[1],b),rpMix(rpMix(R.zi,gz(i),a),R.ze,b),rpMix(rpMix(1010,800,a),560,b)])}
  const by={};t.exp.forEach(e=>{const v=hv(e,t);if(v>0)by[e.cat]=(by[e.cat]||0)+v});let cs=Object.entries(by).sort((a,b)=>b[1]-a[1]);
  if(cs.length>4)cs=[...cs.slice(0,3),['Other',cs.slice(3).reduce((a,x)=>a+x[1],0)]];const oi=cs.findIndex((x,i)=>x[0]==='Other'&&i<cs.length-1&&cs[cs.length-1][0]==='Other');if(oi>=0){cs[cs.length-1][1]+=cs[oi][1];cs.splice(oi,1)}
  R.cats=cs;for(let b=.3;;b+=.25){R.bias=b;R.need=rpNeed(R);if(R.need.size<=170||b>1.8)break}
  return R}
const ymdMs=m=>{const d=new Date(m),z=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate())};
function rpAt(l,k){const s=l.s,v=k*s[s.length-1];let a=0,b=s.length-1;while(b-a>1){const m=a+b>>1;s[m]<=v?a=m:b=m}const f=(v-s[a])/((s[b]-s[a])||1);return[rpMix(l.p[a][0],l.p[b][0],f),rpMix(l.p[a][1],l.p[b][1],f),a]}

/* ---------- map tiles, recoloured for night ---------- */
function rpLevels(R,z){const v=z-R.bias,L=rpCl(Math.floor(v),0,16),f=v-L;return f<.25&&L>0&&v>0?[[L-1,1],[L,f/.25]]:[[L,1]]}
function rpEach(R,s,fn){const c=R.cam[Math.round(rpCl(s,0,R.D)*60)]||R.cam[R.cam.length-1],px=256*2**c[2];
  for(const[L,al]of rpLevels(R,c[2])){const n=2**L,q=px/n,bot=s>R.END+.9?1000:1600;
    const i0=Math.floor((c[0]*px-RP.W/2)/q),i1=Math.floor((c[0]*px+RP.W/2)/q),j0=Math.max(0,Math.floor((c[1]*px-c[3])/q)),j1=Math.min(n-1,Math.floor((c[1]*px-c[3]+bot)/q));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)fn(L,((i%n)+n)%n,j,i,al,c,px,q)}}
function rpNeed(R){const k=new Set();for(let s=0;s<=R.D;s+=1/15)rpEach(R,s,(L,x,y)=>k.add(L+'/'+x+'/'+y));return k}
const RP_LUT=(()=>{const st=[[8,[24,36,47]],[70,[91,112,134]],[235,[242,246,250]]],o=[];for(let v=0;v<256;v++){const i=255-v;const c=i<=8?st[0][1]:i>=235?st[2][1]:(()=>{const[a,b]=i<70?[st[0],st[1]]:[st[1],st[2]],f=(i-a[0])/(b[0]-a[0]);return a[1].map((q,k)=>Math.round(rpMix(q,b[1][k],f)))})();o.push(c)}return o})();
function rpTile(key){return new Promise(res=>{const im=new Image();im.crossOrigin='anonymous';const to=setTimeout(()=>{im.src='';res(null)},9000);
  im.onerror=()=>{clearTimeout(to);res(null)};im.onload=()=>{clearTimeout(to);try{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,256,256);const d=g.getImageData(0,0,256,256),a=d.data;
    for(let i=0;i<a.length;i+=4){const q=RP_LUT[(a[i]*77+a[i+1]*150+a[i+2]*29)>>8];a[i]=q[0];a[i+1]=q[1];a[i+2]=q[2]}g.putImageData(d,0,0);res(c)}catch(e){res(null)}};
  im.src='https://tile.openstreetmap.org/'+key+'.png'})}
async function rpTiles(R,run,on){const todo=[...R.need].filter(k=>!RP.tiles.has(k));let done=0,bad=0;const all=todo.length;
  const one=async()=>{while(todo.length&&run===RP.run){const k=todo.shift(),c=await rpTile(k);if(c)RP.tiles.set(k,c);else bad++;on(++done/all);if(bad>=8&&bad===done)todo.length=0}};
  await Promise.all(Array.from({length:6},one));return bad>0&&(done<all||bad>all*.3)}

/* ---------- drawing one moment of the video ---------- */
function rpDraw(g,R,s){const{W,H}=RP,{t,vis,END}=R,c=R.cam[Math.round(rpCl(s,0,R.D)*60)]||R.cam[R.cam.length-1],px=256*2**c[2],X=x=>(x-c[0])*px+W/2,Y=y=>(y-c[1])*px+c[3];
  const F=(w,z,f)=>{g.font=`${w} ${z}px ${f?'Archivo,':''}Inter,system-ui,sans-serif`};
  const tx=(str,x,y,col,al)=>{g.fillStyle=col;g.textAlign=al||'left';g.fillText(str,x,y)};
  const fitT=(str,x,y,col,al,w,sz,mw,f)=>{let z=sz;F(w,z,f);while(z>sz*(/^\D{0,5}\d[\d.,\s]*\D{0,5}$/.test(str)?.25:.6)&&g.measureText(str).width>mw){z-=2;F(w,z,f)}if(z<=sz*.6&&g.measureText(str).width>mw){const a=[...str];while(a.length>1&&g.measureText(a.join('')+'…').width>mw)a.pop();str=a.join('').trimEnd()+'…'}tx(str,x,y,col,al);return g.measureText(str).width};
  const box=(x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)};
  const num=v=>Math.round(v).toLocaleString(LOC()),usd=v=>{try{return new Intl.NumberFormat(LOC(),{style:'currency',currency:t.cur||'USD',maximumFractionDigits:0}).format(v)}catch(e){return num(v)}};
  const colOf=d=>R.days>1?PARTC[d%PARTC.length]:PARTC[0];
  g.direction=E.LANG==='ar'?'rtl':'ltr';g.textBaseline='alphabetic';g.globalAlpha=1;g.fillStyle='#1c2a37';g.fillRect(0,0,W,H);
  rpEach(R,s,(L,x,y,i,al,_c,_p,q)=>{const im=RP.tiles.get(L+'/'+x+'/'+y);if(!im)return;const a=Math.round(i*q-c[0]*px+W/2),b=Math.round(y*q-c[1]*px+c[3]);g.globalAlpha=al;g.drawImage(im,a,b,Math.round((i+1)*q-c[0]*px+W/2)-a,Math.round((y+1)*q-c[1]*px+c[3])-b)});g.globalAlpha=1;
  // route
  g.lineJoin=g.lineCap='round';
  for(const top of[0,1])for(const l of vis){if(s<l.t0)break;const e=rpAt(l,rpSs((s-l.t0)/l.du));g.beginPath();g.moveTo(X(l.p[0][0]),Y(l.p[0][1]));for(let j=1;j<=e[2];j++)g.lineTo(X(l.p[j][0]),Y(l.p[j][1]));g.lineTo(X(e[0]),Y(e[1]));
    if(l.dash){if(!top)continue;g.setLineDash([26,24])}g.strokeStyle=top?colOf(l.day):'rgba(255,255,255,.92)';g.lineWidth=top?13:23;g.stroke();g.setLineDash([])}
  // stops
  const ke=rpSs((s-END+.2)/1.2),ps=rpMix(1,.72,ke);
  const pin=(p,n,ta,col)=>{if(s<ta)return;const k=rpBack((s-ta)/.32),x=X(p[0]),y=Y(p[1]),r=34*k*ps,u=(s-ta)/.7;
    if(u<1){g.globalAlpha=(1-u)*.8;g.strokeStyle='#fff';g.lineWidth=8*(1-u)+1;g.beginPath();g.arc(x,y,34+110*rpOut(u),0,7);g.stroke();g.globalAlpha=1}
    g.fillStyle='#fff';g.beginPath();g.arc(x,y,Math.max(0,r+7*ps),0,7);g.fill();g.fillStyle=col;g.beginPath();g.arc(x,y,Math.max(0,r),0,7);g.fill();
    if(k>.3){F(800,(n>99?26:36)*k*ps,1);g.textBaseline='middle';tx(String(n),x,y+2,'#fff','center');g.textBaseline='alphabetic'}};
  if(R.firstVis)pin(vis[0].p[0],R.firstVis.n,.75,colOf(0));
  for(const l of vis)if(l.stop)pin(l.p[l.p.length-1],l.node.n,l.t1,colOf(l.day));
  // the traveller
  const L=vis.find(l=>s>l.t0&&s<l.t1);if(L){const a=Math.min(1,(s-L.t0)/.1,L.card||L===vis[vis.length-1]?(L.t1-s)/.1:1),p=rpAt(L,rpSs((s-L.t0)/L.du)),x=X(p[0]),y=Y(p[1]);g.globalAlpha=rpCl(a);g.fillStyle='rgba(255,255,255,.28)';g.beginPath();g.arc(x,y,62,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x,y,42,0,7);g.fill();F(400,48);g.textBaseline='middle';tx(RP_MODE[L.mode]||RP_MODE.other,x,y+4,'#000','center');g.textBaseline='alphabetic';g.globalAlpha=1}
  let G=g.createLinearGradient(0,0,0,430);G.addColorStop(0,'rgba(10,15,21,.92)');G.addColorStop(.55,'rgba(10,15,21,.6)');G.addColorStop(1,'rgba(10,15,21,0)');g.fillStyle=G;g.fillRect(0,0,W,430);
  G=g.createLinearGradient(0,1180,0,H);G.addColorStop(0,'rgba(10,15,21,0)');G.addColorStop(.42,'rgba(10,15,21,.85)');G.addColorStop(.56,'rgba(10,15,21,1)');G.addColorStop(1,'rgba(10,15,21,1)');g.fillStyle=G;g.fillRect(0,1180,W,H-1180);
  const dates=dayName(t.start)+(t.end!==t.start?' – '+dayName(t.end):'');
  // opening title
  const ia=rpSs((s-.1)/.35)*(1-rpSs((s-1.05)/.3));if(ia>0){g.fillStyle=`rgba(10,15,21,${.5*ia})`;g.fillRect(0,0,W,H);g.globalAlpha=ia;const u=(1-rpOut((s-.1)/.6))*50;
    let z=128,ls;do{F(800,z,1);ls=[''];for(const w of String(t.name).split(/\s+/)){const k=ls.length-1,q=ls[k]?ls[k]+' '+w:w;if(!ls[k]||g.measureText(q).width<=900)ls[k]=q;else ls.push(w)}z-=8}while(z>64&&(ls.length>3||ls.some(q=>g.measureText(q).width>900)));
    z+=8;if(ls.length>3){ls.length=3;ls[2]+='…'}ls.forEach((q,i)=>fitT(q,90,850+u+i*z*.98,'#fff','left',800,z,900,1));const yb=850+u+(ls.length-1)*z*.98;fitT(dates,94,yb+85,'#d5dde6','left',600,44,890);g.fillStyle=PARTC[0];g.fillRect(94,850+u-z-42,120*rpOut((s-.2)/.5),14);g.globalAlpha=1}
  // counters
  let pr=0,li=0;vis.forEach((l,i)=>{if(s>=l.t0){li=i;pr=R.cum[i]+l.d/R.dsum*rpSs((s-l.t0)/l.du)}});if(s>=END)pr=1;
  const hud=rpSs((s-1.15)/.35)*(1-rpSs((s-END-.05)/.4)),done=R.places-(vis.filter(l=>l.stop&&s<l.t1).length),unit=U()==='mi'?'miles':'km';
  if(hud>0){g.globalAlpha=hud;const l=vis[li],nd=l.node,dt=nd.s?nd.s.s.slice(0,10):ymdMs(nd.a),[yy,mm,dd]=dt.split('-').map(Number),wd=new Date(yy,mm-1,dd).toLocaleDateString(LOC(),{weekday:'short'});
    const chip=R.days>1?rpT('Day '+(l.day+1))+' · '+wd:dayName(t.start);F(600,36);const cw=g.measureText(chip).width+52;g.fillStyle=R.days>1?['#d9440f','#1f6fd6','#128039','#8a3fd0','#946a00','#c02418'][l.day%6]:'#d9440f';box(W-64-cw,124,cw,70,35);g.fill();tx(chip,W-64-cw/2,172,'#fff','center');
    fitT(t.name,64,176,'#fff','left',800,58,W-64-64-cw-36,1);
    const sum=R.sp.reduce((a,q)=>a+q.sp*rpOut((s-q.t1)/.35),0)+R.rest*pr;
    const a=R.dist>0?[num(R.dist*pr),unit]:[num(done),'stops'],b=R.cost?[usd(s>=END?R.total:sum),'spent']:R.dist>0?[num(done),'stops']:null;
    fitT(a[0],64,1700,'#fff','left',800,132,460,1);F(600,40);tx(rpT(a[1]),68,1758,'#b9c5d1');if(b){fitT(b[0],W-64,1700,'#fff','right',800,132,460,1);F(600,40);tx(rpT(b[1]),W-66,1758,'#b9c5d1','right')}
    // stop card
    let ci=-1;R.card.forEach((q,i)=>{if(s>=q.t1)ci=i});if(ci>=0){const q=R.card[ci],st=q.node.s,ta=q.t1,nx=Math.min(ci<R.card.length-1?R.card[ci+1].t1:END+.2,ta+1.9),k=rpBack((s-ta)/.3),o=rpCl((s-ta)/.1)*(1-rpCl((s-(nx-.12))/.12));
      if(o>0){const ex=t.exp.filter(e=>e.stop===st.id).sort((a,b)=>hv(b,t)-hv(a,t)),cats=[...new Set(ex.map(e=>e.cat))],ic=/\bhome\b/i.test(st.name||'')?'🏡':RP_ICON[cats[0]]||'📍',m=mins(st.s,st.e);
        const sub=[hm(st.s),cats.length?cats.slice(0,2).map(rpT).join(', '):m>0?rpT(dur(m)):''].filter(Boolean).join(' · ');
        g.globalAlpha=hud*o;g.save();g.translate(W/2,1420);g.scale(.8+.2*k,.8+.2*k);g.fillStyle='#fff';box(-476,-92,952,176,40);g.fill();g.fillStyle='#f1f3f5';g.beginPath();g.arc(-378,-4,60,0,7);g.fill();F(400,62);g.textBaseline='middle';tx(ic,-378,0,'#000','center');g.textBaseline='alphabetic';
        const aw=R.cost&&q.sp>0?fitT('+'+usd(q.sp),440,16,'#d9440f','right',800,60,280,1)+30:0;fitT(st.name||rpT('Unnamed place'),-290,-12,'#16181b','left',800,50,730-aw,1);fitT(sub,-290,42,'#646b73','left',500,36,730-aw);g.restore()}}
    g.globalAlpha=1}
  // closing card
  const e=s-END-.25;if(e>0){const top=R.cost?960:1130,y=rpMix(H,top,rpOut(e/.55)),who=R.o.who&&(t.with||[]).length?t.with.join(', '):'';g.fillStyle='#fff';box(0,y,W,H-y+60,[56,56,0,0]);g.fill();
    fitT(t.name,72,y+138,'#16181b','left',800,92,936,1);fitT(dates+(who?' · 👥 '+who:''),74,y+198,'#646b73','left',500,38,930);
    const st=[];if(R.dist>0)st.push([num(R.dist),unit]);st.push([num(R.places),'stops']);if(R.cost)st.push([usd(R.total),'all in',1]);else if(R.days>1)st.push([num(R.days),'days']);
    const xs=[72,410,680],mw=[310,st.length>2?240:560,330];st.forEach(([v,l,hot],i)=>{const d=.35+i*.15,b=rpBack((e-d)/.35);g.globalAlpha=rpCl((e-d)/.2);g.save();g.translate(xs[i],y+330);g.scale(.7+.3*b,.7+.3*b);fitT(v,0,0,hot?'#ff5a1f':'#16181b','left',800,104,mw[i],1);F(500,38);tx(rpT(l),2,54,'#646b73');g.restore();g.globalAlpha=1});
    if(R.cost){const bk=rpOut((e-.8)/.6);let x=72;g.save();box(72,y+440,936,40,20);g.clip();g.fillStyle='#eceff2';g.fillRect(72,y+440,936,40);R.cats.forEach(([,v],i)=>{const w=936*v/R.total*bk;g.fillStyle=RP_CATC[i];g.fillRect(x,y+440,Math.max(0,w-4),40);x+=w});g.restore();
      g.globalAlpha=rpSs((e-1)/.3);R.cats.forEach(([n,v],i)=>{const lx=i%2?560:72,ly=y+542+(i>>1)*62;g.fillStyle=RP_CATC[i];box(lx,ly-26,28,28,8);g.fill();const w=fitT(rpT(n),lx+44,ly,'#3d444c','left',500,36,230);F(600,36);tx(usd(v),lx+44+w+14,ly,'#16181b')});g.globalAlpha=1}
    const fy=y+(R.cost?660:450);g.globalAlpha=rpSs((e-1.2)/.3);g.fillStyle='#e4e7ea';g.fillRect(72,fy,936,2);if(RP.logo){g.save();box(72,fy+46,124,124,30);g.clip();g.drawImage(RP.logo,72,fy+46,124,124);g.restore()}F(800,60,1);tx('myTrip',224,fy+100,'#ff5a1f');fitT(rpT('Hit the road. Get the movie.'),226,fy+156,'#16181b','left',600,38,780);g.globalAlpha=1;
    F(400,24);g.globalAlpha=rpSs(e/.4);tx('© OpenStreetMap',W-28,y-30,'rgba(255,255,255,.85)','right');g.globalAlpha=1}
  else{F(400,24);tx('© OpenStreetMap',W/2,1860,'rgba(255,255,255,.75)','center')}}

/* ---------- making the video file ---------- */
const rpGone=()=>{const e=new Error('closed');e.name='AbortError';return e};
async function rpEncode(R,on,alive){
  if(window.VideoEncoder&&window.VideoFrame){if(!window.Mp4Muxer)await rpScript('mp4-muxer.js').catch(()=>{});
    if(window.Mp4Muxer)for(const[w,h,codec]of[[1080,1920,'avc1.640028'],[1080,1920,'avc1.4d0028'],[1080,1920,'avc1.42e028'],[720,1280,'avc1.4d001f'],[720,1280,'avc1.42e01f']]){
      const cfg={codec,width:w,height:h,bitrate:w>1000?7e6:4e6,framerate:RP.FPS,avc:{format:'avc'}};let ok=false;try{ok=(await VideoEncoder.isConfigSupported(cfg)).supported}catch(e){}
      if(!ok)continue;try{return await rpFast(R,cfg,on,alive)}catch(e){if(e.name==='AbortError')throw e}}}
  return rpLive(R,on,alive)}
async function rpFast(R,cfg,on,alive){const w=cfg.width,h=cfg.height,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{alpha:false});g.scale(w/RP.W,h/RP.H);
  const target=new Mp4Muxer.ArrayBufferTarget(),mux=new Mp4Muxer.Muxer({target,video:{codec:'avc',width:w,height:h,frameRate:RP.FPS},fastStart:'in-memory'});let err=null;
  const enc=new VideoEncoder({output:(k,m)=>{try{mux.addVideoChunk(k,m)}catch(e){err=e}},error:e=>{err=e}});
  try{enc.configure(cfg);const n=Math.round(R.D*RP.FPS);
    for(let i=0;i<n;i++){if(err)throw err;if(!alive())throw rpGone();rpDraw(g,R,i/RP.FPS);const f=new VideoFrame(c,{timestamp:Math.round(i*1e6/RP.FPS),duration:Math.round(1e6/RP.FPS)});enc.encode(f,{keyFrame:i%60===0});f.close();
      let w8=0;while(enc.encodeQueueSize>5&&!err){await new Promise(r=>setTimeout(r,4));if(++w8>2500)throw new Error('stuck')}
      if(i%5===0){on(i/n);await new Promise(r=>setTimeout(r,0))}}
    await enc.flush();if(err)throw err;mux.finalize();return new Blob([target.buffer],{type:'video/mp4'})}
  finally{if(enc.state!=='closed')enc.close()}}
/* older browsers: record the replay while it plays */
function rpLive(R,on,alive){return new Promise((res,rej)=>{const type=window.MediaRecorder&&['video/mp4;codecs=avc1.42E01E','video/mp4','video/webm;codecs=vp9','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));const c=document.createElement('canvas');
  if(!type||!c.captureStream)return rej(new Error('unsupported'));c.width=720;c.height=1280;const g=c.getContext('2d',{alpha:false});g.scale(720/RP.W,1280/RP.H);rpDraw(g,R,0);
  const rec=new MediaRecorder(c.captureStream(RP.FPS),{mimeType:type,videoBitsPerSecond:4e6}),out=[];let dead=null;rec.ondataavailable=e=>{if(e.data.size)out.push(e.data)};rec.onerror=()=>rej(new Error('recorder'));rec.onstop=()=>dead?rej(dead):res(new Blob(out,{type:type.split(';')[0]}));rec.start(1000);
  let s=0,last=performance.now();const tick=now=>{if(!alive()){dead=rpGone();rec.stop();return}s+=Math.min(.1,(now-last)/1000);last=now;rpDraw(g,R,Math.min(s,R.D-.01));on(Math.min(1,s/R.D));s<R.D?requestAnimationFrame(tick):setTimeout(()=>rec.stop(),120)};requestAnimationFrame(tick)})}
const rpScript=u=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=u+'?v='+APP_VER;s.onload=res;s.onerror=()=>{s.remove();rej(new Error('load'))};document.head.append(s)});

/* ---------- the replay screen ---------- */
function rpOpen(t){if(!rpCan(t)){toast('This trip needs at least two places to make a replay');return}
  const o=rpOpt(),sw=(k,a,b)=>`<button type="button" class="rpsw" role="switch" aria-checked="${!!o[k]}" data-act="rpSw" data-k="${k}"><span><b>${a}</b><small>${b}</small></span><i></i></button>`;
  const f=new File([new Uint8Array(1)],'a.mp4',{type:'video/mp4'});let can=isNative();try{can=can||!!(navigator.canShare&&navigator.canShare({files:[f]}))}catch(e){}
  openDlg(PAGE+`<h2>Your replay</h2><div class="rpv"><canvas id="rpC" width="540" height="960" role="img" aria-label="Video preview of your trip"></canvas><button type="button" id="rpP" data-act="rpPlay" aria-label="Play or pause"><span>▶</span></button></div><p class="note" id="rpN" role="status" style="text-align:center;min-height:1.5em;margin:8px 0 0"></p>
  <div class="rpsws">${t.exp.some(e=>hv(e,t)>0)?sw('cost','Show what it cost','Off shows only distance and stops'):''}${sw('home','Hide where I live','Leaves out the part of the route near your home')}${(t.with||[]).length?sw('who','Show who came','Adds their names to the last card'):''}</div>
  <div class="acts"><button type="button" data-act="rpSave" id="rpS"${can?'':' class="pri"'}>⬇️ Save video</button>${can?'<button type="button" class="pri" data-act="rpShare" id="rpH">Share</button>':''}</div>`);
  RP.trip=t;RP.id=t.id;if(!RP.logo){const i=new Image();i.onload=()=>{RP.logo=i};i.src='icon-192.png'}
  try{document.fonts.load('800 60px Archivo');document.fonts.load('600 40px Inter');document.fonts.load('500 40px Inter')}catch(e){}
  rpLoad()}
const rpNote=s=>{const n=document.getElementById('rpN');if(n&&n.textContent!==s)n.textContent=s};
async function rpLoad(){const run=++RP.run;RP.blob=null;RP.cur=null;RP.play=false;const c=document.getElementById('rpC');if(!c)return;rpBtns();
  const R=rpBuild(RP.trip,rpOpt());if(!R){rpNote('This trip is too short to replay');return}
  RP.sec=0;rpNote('Loading the map…');const bad=await rpTiles(R,run,p=>{if(run===RP.run&&c.isConnected)rpNote('Loading the map… '+Math.round(p*100)+'%')});
  if(run!==RP.run||!c.isConnected)return;rpNote(bad?'Some of the map couldn’t load. Check your connection.':'');RP.cur=R;const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;RP.sec=calm?R.D-.05:0;RP.play=!calm;rpBtns();rpLoop(run,c,R)}
function rpLoop(run,c,R){const g=c.getContext('2d',{alpha:false});g.setTransform(.5,0,0,.5,0,0);let last=0;const paint=()=>rpDraw(g,R,Math.min(RP.sec,R.D-.01));
  const tick=now=>{if(run!==RP.run||!c.isConnected)return;if(RP.play&&!RP.busy){if(last)RP.sec+=Math.min(.1,(now-last)/1000);if(RP.sec>=R.D+1.2)RP.sec=0;paint()}else if(RP.still!==RP.sec){RP.still=RP.sec;paint()}last=now;requestAnimationFrame(tick)};RP.still=-1;paint();requestAnimationFrame(tick)}
function rpBtns(){const p=document.getElementById('rpP');if(p){p.hidden=!RP.cur;p.classList.toggle('on',RP.play||RP.busy)}for(const id of['rpS','rpH']){const b=document.getElementById(id);if(b)b.disabled=!RP.cur||RP.busy}document.querySelectorAll('.rpsw').forEach(b=>{b.disabled=RP.busy})}
function rpPlay(){if(!RP.cur||RP.busy)return;if(!RP.play&&RP.sec>=RP.cur.D-.1)RP.sec=0;RP.play=!RP.play;rpBtns()}
function rpSwitch(b){if(RP.busy)return;const k=b.dataset.k,v=!rpOpt()[k];E.S.rp={...rpOpt(),[k]:v};save();b.setAttribute('aria-checked',v);rpLoad()}
async function rpMake(){if(RP.blob)return RP.blob;const R=RP.cur,run=RP.run,c=document.getElementById('rpC');RP.busy=true;rpBtns();
  let lock=null;try{lock=await navigator.wakeLock?.request('screen')}catch(e){}
  try{await document.fonts.ready;const b=await rpEncode(R,p=>rpNote('Making your video… '+Math.round(p*100)+'%'),()=>run===RP.run&&c.isConnected);if(run!==RP.run)throw rpGone();rpNote('Your video is ready');return RP.blob=b}
  finally{RP.busy=false;try{lock&&lock.release()}catch(e){}rpBtns()}}
const rpName=b=>'mytrip-'+(String(RP.trip.name).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'').slice(0,40)||'trip')+(/webm/.test(b.type)?'.webm':'.mp4');
async function rpNative(b,path,directory){const P=window.Capacitor.Plugins.Filesystem,N=1500000;
  for(let i=0;i<b.size;i+=N){const data=await new Promise((r,j)=>{const f=new FileReader();f.onload=()=>r(f.result.slice(f.result.indexOf(',')+1));f.onerror=j;f.readAsDataURL(b.slice(i,i+N))});
    i?await P.appendFile({path,data,directory}):await P.writeFile({path,data,directory,recursive:true})}
  return(await P.getUri({path,directory})).uri}
const rpFail=e=>{if(e&&e.name==='AbortError')return;rpNote('');toast(e&&e.message==='unsupported'?'This browser can’t make videos. Try Chrome or Safari.':'Couldn’t make the video. Try again.')};
async function rpSave(){if(!RP.cur||RP.busy)return;try{const b=await rpMake(),n=rpName(b);
    if(isNative()){try{await rpNative(b,'myTrip/'+n,'DOCUMENTS');toast('Saved to Documents › myTrip › '+n)}catch(e){await rpSend(b,n)}return}
    const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},20000);toast('Saved to your Downloads folder')}catch(e){rpFail(e)}}
async function rpSend(b,n){if(isNative()){const url=await rpNative(b,n,'CACHE');try{await window.Capacitor.Plugins.Share.share({title:RP.trip.name,files:[url],dialogTitle:rpT('Share your replay')})}catch(e){if(!/cancel/i.test(String(e&&e.message)))throw e}return}
  try{await navigator.share({files:[new File([b],n,{type:b.type})],title:RP.trip.name})}
  catch(e){if(e.name==='NotAllowedError'){rpNote('Your video is ready. Tap Share again to send it.');return}throw e}}
async function rpShare(){if(!RP.cur||RP.busy)return;try{const b=await rpMake();await rpSend(b,rpName(b))}catch(e){rpFail(e)}}
return{open:rpOpen,play:rpPlay,sw:rpSwitch,save:rpSave,share:rpShare,RP,build:rpBuild,draw:rpDraw,encode:rpEncode}};
