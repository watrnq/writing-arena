/* ===================== 題型：選擇題（kind: "choice"） =====================
   261225 r7 新增，第一款使用者是 g5。

   為什麼是獨立一支而不是寫進 app.js：
   選擇題沒有作品、沒有雙分數、沒有手法拆解，統計要記的也不是分數分布。
   把這些寫進 app.js 就是 RULES 第 2 節禁止的「遊戲邏輯漏回 app.js」。
   app.js 只認 window.KINDS[<kind>] 的五個入口：
     render(q)  畫一題　　end()   一輪結束　　stats()  全站數據
     board(db)  名人堂列表的 HTML　　boardSub  名人堂副標
   之後 g29、g30 也是選擇題，直接共用這支，不必再碰 app.js。

   計分（r7 定案）：不和寫作題共用兩軸。選擇題沒有作品，硬湊「吸引力」是假分數。
   改成兩個數字：
     答對率　選對了幾題
     把握度　你的確定有多可靠：確定且對 100／確定但錯 0／不確定 50
   不確定固定拿 50 是刻意的：只有在你真的覺得「對的機會過半」時，按確定才划算，
   所以亂按確定或永遠按不確定都不是好策略。
   真正的教學點在「很確定卻選錯」那一格 —— 那就是被改過的記憶。

   統計（g[<遊戲 id>]）：只記每題**第一次**作答，{k:"choice", a:{<題目 id>:[選項, 確定?]}}。
   - 只記第一次，因為看過解答之後再答對，會把答對率灌高，難度就量不準了。
   - 鍵是題目的 id 不是陣列索引：題庫插題或重排，舊資料才不會對到別題。
   - 選項記的是題庫裡的原始順序，不是洗牌後的位置。
   人數、答對率、名人堂都從 a 推出來，不另存一份會對不起來的總數。 */
(function(){
const MIN_N=10;   /* 首答人數不到這個數就不顯示百分比，三個人的 67% 沒有意義 */
const LK=()=>"arena.choice."+G.id;
const loadA=()=>{if(CLASS)return{};try{const a=JSON.parse(localStorage.getItem(LK())||"{}");return a&&typeof a==="object"?a:{}}catch(e){return{}}};
const saveA=a=>{if(CLASS)return;try{localStorage.setItem(LK(),JSON.stringify(a))}catch(e){}};
/* 別人的資料來自資料庫，形狀不能信任：不是陣列、題目已下架、選項超出範圍的都丟掉 */
function answers(raw){
 const out={}; if(!raw||typeof raw!=="object")return out;
 for(const q of G.topics){
  const v=Object.prototype.hasOwnProperty.call(raw,q.id)?raw[q.id]:null;
  if(Array.isArray(v)&&Number.isInteger(v[0])&&v[0]>=0&&v[0]<q.opts.length)out[q.id]=[v[0],v[1]?1:0];
 }
 return out;
}
const docA=d=>answers(d&&d.g&&d.g[G.id]&&d.g[G.id].a);
const myA=()=>DB?docA(mydoc()):answers(loadA());
function tally(a){
 let n=0,right=0,cal=0,fooled=0;
 for(const q of G.topics){const v=a[q.id]; if(!v)continue;
  const r=G.score(q,v[0],!!v[1]); n++; right+=r.right?1:0; cal+=r.cal; if(r.quad==="fooled")fooled++}
 return {n,right,fooled,acc:n?Math.round(right/n*100):0,cal:n?Math.round(cal/n):0};
}
/* 單題首答分布，給解答畫面用，也是「難度」與「誘答項」兩個測項的來源 */
function itemStat(q){
 const c=q.opts.map(()=>0); let n=0;
 if(DB&&SRV){ /* 資料庫加總的格式：q[題目 id]["選項:確定"]＝人數。自己這題還沒答，不必扣 */
  for(const [k,v] of Object.entries((SRV.d.q||{})[q.id]||{})){const i=+k.split(":")[0]; if(c[i]!=null&&Number.isInteger(i)){c[i]+=+v||0;n+=+v||0}}
  return {n,c};
 }
 if(DB)for(const d of ALL){const v=docA(d)[q.id]; if(v){c[v[0]]++;n++}}
 return {n,c};
}

let pickAt=null, order=[];
function paintOpts(q){
 const r=S.shown;
 /* 261225 r8：答完只留「你選的」和「正解」，另外兩個收起來，解答才不會被推到畫面外 */
 const rest=r?order.filter(i=>i!==q.ans&&i!==r.pick).length:0;
 $("opts").classList.toggle("done",!!r); $("opts").classList.remove("all");
 $("btnRest").hidden=!rest; $("btnRest").textContent=rest===3?"其他三個錯在哪裡":"另外兩個錯在哪裡";
 $("opts").innerHTML=order.map(i=>{
  const o=q.opts[i], cls=r?(i===q.ans?" right":i===r.pick?" wrong":" off"):i===pickAt?" on":"";
  const mark=r?(i===q.ans?"✓ 正解":i===r.pick?"✗ 你選的":""):"";
  const pct=r&&r.st&&r.st.n>=MIN_N?`<span class="opct num">${Math.round(r.st.c[i]/r.st.n*100)}%</span>`:"";
  return `<button type="button" class="opt${cls}" data-i="${i}" aria-pressed="${i===(r?r.pick:pickAt)}"${r?" disabled":""}>`+
   `<span class="ot">${esc(o[0])}</span>${pct}`+
   (mark?`<span class="omark">${mark}</span>`:"")+
   (r?`<span class="onote">${esc(o[1])}</span>`:"")+`</button>`;
 }).join("");
}
function paintAct(){
 $("confRow").style.display=S.shown?"none":"";
 $("btnSure").disabled=$("btnUnsure").disabled=pickAt==null;
 $("confTip").textContent=pickAt==null?"先選一個答案，再告訴我們你有多確定。":"你有多確定？按下去就送出。";
}
function render(q){
 if(!q)return;
 /* 261225 r7 第八批：有內文的題目（g32）把內文、標題、問題分開畫，不然整段都是粗體 */
 if(q.body)$("qBrief").innerHTML=`<span class="qbody">${esc(q.body)}</span>${q.title?`<span class="qtitle">${esc(q.title)}</span>`:""}<span class="qask">${q.title?"標題做了什麼？":esc(q.q)}</span>`;
 else $("qBrief").textContent=q.q; $("qCat").textContent=q.c; $("qFormat").textContent=q.f;
 $("qDiff").textContent="難度 "+"★".repeat(q.d)+"☆".repeat(3-q.d);
 $("progPill").textContent=`第 ${S.i+1} / ${S.queue.length} 題`;
 $("totalPill").textContent="答對 "+S.results.filter(r=>r.right).length;
 pickAt=null;
 /* 每次出題都洗牌，所以解說一律引用選項文字，不寫「第一個」「選項 A」 */
 if(!S.shown)order=shuffle(q.opts.map((_,i)=>i));
 paintOpts(q); paintAct(); paintResult(q);
}
function paintResult(q){
 const r=S.shown, box=$("result");
 if(!r){box.classList.remove("on");return}
 const d=G.quads[r.quad];
 $("cHead").textContent=d[0]; $("cHead").style.color=r.right?"var(--ok)":r.sure?"var(--hot)":"var(--gold)";
 $("cSub").textContent=d[1];
 $("cMoved").textContent=(G.mLabel||"被動過的是")+"："+q.m;
 $("cWhy").textContent=q.why; $("cSrc").textContent="出處："+q.src;
 const st=r.st;
 $("cStat").textContent=st&&st.n>=MIN_N?`全站第一次作答的 ${st.n} 人裡，${Math.round(st.c[q.ans]/st.n*100)}% 選對。`:"";
 $("btnNext").textContent=S.i>=S.queue.length-1?"看總成績":"下一題";
 if(window.DAILY)window.DAILY.done(r);
 paintPoem(q); $("shareMsg").textContent=""; paintShare(r);
 box.classList.add("on");
}
/* 原文與白話。o 原文（換行分句，【】是這一題問的地方），p 白話，n 補充。 */
function paintPoem(q){
 const el=$("cPoem"),x=q.full; if(!el)return; el.hidden=!x; if(!x)return;
 const mark=s=>esc(s).replace(/【([^】]*)】/g,"<mark>$1</mark>");
 el.innerHTML=`<div class="lbl">讀 原 文</div><h3>${esc(x.t)}</h3><div class="po">${x.o.split("\n").map(l=>`<div>${mark(l)}</div>`).join("")}</div>`+
  (x.p?`<div class="pp"><b>白話</b>${esc(x.p)}</div>`:"")+(x.n?`<div class="pp"><b>多知道一點</b>${esc(x.n)}</div>`:"");
}
/* 分享：今日一題分享成績；平常複製這一題的連結，用教室模式開，朋友看到的就是同一題 */
function paintShare(r){
 const b=$("btnShare"), day=window.DAILY&&window.DAILY.on(); if(!b)return;
 b.textContent=day?"分享成績":"考考朋友";
 b.onclick=async()=>{
  if(day){$("shareMsg").textContent=await window.DAILY.share(r);return}
  const q=G.topics[S.queue[S.i]], url=location.origin+location.pathname+"?q="+q.id+"&from=friend";
  if(navigator.share){try{await navigator.share({title:"寫作擂台："+G.name,text:q.q,url});return}catch(e){if(e&&e.name==="AbortError")return}}
  try{await navigator.clipboard.writeText(url);$("shareMsg").textContent="這一題的連結已複製，裡面沒有答案。"}
  catch(e){$("shareMsg").innerHTML=`請長按複製這個連結：<textarea readonly>${esc(url)}</textarea>`}
 };
}
function answer(sure){
 if(pickAt==null||S.shown)return;
 const q=G.topics[S.queue[S.i]], r=G.score(q,pickAt,sure);
 r.pick=pickAt; r.sure=sure; r.qi=S.queue[S.i];
 /* 先取分布再記自己這一筆，數字講的是「別人」 */
 r.st=itemStat(q);
 S.shown=r; S.results.push(r); S.total+=r.right?1:0;
 $("totalPill").textContent="答對 "+S.results.filter(x=>x.right).length;
 record(q,r); paintOpts(q); paintAct(); paintResult(q); snap();
 /* 捲到選項，兩個選項加解答剛好一個畫面 */
 $("opts").scrollIntoView({behavior:"smooth",block:"start"});
}
function record(q,r){
 const v=[r.pick,r.sure?1:0], la=loadA();
 if(!la[q.id]){la[q.id]=v;saveA(la)}
 /* 已經有首答就不送。佇列裡那一層也會擋，這裡先擋是為了少一次無謂的寫入。 */
 if(DB&&myA()[q.id]){renderStats();return}
 send({k:"choice",g:G.id,q:q.id,v});
 renderStats();
}

function end(){
 const R=S.results, n=R.length, right=R.filter(r=>r.right).length;
 const cal=n?Math.round(R.reduce((a,r)=>a+r.cal,0)/n):0, fooled=R.filter(r=>r.quad==="fooled").length;
 const pct=n?Math.round(right/n*100):0, rk=G.ranks.find(x=>pct>=x[0]);
 $("endT").textContent=G.name+"：一輪結束";
 $("endS").textContent=`答對 ${right} / ${n} 題　把握度 ${cal}`;
 $("endG").textContent=rk[1]; $("endG").style.color=pct>=80?"var(--gold)":pct>=40?"var(--cy)":"var(--dim)";
 $("endNote").textContent=fooled
  ?`有 ${fooled} 題你很確定，卻選錯了。${G.noteFooled||"那不是不會，是你記得的版本早就被換過。"}`
  :"這一輪沒有「很確定卻選錯」的題目。你知道自己知道什麼，這比答對更難。";
 $("endBreak").innerHTML=R.map(r=>{const q=G.topics[r.qi];
  return `<div class="lrow"><span class="pos">${r.right?"✓":"✗"}</span><span class="txt">${esc(q.opts[q.ans][0])}<small>${esc(q.q)}</small></span>`+
   `<span class="cconf" style="color:${r.right?"var(--ok)":r.sure?"var(--hot)":"var(--gold)"}">${r.sure?"確定":"不確定"}</span></div>`}).join("");
 $("mEnd").classList.add("on");
}

function stats(){
 let rows=DB?ALL.map(d=>tally(docA(d))).filter(t=>t.n):[tally(myA())].filter(t=>t.n), users=rows.length;
 if(DB&&SRV){
  const mine=myA(), base=answers(SRV.base&&SRV.base[G.id]&&SRV.base[G.id].a), t={n:0,right:0,fooled:0};
  for(const q of G.topics){for(const [k,v] of Object.entries((SRV.d.q||{})[q.id]||{})){const [i,s]=k.split(":"), m=+v||0; if(!(+i<q.opts.length))continue;
    t.n+=m; if(+i===q.ans)t.right+=m; else if(s==="1")t.fooled+=m}
   if(mine[q.id]&&!base[q.id]){const r=G.score(q,mine[q.id][0],!!mine[q.id][1]);t.n++;t.right+=r.right?1:0;t.fooled+=r.quad==="fooled"?1:0}}
  rows=[t]; users=(+SRV.d.users||0)+(Object.keys(mine).length&&!Object.keys(base).length?1:0);
 }
 const sum=k=>rows.reduce((a,t)=>a+t[k],0), n=sum("n");
 $("sUsers").textContent=users||"—"; $("sPlays").textContent=n||"—";
 $("sAvg").textContent=n?Math.round(sum("right")/n*100)+"%":"—";
 $("sBest").textContent=n?Math.round(sum("fooled")/n*100)+"%":"—";
 const me=tally(myA());
 $("pc").innerHTML=me.n?`你第一次作答的 <b>${me.n}</b> 題裡答對 <b>${me.right}</b> 題，把握度 <b>${me.cal}</b>。`+
  (me.fooled?`其中 <b>${me.fooled}</b> 題是很確定卻選錯。`:""):"答完第一題，這裡就會出現你的紀錄。";
}
async function board(live){
 const row=(i,who,t)=>`<div class="lrow"><span class="pos">${i+1}</span><span class="txt">${esc(who)}<small>作答 ${t.n} 題 · 把握度 ${t.cal}</small></span><span class="sc" style="color:var(--ok)">${t.right}</span></div>`;
 if(!live){const t=tally(myA());return t.n?row(0,"你",t):`<div class="empty">還沒有紀錄，先答一題吧。</div>`}
 let src=ALL;
 if(SRV){ /* 排名要知道正解，所以把答案表一起送過去算。只有打開名人堂時才叫 */
  const key={}; G.topics.forEach(q=>key[q.id]=q.ans);
  const {data,error}=await SB.rpc("arena_board_choice",{gid:G.id,answers:key});
  if(error||!Array.isArray(data))return `<div class="empty">名人堂暫時讀不到，等一下再試。</div>`;
  src=mergeTop(data.map(x=>({id:x.id,g:{[PROF_KEY]:{nick:x.nick,anon:x.anon},[G.id]:{a:x.a}}})));
 }
 const rows=src.map(d=>({who:whoOf(d),t:tally(docA(d))})).filter(x=>x.t.n)
  .sort((x,y)=>y.t.right-x.t.right||y.t.acc-x.t.acc||y.t.cal-x.t.cal).slice(0,BOARD_N);
 return rows.length?rows.map((x,i)=>row(i,x.who,x.t)).join(""):`<div class="empty">還沒有人留下紀錄。</div>`;
}

/* 沒有這一區就代表模板沒有輸出選擇題介面（front matter 的 game_kind 寫錯），
   安靜地什麼都不做會很難查，所以讓它直接炸。 */
if(!$("opts"))throw new Error("kind-choice：頁面沒有選擇題介面，檢查 front matter 的 game_kind");
$("opts").onclick=e=>{const b=e.target.closest(".opt");if(!b||S.shown)return;
 pickAt=+b.dataset.i;
 /* 不重畫整組按鈕：重畫會讓鍵盤焦點掉回頁首 */
 [...$("opts").children].forEach(x=>{const on=x===b;x.classList.toggle("on",on);x.setAttribute("aria-pressed",on)});
 paintAct()};
$("btnRest").onclick=()=>{$("opts").classList.add("all");$("btnRest").hidden=true};
$("btnSure").onclick=()=>answer(true); $("btnUnsure").onclick=()=>answer(false);

(window.KINDS=window.KINDS||{}).choice={render,end,stats,board,
 boardSub:"以每題第一次作答計算，答對越多排越前"};
})();
