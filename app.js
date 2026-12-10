// PROXY: live pairs of stock memes and tokenized stocks.
// Live prices: Jupiter (stocks) and DexScreener (memes), every 30 s, straight from the browser.
// Price history: 15-minute candles from GeckoTerminal through /api/ohlcv (cached 15 min at the edge).
// Scores are computed here, in the page, from that history. Until it loads, the last saved snapshot shows.
{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const pad=n=>String(n).padStart(2,"0");
const esc=v=>String(v??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
const usdK=n=>n==null?"—":n>=1e6?"$"+(n/1e6).toFixed(2)+"M":n>=1e3?"$"+(n/1e3).toFixed(1)+"K":"$"+Math.round(n);
const sg=(n,d=1)=>n==null||!isFinite(n)?"—":(n>0?"+":n<0?"−":"")+Math.abs(n).toFixed(d)+"%";
const hhmm=t=>{const d=new Date(t*1000);return pad(d.getUTCHours())+":"+pad(d.getUTCMinutes())};
const short=w=>w?w.slice(0,4)+"…"+w.slice(-4):"";
const OK='<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.4 6.3l2.3 2.3 4.9-5.2"/></svg>',NO='<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.3 3.3l5.4 5.4M8.7 3.3l-5.4 5.4"/></svg>',CLK='<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="4.3"/><path d="M6 3.9V6l1.4 1"/></svg>';
const AR='<svg class="ar" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 11L11 5M6 5h5v5"/></svg>';
const cssv=k=>getComputedStyle(document.documentElement).getPropertyValue(k).trim();

const CFG=Object.assign({ca:"",x:"",api:""},window.PROXY||{});
const API=(CFG.api||"").replace(/\/$/,"");
const PP=window.PROXY_PAIRS,SNAP=window.PROXY_SNAPSHOT||{pairs:{}},ST=PP.stocks;
const STEP=900,DAY=96,WEEK=672,MAXK=8;

// ---------- state
const pairs=PP.memes.map(m=>({stock:m[0],meme:m[1],memeName:m[2],mint:m[3],pool:m[4],paired:!!m[5],
 vol:null,liq:null,mc:null,chm:null,img:null,score:null,lag:0,same:null,ps:null,pm:null,ev:[],src:"none"}));
for(const p of pairs){const s=SNAP.pairs[p.meme];if(!s)continue;
 Object.assign(p,{score:s.score,lag:s.lag,same:s.same,vol:s.vol,liq:s.liq,mc:s.mc,chm:s.chm,ps:s.ps||null,pm:s.pm||null,chsSnap:s.chs,src:"snap"});
 if(p.ps&&p.pm)p.ev=moves(p,SNAP.asOf)}
const stockLive={};          // ticker -> {chs, icon, price}
const raw={};                // "S:ticker" | "M:meme" -> [[t, close], ...]
let dexAt=0,seriesAt=0,seriesAsOf=0,liveScored=false;

const gate=p=>p.vol!=null&&p.liq!=null&&p.vol>=PP.gate.vol&&p.liq>=PP.gate.liq;
const status=p=>p.score==null?"n":p.score<20?"d":p.lag>=30?"l":"f";
const TAG={f:"Following",l:"Lagging",d:"Decoupled",n:"New"};
const tagHtml=p=>{const s=status(p);return `<span class="tag ${s==="n"?"d":s}">${s==="l"?CLK.replace('aria-hidden','style="width:11px;height:11px;fill:none;stroke:currentColor;stroke-width:1.6" aria-hidden')+" ":""}${TAG[s]}</span>`};
const chs=p=>{const l=stockLive[p.stock];if(l&&isFinite(l.chs))return l.chs;if(p.ps)return ((100+p.ps[p.ps.length-1])/(100+p.ps[0])-1)*100;return p.chsSnap??null};

// ---------- the maths
function corr(a,b){let n=0,sa=0,sb=0,saa=0,sbb=0,sab=0;for(let i=0;i<a.length;i++){const x=a[i],y=b[i];if(!isFinite(x)||!isFinite(y))continue;n++;sa+=x;sb+=y;saa+=x*x;sbb+=y*y;sab+=x*y}
 if(n<8)return {r:NaN,n};const cov=sab/n-sa*sb/n/n,va=saa/n-sa*sa/n/n,vb=sbb/n-sb*sb/n/n;return {r:va>0&&vb>0?cov/Math.sqrt(va*vb):NaN,n}}
function onGrid(list,grid){const out=new Array(grid.length);let j=0,last=NaN;for(let g=0;g<grid.length;g++){while(j<list.length&&list[j][0]<=grid[g]){last=list[j][1];j++}out[g]=last}return out}
const rets=a=>a.map((x,i)=>i?Math.log(x/a[i-1]):NaN);
function scorePair(rs,rm,L){
 const lag15=(k)=>{const a=[],b=[];for(let t=L-DAY-k;t<L-k;t++){if(t<1)continue;a.push(rs[t]);b.push(rm[t+k])}return corr(a,b)};
 const r0=lag15(0);let kb=0,rb=isFinite(r0.r)?r0.r:-1;for(let k=1;k<=MAXK;k++){const r=lag15(k).r;if(isFinite(r)&&r>rb){rb=r;kb=k}}
 const k=(rb>=.15&&rb-(isFinite(r0.r)?r0.r:0)>=.08)?kb:0;
 const hourly=(hours)=>{const a=[],b=[];for(let h=0;h<hours;h++){const end=L-1-k-h*4;let x=0,y=0,ok=end-3>=1;for(let j=0;j<4&&ok;j++){const xi=rs[end-j],yi=rm[end-j+k];if(!isFinite(xi)||!isFinite(yi))ok=false;else{x+=xi;y+=yi}}if(ok){a.push(x);b.push(y)}}return {a,b,...corr(a,b)}};
 const h24=hourly(24),h7=hourly(168);if(r0.n<48||h24.n<12)return null;
 const c=x=>isFinite(x)?x:0;
 let ag=0,n=0;for(let i=0;i<h24.a.length;i++){const x=h24.a[i],y=h24.b[i];if(Math.abs(x)<.0005||Math.abs(y)<.0005)continue;n++;if(Math.sign(x)===Math.sign(y))ag++}
 return {score:Math.round(100*Math.max(0,Math.min(1,.6*c(h24.r)+.4*c(h7.r)))),lag:k*15,same:n?ag/n:null}}
// Biggest hourly stock moves in the last 24 h, and the meme over the same hour shifted by its lag.
function moves(p,asOf){const ps=p.ps,pm=p.pm,n=ps.length,k=p.lag/15,out=[];
 for(let end=n-1-k;end-4>=0;end-=4){const st=end-4;if(end+k>n-1||pm[st+k]==null||pm[end+k]==null||ps[st]==null||ps[end]==null)continue;
  const ds=((100+ps[end])/(100+ps[st])-1)*100;if(Math.abs(ds)<.75)continue;const dm=((100+pm[end+k])/(100+pm[st+k])-1)*100;
  out.push([asOf-(n-1-end)*STEP,ds,dm])}
 return out.sort((a,b)=>b[0]-a[0])}

function compute(){
 const sk=Object.keys(raw).filter(k=>k[0]==="S"&&raw[k].length);if(!sk.length)return;
 const end=Math.max(...sk.map(k=>raw[k][raw[k].length-1][0]));const N=WEEK+MAXK+2;const grid=[];for(let i=N-1;i>=0;i--)grid.push(end-i*STEP);
 const G={},R={};const get=k=>{if(!(k in G)){G[k]=raw[k]&&raw[k].length?onGrid(raw[k],grid):null;R[k]=G[k]&&rets(G[k])}return G[k]};
 let any=false;
 for(const p of pairs){if(!gate(p))continue;const s=get("S:"+p.stock),m=get("M:"+p.meme);if(!s||!m)continue;
  const rs=R["S:"+p.stock],rm0=R["M:"+p.meme],rm=p.paired?rm0.map((x,i)=>x-rs[i]):rm0;
  const sc=scorePair(rs,rm,grid.length);
  const from=grid.length-DAY-1,pc=a=>{const b=a[from];return a.slice(from).map(x=>isFinite(x)&&isFinite(b)?+(((x/b)-1)*100).toFixed(2):null)};
  p.ps=pc(s);p.pm=pc(m);p.src="live";any=true;
  if(sc){Object.assign(p,sc)}else{p.score=null;p.lag=0;p.same=null}
  p.ev=p.score==null?[]:moves(p,end)}
 if(any){liveScored=true;seriesAsOf=end}
 render()}

// ---------- live data
async function loadDex(){try{const r=await fetch("https://api.dexscreener.com/latest/dex/pairs/solana/"+pairs.map(p=>p.pool).join(","));if(!r.ok)throw 0;const j=await r.json();
  const by=new Map((j.pairs||[]).map(x=>[x.pairAddress,x]));
  for(const p of pairs){const x=by.get(p.pool);if(!x)continue;p.vol=x.volume?.h24??p.vol;p.liq=x.liquidity?.usd??0;p.mc=x.marketCap||x.fdv||p.mc;
   const ch=x.priceChange?.h24;if(isFinite(ch))p.chm=ch;if(x.info&&x.info.imageUrl)p.img=x.info.imageUrl}
  dexAt=Date.now();render()}catch(e){}}
async function loadJup(){const mints=[...Object.values(ST).map(s=>s.mint),...PP.watching.map(w=>w.mint)];
 try{const r=await fetch("https://lite-api.jup.ag/tokens/v2/search?query="+mints.join(","));if(!r.ok)throw 0;const j=await r.json();if(!Array.isArray(j))throw 0;
  const by=new Map(j.map(t=>[t.id,t]));
  for(const [t,s] of Object.entries(ST)){const x=by.get(s.mint);if(x)stockLive[t]={chs:x.stats24h?.priceChange,icon:x.icon,price:x.usdPrice}}
  for(const w of PP.watching){const x=by.get(w.mint);if(x)w.icon=x.icon}
  render()}catch(e){}}
// History, two calls at a time. Failed calls are retried after 20 s, twice.
let loading=false;
async function loadSeries(onlyMissing){if(loading)return;loading=true;
 const need=[];const seen=new Set();
 for(const p of pairs){if(!gate(p))continue;const s=ST[p.stock];
  if(!seen.has("S:"+p.stock)){seen.add("S:"+p.stock);need.push(["S:"+p.stock,s.pool,s.mint])}
  need.push(["M:"+p.meme,p.pool,p.mint])}
 if(onlyMissing)for(let i=need.length-1;i>=0;i--)if(raw[need[i][0]])need.splice(i,1);
 const tryOne=async([k,pool,mint])=>{for(let a=0;a<3;a++){try{const r=await fetch(`${API}/api/ohlcv?pool=${pool}&token=${mint}`);if(r.ok){const j=await r.json();if(j&&j.l&&j.l.length){raw[k]=j.l;sched();return}}}catch(e){}
   if(a<2)await new Promise(r=>setTimeout(r,15000))}};
 const q=need.slice();const run=async()=>{while(q.length){await tryOne(q.shift());await new Promise(r=>setTimeout(r,250))}};
 await Promise.all([run(),run()]);seriesAt=Date.now();loading=false;compute();
 // GeckoTerminal turns calls away when they come too fast; pick up whatever is still missing a minute later.
 if(need.some(n=>!raw[n[0]]))setTimeout(()=>loadSeries(true),60000)}
let st=0;const sched=()=>{clearTimeout(st);st=setTimeout(compute,400)};

// ---------- rendering
const avatar=(el,img,txt)=>{if(!el)return;el.textContent="";if(img){const i=new Image();i.alt="";i.referrerPolicy="no-referrer";i.onerror=()=>{el.textContent=txt};i.src=img;el.appendChild(i)}else el.textContent=txt};
const stTxt=t=>t.replace(".","").slice(0,3),mmTxt=m=>"$"+m.slice(0,2);
function roll(el,to){if(!el)return;const prev=+el.dataset.v;el.dataset.v=to;if(!isFinite(to)){el.textContent="—";return}
 const from=isFinite(prev)?prev:0;if(reduce||from===to){el.textContent=to;return}
 const t0=performance.now(),f=t=>{const q=Math.min(1,(t-t0)/1000),e=1-Math.pow(1-q,3);el.textContent=Math.round(from+(to-from)*e);if(q<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
const live=()=>pairs.filter(gate);
const scored=()=>live().filter(p=>p.score!=null).sort((a,b)=>b.score-a.score||((b.vol||0)-(a.vol||0)));
let focus=[],cur=0,auto=true,drawP=1,anim=0,lastFocusKey="";

function render(){
 const L=live(),S=scored();S.forEach((p,i)=>p.rank=i+1);
 const fol=S.filter(p=>status(p)==="f"),nd=S.filter(p=>status(p)!=="d");
 roll($('[data-roll="pairs"]'),L.length);
 $$('[data-v="pairs"]').forEach(e=>e.textContent=L.length);$$('[data-v="stocks"]').forEach(e=>e.textContent=new Set(L.map(p=>p.stock)).size);$$('[data-v="scored"]').forEach(e=>e.textContent=S.length);
 roll($('[data-roll="following"]'),fol.length);roll($('[data-roll="best"]'),S.length?S[0].score:NaN);roll($('[data-roll="lag"]'),nd.length?Math.max(...nd.map(p=>p.lag)):NaN);
 const best=S[0];$$('[data-n="best"]').forEach(e=>e.textContent=best?`${best.stock} ↔ $${best.meme} · ${best.score}`:"—");
 // window
 const nf=S.filter(p=>p.ps&&p.pm).slice(0,5),key=nf.map(p=>p.meme+p.score).join();
 if(key!==lastFocusKey){const keep=focus[cur]&&nf.findIndex(p=>p===focus[cur]);focus=nf;lastFocusKey=key;show(keep>=0?keep:0,true)}
 renderBoard(S);renderLog();renderTable(L);renderFunnel(L,S);
 const tab=$("[data-tabat]");if(tab){if(liveScored&&dexAt){const d=new Date(dexAt),left=L.filter(p=>p.src!=="live").length;tab.textContent=`Updated ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())} UTC`+(left?` · ${left} still loading`:"")}
  else if(SNAP.asOf){const d=new Date(SNAP.asOf*1000);tab.textContent=`Saved ${d.getUTCDate()} ${d.toLocaleString("en-US",{month:"short",timeZone:"UTC"})} ${hhmm(SNAP.asOf)} UTC · loading live`}}}

const Lq=k=>$(`[data-l="${k}"]`);
function show(i,instant){if(!focus.length){Lq("meta").textContent=dexAt?"Reading price history…":"Reading Solana…";return}
 cur=(i+focus.length)%focus.length;const p=focus[cur];const lead=$("[data-lead]");lead.classList.add("swap");
 setTimeout(()=>{
  avatar(Lq("avs"),(stockLive[p.stock]||{}).icon,stTxt(p.stock));avatar(Lq("avm"),p.img,mmTxt(p.meme));
  Lq("stock").textContent=p.stock;Lq("meme").textContent="$"+p.meme;Lq("tag").innerHTML=tagHtml(p);
  Lq("meta").textContent=`${ST[p.stock].name} on ${ST[p.stock].issuer} · meme MC ${usdK(p.mc)}`;
  const ck=[];ck.push(p.same==null?`<span class="ck no">${NO}Too few moves</span>`:p.same>=.55?`<span class="ck ok">${OK}Same direction</span>`:`<span class="ck no">${NO}Mixed direction</span>`);
  ck.push(p.lag?`<span class="ck lag">${CLK}Lag ${p.lag} min</span>`:`<span class="ck ok">${OK}No lag</span>`);
  ck.push(`<span class="ck">24h vol ${usdK(p.vol)}</span>`);if(p.paired)ck.push(`<span class="ck">Paired in ${esc(p.stock)}</span>`);
  Lq("checks").innerHTML=ck.join("");
  Lq("score").textContent=p.score;Lq("arc").setAttribute("stroke-dasharray",`${p.score} 100`);Lq("rank").textContent="#"+p.rank;
  Lq("ks").textContent=p.stock;Lq("kss").textContent=sg(chs(p),2);Lq("km").textContent="$"+p.meme;Lq("kms").textContent=p.chm==null?"new":sg(p.chm,2);
  const ev=p.ev.slice().sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,3).sort((a,b)=>b[0]-a[0]);
  $("[data-feed]").innerHTML=ev.map(e=>frow(p,e)).join("")||`<div class="fr"><span></span><span class="fw" style="color:var(--ink3);font-weight:400">No stock move of 0.75% or more in the last 24 h</span></div>`;
  lead.classList.remove("swap");drawP=0;anim=performance.now();
 },instant?0:300)}
function frow(p,e){const [t,ds,dm]=e,same=Math.sign(ds)===Math.sign(dm);
 return `<div class="fr"><span class="side ${same?"ok":""}">${same?"Match":"Miss"}</span><span class="fw">${esc(p.stock)} <span class="v">${sg(ds)}</span><span class="arw">→</span>$${esc(p.meme)} <span class="v ${same?"m":""}">${sg(dm)}</span></span><span class="fl">${p.lag?p.lag+" min later":"same hour"}</span><span class="ft">${hhmm(t)}</span></div>`}
function allEvents(){const a=[];for(const p of scored())for(const e of p.ev)a.push([p,e]);return a.sort((x,y)=>y[1][0]-x[1][0])}
let logAll=false;
function renderLog(){const all=allEvents();const mb=$("[data-lmore]");if(mb){mb.hidden=all.length<=10;mb.textContent=logAll?"Show fewer":`Show all ${Math.min(all.length,40)}`;mb.onclick=()=>{logAll=!logAll;renderLog()}}
 $("[data-log]").innerHTML=all.slice(0,8).map(([p,e])=>frow(p,e)).join("")||`<div class="fr"><span></span><span class="fw" style="color:var(--ink3);font-weight:400">No big stock moves in the last 24 h</span></div>`;
 const cap=logAll?40:10;$("[data-lags]").innerHTML=all.slice(0,cap).map(([p,e])=>{const [t,ds,dm]=e,same=Math.sign(ds)===Math.sign(dm),d=new Date(t*1000);
  return `<div class="lr"><span class="t">${hhmm(t)}<small>${d.getUTCDate()} ${d.toLocaleString("en-US",{month:"short",timeZone:"UTC"})}</small></span><span class="side ${same?"ok":""}">${same?"Match":"Miss"}</span><span class="mv">${esc(p.stock)} <span class="v">${sg(ds)}</span><span class="arw">→</span>$${esc(p.meme)} <span class="v ${same?"m":""}">${sg(dm)}</span></span><span class="af">${p.lag?p.lag+" min after":"same hour"}</span><span class="lk"><a href="https://dexscreener.com/solana/${esc(p.pool)}" target="_blank" rel="noopener">Meme ↗</a><a href="https://jup.ag/tokens/${esc(ST[p.stock].mint)}" target="_blank" rel="noopener">Stock ↗</a></span></div>`}).join("")
  ||`<div class="lempty">${liveScored||SNAP.asOf?"No stock moved 0.75% or more in an hour over the last 24 h. Outside US market hours, stocks barely move.":"Reading Solana…"}</div>`}
function renderBoard(S){$("[data-board]").innerHTML=S.map(p=>`<div class="lbr ${status(p)==="d"?"dc":""}" data-pick="${esc(p.meme)}"><span class="n">${p.rank}</span><span class="p">${esc(p.stock)}<i>↔</i>$${esc(p.meme)}</span><span class="track"><i style="width:${p.score}%"></i></span><span class="s">${p.score}</span>${tagHtml(p)}</div>`).join("");
 $$("[data-pick]").forEach(r=>r.onclick=()=>{const i=focus.findIndex(p=>p.meme===r.dataset.pick);if(i>=0){auto=false;tab("live");show(i)}else{const p=pairs.find(x=>x.meme===r.dataset.pick);if(p)window.open("https://dexscreener.com/solana/"+p.pool,"_blank","noopener")}})}
function renderTable(L){const rows=L.slice().sort((a,b)=>(b.score??-1)-(a.score??-1)||((b.vol||0)-(a.vol||0)));const tb=$("[data-table]");
 tb.innerHTML=rows.map((p,i)=>{const s=status(p),cs=chs(p);
  return `<tr class="${i===0&&s!=="n"&&s!=="d"?"lead1":""} ${s==="d"?"dc":""}" data-url="https://dexscreener.com/solana/${esc(p.pool)}"><td class="rk">${pad(i+1)}</td>
  <td><span class="pr"><span class="avs"><span class="av st sm" data-ia="s:${esc(p.meme)}"></span><span class="av mm sm" data-ia="m:${esc(p.meme)}"></span></span><span><b>${esc(p.stock)}<i>↔</i>$${esc(p.meme)}</b><small>${esc(ST[p.stock].name)} · ${esc(p.memeName)}${p.paired?" · paired in "+esc(p.stock):""}</small></span></span></td>
  <td class="fol"><div class="track"><i style="width:${p.score??0}%"></i></div><span>${p.score==null?"Not enough history yet":`<b>${p.score}</b> / 100 · ${p.same==null?"few moves":Math.round(p.same*100)+"% same way"}`}</span></td>
  <td class="num c24s ${cs>0?"up":"dn"}">${sg(cs,2)}</td><td class="num c24m ${p.chm>0?"up":"dn"}">${p.chm==null?"—":sg(p.chm,2)}</td>
  <td class="num lg">${s==="n"||s==="d"?"—":p.lag?p.lag+" min":"none"}</td><td class="st">${tagHtml(p)}</td></tr>`}).join("")||`<tr><td colspan="7" style="color:var(--ink3)">Reading Solana…</td></tr>`;
 for(const p of rows){avatar($(`[data-ia="s:${p.meme}"]`,tb),(stockLive[p.stock]||{}).icon,stTxt(p.stock));avatar($(`[data-ia="m:${p.meme}"]`,tb),p.img,mmTxt(p.meme))}
 $$("tr[data-url]",tb).forEach(tr=>tr.onclick=()=>window.open(tr.dataset.url,"_blank","noopener"))}
function renderFunnel(L,S){const f={list:pairs.length,vol:L.length,linked:S.length,fol:S.filter(p=>status(p)==="f").length};
 for(const k in f){roll($(`[data-fv="${k}"]`),f[k]);const i=$(`[data-fn="${k}"]`);if(i)i.style.width=Math.max(3,Math.sqrt(f[k]/Math.max(1,f.list))*100)+"%"}
 roll($('[data-big="fol"]'),f.fol);$('[data-big="linked"]').textContent=f.linked;
 $("[data-watch]").innerHTML=PP.watching.map(w=>`<span class="chip">${esc(w.t)} · ${esc(w.name)}</span>`).join(" ")}

// ---------- chart
const cv=$("[data-chart]"),cx=cv.getContext("2d");
function draw(){const W=cv.clientWidth,H=cv.clientHeight;if(!W)return;const dpr=Math.min(2,devicePixelRatio||1);if(cv.width!==Math.round(W*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
 cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,W,H);
 cx.strokeStyle=`rgba(${cssv("--l")},.05)`;cx.lineWidth=1;for(let i=1;i<4;i++){const x=Math.round(W*i/4)+.5;cx.beginPath();cx.moveTo(x,0);cx.lineTo(x,H);cx.stroke()}
 const p=focus[cur];if(!p||!p.ps||!p.pm)return;
 const lines=[[p.ps,cssv("--i"),1.7,.5,H*.14,H*.86,0],[p.pm,cssv("--m"),2.3,1,H*.1,H*.9,1]];
 for(const [arr,rgb,sz,al,top,bot,glow] of lines){const v=arr.filter(x=>x!=null);if(!v.length)continue;const mn=Math.min(...v),mx=Math.max(...v),rg=(mx-mn)||1;
  const n=arr.length,pts=arr.map((y,i)=>y==null?null:[12+(W-24)*i/(n-1),bot-(bot-top)*(y-mn)/rg]);
  const upto=(n-1)*drawP;cx.fillStyle=`rgba(${rgb},${al})`;
  if(glow){cx.shadowColor=`rgba(${rgb},.55)`;cx.shadowBlur=5}else cx.shadowBlur=0;
  for(let i=0;i<n-1;i++){if(i>upto)break;const a=pts[i],b=pts[i+1];if(!a||!b)continue;for(let s=0;s<3;s++){const f=s/3;if(i+f>upto)break;cx.fillRect(a[0]+(b[0]-a[0])*f-sz/2,a[1]+(b[1]-a[1])*f-sz/2,sz,sz)}}
  const last=pts[n-1];if(last&&drawP>=1){cx.beginPath();cx.arc(last[0],last[1],sz+1.6,0,7);cx.fill()}}
 cx.shadowBlur=0}
function loop(t){if(drawP<1){drawP=reduce?1:Math.min(1,(t-anim)/1200);draw()}requestAnimationFrame(loop)}
new ResizeObserver(()=>draw()).observe(cv);requestAnimationFrame(loop);
setInterval(()=>{if(auto&&!document.hidden&&focus.length>1&&$('[data-view="live"]').offsetParent)show(cur+1)},9000);
$$("[data-pg]").forEach(b=>b.addEventListener("click",()=>{auto=false;show(cur+ +b.dataset.pg)}));
function tab(name){$$("[data-tab]").forEach(b=>b.setAttribute("aria-selected",b.dataset.tab===name));$$("[data-view]").forEach(v=>v.hidden=v.dataset.view!==name);if(name==="live")requestAnimationFrame(draw)}
$$("[data-tab]").forEach(b=>b.addEventListener("click",()=>tab(b.dataset.tab)));

// ---------- search
{const f=$("[data-hck]"),hr=$("[data-hres]");
 f.addEventListener("submit",e=>{e.preventDefault();const q=f.q.value.trim().replace(/^\$/,"").toLowerCase();if(!q){hr.hidden=true;return}
  const hits=pairs.filter(p=>[p.stock,ST[p.stock].name,p.meme,p.memeName].some(s=>s.toLowerCase().includes(q)));
  const watch=PP.watching.filter(w=>[w.t,w.name].some(s=>s.toLowerCase().includes(q)));hr.hidden=false;
  if(!hits.length){hr.innerHTML=watch.length?`<b>${esc(watch[0].t)}</b> is on the watch list. No meme about ${esc(watch[0].name)} has real volume yet.`:`No pair for <b>${esc(f.q.value.trim())}</b> yet. Only memes about a listed company, with real volume, are tracked.`;return}
  hr.innerHTML=hits.slice(0,4).map(p=>`<div><b>${esc(p.stock)} ↔ $${esc(p.meme)}</b> · ${gate(p)?(p.score==null?"not enough history yet":`follow score <span class="m">${p.score}</span> · ${TAG[status(p)].toLowerCase()}${p.lag?` · lag ${p.lag} min`:""}`):"under the volume bar right now"}</div>`).join("");
  const i=focus.findIndex(p=>hits.includes(p));if(i>=0){auto=false;tab("live");show(i)}})}

// ---------- launch settings: CA and X
if(CFG.ca){$$("[data-ca],[data-hca]").forEach(b=>b.hidden=false);
 $$("[data-cav]").forEach(c=>{c.textContent=c.closest("[data-hca]")?short(CFG.ca):CFG.ca;c.title=CFG.ca});
 $$("[data-copy]").forEach(btn=>{const lab=btn.querySelector("span")||btn,orig=lab.textContent;
  btn.addEventListener("click",async()=>{let ok=true;try{await navigator.clipboard.writeText(CFG.ca)}catch(err){ok=false}
   lab.textContent=ok?"Copied":"Copy failed, select the address";btn.classList.toggle("done",ok);clearTimeout(btn._t);btn._t=setTimeout(()=>{lab.textContent=orig;btn.classList.remove("done")},1800)})});
 $$("[data-buy]").forEach(a=>a.href="https://pump.fun/coin/"+CFG.ca)}
if(/^https:\/\/(x|twitter)\.com\/\w+/.test(CFG.x||""))$$("[data-xlink]").forEach(a=>{a.href=CFG.x;a.hidden=false});

// ---------- clock, countdown, header, nav
function tick(){const n=new Date();$("[data-clock]").textContent=`${pad(n.getUTCHours())}:${pad(n.getUTCMinutes())}:${pad(n.getUTCSeconds())} UTC`;
 const s=(15*60)-((n.getUTCMinutes()%15)*60+n.getUTCSeconds());$$("[data-cd]").forEach(e=>e.textContent=`${pad(Math.floor(s/60))}:${pad(s%60)}`);
 if(n.getUTCMinutes()%15===1&&n.getUTCSeconds()===0)loadSeries()}
tick();setInterval(tick,1000);
const top=$("[data-top]");addEventListener("scroll",()=>top.classList.toggle("on",scrollY>8),{passive:true});
{const links=$$("[data-nl]"),secs=links.map(a=>$("#"+a.dataset.nl));const spy=()=>{let k=0;secs.forEach((s,i)=>{if(s&&s.getBoundingClientRect().top<innerHeight*.35)k=i});links.forEach((a,i)=>a.classList.toggle("on",i===k))};addEventListener("scroll",spy,{passive:true})}

// ---------- start
render();
Promise.all([loadDex(),loadJup()]).then(loadSeries);
setInterval(()=>{if(!document.hidden){loadDex();loadJup()}},30000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&Date.now()-dexAt>30000){loadDex();loadJup()}});

// ---------- dot wave along the bottom of the hero
{const wv=$("[data-wave]"),x=wv.getContext("2d");let W=0,H=0,NX=330,vis=true,last=0;
 const WC=(cssv("--wlo")+","+cssv("--whi")).split(",").map(Number);
 const size=()=>{const dpr=Math.min(1.5,devicePixelRatio||1);W=wv.clientWidth;H=wv.clientHeight;NX=W<700?200:330;wv.width=Math.round(W*dpr);wv.height=Math.round(H*dpr);x.setTransform(dpr,0,0,dpr,0,0)};
 const NZ=70,ZN=3.2,ZF=10,CY=.6,AMP=.5;
 const hgt=(u,Z,t)=>AMP*(.6*Math.sin(11.5*u+.8*Z+t*.22)+.4*Math.sin(5.3*u-1.2*Z+1.7+t*.16)+.15*Math.sin(23*u+1.7*Z-t*.3));
 const light=u=>.25+.9*(Math.exp(-(((u-.23)/.16)**2))+.85*Math.exp(-(((u-.97)/.12)**2)));
 function dw(t){x.clearRect(0,0,W,H);const fo=W*.6,y0=H*.73;
  for(let k=0;k<NZ;k++){const Z=ZF-k*(ZF-ZN)/(NZ-1),s=.8+1.1*ZN/Z,spread=1+(ZF/Z-1)*.09,depth=(Z-ZN)/(ZF-ZN);
   for(let i=0;i<NX;i++){const u=(i+(k%2)*.5)/(NX-1),lift=.75*Math.max(0,.3-u)/.3+.38*Math.max(0,u-.78)/.22;
    const Y=hgt(u,Z,t)+lift*depth,sx=W/2+(u-.5)*W*1.05*spread,sy=y0+fo*(CY-Y)/Z;
    if(sy<-2||sy>H+2||sx<-2||sx>W+2)continue;const hi=Math.min(1,Math.max(0,(Y/AMP+.45)/1.5));
    const a=(.07+.95*hi*hi*hi)*light(u)*(1-.6*(sy/H)**2)*(.3+.7*depth);if(a<.016)continue;
    x.fillStyle=`rgba(${Math.round(WC[0]+(WC[3]-WC[0])*hi)},${Math.round(WC[1]+(WC[4]-WC[1])*hi)},${Math.round(WC[2]+(WC[5]-WC[2])*hi)},${Math.min(1,a).toFixed(3)})`;x.fillRect(sx,sy,s,s)}}}
 const lp=n=>{if(vis&&n-last>32){last=n;dw(n/1e3)}requestAnimationFrame(lp)};
 size();addEventListener("resize",()=>{size();dw(performance.now()/1e3)});
 if(reduce)dw(0);else{new IntersectionObserver(e=>{vis=e[0].isIntersecting}).observe(wv);requestAnimationFrame(lp)}}
}
