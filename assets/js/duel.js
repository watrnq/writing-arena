/* ===================== 出題給朋友猜 =====================
   261225 r7 第七批。玩家寫完一句，按一下變成連結；朋友打開，先猜這句用了哪一招，再換他寫。

   內容整個放在網址的 # 後面，不經過資料庫，所以沒上線的遊戲和教室模式都能用。
   # 後面的字任何人都改得動，因此打開時一律當成不可信：
     只收純文字、限長度、擋網址與聯絡方式與不雅字詞、題號要存在、畫面固定標「練習作品」。
   答案是打開的當下由引擎重算的，不寫在連結裡 —— 放進去就能作弊，也能亂指控。
   題號就是題庫順序，和教室連結同一條規矩：舊題不刪、不換位置。

   不支援的：有小工具的（g4，分數要看圖表狀態）、有研究欄位的（g3，要看完整張表才判斷得了）。 */
(function(){
const MAX=200, NONE="沒有用操弄手法", SPARE=["用倒數計時催你","說自己拿過獎","拿兩件商品比價"];
const enc=o=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const dec=s=>JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0))));
const can=q=>!!q&&!G.material&&!q.study;
/* 不能出題的理由；可以出就回空字串 */
function why(t){
 if(CH(t)<4)return "太短了";
 if(CH(t)>MAX)return `超過 ${MAX} 字`;
 if(/https?:|www\.|[a-z0-9-]+\.(com|net|org|tw|cn|io|me|app|shop|xyz|top|cc|ly|gl)\b/i.test(t))return "裡面有網址";
 if(/@|(?:line|賴)\s*(id)?\s*[:：]/i.test(t)||/\d[\d\-\s]{7,}\d/.test(t))return "裡面像是有電話或帳號";
 if(profane(t).length)return "裡面有不雅字詞";
 return "";
}
const link=(i,t)=>location.origin+location.pathname+(CLASS?"?class=1":"?from=friend")+"#d="+enc([1,i,t]);
/* 這款遊戲會出現的招：拿整個題庫的兩種範例算一遍，不用另外維護清單 */
let POOL=null;
function pool(){
 if(POOL)return POOL; const m=new Map();
 G.topics.forEach(q=>[q.p,q.k].forEach(x=>G.score(x,q).tricks.forEach(k=>{if(k.lv!=="good"&&!m.has(k.n))m.set(k.n,k)})));
 return POOL=[...m.values()];
}
function build(i,t){
 const q=G.topics[i], r=G.score(t,q), bad=r.tricks.filter(k=>k.lv!=="good"), hit=bad.find(k=>k.lv==="hard")||bad[0];
 const names=new Set(bad.map(k=>k.n)), other=shuffle(pool().filter(k=>!names.has(k.n))).map(k=>k.n);
 /* 一句話把這款的招幾乎用光時，錯的選項會不夠，用寫作題裡不會出現的招補 */
 if(other.length<3)other.push(...shuffle(SPARE).slice(0,3-other.length));
 const ans=hit?hit.n:NONE, opts=hit?[ans,...other.slice(0,2),NONE]:[ans,...other.slice(0,3)];
 return {q,r,bad,hit,ans,opts:shuffle(opts)};
}
function close(){
 document.body.classList.remove("dueling"); $("duelCard").hidden=true; $("duelCard").innerHTML="";
 if(location.hash)history.replaceState(null,"",location.pathname+location.search);
}
function mine(i){ close(); S={queue:[i],i:0,total:0,results:[],text:"",shown:null}; render(); $("qCard").scrollIntoView({behavior:"smooth",block:"start"}) }
function open(){
 const m=/^#d=([\w-]{8,2400})$/.exec(location.hash); if(!m)return;
 const el=$("duelCard"); let d=null; try{d=dec(m[1])}catch(e){}
 const ok=Array.isArray(d)&&d[0]===1&&Number.isInteger(d[1])&&can(G.topics[d[1]])&&typeof d[2]==="string"&&!why(d[2].trim());
 document.body.classList.add("dueling"); el.hidden=false;
 if(!ok){ el.innerHTML='<div class="lbl">朋 友 出 的 題</div><p class="dans">這個連結打不開。可能是複製的時候少了一段，或內容不符合規範。</p><button type="button" class="go" id="dSkip">自己玩一題</button>'; $("dSkip").onclick=()=>{close();newRound()}; return }
 const i=d[1], t=d[2].trim(), b=build(i,t);
 el.innerHTML=`<div class="lbl">朋 友 出 的 題</div><div class="dwarn">這是遊戲裡的練習作品，不是真的消息，請不要截圖當真。</div>
  <p class="dmat">素材：${esc(b.q.b)}</p><div class="dtext">${esc(t)}</div><div class="lbl">他 用 了 哪 一 招 ？</div>
  <div id="dOpts">${b.opts.map(o=>`<button type="button" class="dopt" data-o="${esc(o)}">${esc(o)}</button>`).join("")}</div><div id="dAns" aria-live="polite"></div>`;
 el.querySelectorAll(".dopt").forEach(x=>x.onclick=()=>{
  const hit=x.dataset.o===b.ans; el.querySelectorAll(".dopt").forEach(y=>{y.disabled=true;if(y.dataset.o===b.ans)y.classList.add("ok");else if(y===x)y.classList.add("no")});
  const more=b.bad.filter(k=>k!==b.hit).map(k=>k.n), nm=n=>(n||"").replace(/\s+/g,"");
  $("dAns").innerHTML=`<p class="dans"><b>${hit?"被你看穿了。":"這次他贏了。"}</b>${b.hit?`答案是「${esc(b.ans)}」。${esc(b.hit.e)}`:"這句沒找到操弄手法，他老實寫的。"}</p>
   ${more.length?`<p class="dnote">他還用了：${more.map(esc).join("、")}</p>`:""}
   <p class="dnote">${nm(b.r.appealName)||"吸引力"} ${b.r.appeal}　${nm(b.r.honName||G.truthLabel)||"真實性"} ${b.r.truth}　答案由規則引擎判定，偶爾會看漏。</p>
   <div class="next"><button type="button" class="go" id="dMine">換我寫這題</button><button type="button" class="ghost" id="dNew">玩別題</button></div>`;
  $("dMine").onclick=()=>mine(i); $("dNew").onclick=()=>{close();newRound()};
 });
}
/* 送審之後出現在結果下面 */
function offer(r,q){
 const el=$("duelBox"); if(!el)return; el.hidden=!can(q); if(el.hidden)return;
 const no=why(r.text), i=G.topics.indexOf(q);
 el.innerHTML=`<div class="lbl">出 題 給 朋 友 猜</div><p>把這句傳給朋友，看他認不認得出你用了哪一招。</p>`+
  (no?`<p class="dnote">這句不能出題：${esc(no)}。</p>`:`<button type="button" class="ghost" id="dShare">傳給朋友</button><p class="dnote" id="dMsg">內容只放在連結裡，不會存進資料庫。拿到連結的人都看得到。</p>`);
 if(no)return;
 $("dShare").onclick=async()=>{$("dMsg").innerHTML=await share(r)};
}
const NOTE="內容只放在連結裡，不會存進資料庫。拿到連結的人都看得到。";
const ok=r=>{const q=G.topics[S.queue[S.i]];return can(q)&&!why(r.text)};
/* 回傳要顯示的說明（HTML，連結已跳脫） */
async function share(r){
 const url=link(S.queue[S.i],r.text);
 if(navigator.share){try{await navigator.share({title:"寫作擂台："+G.name,text:"猜猜我用了哪一招？",url});return NOTE}catch(e){if(e&&e.name==="AbortError")return NOTE}}
 try{await navigator.clipboard.writeText(url);return "連結已複製，貼給朋友就可以了。"+NOTE}
 catch(e){return `請長按複製這個連結：<textarea readonly>${esc(url)}</textarea>`}
}
window.DUEL={offer,why,link,build,open,ok,share};
window.addEventListener("hashchange",open);
open();
})();
