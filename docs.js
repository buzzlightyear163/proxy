// Docs page: clock, launch settings from config.js, the pair list and the section rail.
{const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const CFG=Object.assign({ca:"",x:""},window.PROXY||{}),PP=window.PROXY_PAIRS;
const esc=v=>String(v??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
const short=w=>w?w.slice(0,4)+"…"+w.slice(-4):"",pad=n=>String(n).padStart(2,"0");
const clock=$("[data-clock]"),tick=()=>{const n=new Date();if(clock)clock.textContent=`${pad(n.getUTCHours())}:${pad(n.getUTCMinutes())}:${pad(n.getUTCSeconds())} UTC`};tick();setInterval(tick,1000);
const top=$("[data-top]");addEventListener("scroll",()=>top.classList.toggle("on",scrollY>8),{passive:true});
// The list of pairs, grouped by stock
{const box=$("[data-dpairs]");if(box&&PP){const by={};for(const m of PP.memes)(by[m[0]]=by[m[0]]||[]).push(m);
 box.innerHTML=Object.entries(by).map(([t,ms])=>`<div><b>${esc(t)} · ${esc(PP.stocks[t].name)}</b><small>${esc(PP.stocks[t].issuer)} · ${short(PP.stocks[t].mint)}</small><span>${ms.map(m=>"$"+esc(m[1])+(m[5]?" (paired in "+esc(t)+")":"")).join(", ")}</span></div>`).join("")
  +PP.watching.map(w=>`<div><b>${esc(w.t)} · ${esc(w.name)}</b><small>watch list</small><span>No meme with real volume yet.</span></div>`).join("")}}
if(CFG.ca){$$("[data-hca]").forEach(b=>b.hidden=false);$$("[data-ca-none]").forEach(b=>b.hidden=true);$$("[data-needs-ca]").forEach(b=>b.hidden=false);$$("[data-cav]").forEach(c=>{c.textContent=short(CFG.ca);c.title=CFG.ca});$$("[data-cafull]").forEach(c=>c.textContent=CFG.ca);
 $$("[data-copy]").forEach(btn=>{const lab=btn.querySelector("span")||btn,orig=lab.textContent;btn.addEventListener("click",async()=>{let ok=true;try{await navigator.clipboard.writeText(CFG.ca)}catch(e){ok=false}
  lab.textContent=ok?"Copied":"Copy failed, select the address";btn.classList.toggle("done",ok);clearTimeout(btn._t);btn._t=setTimeout(()=>{lab.textContent=orig;btn.classList.remove("done")},1800)})});
 $$("[data-buy]").forEach(a=>a.href="https://pump.fun/coin/"+CFG.ca)}
if(/^https:\/\/(x|twitter)\.com\/\w+/.test(CFG.x||""))$$("[data-xlink]").forEach(a=>{a.href=CFG.x;a.hidden=false});
const links=$$("[data-dnav] a"),secs=links.map(a=>$(a.getAttribute("href")));
const spy=()=>{let k=0;secs.forEach((s,i)=>{if(s&&s.getBoundingClientRect().top<innerHeight*.3)k=i});links.forEach((a,i)=>a.classList.toggle("on",i===k));
 const on=links[k];if(on&&getComputedStyle(on.parentNode).flexDirection==="row")on.parentNode.scrollTo({left:on.offsetLeft-20,behavior:"smooth"})};
addEventListener("scroll",spy,{passive:true});spy()}
