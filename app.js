const CATS=["Goggles","Flight Controller","ESC","Motors","VTX","Antenna","GPS","Camera","Action Cam","Frame","Receiver","Radio","Battery","Charger","Props","Complete Drone"];
const BUILD_CATS=CATS.filter(c=>c!="Complete Drone");
const OPP=[["box","slim"],["analog","digital"],["budget","premium"],["compact","full-size"],["freestyle","cinewhoop"]];
const KEYN={vid:"video system",size:"prop/frame size",mount:"stack mount",proto:"radio protocol",cells:"battery cells"};
const app=document.getElementById("app"),$=n=>"$"+n.toFixed(2);
let D,PR,P,byId,st={cat:"All",q:"",sort:"total",tag:"",compat:false},build=loadB();
function loadB(){try{return JSON.parse(localStorage.getItem("fpvbuild")||"{}")}catch(e){return{}}}
function saveB(){try{localStorage.setItem("fpvbuild",JSON.stringify(build))}catch(e){}}

// ---- compatibility: two parts conflict if they share a spec key with no overlapping value ----
const comp=(a,b)=>Object.keys(a.compat).every(k=>!b.compat[k]||a.compat[k].some(v=>b.compat[k].includes(v)));
const sel=()=>Object.values(build).map(id=>byId[id]).filter(Boolean);
const fits=p=>sel().every(s=>s.cat==p.cat||comp(p,s));
function conflicts(){const s=sel(),out=[];for(let i=0;i<s.length;i++)for(let j=i+1;j<s.length;j++){const a=s[i],b=s[j];
 const k=Object.keys(a.compat).find(k=>b.compat[k]&&!a.compat[k].some(v=>b.compat[k].includes(v)));
 if(k)out.push(`${a.name} and ${b.name}: ${KEYN[k]} mismatch (${a.compat[k].join("/")} vs ${b.compat[k].join("/")})`)}return out}

// ---- load data fresh on every page load ----
async function init(){
 try{[D,PR]=await Promise.all([fetch("data/products.json",{cache:"no-store"}).then(r=>r.json()),fetch("data/prices.json?t="+Date.now(),{cache:"no-store"}).then(r=>r.json())])}
 catch(e){app.innerHTML=`<div class="note">Couldn’t load the data files. If you opened index.html straight from disk, run <code>python3 -m http.server</code> in this folder, or use GitHub Pages.</div>`;return}
 P=D.products;
 P.forEach(p=>{p.ls=(PR.prices[p.id]||[]).map(l=>{const s=D.stores.find(s=>s.name==l.store),u=p.urls&&p.urls[l.store];
  return{...l,total:l.price+l.ship,url:u||s.search.replace("{q}",encodeURIComponent(p.name)),direct:!!u}}).sort((a,b)=>a.total-b.total);
  p.best=p.ls[0];p.off=p.best?Math.round((1-p.best.price/p.msrp)*100):0});
 P=P.filter(p=>p.best);byId=Object.fromEntries(P.map(p=>[p.id,p]));
 for(const c in build)if(!byId[build[c]])delete build[c];
 route()}
const stamp=()=>{const live=P.filter(p=>p.ls.some(l=>l.live)).length;
 return`<div class="note">Prices last updated <b>${new Date(PR.updated).toLocaleString()}</b>. ${live} of ${P.length} products have live prices; the rest show sample prices until you add their product URLs (see README).</div>`};

function card(p,extra=""){return`<div class="card" data-id="${p.id}">${p.off>0?`<span class="badge">-${p.off}%</span>`:""}${extra}<div class="cat">${p.cat}</div><div class="nm">${p.name}</div>
<div class="tot">${$(p.best.total)}</div><div class="brk">Sale <b>${$(p.best.price)}</b> + Shipping <b>${p.best.ship?$(p.best.ship):"FREE"}</b> = <b>${$(p.best.total)}</b> total</div>
<div class="brk">at ${p.best.store} · MSRP ${$(p.msrp)}${p.best.live?"":" · sample price"}</div><div class="tags">${p.tags.slice(0,3).map(t=>`<span class="tg">${t}</span>`).join("")}</div></div>`}
function home(){const top=[...P].sort((a,b)=>b.off-a.off).slice(0,8);
 app.innerHTML=stamp()+`<h1>Best FPV deals right now</h1><p class="sub">Lowest total price (item + shipping) across stores, ranked by discount off MSRP.</p><div class="grid">${top.map(p=>card(p)).join("")}</div>
 <h2>Browse by part</h2><div class="tiles">${CATS.map(c=>`<div class="tile" data-cat="${c}">${c}</div>`).join("")}</div>`}
function search(){const tags=[...new Set(P.filter(p=>st.cat=="All"||p.cat==st.cat).flatMap(p=>p.tags))].sort();
 app.innerHTML=`<h1>Search parts</h1><div class="row"><input id="q1" placeholder="Search model or keyword (e.g. Cobra, 5in, digital)" value="${st.q}">
 <select id="so"><option value="total">Sort: lowest total price</option><option value="off">Sort: biggest discount</option><option value="name">Sort: name</option></select>
 <label class="chk"><input type="checkbox" id="cp" ${st.compat?"checked":""}> Only parts compatible with my build</label></div>
 <div id="bnote"></div><div class="chips">${["All",...CATS].map(c=>`<button class="chip ${st.cat==c?"on":""}" data-c="${c}">${c}</button>`).join("")}</div>
 <div class="chips">${tags.map(t=>`<button class="chip ${st.tag==t?"on":""}" data-t="${t}">${t}</button>`).join("")}</div><div id="res"></div>`;
 document.getElementById("so").value=st.sort;results()}
function results(){const q=st.q.toLowerCase().trim();
 let r=P.filter(p=>(st.cat=="All"||p.cat==st.cat)&&(!st.tag||p.tags.includes(st.tag))&&(!st.compat||fits(p))&&(!q||q.split(/\s+/).every(w=>(p.name+" "+p.cat+" "+p.tags.join(" ")).toLowerCase().includes(w))));
 r.sort((a,b)=>st.sort=="off"?b.off-a.off:st.sort=="name"?a.name.localeCompare(b.name):a.best.total-b.best.total);
 const bn=document.getElementById("bnote");if(bn)bn.innerHTML=st.compat?(sel().length?`<p class="sub">Filtering against ${sel().length} part${sel().length>1?"s":""} in <a href="#build">My Build</a>.</p>`:`<p class="sub">Your build is empty, so nothing is filtered. <a href="#build">Pick your parts</a>.</p>`):"";
 document.getElementById("res").innerHTML=r.length?`<p class="sub">${r.length} product${r.length>1?"s":""}</p><div class="grid">${r.map(p=>card(p)).join("")}</div>`:`<div class="empty">No matches. Try a broader term.</div>`}
function buildPage(){const cf=conflicts(),tot=sel().reduce((a,p)=>a+p.best.total,0);
 app.innerHTML=`<h1>My Build</h1><p class="sub">Select the parts you already have. Saved in this browser. Then turn on “Only parts compatible with my build” in Search.</p>
 ${cf.length?`<div class="note"><b class="bad">Compatibility problems in your build:</b><br>${cf.join("<br>")}</div>`:sel().length>1?`<div class="note"><b class="why">No conflicts found</b> between the parts you picked.</div>`:""}
 <div class="bgrid">${BUILD_CATS.map(c=>`<div><label>${c}</label><select data-b="${c}"><option value="">— none —</option>${P.filter(p=>p.cat==c).map(p=>`<option value="${p.id}" ${build[c]==p.id?"selected":""}>${fits(p)?"":"⚠ "}${p.name}</option>`).join("")}</select></div>`).join("")}</div>
 <p class="sub" style="margin-top:16px">${sel().length} part${sel().length==1?"":"s"} selected · Best-price total to buy them again: <b>${$(tot)}</b></p>
 <p class="sub">⚠ marks options that clash with something already in your build. <a href="#search" id="gs">Search compatible parts →</a></p>`}
function recs(p){const sc=P.filter(o=>o.id!=p.id&&(!sel().length||fits(o))).map(o=>{const sh=o.tags.filter(t=>p.tags.includes(t));return{o,sh,s:sh.length*2+(o.cat==p.cat?1:0)}}).filter(x=>x.s>1).sort((a,b)=>b.s-a.s||a.o.best.total-b.o.best.total).slice(0,4);
 const alt=[];OPP.forEach(([a,b])=>[[a,b],[b,a]].forEach(([x,y])=>{if(p.tags.includes(x)){const o=P.find(o=>o.cat==p.cat&&o.id!=p.id&&o.tags.includes(y));if(o&&!alt.some(z=>z.o==o))alt.push({o,why:`${y} instead of ${x}`})}}));
 return`<h2>You might also like</h2><div class="grid">${sc.map(x=>card(x.o,`<div class="why">Shares: ${x.sh.slice(0,3).join(", ")||x.o.cat}</div>`)).join("")}</div>`+(alt.length?`<h2>Prefer a different style?</h2><div class="grid">${alt.slice(0,3).map(a=>card(a.o,`<div class="why">${a.why}</div>`)).join("")}</div>`:"")}
function openM(id){const p=byId[id],has=sel().length&&sel().every(s=>s.cat==p.cat);
 document.getElementById("mbox").innerHTML=`<button class="x" aria-label="Close">×</button><div class="cat">${p.cat}</div><h1>${p.name}</h1>
 <div class="tags">${p.tags.map(t=>`<span class="tg">${t}</span>`).join("")}</div>
 ${sel().length?`<p class="${fits(p)?"why":"bad"}">${fits(p)?"✓ Compatible with your build":"✗ Doesn’t fit your build"}</p>`:""}
 <p class="brk">MSRP ${$(p.msrp)} · Best total <b>${$(p.best.total)}</b></p>
 <div class="tw"><table><tr><th>Store</th><th>Sale price</th><th>Shipping</th><th>Total</th><th></th></tr>${p.ls.map((l,i)=>`<tr><td>${l.store}${i==0?' <span class="why">BEST</span>':""}${l.live?"":' <span class="brk">(sample)</span>'}</td><td>${$(l.price)}</td><td>${l.ship?$(l.ship):"FREE"}</td><td class="t">${$(l.total)}</td><td><a class="go ${l.direct?"":"s"}" href="${l.url}" target="_blank" rel="noopener">${l.direct?"View product":"Search store"}</a></td></tr>`).join("")}</table></div>${recs(p)}`;
 document.getElementById("modal").classList.add("open")}
document.addEventListener("click",e=>{const t=e.target;
 if(t.closest(".x")||t.id=="modal")return document.getElementById("modal").classList.remove("open");
 const c=t.closest(".card");if(c)return openM(c.dataset.id);
 if(t.dataset.cat){st.cat=t.dataset.cat;st.tag="";location.hash="search";return route()}
 if(t.dataset.c){st.cat=t.dataset.c;st.tag="";search()}
 if(t.dataset.t){st.tag=st.tag==t.dataset.t?"":t.dataset.t;search()}});
document.addEventListener("input",e=>{const t=e.target;
 if(t.id=="q0"||t.id=="q1"){st.q=t.value;if(location.hash!="#search")location.hash="search";else{results();const o=document.getElementById("q1");if(o&&o!==t)o.value=st.q}}
 if(t.id=="so"){st.sort=t.value;results()}
 if(t.id=="cp"){st.compat=t.checked;results()}
 if(t.dataset.b){if(t.value)build[t.dataset.b]=t.value;else delete build[t.dataset.b];saveB();buildPage()}});
function route(){if(!P)return;const h=location.hash.slice(1)||"home";
 ["home","search","build"].forEach(n=>document.getElementById("n-"+n).className=h==n?"on":"");
 document.getElementById("q0").value=st.q;({search,build:buildPage}[h]||home)();window.scrollTo(0,0)}
addEventListener("hashchange",route);init();
